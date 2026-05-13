/**
 * workflowExtractorService.ts
 * Sends file content to Gemini AI and extracts structured NenoStep workflow.
 */

import { GoogleGenAI } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import type { NenoStep, StepPhase, StepPriority, StepStatus } from '../types';
import type { ParsedFile } from './fileParserService';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (API_KEY && API_KEY !== 'your_gemini_api_key_here') {
  ai = new GoogleGenAI({ apiKey: API_KEY });
}

const VALID_PHASES: StepPhase[] = [
  'Planning', 'Research', 'Approval', 'Execution',
  'Review', 'Testing', 'Correction', 'Delivery', 'Follow-up', 'Completion',
];

function mapPhase(raw: string): StepPhase {
  const r = (raw || '').trim();
  const exact = VALID_PHASES.find(p => p.toLowerCase() === r.toLowerCase());
  if (exact) return exact;
  const partial = VALID_PHASES.find(p => r.toLowerCase().includes(p.toLowerCase()));
  return partial || 'Execution';
}

function mapPriority(raw: string): StepPriority {
  const r = (raw || '').trim().toLowerCase();
  if (r.includes('critical') || r.includes('urgent')) return 'Critical';
  if (r.includes('high')) return 'High';
  if (r.includes('low')) return 'Low';
  return 'Medium';
}

function mapStatus(raw: string): StepStatus {
  const r = (raw || '').trim().toLowerCase();
  if (r.includes('done') || r.includes('complete')) return 'Done';
  if (r.includes('progress')) return 'In Progress';
  if (r.includes('block')) return 'Blocked';
  if (r.includes('review')) return 'In Review';
  if (r.includes('approve')) return 'Approved';
  return 'Not Started';
}

function parseStepsFromResponse(text: string, defaultAssignee: string, defaultRole: string): NenoStep[] {
  const cleaned = text.trim().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed: any[] = JSON.parse(cleaned);
  if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Empty result');
  return parsed.map((item, i): NenoStep => ({
    id: uuidv4(),
    order: i,
    phase: mapPhase(item.phase),
    name: String(item.name || `Step ${i + 1}`).slice(0, 120),
    description: String(item.description || ''),
    status: mapStatus(item.status || ''),
    priority: mapPriority(item.priority || ''),
    assignedTo: String(item.assignedTo || item.department || defaultAssignee || ''),
    assignedRole: String(item.assignedRole || item.team || defaultRole || ''),
    progress: Math.min(100, Math.max(0, Number(item.progress) || 0)),
    estimatedDays: Math.max(0, Number(item.estimatedDays) || 1),
    deadline: String(item.deadline || ''),
    dependencies: Array.isArray(item.dependencies) ? item.dependencies : [],
    approvalRequired: Boolean(item.approvalRequired),
    approvalStatus: item.approvalRequired ? 'Pending' : 'Not Required',
    approvedBy: String(item.approvedBy || ''),
    notes: String(item.notes || ''),
    activities: [],
  }));
}

const EXTRACTION_PROMPT = (taskName: string, content: string) => `
You are an expert workflow analyst. A user has uploaded a workflow document for the task "${taskName}".

Your job: Extract every workflow step from the document and return them as a structured JSON array.

DOCUMENT CONTENT:
"""
${content.slice(0, 12000)}
"""

INSTRUCTIONS:
1. Read the document carefully and identify ALL workflow steps, tasks, subtasks, and process stages.
2. Map each step to the closest workflow phase from: Planning, Research, Approval, Execution, Review, Testing, Correction, Delivery, Follow-up, Completion
3. Extract department/team names if present (e.g. "CRM Team", "Designer", "CNC Operator")
4. If steps show dependencies (e.g. "after step 3" or arrows), capture them in the "dependencies" array as step names
5. If priority is not mentioned, infer it from the context (critical path steps = High/Critical)
6. Preserve the original order from the document

Return ONLY a valid JSON array (no markdown, no extra text):
[
  {
    "phase": "Planning",
    "name": "Step name here",
    "description": "What this step involves",
    "priority": "High",
    "estimatedDays": 1,
    "assignedTo": "Team member or department name",
    "assignedRole": "Role if mentioned",
    "dependencies": [],
    "approvalRequired": false,
    "notes": "Any notes from the document"
  }
]

Valid phase values: Planning | Research | Approval | Execution | Review | Testing | Correction | Delivery | Follow-up | Completion
Valid priority values: Critical | High | Medium | Low
`;

