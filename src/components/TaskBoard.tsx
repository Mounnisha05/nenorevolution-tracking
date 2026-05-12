import React, { useState, useMemo, useCallback } from 'react';
import { useTasks } from '../context/TaskContext';
import TaskCard from './TaskCard';
import { type Stage } from '../types';
import { Filter, SortDesc, Mic, MicOff, Sparkles, Loader2 } from 'lucide-react';
import TaskDetailModal from './TaskDetailModal';
import { correctVoiceTranscriptWithAI } from '../services/aiService';

// ─────────────────────────────────────────────
// Per-field voice hook
// Each field gets its own isolated SpeechRecognition instance
// so only the field you tap starts listening.
// ─────────────────────────────────────────────
function useFieldVoice(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const start = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition is not supported in this browser.'); return; }

    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => setIsListening(true);
    rec.onerror = () => setIsListening(false);

    rec.onresult = async (event: any) => {
      const raw = event.results[0][0].transcript.trim();
      setIsListening(false);
      setIsProcessing(true);
      // Deliver raw immediately so field shows something
      onResult(raw);
      setIsProcessing(false);
    };

    rec.onend = () => setIsListening(false);
    rec.start();
  }, [onResult]);

  return { isListening, isProcessing, start };
}

// ─────────────────────────────────────────────
// Small inline mic button for each field
// ─────────────────────────────────────────────
interface FieldMicProps {
  isListening: boolean;
  isProcessing: boolean;
  onStart: () => void;
  title?: string;
}
const FieldMic: React.FC<FieldMicProps> = ({ isListening, isProcessing, onStart, title }) => (
  <button
    type="button"
    title={title || 'Click to speak'}
    onClick={onStart}
    disabled={isProcessing}
    style={{
      flexShrink: 0,
      width: 36, height: 36,
      borderRadius: '50%',
      border: 'none',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      cursor: isProcessing ? 'not-allowed' : 'pointer',
      background: isListening
        ? 'linear-gradient(135deg,#ef476f,#c0392b)'
        : 'linear-gradient(135deg,var(--color-primary-light),var(--color-primary))',
      color: 'white',
      boxShadow: isListening
        ? '0 0 0 4px rgba(239,71,111,0.25), 0 4px 12px rgba(239,71,111,0.4)'
        : '0 4px 12px rgba(142,84,233,0.35)',
      transition: 'all 0.2s',
      animation: isListening ? 'micPulse 1.2s infinite' : 'none',
    }}
  >
    {isProcessing
      ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
      : isListening
        ? <Mic size={15} />
        : <MicOff size={15} />
    }
  </button>
);

// ─────────────────────────────────────────────
// Wrapper: input + its own mic button side by side
// ─────────────────────────────────────────────
interface VoiceInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string;
  onChange: (val: string) => void;
  voiceHintLabel?: string;
}
const VoiceInput: React.FC<VoiceInputProps> = ({ value, onChange, voiceHintLabel, style, ...rest }) => {
  const { isListening, isProcessing, start } = useFieldVoice((text) => onChange(text));

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: (style as any)?.minWidth ?? 0 }}>
      <input
        {...rest}
        className="neo-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          flex: 1,
          paddingRight: 44,
          borderColor: isListening ? '#ef476f' : undefined,
          boxShadow: isListening
            ? 'inset 0 0 0 2px #ef476f40, 0 0 0 3px #ef476f20'
            : undefined,
          ...(style as any),
        }}
      />
      <div style={{ position: 'absolute', right: 8 }}>
        <FieldMic
          isListening={isListening}
          isProcessing={isProcessing}
          onStart={start}
          title={`Voice input${voiceHintLabel ? ` for ${voiceHintLabel}` : ''}`}
        />
      </div>
    </div>
  );
};


