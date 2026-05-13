import React, { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTasks } from '../context/TaskContext';
import { 
  CheckCircle, Clock, AlertTriangle, Activity, 
  ChevronRight, Layers, User, Calendar, 
  MessageSquare, FileUp, ShieldCheck
} from 'lucide-react';
import { STEP_PRIORITY_COLORS, type NenoStep } from '../types';

const MemberShareView: React.FC = () => {
  const { memberId } = useParams<{ memberId: string }>();
  const { tasks } = useTasks();

  // Filter tasks assigned to this member (case insensitive)
  const memberTasks = useMemo(() => {
    if (!memberId) return [];
    const name = decodeURIComponent(memberId).toLowerCase();
    return tasks.filter(t => 
      (t.assignedTo || '').toLowerCase() === name || 
      (t.teamMembers || []).some(m => m.toLowerCase() === name)
    );
  }, [tasks, memberId]);

  const cardStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.7)',
    borderRadius: 20,
    padding: '24px',
    boxShadow: '0 4px 20px rgba(142,84,233,0.1)',
    border: '1px solid rgba(255,255,255,0.6)',
    backdropFilter: 'blur(12px)',
    marginBottom: '20px'
  };

  if (!memberId) return <div style={{ padding: 40, textAlign: 'center' }}>Invalid Sharing Link</div>;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 20px' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ 
          width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-primary))',
          margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white',
          boxShadow: '0 8px 24px rgba(142,84,233,0.3)'
        }}>
          <User size={40} />
        </div>
        <h1 style={{ fontSize: '2rem', color: 'var(--color-primary-dark)', margin: 0 }}>Team Workspace</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1.1rem' }}>Welcome back, <strong style={{ color: 'var(--color-primary)' }}>{decodeURIComponent(memberId)}</strong></p>
      </div>

      {memberTasks.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: 'center', padding: '60px 20px' }}>
          <Layers size={48} color="#ccc" style={{ marginBottom: 16 }} />
          <h2 style={{ color: 'var(--color-text-muted)' }}>No tasks assigned yet</h2>
          <p>You will see your active workflows here as soon as they are assigned to you.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: '1.2rem', color: 'var(--color-primary-dark)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={20} /> Your Active Workflows ({memberTasks.length})
          </h2>
          
          {memberTasks.map(task => {
            const steps = task.nenoSteps || [];
            const doneCount = steps.filter((s: NenoStep) => s.status === 'Done').length;
            const pendingApprovals = steps.filter((s: NenoStep) => s.approvalRequired && s.approvalStatus === 'Pending').length;
            const progress = steps.length ? Math.round((doneCount / steps.length) * 100) : task.revolutionScore;

            return (
              <div key={task.id} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--color-text-main)' }}>{task.name}</span>
                      <span style={{ fontSize: '0.75rem', background: 'rgba(142,84,233,0.1)', color: 'var(--color-primary)', padding: '2px 10px', borderRadius: 10, fontWeight: 700 }}>{task.taskNumber}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.85rem', color: 'var(--color-text-muted)', alignItems: 'center' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <ShieldCheck size={14} /> {task.category}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={14} /> {task.stage}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.8rem', fontWeight: 900, color: progress >= 70 ? '#1D9E75' : progress >= 40 ? '#EF9F27' : 'var(--color-primary)' }}>
                      {progress}%
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>PROGRESS</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ height: 8, background: '#f0ebfa', borderRadius: 4, overflow: 'hidden', marginBottom: 24 }}>
                  <div style={{ 
                    height: '100%', width: `${progress}%`, 
                    background: 'linear-gradient(90deg, var(--color-primary-light), var(--color-primary))',
                    borderRadius: 4, transition: 'width 0.5s ease'
                  }} />
                </div>

                {/* Key Metrics Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
                  <div style={{ background: '#f8f9fa', padding: '12px', borderRadius: 12, textAlign: 'center' }}>
                    <CheckCircle size={18} color="#1D9E75" style={{ marginBottom: 4 }} />
                    <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{doneCount}/{steps.length}</div>
                    <div style={{ fontSize: '0.65rem', color: '#888' }}>SOPs COMPLETE</div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: '12px', borderRadius: 12, textAlign: 'center' }}>
                    <Clock size={18} color="#EF9F27" style={{ marginBottom: 4 }} />
                    <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{pendingApprovals}</div>
                    <div style={{ fontSize: '0.65rem', color: '#888' }}>PENDING APPROVAL</div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: '12px', borderRadius: 12, textAlign: 'center' }}>
                    <Calendar size={18} color="var(--color-primary)" style={{ marginBottom: 4 }} />
                    <div style={{ fontSize: '0.85rem', fontWeight: 800 }}>{task.deadline || 'No Date'}</div>
                    <div style={{ fontSize: '0.65rem', color: '#888' }}>DEADLINE</div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: '12px', borderRadius: 12, textAlign: 'center' }}>
                    <AlertTriangle size={18} color={STEP_PRIORITY_COLORS[task.taskPriority as keyof typeof STEP_PRIORITY_COLORS] || '#aaa'} style={{ marginBottom: 4 }} />
                    <div style={{ fontSize: '0.85rem', fontWeight: 800 }}>{task.taskPriority || 'Medium'}</div>
                    <div style={{ fontSize: '0.65rem', color: '#888' }}>PRIORITY</div>
                  </div>
                </div>

                {/* Subtasks / SOPs Section */}
                <div style={{ borderTop: '1px solid #eee', paddingTop: 20 }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--color-primary-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ChevronRight size={16} /> Neno Subtasks & Action Items
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {steps.map(step => (
                      <div key={step.id} style={{ 
                        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', 
                        background: step.status === 'Done' ? 'rgba(29,158,117,0.05)' : 'white',
                        borderRadius: 12, border: '1px solid rgba(0,0,0,0.03)'
                      }}>
                        <div style={{ 
                          width: 20, height: 20, borderRadius: '50%', border: `2px solid ${step.status === 'Done' ? '#1D9E75' : '#ddd'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          background: step.status === 'Done' ? '#1D9E75' : 'transparent'
                        }}>
                          {step.status === 'Done' && <CheckCircle size={14} color="white" />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: step.status === 'Done' ? '#1D9E75' : 'var(--color-text-main)' }}>{step.name}</div>
                          {step.description && <div style={{ fontSize: '0.75rem', color: '#888' }}>{step.description}</div>}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#999', fontWeight: 600 }}>{step.status}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactions Row */}
                <div style={{ display: 'flex', gap: 16, marginTop: 20, justifyContent: 'flex-end' }}>
                   <button style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', color: 'var(--color-primary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                     <MessageSquare size={14} /> 0 Comments
                   </button>
                   <button style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', color: 'var(--color-primary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                     <FileUp size={14} /> Upload Files
                   </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Branding */}
      <div style={{ textAlign: 'center', marginTop: 40, opacity: 0.5 }}>
        <p style={{ fontSize: '0.8rem' }}>Powered by <strong>NenoRevolution Tracking</strong></p>
      </div>
    </div>
  );
};

export default MemberShareView;