// ── Phase inference from step name ────────────────────────────
function inferPhase(name: string, order: number): StepPhase {
  const n = name.toLowerCase();
  if (/requirement|brief|quotation|order|intake|collection|planning|estimate|scope|kickoff/.test(n)) return 'Planning';
  if (/research|analysis|audit|verification|inspection before|survey|study|benchmark|assess/.test(n)) return 'Research';
  if (/approval|approve|sign.?off|consent|client review|customer approval|authorize/.test(n)) return 'Approval';
  if (/design|program|cam|nesting|layout|tool.?path|g.?code|setup|preparation|install|configure|material/.test(n)) return 'Execution';
  if (/cutting|cnc|laser|print|assemble|assembly|fabricat|production|engrav|manufactur|machining|process/.test(n)) return 'Execution';
  if (/dry.?run|simulation|test|trial|verify|validation|calibrat/.test(n)) return 'Testing';
  if (/quality|qc|inspection|check|deburr|cleanup|clean|polish|finish/.test(n)) return 'Review';
  if (/correct|rework|fix|error|problem|defect|re.?cut|re.?print/.test(n)) return 'Correction';
  if (/pack|dispatch|ship|deliver|courier|logistics|invoice/.test(n)) return 'Delivery';
  if (/maintenance|follow.?up|monitor|tracking|feedback|customer satisfaction/.test(n)) return 'Follow-up';
  if (/closure|complete|final|summary|handover|archive/.test(n)) return 'Completion';
  // Position-based fallback
  if (order <= 2) return 'Planning';
  if (order >= 90) return 'Completion';
  return 'Execution';
}