// ─────────────────────────────────────────────
// Main TaskBoard
// ─────────────────────────────────────────────
const TaskBoard: React.FC = () => {
  const { tasks, addTask, isGeneratingAI } = useTasks();
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskNumber, setNewTaskNumber] = useState('');
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  const [newAssignee, setNewAssignee] = useState('');
  const [newRole, setNewRole] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [aiStatus, setAiStatus] = useState('');

  const [filterStage, setFilterStage] = useState<Stage | 'All'>('All');
  const [sortBy, setSortBy] = useState<'Score' | 'Newest'>('Newest');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask = tasks.find(t => t.id === selectedTaskId) || null;

  // ── "Full sentence" global voice ──
  const [globalListening, setGlobalListening] = useState(false);
  const [globalProcessing, setGlobalProcessing] = useState(false);

  const startGlobalVoice = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition not supported.'); return; }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onstart = () => setGlobalListening(true);
    rec.onerror = () => setGlobalListening(false);
    rec.onresult = async (event: any) => {
      const raw = event.results[0][0].transcript.trim();
      setGlobalListening(false);
      setGlobalProcessing(true);
      setAiStatus('🤖 AI is understanding your voice...');
      try {
        const result = await correctVoiceTranscriptWithAI(raw);
        if (result.taskNumber) setNewTaskNumber(result.taskNumber);
        if (result.taskName)   setNewTaskName(result.taskName);
        if (result.category)   setNewTaskCategory(result.category);
        if (result.assignedTo) setNewAssignee(result.assignedTo);
        if (result.assignedRole) setNewRole(result.assignedRole);
        setAiStatus(`✅ Filled from: "${result.correctedText}"`);
      } catch {
        setAiStatus('Voice understood (AI offline)');
      } finally {
        setGlobalProcessing(false);
        setTimeout(() => setAiStatus(''), 5000);
      }
    };
    rec.onend = () => setGlobalListening(false);
    rec.start();
  }, []);

  const resetFields = () => {
    setNewTaskNumber('');
    setNewTaskName('');
    setNewTaskCategory('');
    setNewAssignee('');
    setNewRole('');
    setIsAdding(false);
    setAiStatus('');
  };

  const handleAddTask = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTaskName.trim()) return;
    setIsSaving(true);
    await addTask(
      newTaskNumber.trim() || `#${Math.floor(Math.random() * 9000) + 1000}`,
      newTaskName.trim(),
      newTaskCategory.trim() || 'General',
      newAssignee.trim() || 'Unassigned',
      newRole.trim() || ''
    );
    resetFields();
    setIsSaving(false);
  };

  const displayedTasks = useMemo(() => {
    let filtered = tasks;
    if (filterStage !== 'All') filtered = filtered.filter(t => t.stage === filterStage);
    return filtered.sort((a, b) =>
      sortBy === 'Score'
        ? b.revolutionScore - a.revolutionScore
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [tasks, filterStage, sortBy]);

  return (
    <div style={{ marginTop: 32 }}>

      {/* AI generation banner */}
      {isGeneratingAI && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          background: 'linear-gradient(135deg,rgba(142,84,233,.12),rgba(200,162,200,.12))',
          border: '1px solid rgba(142,84,233,.3)',
          borderRadius: 12, padding: '12px 20px', marginBottom: 16,
        }}>
          <Loader2 size={20} color="var(--color-primary)" style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
            🤖 AI is analyzing your task and generating accurate Neno Tasks...
          </span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--color-primary-dark)', display: 'flex', alignItems: 'center', gap: 8 }}>
          Tasks Board <Sparkles size={18} color="var(--color-primary)" />
        </h2>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Filter size={16} color="var(--color-text-muted)" />
            <select className="neo-input" style={{ width: 'auto', padding: '8px 16px' }} value={filterStage} onChange={e => setFilterStage(e.target.value as any)}>
              <option value="All">All Stages</option>
              <option value="Not Started">Not Started</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Done">Done</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <SortDesc size={16} color="var(--color-text-muted)" />
            <select className="neo-input" style={{ width: 'auto', padding: '8px 16px' }} value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
              <option value="Newest">Newest First</option>
              <option value="Score">Highest Score</option>
            </select>
          </div>
          <button className="neo-button primary" onClick={() => setIsAdding(!isAdding)}>
            {isAdding ? 'Cancel' : '+ New Task'}
          </button>
        </div>
      </div>

      {/* ── Task Creation Form ── */}
      {isAdding && (
        <form onSubmit={handleAddTask} className="glass-card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Global "full sentence" voice fill ── */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14,
            background: 'rgba(142,84,233,0.06)', border: '1px solid rgba(142,84,233,0.18)',
            borderRadius: 14, padding: '14px 18px',
          }}>
            <button
              type="button"
              onClick={startGlobalVoice}
              disabled={globalListening || globalProcessing}
              style={{
                flexShrink: 0, width: 48, height: 48, borderRadius: '50%', border: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                background: globalListening
                  ? 'linear-gradient(135deg,#ef476f,#c0392b)'
                  : 'linear-gradient(135deg,var(--color-primary-light),var(--color-primary))',
                color: 'white',
                boxShadow: globalListening
                  ? '0 0 0 6px rgba(239,71,111,0.2), 0 6px 16px rgba(239,71,111,0.45)'
                  : '0 6px 16px rgba(142,84,233,0.4)',
                animation: globalListening ? 'micPulse 1.2s infinite' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {globalProcessing
                ? <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                : globalListening
                  ? <Mic size={20} />
                  : <MicOff size={20} />
              }
            </button>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600, color: 'var(--color-primary-dark)', marginBottom: 2, fontSize: '0.95rem' }}>
                🎙 Speak all details at once
              </p>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
                Example: <em>"Task number 1024, SEO Audit for ABC Client, category SEO, assigned to Mounnisha, role SEO Specialist"</em>
              </p>
            </div>
          </div>

          {/* AI status */}
          {aiStatus && (
            <div style={{
              fontSize: '0.85rem', padding: '8px 14px', borderRadius: 10,
              background: aiStatus.startsWith('✅') ? 'rgba(29,158,117,0.1)' : 'rgba(142,84,233,0.08)',
              color: aiStatus.startsWith('✅') ? '#1D9E75' : 'var(--color-primary)',
              border: `1px solid ${aiStatus.startsWith('✅') ? 'rgba(29,158,117,0.25)' : 'rgba(142,84,233,0.2)'}`,
              fontStyle: 'italic',
            }}>
              {aiStatus}
            </div>
          )}

          {/* ── Row 1: Task Number + Task Name ── */}
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
              Task Details
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <VoiceInput
                value={newTaskNumber}
                onChange={setNewTaskNumber}
                placeholder="Task Number  (e.g. #1001)"
                voiceHintLabel="Task Number"
                style={{ flex: '0 0 180px' } as any}
              />
              <VoiceInput
                value={newTaskName}
                onChange={setNewTaskName}
                placeholder="Task Name"
                voiceHintLabel="Task Name"
                autoFocus
                style={{ flex: 2, minWidth: 220 } as any}
              />
              <VoiceInput
                value={newTaskCategory}
                onChange={setNewTaskCategory}
                placeholder="Category  (e.g. SEO, Design)"
                voiceHintLabel="Category"
                style={{ flex: 1, minWidth: 160 } as any}
              />
            </div>
          </div>

          {/* ── Row 2: Assignee + Role ── */}
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
              Team Assignment
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <VoiceInput
                value={newAssignee}
                onChange={setNewAssignee}
                placeholder="Assignee Name"
                voiceHintLabel="Assignee Name"
                style={{ flex: 1, minWidth: 160 } as any}
              />
              <VoiceInput
                value={newRole}
                onChange={setNewRole}
                placeholder="Role  (e.g. Web Developer)"
                voiceHintLabel="Role"
                style={{ flex: 1, minWidth: 180 } as any}
              />
              <button
                type="submit"
                className="neo-button primary"
                disabled={isSaving || !newTaskName.trim()}
                style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'flex-end' }}
              >
                {isSaving
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving...</>
                  : <><Sparkles size={14} /> Save &amp; Generate</>
                }
              </button>
            </div>
          </div>

          {/* Legend */}
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Mic size={13} /> Each field has its own mic button — click the mic inside any field to speak just that value.
          </p>
        </form>
      )}

      {/* Task grid */}
      {displayedTasks.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 48, color: 'var(--color-text-muted)' }}>
          <Sparkles size={32} color="var(--color-primary)" style={{ marginBottom: 16, opacity: 0.5 }} />
          <p>{tasks.length === 0 ? 'No tasks yet. Create your first task — AI will intelligently generate the full workflow!' : 'No tasks match the current filters.'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
          {displayedTasks.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => setSelectedTaskId(task.id)} />
          ))}
        </div>
      )}

      {selectedTask && (
        <TaskDetailModal task={selectedTask} onClose={() => setSelectedTaskId(null)} />
      )}
    </div>
  );
};

export default TaskBoard;
