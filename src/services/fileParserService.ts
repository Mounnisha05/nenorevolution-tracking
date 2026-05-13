/**
 * fileParserService.ts
 * Extracts readable text from: CSV, TXT, JSON, Excel, PDF (text + scanned), Word
 */

export interface ParsedFile {
  text: string;
  type: 'text' | 'excel' | 'pdf' | 'word' | 'json' | 'csv';
  /** base64 images from PDF pages (for scanned PDFs sent to Gemini Vision) */
  images?: string[];
  pageCount?: number;
}

// ── Read file as text ──────────────────────────────────────────
function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string || '');
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

// ── Read file as ArrayBuffer ───────────────────────────────────
function readAsBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// ── Parse Excel ───────────────────────────────────────────────
async function parseExcel(file: File): Promise<string> {
  const { read, utils } = await import('xlsx');
  const buffer = await readAsBuffer(file);
  const wb = read(buffer, { type: 'array' });

  let output = '';
  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const csv = utils.sheet_to_csv(ws);
    if (csv.trim().length > 10) {
      output += `\n=== Sheet: ${sheetName} ===\n${csv}\n`;
    }
  }
  return output || 'Empty workbook';
}

// ── Parse PDF ─────────────────────────────────────────────────
async function parsePDF(file: File): Promise<ParsedFile> {
  try {
    const pdfjsLib = await import('pdfjs-dist');

    // pdfjs-dist v5 uses .mjs — use Vite's import.meta.url for local worker
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
    } catch {
      // Fallback: disable worker (runs in main thread — slower but works)
      pdfjsLib.GlobalWorkerOptions.workerSrc = '';
    }

    const buffer = await readAsBuffer(file);
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    let fullText = '';
    const images: string[] = [];

    for (let pageNum = 1; pageNum <= Math.min(pdf.numPages, 15); pageNum++) {
      const page = await pdf.getPage(pageNum);

      // Extract text content
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim();

      if (pageText.length > 10) {
        fullText += `\n--- Page ${pageNum} ---\n${pageText}\n`;
      }

      // For pages with little/no text (scanned), render to canvas for Vision API
      if (pageText.length < 50) {
        try {
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // @ts-ignore - fix for library type mismatch in v5
            await page.render({ canvasContext: ctx, viewport }).promise;
            const b64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
            if (b64) images.push(b64);
          }
        } catch { /* skip render errors on this page */ }
      }
    }

    return {
      text: fullText.trim(),
      type: 'pdf',
      images: images.length > 0 ? images : undefined,
      pageCount: pdf.numPages,
    };

  } catch (pdfErr) {
    console.warn('pdfjs failed, attempting raw text fallback:', pdfErr);
    // Last resort: try reading as plain text (works for some text-only PDFs)
    try {
      const text = await readAsText(file);
      if (text && text.trim().length > 20) {
        return { text, type: 'pdf' };
      }
    } catch { /* ignore */ }

    throw new Error(
      'Could not read this PDF. If it is a scanned/image PDF, please export it as a text-based PDF, or convert your workflow to Excel/CSV format.'
    );
  }
}

// ── Parse Word (.docx) ────────────────────────────────────────
async function parseWord(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const buffer = await readAsBuffer(file);
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value || '';
}

// ── Main export ───────────────────────────────────────────────
export async function parseUploadedFile(file: File): Promise<ParsedFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = file.type.toLowerCase();

  try {
    // JSON
    if (ext === 'json' || mime === 'application/json') {
      const text = await readAsText(file);
      // Pretty-print JSON so Gemini can read it easily
      try {
        const parsed = JSON.parse(text);
        return { text: JSON.stringify(parsed, null, 2), type: 'json' };
      } catch {
        return { text, type: 'json' };
      }
    }

    // CSV
    if (ext === 'csv' || mime === 'text/csv') {
      const text = await readAsText(file);
      return { text, type: 'csv' };
    }

    // Plain text / markdown
    if (['txt', 'md', 'markdown', 'text'].includes(ext) || mime.startsWith('text/')) {
      const text = await readAsText(file);
      return { text, type: 'text' };
    }

    // Excel
    if (['xlsx', 'xls', 'xlsm', 'ods'].includes(ext) ||
        mime.includes('spreadsheet') || mime.includes('excel')) {
      const text = await parseExcel(file);
      return { text, type: 'excel' };
    }

    // PDF
    if (ext === 'pdf' || mime === 'application/pdf') {
      return await parsePDF(file);
    }

    // Word
    if (['docx', 'doc'].includes(ext) ||
        mime.includes('wordprocessingml') || mime.includes('msword')) {
      const text = await parseWord(file);
      return { text, type: 'word' };
    }

    // Unknown — try plain text
    const text = await readAsText(file);
    return { text, type: 'text' };

  } catch (err) {
    console.error('File parse error:', err);
    throw new Error(`Could not read file "${file.name}". Please try a different format.`);
  }
}

// ── File validation ───────────────────────────────────────────
export const SUPPORTED_EXTENSIONS = [
  '.csv', '.txt', '.md', '.json',
  '.xlsx', '.xls', '.ods',
  '.pdf',
  '.docx', '.doc',
];

export function validateFile(file: File): string | null {
  const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
  if (!SUPPORTED_EXTENSIONS.includes(ext)) {
    return `Unsupported file type "${ext}". Supported: ${SUPPORTED_EXTENSIONS.join(', ')}`;
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'File too large. Maximum size is 10MB.';
  }
  return null;
}
