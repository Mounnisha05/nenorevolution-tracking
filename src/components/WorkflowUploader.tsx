import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Loader2, Replace, Plus, ChevronDown, ChevronRight } from 'lucide-react';
import type { NenoStep } from '../types';
import { parseUploadedFile, validateFile, SUPPORTED_EXTENSIONS } from '../services/fileParserService';
import { extractWorkflowFromFile } from '../services/workflowExtractorService';
import { STEP_STATUS_COLORS, STEP_PRIORITY_COLORS, PHASE_ICONS } from '../types';

interface WorkflowUploaderProps {
  taskId: string;
  taskName: string;
  assignedTo: string;
  assignedRole: string;
  onReplace: (steps: NenoStep[]) => void;
  onMerge: (steps: NenoStep[]) => void;
  onClose: () => void;
}

type UploadState = 'idle' | 'reading' | 'extracting' | 'preview' | 'error';

const FILE_TYPE_ICONS: Record<string, string> = {
  csv: '📊', xlsx: '📊', xls: '📊', ods: '📊',
  pdf: '📄', txt: '📝', md: '📝', json: '🔧',
  docx: '📃', doc: '📃',
};

const WorkflowUploader: React.FC<WorkflowUploaderProps> = ({
  taskName, assignedTo, assignedRole, onReplace, onMerge, onClose,
}) => {
  const [state, setState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [extractedSteps, setExtractedSteps] = useState<NenoStep[]>([]);
  const [fileName, setFileName] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [expandedPhase, setExpandedPhase] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    const validationError = validateFile(file);
    if (validationError) { setError(validationError); setState('error'); return; }

    setFileName(file.name);
    setError('');
    setState('reading');
    setProgress('📂 Reading file...');

    try {
      const parsed = await parseUploadedFile(file);
      setState('extracting');
      const steps = await extractWorkflowFromFile(
        parsed, taskName, assignedTo, assignedRole,
        (msg) => setProgress(msg)
      );
      if (steps.length === 0) throw new Error('No workflow steps found in this file.');
      setExtractedSteps(steps);
      setState('preview');
    } catch (err: any) {
      setError(err.message || 'Failed to extract workflow from file.');
      setState('error');
    }
  }, [taskName, assignedTo, assignedRole]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  // Group steps by phase for preview
  const stepsByPhase = extractedSteps.reduce<Record<string, NenoStep[]>>((acc, s) => {
    (acc[s.phase] = acc[s.phase] || []).push(s);
    return acc;
  }, {});

  const overlay: React.CSSProperties = {
    position: 'fixed', inset: 0,
    background: 'rgba(30,10,60,0.65)',
    backdropFilter: 'blur(8px)',
    zIndex: 2000,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
  };

  const card: React.CSSProperties = {
    width: '100%', maxWidth: 760,
    maxHeight: '90vh', overflowY: 'auto',
    background: 'rgba(255,255,255,0.98)',
    borderRadius: 28,
    boxShadow: '0 40px 100px rgba(142,84,233,0.25)',
    display: 'flex', flexDirection: 'column',
    padding: 32,
    gap: 20,
  };

  return (
    <div style={overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={card}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--color-primary-dark)' }}>
              📁 Upload Custom Workflow
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              For: <strong>{taskName}</strong> · AI will extract steps from your file
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 4 }}>
            <X size={22} />
          </button>
        </div>

        {/* ── IDLE: Drop Zone ── */}
        {(state === 'idle' || state === 'error') && (
          <div>
            <div
              onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragOver ? 'var(--color-primary)' : 'rgba(142,84,233,0.3)'}`,
                borderRadius: 20,
                padding: '48px 24px',
                textAlign: 'center',
                cursor: 'pointer',
                background: isDragOver ? 'rgba(142,84,233,0.06)' : 'rgba(142,84,233,0.02)',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>
                {isDragOver ? '📂' : '📁'}
              </div>
              <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary-dark)', margin: '0 0 6px' }}>
                {isDragOver ? 'Drop your file here' : 'Drag & drop your workflow file'}
              </p>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: '0 0 16px' }}>
                or click to browse
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {SUPPORTED_EXTENSIONS.map(ext => (
                  <span key={ext} style={{
                    background: 'rgba(142,84,233,0.1)', color: 'var(--color-primary)',
                    padding: '3px 10px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 600,
                  }}>
                    {FILE_TYPE_ICONS[ext.slice(1)] || '📄'} {ext.toUpperCase()}
                  </span>
                ))}
              </div>
              <input ref={fileInputRef} type="file" style={{ display: 'none' }}
                accept={SUPPORTED_EXTENSIONS.join(',')} onChange={handleFileSelect} />
            </div>

            {state === 'error' && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, marginTop: 12,
                background: '#EF476F14', border: '1px solid #EF476F44',
                borderRadius: 12, padding: '12px 16px',
              }}>
                <AlertCircle size={18} color="#EF476F" />
                <span style={{ color: '#EF476F', fontSize: '0.9rem', fontWeight: 500 }}>{error}</span>
              </div>
            )}

            <div style={{
              marginTop: 16, padding: '12px 16px', background: 'rgba(142,84,233,0.04)',
              borderRadius: 12, border: '1px solid rgba(142,84,233,0.12)',
              fontSize: '0.82rem', color: 'var(--color-text-muted)', lineHeight: 1.6,
            }}>
              <strong style={{ color: 'var(--color-primary-dark)' }}>💡 Tips for best results:</strong>
              <br />• Excel: Use columns like "Step Name", "Department", "Phase", "Priority"
              <br />• CSV: Include headers in first row
              <br />• PDF/Word: Numbered or bulleted step lists work best
              <br />• JSON: Array of objects with step data
            </div>
          </div>
        )}

        {/* ── READING / EXTRACTING: Progress ── */}
        {(state === 'reading' || state === 'extracting') && (
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>
              {FILE_TYPE_ICONS[fileName.split('.').pop()?.toLowerCase() || ''] || '📄'}
            </div>
            <p style={{ fontWeight: 600, color: 'var(--color-primary-dark)', marginBottom: 8 }}>{fileName}</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 16 }}>
              <Loader2 size={20} color="var(--color-primary)" style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{progress}</span>
            </div>
            <div style={{ height: 6, background: '#f0ebfa', borderRadius: 3, overflow: 'hidden', maxWidth: 300, margin: '0 auto' }}>
              <div style={{
                height: '100%', borderRadius: 3,
                background: 'linear-gradient(90deg,var(--color-primary-light),var(--color-primary))',
                width: state === 'reading' ? '40%' : '80%',
                transition: 'width 0.6s ease',
              }} />
            </div>
          </div>
        )}

        {/* ── PREVIEW ── */}
        {state === 'preview' && extractedSteps.length > 0 && (
          <div>
            {/* Summary bar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
              background: 'rgba(29,158,117,0.08)', border: '1px solid rgba(29,158,117,0.2)',
              borderRadius: 14, padding: '12px 18px', marginBottom: 16,
            }}>
              <CheckCircle size={20} color="#1D9E75" />
              <span style={{ fontWeight: 700, color: '#1D9E75' }}>
                ✅ Extracted {extractedSteps.length} workflow steps from "{fileName}"
              </span>
              <button
                onClick={() => { setState('idle'); setExtractedSteps([]); }}
                style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <Upload size={13} /> Try another file
              </button>
            </div>

            {/* Phase-grouped preview */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto', paddingRight: 4 }}>
              {Object.entries(stepsByPhase).map(([phase, phaseSteps]) => (
                <div key={phase} style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(142,84,233,0.1)' }}>
                  <div
                    onClick={() => setExpandedPhase(expandedPhase === phase ? null : phase)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                      background: 'rgba(142,84,233,0.06)', cursor: 'pointer',
                    }}
                  >
                    {expandedPhase === phase ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    {/* @ts-ignore */}
                    <span>{PHASE_ICONS[phase as any] || '⚙️'}</span>
                    <span style={{ fontWeight: 700, color: 'var(--color-primary-dark)', flex: 1 }}>{phase}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{phaseSteps.length} steps</span>
                  </div>
                    {expandedPhase === phase && phaseSteps.map((step, i) => (
                      <div key={step.id} style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px',
                        background: i % 2 === 0 ? 'white' : '#fdf9ff',
                        borderTop: '1px solid rgba(142,84,233,0.05)',
                      }}>
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', minWidth: 20 }}>{step.order + 1}.</span>
                        <span style={{ flex: 1, fontSize: '0.88rem', fontWeight: 500, color: 'var(--color-text-main)' }}>{step.name}</span>
                        {step.assignedTo && (
                          <span style={{ fontSize: '0.72rem', background: 'rgba(142,84,233,0.1)', color: 'var(--color-primary)', padding: '1px 7px', borderRadius: 8 }}>
                            {step.assignedTo}
                          </span>
                        )}
                        <span style={{ 
                          fontSize: '0.72rem', padding: '1px 7px', borderRadius: 8, 
                          // @ts-ignore
                          background: `${STEP_STATUS_COLORS[step.status]}22`, 
                          // @ts-ignore
                          color: STEP_STATUS_COLORS[step.status] 
                        }}>
                          {step.status}
                        </span>
                        <span style={{ 
                          fontSize: '0.72rem', padding: '1px 7px', borderRadius: 8, 
                          // @ts-ignore
                          background: `${STEP_PRIORITY_COLORS[step.priority]}22`, 
                          // @ts-ignore
                          color: STEP_PRIORITY_COLORS[step.priority] 
                        }}>
                          {step.priority}
                        </span>
                        {step.approvalRequired && (
                          <span style={{ fontSize: '0.7rem', background: '#EF9F2722', color: '#EF9F27', padding: '1px 6px', borderRadius: 8 }}>⏳</span>
                        )}
                      </div>
                    ))}
                </div>
              ))}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
              <button
                onClick={() => { onReplace(extractedSteps); onClose(); }}
                style={{
                  flex: 1, padding: '14px 20px', borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg,#EF476F,#c0392b)', color: 'white',
                  fontWeight: 700, fontSize: '0.95rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  boxShadow: '0 4px 16px rgba(239,71,111,0.3)',
                }}
              >
                <Replace size={17} /> Replace Existing Workflow
              </button>
              <button
                onClick={() => { onMerge(extractedSteps); onClose(); }}
                style={{
                  flex: 1, padding: '14px 20px', borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg,var(--color-primary-light),var(--color-primary))',
                  color: 'white', fontWeight: 700, fontSize: '0.95rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  boxShadow: '0 4px 16px rgba(142,84,233,0.3)',
                }}
              >
                <Plus size={17} /> Merge with Existing Workflow
              </button>
              <button
                onClick={onClose}
                style={{
                  padding: '14px 20px', borderRadius: 14, border: '2px solid rgba(142,84,233,0.2)',
                  cursor: 'pointer', background: 'transparent', color: 'var(--color-text-muted)',
                  fontWeight: 600, fontSize: '0.9rem',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkflowUploader;