// ── Markdown structured document parser ───────────────────────
// Handles: # 1. Step Name / ## Section / ### Goal / ### Tasks
function parseMarkdownWorkflow(text: string, defaultAssignee: string, defaultRole: string): NenoStep[] | null {
  const lines = text.split('\n');
  const steps: NenoStep[] = [];

  // Regex to match numbered headings like: # 1. Requirement Collection
  // or ## 1. Something or # Step 1: Something
  const mainHeadingRe = /^#{1,2}\s+(\d+[\.\:]?\s+)(.+)/;
  // Secondary headings for subsections
  const subHeadingRe = /^#{2,4}\s+(.+)/;

  let currentStep: {
    name: string; description: string; tasks: string[];
    order: number; phase?: StepPhase;
  } | null = null;

  let inTasksSection = false;
  let inGoalSection = false;
  const goalText: string[] = [];

  const flushStep = () => {
    if (!currentStep) return;
    const desc = [
      currentStep.description,
      currentStep.tasks.length > 0 ? `Tasks: ${currentStep.tasks.join(', ')}` : '',
    ].filter(Boolean).join(' | ');

    steps.push({
      id: crypto.randomUUID(),
      order: currentStep.order,
      phase: currentStep.phase || inferPhase(currentStep.name, currentStep.order),
      name: currentStep.name.trim().slice(0, 120),
      description: desc.slice(0, 400),
      status: 'Not Started',
      priority: currentStep.order <= 3 ? 'High' : 'Medium',
      assignedTo: defaultAssignee,
      assignedRole: defaultRole,
      progress: 0,
      estimatedDays: 1,
      deadline: '', dependencies: steps.length > 0 ? [steps[steps.length - 1].name] : [],
      approvalRequired: /approval|approve|sign.?off/i.test(currentStep.name),
      approvalStatus: /approval|approve|sign.?off/i.test(currentStep.name) ? 'Pending' : 'Not Required',
      approvedBy: '', notes: '', activities: [],
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Main numbered heading — new step
    const mainMatch = trimmed.match(mainHeadingRe);
    if (mainMatch) {
      flushStep();
      const stepNum = parseInt(mainMatch[1]) || steps.length + 1;
      const name = mainMatch[2].trim().replace(/\*+/g, '').trim();
      currentStep = { name, description: '', tasks: [], order: stepNum - 1 };
      inTasksSection = false;
      inGoalSection = false;
      goalText.length = 0;
      continue;
    }

    if (!currentStep) continue;

    // Sub-section headings (### Goal, ### Tasks, etc.)
    const subMatch = trimmed.match(subHeadingRe);
    if (subMatch) {
      const subName = subMatch[1].toLowerCase().trim();
      inTasksSection = subName.includes('task') || subName.includes('step') || subName.includes('process');
      inGoalSection = subName.includes('goal') || subName.includes('objective') || subName.includes('output');
      continue;
    }

    // Bullet items
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      const item = trimmed.replace(/^[\*\-•]\s+/, '').trim();
      if (inTasksSection && item) {
        currentStep.tasks.push(item);
      } else if (inGoalSection && item) {
        goalText.push(item);
      }
      continue;
    }

    // Plain goal/description text
    if (inGoalSection && trimmed.length > 5 && !trimmed.startsWith('#')) {
      currentStep.description = trimmed;
    }
  }

  flushStep(); // flush last step

  return steps.length > 0 ? steps : null;
}

// ── Local fallback: parse without AI ──────────────────────────
// Works for structured files (CSV, Excel, JSON, Markdown) without any API call
export function parseWorkflowLocally(
  parsedFile: ParsedFile,
  defaultAssignee: string,
  defaultRole: string
): NenoStep[] | null {
  const { text, type } = parsedFile;
  if (!text || text.trim().length < 10) return null;

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);

  // ── Markdown: detect structured # N. Heading format ──────
  const hasNumberedHeadings = lines.some(l => /^#{1,3}\s+\d+[\.\:]\s+\w/.test(l));
  const hasMarkdownHeadings = lines.filter(l => l.startsWith('#')).length >= 3;
  if (hasNumberedHeadings || (hasMarkdownHeadings && (type === 'text' || type === 'word' || type === 'pdf'))) {
    const mdSteps = parseMarkdownWorkflow(text, defaultAssignee, defaultRole);
    if (mdSteps && mdSteps.length > 0) return mdSteps;
  }

  // ── JSON: try to parse as array of step objects ───────────
  if (type === 'json') {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : (parsed.steps || parsed.workflow || parsed.tasks || []);
      if (arr.length > 0) {
        return arr.map((item: any, i: number) => ({
          id: crypto.randomUUID(),
          order: i,
          phase: item.phase || item.Phase || item.stage || 'Execution',
          name: item.name || item.Name || item.step || item.task || `Step ${i + 1}`,
          description: item.description || item.Description || item.details || '',
          status: 'Not Started' as const,
          priority: item.priority || item.Priority || 'Medium',
          assignedTo: item.assignedTo || item.department || item.team || defaultAssignee,
          assignedRole: item.assignedRole || item.role || defaultRole,
          progress: 0,
          estimatedDays: Number(item.days || item.estimatedDays || 1),
          deadline: item.deadline || '',
          dependencies: Array.isArray(item.dependencies) ? item.dependencies : [],
          approvalRequired: Boolean(item.approvalRequired || item.approval),
          approvalStatus: (item.approvalRequired || item.approval) ? 'Pending' as const : 'Not Required' as const,
          approvedBy: '', notes: item.notes || '', activities: [],
        }));
      }
    } catch { /* not valid JSON, continue */ }
  }

  // CSV/Excel/TXT: detect header row and map columns
  if (lines.length >= 2) {
    const delimiter = lines[0].includes('\t') ? '\t' : ',';
    const headers = lines[0].split(delimiter).map(h => h.replace(/["']/g, '').trim().toLowerCase());

    const nameIdx = headers.findIndex(h => ['name', 'step', 'task', 'title', 'activity', 'process'].some(k => h.includes(k)));
    const phaseIdx = headers.findIndex(h => ['phase', 'stage', 'category', 'type'].some(k => h.includes(k)));
    const deptIdx = headers.findIndex(h => ['department', 'team', 'assigned', 'owner', 'role'].some(k => h.includes(k)));
    const priorityIdx = headers.findIndex(h => h.includes('priority'));
    const descIdx = headers.findIndex(h => ['description', 'detail', 'note', 'instruction'].some(k => h.includes(k)));
    const daysIdx = headers.findIndex(h => ['day', 'duration', 'time', 'hour'].some(k => h.includes(k)));
    const approvalIdx = headers.findIndex(h => ['approval', 'approve', 'sign'].some(k => h.includes(k)));

    if (nameIdx >= 0) {
      const steps: NenoStep[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(delimiter).map(c => c.replace(/["']/g, '').trim());
        const name = cols[nameIdx];
        if (!name || name.length < 2) continue;
        steps.push({
          id: crypto.randomUUID(),
          order: steps.length,
          phase: (phaseIdx >= 0 && cols[phaseIdx] ? cols[phaseIdx] : 'Execution') as any,
          name,
          description: descIdx >= 0 ? (cols[descIdx] || '') : '',
          status: 'Not Started',
          priority: (priorityIdx >= 0 && cols[priorityIdx] ? cols[priorityIdx] : 'Medium') as any,
          assignedTo: deptIdx >= 0 ? (cols[deptIdx] || defaultAssignee) : defaultAssignee,
          assignedRole: defaultRole,
          progress: 0,
          estimatedDays: daysIdx >= 0 ? (Number(cols[daysIdx]) || 1) : 1,
          deadline: '', dependencies: [],
          approvalRequired: approvalIdx >= 0 ? !!cols[approvalIdx] : false,
          approvalStatus: 'Not Required',
          approvedBy: '', notes: '', activities: [],
        });
      }
      if (steps.length > 0) return steps;
    }

    // No header match — treat each non-empty line as a step name
    return lines.slice(0, 30).map((line, i) => ({
      id: crypto.randomUUID(),
      order: i,
      phase: 'Execution' as any,
      name: line.replace(/^[\d\.\-\*\•\→]+\s*/, '').slice(0, 120),
      description: '',
      status: 'Not Started' as const,
      priority: 'Medium' as const,
      assignedTo: defaultAssignee,
      assignedRole: defaultRole,
      progress: 0, estimatedDays: 1, deadline: '', dependencies: [],
      approvalRequired: false, approvalStatus: 'Not Required' as const,
      approvedBy: '', notes: '', activities: [],
    }));
  }

  return null;
}

export async function extractWorkflowFromFile(
  parsedFile: ParsedFile,
  taskName: string,
  defaultAssignee: string = '',
  defaultRole: string = '',
  onProgress?: (msg: string) => void
): Promise<NenoStep[]> {

  onProgress?.('📄 Analyzing document structure...');

  // ── Step 1: Try local parsing first for structured files ───
  // This works without any API and is instant
  const localSteps = parseWorkflowLocally(parsedFile, defaultAssignee, defaultRole);

  if (!ai) {
    // No API key — use local only
    if (localSteps && localSteps.length > 0) {
      onProgress?.('✅ Workflow extracted from file (offline mode)');
      return localSteps;
    }
    throw new Error('AI service not configured (no API key). For PDF/Word files, please set VITE_GEMINI_API_KEY or use a CSV/Excel file instead.');
  }

  // ── Step 2: Use AI for richer extraction ──────────────────
  try {
    if (parsedFile.text && parsedFile.text.trim().length > 30) {
      onProgress?.('🤖 AI is reading your workflow...');
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: EXTRACTION_PROMPT(taskName, parsedFile.text),
      });
      onProgress?.('⚙️ Structuring extracted steps...');
      return parseStepsFromResponse(response.text?.trim() || '', defaultAssignee, defaultRole);
    }

    // Scanned PDF — use Vision API
    if (parsedFile.images && parsedFile.images.length > 0) {
      onProgress?.('🔍 Reading scanned document with AI Vision...');
      const imageParts = parsedFile.images.slice(0, 3).map(b64 => ({
        inlineData: { mimeType: 'image/jpeg' as const, data: b64 },
      }));
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: [{
          role: 'user' as const,
          parts: [
            ...imageParts,
            { text: `Extract ALL workflow steps from these pages for task "${taskName}". Return ONLY valid JSON array:\n[{"phase":"Execution","name":"Step","description":"","priority":"High","estimatedDays":1,"assignedTo":"","assignedRole":"","dependencies":[],"approvalRequired":false,"notes":""}]\nValid phases: Planning|Research|Approval|Execution|Review|Testing|Correction|Delivery|Follow-up|Completion` },
          ],
        }],
      });
      onProgress?.('⚙️ Structuring extracted steps...');
      return parseStepsFromResponse(response.text?.trim() || '', defaultAssignee, defaultRole);
    }

  } catch (apiErr: any) {
    const errText = JSON.stringify(apiErr) + String(apiErr?.message || '');
    const isQuota = errText.includes('429') || errText.includes('quota') || errText.includes('RESOURCE_EXHAUSTED');
    const isAuth = errText.includes('401') || errText.includes('403') || errText.includes('API_KEY');

    if (isQuota) {
      // Quota hit — fall back to local parsing if possible
      if (localSteps && localSteps.length > 0) {
        onProgress?.('⚠️ API quota reached — using local extraction instead');
        return localSteps;
      }
      throw new Error(
        '⚠️ Gemini API quota exceeded. Your free tier limit has been reached.\n\n' +
        'Options:\n' +
        '• Upgrade your Gemini API plan at ai.google.dev\n' +
        '• Convert your workflow to CSV or Excel format (works offline)\n' +
        '• Try again after your quota resets (usually 24 hours)'
      );
    }

    if (isAuth) {
      throw new Error('Invalid API key. Please check your VITE_GEMINI_API_KEY in the .env file.');
    }

    // Other API error — fall back to local if available
    if (localSteps && localSteps.length > 0) {
      onProgress?.('⚠️ AI unavailable — using local extraction');
      return localSteps;
    }
    throw new Error(`AI extraction failed: ${apiErr?.message || 'Unknown error'}. Try uploading a CSV or Excel file instead.`);
  }

  // Fallback: local steps if we got here without returning
  if (localSteps && localSteps.length > 0) return localSteps;
  throw new Error('Could not extract workflow from this file. Please try a CSV, Excel, or text file.');
}
