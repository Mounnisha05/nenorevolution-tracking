import React, { useMemo, useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import {
  STAGE_COLORS, STEP_STATUS_COLORS, STEP_PRIORITY_COLORS,
  type Stage, type NenoStep, NEOMORPHIC_COLORS,
} from '../types';
import { format } from 'date-fns';
import { User, CheckCircle, Clock, AlertTriangle, TrendingUp, ChevronDown, ChevronRight, Activity } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend);

// ── Helpers ──────────────────────────────────────────────────
function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getProductivityScore(tasks: any[]): number {
  if (!tasks.length) return 0;
  const total = tasks.reduce((sum, t) => {
    const steps = t.nenoSteps || [];
    const done = steps.filter((s: NenoStep) => s.status === 'Done').length;
    const pct = steps.length ? (done / steps.length) * 100 : t.revolutionScore;
    return sum + pct;
  }, 0);
  return Math.round(total / tasks.length);
}

function getCurrentStepName(task: any): string {
  const steps = [...(task.nenoSteps || [])].sort((a: NenoStep, b: NenoStep) => a.order - b.order);
  const active = steps.find((s: NenoStep) => s.status === 'In Progress');
  if (active) return active.name;
  const next = steps.find((s: NenoStep) => s.status !== 'Done');
  if (next) return next.name;
  return 'All steps complete';
}

function getTaskProgress(task: any): number {
  const steps = task.nenoSteps || [];
  if (!steps.length) return task.revolutionScore;
  const done = steps.filter((s: NenoStep) => s.status === 'Done').length;
  return Math.round((done / steps.length) * 100);
}

// ── Priority color ────────────────────────────────────────────
const PRIORITY_BG: Record<string, string> = {
  Critical: '#EF476F22', High: '#EF9F2722', Medium: '#378ADD22', Low: '#B4B2A922',
};

