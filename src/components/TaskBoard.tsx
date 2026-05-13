import React, { useState, useMemo } from 'react';
import { useTasks } from '../context/TaskContext';
import TaskCard from './TaskCard';
import { type Stage } from '../types';
import { Filter, Sparkles, Loader2 } from 'lucide-react';
import TaskDetailModal from './TaskDetailModal';
import SmartTaskWizard from './SmartTaskWizard';

// ─────────────────────────────────────────────
// Main TaskBoard
// ─────────────────────────────────────────────
const TaskBoard: React.FC = () => {
  const { tasks, isGeneratingAI } = useTasks();
  const [showWizard, setShowWizard] = useState(false);
  const [filterStage, setFilterStage] = useState<Stage | 'All'>('All');
  const [sortBy, setSortBy] = useState<'Score' | 'Newest'>('Newest');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask = tasks.find(t => t.id === selectedTaskId) || null;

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
            🤖 AI is analyzing your task and generating accurate Neno Steps for Ecotrophy...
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
            <Filter size={16} color="var(--color-text-muted)" />
            <select className="neo-input" style={{ width: 'auto', padding: '8px 16px' }} value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
              <option value="Newest">Newest First</option>
              <option value="Score">Highest Score</option>
            </select>
          </div>
          <button className="neo-button primary" onClick={() => setShowWizard(true)}>
            ✨ New Task
          </button>
        </div>
      </div>

      {/* Wizard modal */}
      {showWizard && <SmartTaskWizard onClose={() => setShowWizard(false)} />}

      {/* Task grid */}
      {displayedTasks.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 48, color: 'var(--color-text-muted)' }}>
          <Sparkles size={32} color="var(--color-primary)" style={{ marginBottom: 16, opacity: 0.5 }} />
          <p>{tasks.length === 0
            ? 'No tasks yet. Click ✨ New Task — AI will guide you through a structured workflow creation process!'
            : 'No tasks match the current filters.'
          }</p>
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
