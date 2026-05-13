import React, { useState } from 'react';
import { type Task, type NenoStep, STAGE_COLORS, STEP_STATUS_COLORS, STEP_PRIORITY_COLORS, PHASE_ICONS, PHASE_ORDER } from '../types';
import { Upload, X, CheckCircle, AlertCircle, Plus, ChevronDown, ChevronRight, Trash2, Mic, Save, User, GripVertical, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { useTasks } from '../context/TaskContext';
import { useVoiceToText } from '../hooks/useVoiceToText';
import WorkflowUploader from './WorkflowUploader';

interface Props { task: Task; onClose: () => void; }

const STATUS_OPTIONS = ['Not Started','In Progress','Blocked','In Review','Approved','Done'] as const;
const PRIORITY_OPTIONS = ['Critical','High','Medium','Low'] as const;

const TaskDetailModal: React.FC<Props> = ({ task, onClose }) => {
  const { addNanoLog, addNenoStep, updateNenoStep, deleteNenoStep, reorderNenoSteps, addStepActivity } = useTasks();
  const { isListening, transcript, toggleListening, resetTranscript } = useVoiceToText();
  const [activeTab, setActiveTab] = useState<'workflow'|'activity'>('workflow');
  const [expandedPhases, setExpandedPhases] = useState<Record<string,boolean>>({ Planning:true, Research:true, Approval:true, Execution:true, Review:true, Testing:true, Correction:true, Delivery:true, 'Follow-up':true, Completion:true });
  const [expandedStep, setExpandedStep] = useState<string|null>(null);
  const [newStepName, setNewStepName] = useState('');
  const [manualLog, setManualLog] = useState('');
  const [dragId, setDragId] = useState<string|null>(null);
  const [editingNote, setEditingNote] = useState<{id:string,val:string}|null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string,string>>({});
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string,string>>({});
  const [newSubtaskInputs, setNewSubtaskInputs] = useState<Record<string,string>>({});
  const [showUploader, setShowUploader] = useState(false);

  React.useEffect(() => {
    if (!isListening && transcript) {
      addNanoLog(task.id, transcript, true);
      resetTranscript();
    }
  }, [isListening, transcript]);

  // ── Workflow upload handlers ──────────────────────────────
  const handleReplaceWorkflow = (steps: NenoStep[]) => {
    const updatedSteps = steps.map((s, i) => ({ ...s, order: i }));
    reorderNenoSteps(task.id, []);
    window.dispatchEvent(new CustomEvent('neno-replace-steps', {
      detail: { taskId: task.id, steps: updatedSteps }
    }));
  };

  const handleMergeWorkflow = (steps: NenoStep[]) => {
    const existingCount = task.nenoSteps?.length || 0;
    steps.forEach((s) => {
      addStepActivity(task.id, s.id, `Imported from file upload`, 'System', 'system');
    });
    window.dispatchEvent(new CustomEvent('neno-merge-steps', {
      detail: { taskId: task.id, steps: steps.map((s, idx) => ({ ...s, order: existingCount + idx })) }
    }));
  };

  const steps = [...(task.nenoSteps||[])].sort((a,b)=>a.order-b.order);
  const completedSteps = steps.filter(s=>s.status==='Done').length;
  const overallPct = steps.length ? Math.round((completedSteps/steps.length)*100) : 0;

  const stepsByPhase: Record<string, NenoStep[]> = {};
  PHASE_ORDER.forEach(ph => { stepsByPhase[ph] = steps.filter(s=>s.phase===ph); });

  const handleDrop = (e: React.DragEvent, dropId: string) => {
    e.preventDefault();
    if (!dragId || dragId===dropId) return;
    const ids = steps.map(s=>s.id);
    const from = ids.indexOf(dragId), to = ids.indexOf(dropId);
    if (from<0||to<0) return;
    ids.splice(from,1); ids.splice(to,0,dragId);
    reorderNenoSteps(task.id, ids);
    setDragId(null);
  };

  const addComment = (stepId: string) => {
    const txt = commentInputs[stepId]?.trim();
    if (!txt) return;
    addStepActivity(task.id, stepId, txt, task.assignedTo||'User', 'comment');
    setCommentInputs(p=>({...p,[stepId]:''}));
  };

  const handleAddWorkflowTask = (stepId: string, currentTasks: any[] = []) => {
    const name = newTaskInputs[stepId]?.trim();
    if (!name) return;
    const newTask = { id: crypto.randomUUID(), name, status: 'Not Started', subtasks: [] };
    updateNenoStep(task.id, stepId, { workflowTasks: [...currentTasks, newTask] });
    setNewTaskInputs(p=>({...p,[stepId]:''}));
  };

  const handleAddWorkflowSubtask = (stepId: string, taskId: string, currentTasks: any[]) => {
    const name = newSubtaskInputs[taskId]?.trim();
    if (!name) return;
    const newSubtask = { id: crypto.randomUUID(), name, status: 'Not Started' };
    const updatedTasks = currentTasks.map(t => 
      t.id === taskId ? { ...t, subtasks: [...(t.subtasks || []), newSubtask] } : t
    );
    updateNenoStep(task.id, stepId, { workflowTasks: updatedTasks });
    setNewSubtaskInputs(p=>({...p,[taskId]:''}));
  };

  const handleUpdateWorkflowTask = (stepId: string, taskId: string, currentTasks: any[], updates: any) => {
    const updatedTasks = currentTasks.map(t => t.id === taskId ? { ...t, ...updates } : t);
    updateNenoStep(task.id, stepId, { workflowTasks: updatedTasks });
  };

  const handleUpdateWorkflowSubtask = (stepId: string, taskId: string, subtaskId: string, currentTasks: any[], updates: any) => {
    const updatedTasks = currentTasks.map(t => {
      if (t.id === taskId) {
        return { ...t, subtasks: t.subtasks.map((st: any) => st.id === subtaskId ? { ...st, ...updates } : st) };
      }
      return t;
    });
    updateNenoStep(task.id, stepId, { workflowTasks: updatedTasks });
  };

  const tabStyle = (active: boolean) => ({
    padding:'8px 20px', borderRadius:20, border:'none', cursor:'pointer', fontWeight:600,
    background: active ? 'linear-gradient(135deg,var(--color-primary-light),var(--color-primary))' : 'transparent',
    color: active ? '#fff' : 'var(--color-text-muted)',
    transition:'all .2s',
  });

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(243,232,255,.85)',backdropFilter:'blur(10px)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{width:'100%',maxWidth:1000,maxHeight:'95vh',overflowY:'auto',background:'rgba(255,255,255,.97)',borderRadius:28,boxShadow:'0 32px 80px rgba(142,84,233,.2)',display:'flex',flexDirection:'column'}}>

        {/* ── Header ── */}
        <div style={{padding:'24px 32px',borderBottom:'1px solid rgba(142,84,233,.1)',position:'sticky',top:0,background:'rgba(255,255,255,.97)',zIndex:10}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
            <div>
              <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:6}}>
                <span style={{fontWeight:'bold',color:'var(--color-primary)',fontSize:'1rem'}}>{task.taskNumber}</span>
                <span style={{background:'rgba(142,84,233,.1)',color:'var(--color-primary)',padding:'2px 10px',borderRadius:20,fontSize:'0.8rem',fontWeight:600}}>{task.category}</span>
                <span style={{background:STAGE_COLORS[task.stage]+'22',color:STAGE_COLORS[task.stage],padding:'2px 10px',borderRadius:20,fontSize:'0.8rem',fontWeight:600}}>{task.stage}</span>
              </div>
              <h2 style={{fontSize:'1.6rem',color:'var(--color-primary-dark)',margin:'0 0 8px'}}>{task.name}</h2>
              <div style={{display:'flex',alignItems:'center',gap:6,color:'var(--color-text-muted)',fontSize:'0.9rem'}}>
                <User size={14}/> <span style={{fontWeight:600,color:'var(--color-text-main)'}}>{task.assignedTo||'Unassigned'}</span>
                {task.assignedRole && <span>· {task.assignedRole}</span>}
              </div>
            </div>
            <button onClick={onClose} style={{background:'var(--color-bg-base)',border:'none',borderRadius:'50%',padding:8,cursor:'pointer',boxShadow:'var(--shadow-soft)'}}><X size={20}/></button>
          </div>

          {/* Progress bar */}
          <div style={{marginTop:16}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.85rem',color:'var(--color-text-muted)',marginBottom:6}}>
              <span>Overall Progress — {completedSteps}/{steps.length} steps completed</span>
              <span style={{fontWeight:'bold',color:'var(--color-primary)'}}>{overallPct}%</span>
            </div>
            <div style={{height:10,background:'#f0ebfa',borderRadius:5,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${overallPct}%`,background:'linear-gradient(90deg,var(--color-primary-light),var(--color-primary))',borderRadius:5,transition:'width .4s ease'}}/>
            </div>
          </div>

          {/* Tabs */}
          <div style={{display:'flex',gap:8,marginTop:16,background:'#f5eef8',padding:4,borderRadius:24,width:'fit-content'}}>
            <button style={tabStyle(activeTab==='workflow')} onClick={()=>setActiveTab('workflow')}>⚙️ Workflow</button>
            <button style={tabStyle(activeTab==='activity')} onClick={()=>setActiveTab('activity')}>📋 Activity Log</button>
          </div>
        </div>

        <div style={{padding:'24px 32px',flex:1}}>
          {/* ── WORKFLOW TAB ── */}
          {activeTab==='workflow' && (
            <div>
              {/* Add step */}
              <form onSubmit={e=>{e.preventDefault();if(newStepName.trim()){addNenoStep(task.id,newStepName.trim());setNewStepName('');}}} style={{display:'flex',gap:8,marginBottom:24}}>
                <input className="neo-input" placeholder="Add a new Neno Step..." value={newStepName} onChange={e=>setNewStepName(e.target.value)} style={{flex:1,minWidth:160}}/>
                <button type="submit" className="neo-button primary" style={{display:'flex',alignItems:'center',gap:4}}><Plus size={15}/>Add Step</button>
                <button
                  type="button"
                  onClick={() => setShowUploader(true)}
                  style={{
                    display:'flex',alignItems:'center',gap:6,padding:'8px 14px',
                    borderRadius:12,border:'2px solid rgba(142,84,233,0.3)',
                    background:'rgba(142,84,233,0.06)',color:'var(--color-primary)',
                    cursor:'pointer',fontWeight:600,fontSize:'0.83rem',whiteSpace:'nowrap',
                  }}
                >
                  <Upload size={14}/> Upload File
                </button>
              </form>

              {/* WorkflowUploader modal */}
              {showUploader && (
                <WorkflowUploader
                  taskId={task.id}
                  taskName={task.name}
                  assignedTo={task.assignedTo}
                  assignedRole={task.assignedRole}
                  onReplace={handleReplaceWorkflow}
                  onMerge={handleMergeWorkflow}
                  onClose={() => setShowUploader(false)}
                />
              )}

              {/* Phase groups */}
              {PHASE_ORDER.map(phase => {
                const phaseSteps = stepsByPhase[phase]||[];
                if (!phaseSteps.length) return null;
                const phDone = phaseSteps.filter(s=>s.status==='Done').length;
                const expanded = expandedPhases[phase];
                return (
                  <div key={phase} style={{marginBottom:16}}>
                    {/* Phase header */}
                    <div
                      onClick={()=>setExpandedPhases(p=>({...p,[phase]:!p[phase]}))}
                      style={{display:'flex',alignItems:'center',gap:10,padding:'10px 16px',background:'linear-gradient(135deg,rgba(142,84,233,.08),rgba(200,162,200,.06))',borderRadius:14,cursor:'pointer',marginBottom:expanded?8:0,border:'1px solid rgba(142,84,233,.12)'}}
                    >
                      {expanded?<ChevronDown size={16}/>:<ChevronRight size={16}/>}
                      {/* @ts-ignore */}
                      <span style={{fontSize:'1.1rem'}}>{PHASE_ICONS[phase]}</span>
                      <span style={{fontWeight:700,color:'var(--color-primary-dark)',flex:1}}>{phase}</span>
                      <span style={{fontSize:'0.8rem',color:'var(--color-text-muted)'}}>{phDone}/{phaseSteps.length}</span>
                      <div style={{width:60,height:6,background:'#e8e0f0',borderRadius:3,overflow:'hidden'}}>
                        <div style={{height:'100%',width:`${phaseSteps.length?Math.round(phDone/phaseSteps.length*100):0}%`,background:'var(--color-primary)',borderRadius:3}}/>
                      </div>
                    </div>

                    {/* Steps */}
                    {expanded && phaseSteps.map(step => {
                      const isOpen = expandedStep===step.id;
                      const statusColor = STEP_STATUS_COLORS[step.status];
                      const priorityColor = STEP_PRIORITY_COLORS[step.priority];
                      return (
                        <div
                          key={step.id}
                          draggable
                          onDragStart={e=>{setDragId(step.id);e.dataTransfer.effectAllowed='move';}}
                          onDragOver={e=>e.preventDefault()}
                          onDrop={e=>handleDrop(e,step.id)}
                          style={{marginBottom:6, opacity: dragId===step.id ? 0.4 : 1}}
                        >
                          {/* Step row */}
                          <div style={{background:'white',borderRadius:12,boxShadow:'0 2px 8px rgba(0,0,0,.06)',border:`1px solid ${step.status==='Done'?'#1D9E7533':'rgba(0,0,0,.06)'}`,overflow:'hidden'}}>
                            <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',cursor:'pointer'}} onClick={()=>setExpandedStep(isOpen?null:step.id)}>
                              <div style={{cursor:'grab',color:'#ccc'}}><GripVertical size={16}/></div>
                              {/* Status circle */}
                              <div
                                onClick={e=>{e.stopPropagation();updateNenoStep(task.id,step.id,{status:step.status==='Done'?'Not Started':'Done',progress:step.status==='Done'?0:100});}}
                                style={{width:22,height:22,borderRadius:'50%',border:`2px solid ${statusColor}`,background:step.status==='Done'?statusColor:'transparent',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',flexShrink:0}}
                              >
                                {step.status==='Done'&&<CheckCircle size={13} color="white"/>}
                              </div>
                              <span style={{flex:1,fontWeight:600,color:step.status==='Done'?'#aaa':'var(--color-text-main)',textDecoration:step.status==='Done'?'line-through':'none',fontSize:'0.95rem'}}>{step.name}</span>
                              {/* Badges */}
                              <span style={{fontSize:'0.72rem',padding:'2px 8px',borderRadius:12,background:statusColor+'22',color:statusColor,fontWeight:600,whiteSpace:'nowrap'}}>{step.status}</span>
                              <span style={{fontSize:'0.72rem',padding:'2px 8px',borderRadius:12,background:priorityColor+'22',color:priorityColor,fontWeight:600,whiteSpace:'nowrap'}}>{step.priority}</span>
                              {step.approvalRequired && (
                                <span style={{fontSize:'0.72rem',padding:'2px 8px',borderRadius:12,background:step.approvalStatus==='Approved'?'#1D9E7522':'#EF476F22',color:step.approvalStatus==='Approved'?'#1D9E75':'#EF476F',fontWeight:600}}>
                                  {step.approvalStatus==='Approved'?'✓ Approved':'⏳ Approval'}
                                </span>
                              )}
                              {step.assignedTo && <div style={{width:26,height:26,borderRadius:'50%',background:'var(--color-primary)',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.7rem',fontWeight:'bold',flexShrink:0}}>{step.assignedTo[0]?.toUpperCase()}</div>}
                              <button onClick={e=>{e.stopPropagation();deleteNenoStep(task.id,step.id);}} style={{background:'none',border:'none',color:'#EF476F',cursor:'pointer',padding:4}}><Trash2 size={14}/></button>
                              {isOpen?<ChevronDown size={14} color="#aaa"/>:<ChevronRight size={14} color="#aaa"/>}
                            </div>

                            {/* Progress mini-bar */}
                            <div style={{height:3,background:'#f5f0ff'}}>
                              <div style={{height:'100%',width:`${step.progress}%`,background:statusColor,transition:'width .3s'}}/>
                            </div>

                            {/* Expanded detail */}
                            {isOpen && (
                              <div style={{padding:'16px 20px',borderTop:'1px solid #f5f0ff',display:'flex',flexDirection:'column',gap:16}}>
                                {step.description && <p style={{color:'var(--color-text-muted)',fontSize:'0.9rem',margin:0,fontStyle:'italic'}}>{step.description}</p>}

                                {/* Controls grid */}
                                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Status</span>
                                    <select className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.status} onChange={e=>updateNenoStep(task.id,step.id,{status:e.target.value as any})}>
                                      {STATUS_OPTIONS.map(s=><option key={s}>{s}</option>)}
                                    </select>
                                  </label>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Priority</span>
                                    <select className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.priority} onChange={e=>updateNenoStep(task.id,step.id,{priority:e.target.value as any})}>
                                      {PRIORITY_OPTIONS.map(p=><option key={p}>{p}</option>)}
                                    </select>
                                  </label>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Progress %</span>
                                    <input type="number" min={0} max={100} className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.progress} onChange={e=>updateNenoStep(task.id,step.id,{progress:Math.min(100,Math.max(0,+e.target.value))})}/>
                                  </label>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Assigned To</span>
                                    <input className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.assignedTo} onChange={e=>updateNenoStep(task.id,step.id,{assignedTo:e.target.value})}/>
                                  </label>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Deadline</span>
                                    <input type="date" className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.deadline} onChange={e=>updateNenoStep(task.id,step.id,{deadline:e.target.value})}/>
                                  </label>
                                  <label style={{display:'flex',flexDirection:'column',gap:4}}>
                                    <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase'}}>Est. Days</span>
                                    <input type="number" min={0} className="neo-input" style={{padding:'6px 10px',fontSize:'0.85rem'}} value={step.estimatedDays} onChange={e=>updateNenoStep(task.id,step.id,{estimatedDays:+e.target.value})}/>
                                  </label>
                                </div>

                                {/* Approval */}
                                {step.approvalRequired && (
                                  <div style={{background:'#fff8e1',border:'1px solid #ffe08a',borderRadius:10,padding:'10px 14px',display:'flex',gap:10,alignItems:'center'}}>
                                    <AlertCircle size={16} color="#EF9F27"/>
                                    <span style={{fontSize:'0.85rem',color:'#7a5c00',fontWeight:600}}>Requires approval</span>
                                    <select style={{marginLeft:'auto',padding:'4px 8px',borderRadius:8,border:'1px solid #ffe08a',background:'white',cursor:'pointer',fontWeight:600}} value={step.approvalStatus} onChange={e=>updateNenoStep(task.id,step.id,{approvalStatus:e.target.value as any})}>
                                      <option>Pending</option><option>Approved</option><option>Rejected</option>
                                    </select>
                                  </div>
                                )}

                                {/* Notes */}
                                <div>
                                  <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase',display:'block',marginBottom:4}}>Notes</span>
                                  {editingNote?.id===step.id
                                    ? <div style={{display:'flex',gap:8}}>
                                        <input className="neo-input" style={{flex:1,padding:'6px 12px',fontSize:'0.85rem'}} value={editingNote.val} onChange={e=>setEditingNote({id:step.id,val:e.target.value})}/>
                                        <button className="neo-button primary" style={{padding:'6px 14px',fontSize:'0.85rem'}} onClick={()=>{updateNenoStep(task.id,step.id,{notes:editingNote.val});setEditingNote(null);}}>Save</button>
                                      </div>
                                    : <div onClick={()=>setEditingNote({id:step.id,val:step.notes})} style={{padding:'8px 12px',borderRadius:10,background:'#f9f5ff',cursor:'text',fontSize:'0.85rem',color:step.notes?'var(--color-text-main)':'#bbb',minHeight:36}}>
                                        {step.notes||'Click to add notes...'}
                                      </div>
                                  }
                                </div>

                                {/* Workflow Tasks & Subtasks (Levels 5 & 6) */}
                                <div>
                                  <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase',display:'block',marginBottom:8}}>Workflow Tasks & Subtasks</span>
                                  <div style={{display:'flex',flexDirection:'column',gap:12}}>
                                    {(step.workflowTasks || []).map((wTask: any) => (
                                      <div key={wTask.id} style={{border:'1px solid rgba(142,84,233,0.15)',borderRadius:12,padding:'12px 16px',background:'white'}}>
                                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                                            <div 
                                              onClick={() => handleUpdateWorkflowTask(step.id, wTask.id, step.workflowTasks || [], { status: wTask.status === 'Done' ? 'Not Started' : 'Done' })}
                                              style={{width:18,height:18,borderRadius:'50%',border:`2px solid ${STEP_STATUS_COLORS[wTask.status as keyof typeof STEP_STATUS_COLORS]}`,background:wTask.status==='Done'?STEP_STATUS_COLORS[wTask.status as keyof typeof STEP_STATUS_COLORS]:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}
                                            >
                                              {wTask.status==='Done'&&<CheckCircle size={10} color="white"/>}
                                            </div>
                                            <span style={{fontWeight:600,fontSize:'0.9rem',color:wTask.status==='Done'?'#aaa':'var(--color-text-main)',textDecoration:wTask.status==='Done'?'line-through':'none'}}>{wTask.name}</span>
                                          </div>
                                          <select style={{fontSize:'0.7rem',padding:'2px 6px',borderRadius:6,border:'1px solid #ddd'}} value={wTask.status} onChange={e=>handleUpdateWorkflowTask(step.id, wTask.id, step.workflowTasks || [], {status: e.target.value})}>
                                            {STATUS_OPTIONS.map(s=><option key={s}>{s}</option>)}
                                          </select>
                                        </div>
                                        
                                        {/* Subtasks */}
                                        <div style={{paddingLeft:26,display:'flex',flexDirection:'column',gap:6}}>
                                          {(wTask.subtasks || []).map((subt: any) => (
                                            <div key={subt.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',background:'#f9f5ff',padding:'6px 12px',borderRadius:8}}>
                                              <div style={{display:'flex',alignItems:'center',gap:8}}>
                                                <div 
                                                  onClick={() => handleUpdateWorkflowSubtask(step.id, wTask.id, subt.id, step.workflowTasks || [], { status: subt.status === 'Done' ? 'Not Started' : 'Done' })}
                                                  style={{width:14,height:14,borderRadius:'50%',border:`1.5px solid ${STEP_STATUS_COLORS[subt.status as keyof typeof STEP_STATUS_COLORS]}`,background:subt.status==='Done'?STEP_STATUS_COLORS[subt.status as keyof typeof STEP_STATUS_COLORS]:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}
                                                />
                                                <span style={{fontSize:'0.85rem',color:subt.status==='Done'?'#aaa':'var(--color-text-main)',textDecoration:subt.status==='Done'?'line-through':'none'}}>{subt.name}</span>
                                              </div>
                                            </div>
                                          ))}
                                          <div style={{display:'flex',gap:6,marginTop:4}}>
                                            <input className="neo-input" placeholder="Add subtask..." style={{flex:1,padding:'4px 8px',fontSize:'0.8rem'}} value={newSubtaskInputs[wTask.id]||''} onChange={e=>setNewSubtaskInputs(p=>({...p,[wTask.id]:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&handleAddWorkflowSubtask(step.id, wTask.id, step.workflowTasks || [])} />
                                            <button className="neo-button primary" style={{padding:'4px 10px',fontSize:'0.8rem'}} onClick={()=>handleAddWorkflowSubtask(step.id, wTask.id, step.workflowTasks || [])}>Add</button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                    <div style={{display:'flex',gap:8}}>
                                      <input className="neo-input" placeholder="Add a new workflow task..." style={{flex:1,padding:'8px 12px',fontSize:'0.85rem'}} value={newTaskInputs[step.id]||''} onChange={e=>setNewTaskInputs(p=>({...p,[step.id]:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&handleAddWorkflowTask(step.id, step.workflowTasks || [])} />
                                      <button className="neo-button primary" style={{padding:'8px 14px',fontSize:'0.85rem'}} onClick={()=>handleAddWorkflowTask(step.id, step.workflowTasks || [])}>Add Task</button>
                                    </div>
                                  </div>
                                </div>

                                {/* Comments */}
                                <div>
                                  <span style={{fontSize:'0.72rem',fontWeight:600,color:'var(--color-text-muted)',textTransform:'uppercase',display:'block',marginBottom:8}}>Comments & Updates</span>
                                  {step.activities.length>0 && (
                                    <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:10}}>
                                      {step.activities.map(a=>(
                                        <div key={a.id} style={{display:'flex',gap:8,alignItems:'flex-start'}}>
                                          <div style={{width:24,height:24,borderRadius:'50%',background:'var(--color-secondary)',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.65rem',fontWeight:'bold',flexShrink:0}}>{a.actor[0]?.toUpperCase()}</div>
                                          <div>
                                            <span style={{fontSize:'0.8rem',fontWeight:600,color:'var(--color-primary-dark)'}}>{a.actor}</span>
                                            <span style={{fontSize:'0.75rem',color:'#aaa',marginLeft:6}}>{format(new Date(a.timestamp),'MMM d, h:mm a')}</span>
                                            <p style={{fontSize:'0.85rem',color:'var(--color-text-main)',margin:'2px 0 0'}}>{a.text}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div style={{display:'flex',gap:8}}>
                                    <input className="neo-input" placeholder="Add a comment..." style={{flex:1,padding:'6px 12px',fontSize:'0.85rem'}} value={commentInputs[step.id]||''} onChange={e=>setCommentInputs(p=>({...p,[step.id]:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&addComment(step.id)}/>
                                    <button className="neo-button primary" style={{padding:'6px 14px',fontSize:'0.85rem'}} onClick={()=>addComment(step.id)}><MessageSquare size={13}/></button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── ACTIVITY TAB ── */}
          {activeTab==='activity' && (
            <div>
              <div style={{display:'flex',gap:12,marginBottom:20}}>
                <button onClick={toggleListening} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 16px',borderRadius:20,border:'none',cursor:'pointer',background:isListening?'rgba(239,71,111,.1)':'var(--color-bg-base)',color:isListening?'#EF476F':'var(--color-primary)',fontWeight:600}}>
                  <Mic size={15}/> {isListening?'Listening...':'Voice Log'}
                </button>
                <div style={{flex:1,display:'flex',gap:8}}>
                  <input className="neo-input" placeholder="Type a log entry..." value={manualLog} onChange={e=>setManualLog(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&manualLog.trim()){addNanoLog(task.id,manualLog,false);setManualLog('');}}}/>
                  <button className="neo-button primary" onClick={()=>{if(manualLog.trim()){addNanoLog(task.id,manualLog,false);setManualLog('');}}}>
                    <Save size={14}/> Save
                  </button>
                </div>
              </div>
              {task.logs.length===0
                ? <div style={{textAlign:'center',padding:40,color:'var(--color-text-muted)'}}>No activity yet.</div>
                : [...task.logs].reverse().map(log=>(
                    <div key={log.id} style={{background:'white',borderRadius:12,padding:'12px 16px',marginBottom:8,boxShadow:'0 2px 6px rgba(0,0,0,.05)',borderLeft:`4px solid ${STAGE_COLORS[log.stageAtEntry]}`}}>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',color:'#aaa',marginBottom:4}}>
                        <span>{format(new Date(log.timestamp),'MMM d, yyyy h:mm a')}</span>
                        <span style={{color:STAGE_COLORS[log.stageAtEntry],fontWeight:600}}>{log.stageAtEntry}</span>
                      </div>
                      <p style={{display:'flex',alignItems:'center',gap:6,margin:0,fontSize:'0.9rem',color:'var(--color-text-main)'}}>
                        {log.isVoice&&<Mic size={13} color="var(--color-primary)"/>}
                        {log.text}
                      </p>
                    </div>
                  ))
              }
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskDetailModal;