// ── Main Dashboard ────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { tasks } = useTasks();
  const [expandedMember, setExpandedMember] = useState<string | null>(null);

  // ── Summary stats ─────────────────────────────────────────
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.stage === 'Done').length;
  const inProgressTasks = tasks.filter(t => t.stage === 'In Progress').length;
  const pendingApprovals = tasks.reduce((sum, t) =>
    sum + (t.nenoSteps || []).filter((s: NenoStep) => s.approvalRequired && s.approvalStatus === 'Pending').length, 0);
  const blockedSteps = tasks.reduce((sum, t) =>
    sum + (t.nenoSteps || []).filter((s: NenoStep) => s.status === 'Blocked').length, 0);
  const completedSteps = tasks.reduce((sum, t) =>
    sum + (t.nenoSteps || []).filter((s: NenoStep) => s.status === 'Done').length, 0);
  const totalSteps = tasks.reduce((sum, t) => sum + (t.nenoSteps || []).length, 0);

  // ── Group tasks by team member ────────────────────────────
  const memberMap = useMemo(() => {
    const map: Record<string, { name: string; role: string; tasks: typeof tasks }> = {};
    tasks.forEach(t => {
      const key = (t.assignedTo || 'Unassigned').trim();
      if (!map[key]) map[key] = { name: key, role: t.assignedRole || '', tasks: [] };
      map[key].tasks.push(t);
    });
    return map;
  }, [tasks]);

  const members = Object.values(memberMap).sort((a, b) => b.tasks.length - a.tasks.length);

  // ── Stage distribution chart ──────────────────────────────
  const stageCounts = tasks.reduce((acc, t) => {
    acc[t.stage] = (acc[t.stage] || 0) + 1; return acc;
  }, {} as Record<Stage, number>);

  const doughnutData = {
    labels: Object.keys(STAGE_COLORS),
    datasets: [{
      data: Object.keys(STAGE_COLORS).map(s => stageCounts[s as Stage] || 0),
      backgroundColor: Object.values(STAGE_COLORS),
      borderWidth: 0,
    }],
  };

  const cardStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.7)',
    borderRadius: 20,
    padding: '20px 24px',
    boxShadow: '0 4px 20px rgba(142,84,233,0.1)',
    border: '1px solid rgba(255,255,255,0.6)',
    backdropFilter: 'blur(12px)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* ── Top Stat Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
        {[
          { label: 'Total Tasks',       value: totalTasks,        color: 'var(--color-primary)',     icon: '📋' },
          { label: 'In Progress',        value: inProgressTasks,   color: STAGE_COLORS['In Progress'], icon: '▶️' },
          { label: 'Completed',          value: doneTasks,         color: STAGE_COLORS['Done'],        icon: '✅' },
          { label: 'Pending Approvals',  value: pendingApprovals,  color: '#EF9F27',                   icon: '⏳' },
          { label: 'Blocked Steps',      value: blockedSteps,      color: '#EF476F',                   icon: '⛔' },
          { label: 'Steps Completed',    value: `${completedSteps}/${totalSteps}`, color: '#1D9E75',  icon: '🎯' },
        ].map(stat => (
          <div key={stat.label} style={{ ...cardStyle, textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>{stat.icon}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: stat.color, lineHeight: 1 }}>{stat.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 4, fontWeight: 500 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>

        {/* ── Team Member Cards ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--color-primary-dark)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} /> Team Workload
          </h3>

          {members.length === 0 ? (
            <div style={{ ...cardStyle, textAlign: 'center', color: 'var(--color-text-muted)', padding: 40 }}>
              No tasks assigned yet. Create tasks with team members to see the dashboard.
            </div>
          ) : members.map(member => {
            const isExpanded = expandedMember === member.name;
            const productivity = getProductivityScore(member.tasks);
            const memberPendingApprovals = member.tasks.reduce((sum, t) =>
              sum + (t.nenoSteps || []).filter((s: NenoStep) => s.approvalRequired && s.approvalStatus === 'Pending').length, 0);
            const memberDone = member.tasks.filter(t => t.stage === 'Done').length;
            const memberBlocked = member.tasks.reduce((sum, t) =>
              sum + (t.nenoSteps || []).filter((s: NenoStep) => s.status === 'Blocked').length, 0);

            return (
              <div key={member.name} style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                {/* Member header */}
                <div
                  onClick={() => setExpandedMember(isExpanded ? null : member.name)}
                  style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px', cursor: 'pointer', background: isExpanded ? 'rgba(142,84,233,0.04)' : 'transparent' }}
                >
                  {/* Avatar */}
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                    background: `linear-gradient(135deg, var(--color-primary-light), var(--color-primary))`,
                    color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '1rem', boxShadow: '0 4px 12px rgba(142,84,233,0.3)',
                  }}>
                    {getInitials(member.name)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--color-primary-dark)' }}>{member.name}</span>
                      {member.role && <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', background: 'rgba(142,84,233,0.08)', padding: '1px 8px', borderRadius: 10 }}>{member.role}</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: 'var(--color-text-muted)', flexWrap: 'wrap' }}>
                      <span>📋 {member.tasks.length} tasks</span>
                      <span style={{ color: '#1D9E75' }}>✓ {memberDone} done</span>
                      {memberPendingApprovals > 0 && <span style={{ color: '#EF9F27' }}>⏳ {memberPendingApprovals} approval{memberPendingApprovals > 1 ? 's' : ''}</span>}
                      {memberBlocked > 0 && <span style={{ color: '#EF476F' }}>⛔ {memberBlocked} blocked</span>}
                    </div>
                  </div>

                  {/* Productivity score */}
                  <div style={{ textAlign: 'center', flexShrink: 0 }}>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: productivity >= 70 ? '#1D9E75' : productivity >= 40 ? '#EF9F27' : '#EF476F' }}>
                      {productivity}%
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>Productivity</div>
                  </div>

                  {isExpanded ? <ChevronDown size={18} color="var(--color-text-muted)" /> : <ChevronRight size={18} color="var(--color-text-muted)" />}
                </div>

                {/* Expanded: individual task rows */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid rgba(142,84,233,0.08)' }}>
                    {member.tasks.map((task, idx) => {
                      const progress = getTaskProgress(task);
                      const currentStep = getCurrentStepName(task);
                      const steps = task.nenoSteps || [];
                      const doneCount = steps.filter((s: NenoStep) => s.status === 'Done').length;
                      const remainingCount = steps.length - doneCount;
                      const taskPendingApprovals = steps.filter((s: NenoStep) => s.approvalRequired && s.approvalStatus === 'Pending').length;
                      const hasBlocked = steps.some((s: NenoStep) => s.status === 'Blocked');
                      const highPrioritySteps = steps.filter((s: NenoStep) => s.priority === 'Critical').length;

                      return (
                        <div key={task.id} style={{
                          padding: '14px 20px',
                          borderBottom: idx < member.tasks.length - 1 ? '1px solid rgba(142,84,233,0.06)' : 'none',
                          background: hasBlocked ? 'rgba(239,71,111,0.02)' : 'white',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text-main)' }}>{task.name}</span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--color-primary)', background: 'rgba(142,84,233,0.08)', padding: '1px 7px', borderRadius: 8 }}>{task.taskNumber}</span>
                                <span style={{ fontSize: '0.7rem', background: STAGE_COLORS[task.stage] + '22', color: STAGE_COLORS[task.stage], padding: '1px 7px', borderRadius: 8, fontWeight: 600 }}>{task.stage}</span>
                                {task.nenoSteps?.find((s: NenoStep) => s.priority === 'Critical') && (
                                  <span style={{ fontSize: '0.7rem', background: '#EF476F22', color: '#EF476F', padding: '1px 7px', borderRadius: 8, fontWeight: 600 }}>🔥 Critical</span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <Activity size={12} /> Current: <strong style={{ color: 'var(--color-primary-dark)', marginLeft: 2 }}>{currentStep}</strong>
                              </div>
                            </div>
                            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: progress >= 70 ? '#1D9E75' : progress >= 40 ? '#EF9F27' : 'var(--color-primary)', flexShrink: 0, marginLeft: 12 }}>
                              {progress}%
                            </div>
                          </div>

                          {/* Progress bar */}
                          <div style={{ height: 6, background: '#f0ebfa', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                            <div style={{
                              height: '100%', borderRadius: 3, transition: 'width .3s',
                              width: `${progress}%`,
                              background: progress === 100 ? '#1D9E75' : hasBlocked ? '#EF476F' : 'linear-gradient(90deg,var(--color-primary-light),var(--color-primary))',
                            }} />
                          </div>

                          {/* Meta row */}
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.72rem' }}>
                            <span style={{ color: '#1D9E75', background: '#1D9E7514', padding: '2px 7px', borderRadius: 8 }}>✓ {doneCount} done</span>
                            <span style={{ color: 'var(--color-text-muted)', background: '#00000008', padding: '2px 7px', borderRadius: 8 }}>⏸ {remainingCount} remaining</span>
                            {taskPendingApprovals > 0 && (
                              <span style={{ color: '#EF9F27', background: '#EF9F2714', padding: '2px 7px', borderRadius: 8 }}>⏳ {taskPendingApprovals} approval pending</span>
                            )}
                            {hasBlocked && (
                              <span style={{ color: '#EF476F', background: '#EF476F14', padding: '2px 7px', borderRadius: 8 }}>⛔ Steps blocked</span>
                            )}
                            {task.category && (
                              <span style={{ color: 'var(--color-primary)', background: 'rgba(142,84,233,0.08)', padding: '2px 7px', borderRadius: 8 }}>{task.category}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Right Column: Chart + Stage Summary ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Stage chart */}
          <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h4 style={{ margin: '0 0 16px', fontSize: '0.9rem', color: 'var(--color-primary-dark)' }}>Stage Distribution</h4>
            <div style={{ width: 180, height: 180 }}>
              <Doughnut data={doughnutData} options={{ plugins: { legend: { position: 'bottom', labels: { color: NEOMORPHIC_COLORS.textDark, font: { size: 11 }, boxWidth: 12 } } }, cutout: '65%' }} />
            </div>
          </div>

          {/* Stage breakdown */}
          <div style={{ ...cardStyle }}>
            <h4 style={{ margin: '0 0 14px', fontSize: '0.9rem', color: 'var(--color-primary-dark)' }}>Stage Breakdown</h4>
            {Object.entries(STAGE_COLORS).map(([stage, color]) => {
              const count = stageCounts[stage as Stage] || 0;
              const pct = totalTasks ? Math.round((count / totalTasks) * 100) : 0;
              return (
                <div key={stage} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 3 }}>
                    <span style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>{stage}</span>
                    <span style={{ color, fontWeight: 700 }}>{count}</span>
                  </div>
                  <div style={{ height: 5, background: '#f0ebfa', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width .3s' }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Activity */}
          <div style={{ ...cardStyle }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--color-primary-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} /> Recent Activity
            </h4>
            {tasks.flatMap(t =>
              (t.logs || []).map(l => ({ ...l, taskName: t.name }))
            ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .slice(0, 5)
              .map(log => (
                <div key={log.id} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-primary)', marginTop: 5, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-main)', lineHeight: 1.3 }}>{log.taskName}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{log.text?.slice(0, 50)}{log.text?.length > 50 ? '…' : ''}</div>
                    <div style={{ fontSize: '0.68rem', color: '#bbb' }}>{format(new Date(log.timestamp), 'MMM d, h:mm a')}</div>
                  </div>
                </div>
              ))}
            {tasks.flatMap(t => t.logs || []).length === 0 && (
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: '8px 0' }}>No activity yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
