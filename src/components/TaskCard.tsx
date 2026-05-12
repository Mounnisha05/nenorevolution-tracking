import React from 'react';
import { type Task, type Stage, STAGE_COLORS, STEP_STATUS_COLORS } from '../types';
import { useTasks } from '../context/TaskContext';
import { User, Trash2, ChevronRight } from 'lucide-react';

interface Props { task: Task; onClick?: () => void; }

const STAGES: Stage[] = ['Not Started','Planning','In Progress','Review','Done'];

const TaskCard: React.FC<Props> = ({ task, onClick }) => {
  const { updateTaskStage, deleteTask } = useTasks();

  const steps = task.nenoSteps || [];
  const done = steps.filter(s => s.status === 'Done').length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;

  // Find next pending step
  const nextStep = [...steps].sort((a,b)=>a.order-b.order).find(s=>s.status!=='Done');

  const stageIdx = STAGES.indexOf(task.stage);

  // Count by status
  const blocked = steps.filter(s=>s.status==='Blocked').length;
  const inProgress = steps.filter(s=>s.status==='In Progress').length;

  return (
    <div
      className="glass-card task-card-hover"
      onClick={onClick}
      style={{display:'flex',flexDirection:'column',gap:14,position:'relative',cursor:onClick?'pointer':'default'}}
    >
      {/* Header */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4,flexWrap:'wrap'}}>
            <span style={{fontWeight:'bold',color:'var(--color-primary)',fontSize:'0.85rem'}}>{task.taskNumber}</span>
            <span style={{background:'rgba(142,84,233,.1)',color:'var(--color-primary)',padding:'1px 8px',borderRadius:12,fontSize:'0.75rem',fontWeight:600}}>{task.category}</span>
            {blocked>0 && <span style={{background:'#EF476F22',color:'#EF476F',padding:'1px 8px',borderRadius:12,fontSize:'0.72rem',fontWeight:600}}>⛔ {blocked} Blocked</span>}
          </div>
          <h3 style={{margin:'0 0 6px',fontSize:'1rem',fontWeight:700,color:'var(--color-primary-dark)',lineHeight:1.3}}>{task.name}</h3>
          <div style={{display:'flex',alignItems:'center',gap:4,color:'var(--color-text-muted)',fontSize:'0.82rem'}}>
            <User size={12}/>
            <span>{task.assignedTo||'Unassigned'}</span>
            {task.assignedRole && <span style={{opacity:.7}}>· {task.assignedRole}</span>}
          </div>
        </div>
        <div style={{display:'flex',gap:6,marginLeft:8}}>
          <div
            onClick={e=>{e.stopPropagation();if(window.confirm('Delete this task?'))deleteTask(task.id);}}
            style={{background:'rgba(255,255,255,.8)',padding:6,borderRadius:'50%',boxShadow:'var(--shadow-soft)',cursor:'pointer',color:'#EF476F',display:'flex',alignItems:'center',justifyContent:'center'}}
            title="Delete task"
          >
            <Trash2 size={14}/>
          </div>
        </div>
      </div>

      {/* Neno Steps progress */}
      {steps.length > 0 && (
        <div>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.78rem',color:'var(--color-text-muted)',marginBottom:5}}>
            <span>Neno Steps</span>
            <span style={{fontWeight:700,color:'var(--color-primary)'}}>{done}/{steps.length} · {pct}%</span>
          </div>
          <div style={{height:7,background:'#f0ebfa',borderRadius:4,overflow:'hidden',marginBottom:6}}>
            <div style={{height:'100%',width:`${pct}%`,background:'linear-gradient(90deg,var(--color-primary-light),var(--color-primary))',borderRadius:4,transition:'width .3s'}}/>
          </div>
          {/* Step status pills */}
          <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
            {inProgress>0 && <span style={{background:'#EF9F2720',color:'#EF9F27',padding:'1px 7px',borderRadius:10,fontSize:'0.7rem',fontWeight:600}}>▶ {inProgress} In Progress</span>}
            {done>0 && <span style={{background:'#1D9E7520',color:'#1D9E75',padding:'1px 7px',borderRadius:10,fontSize:'0.7rem',fontWeight:600}}>✓ {done} Done</span>}
          </div>
        </div>
      )}

      {/* Next step */}
      {nextStep && (
        <div style={{display:'flex',alignItems:'center',gap:6,background:'rgba(142,84,233,.05)',borderRadius:10,padding:'6px 10px',border:'1px solid rgba(142,84,233,.1)'}}>
          <div style={{width:8,height:8,borderRadius:'50%',background:STEP_STATUS_COLORS[nextStep.status],flexShrink:0}}/>
          <span style={{fontSize:'0.78rem',color:'var(--color-text-muted)',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>Next: <strong>{nextStep.name}</strong></span>
          <ChevronRight size={12} color="var(--color-text-muted)"/>
        </div>
      )}

      {/* Stage pipeline */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        {STAGES.map((stage,i)=>{
          const isPassed = i<=stageIdx;
          const isCurrent = i===stageIdx;
          const color = STAGE_COLORS[stage];
          return (
            <div key={stage} onClick={e=>{e.stopPropagation();updateTaskStage(task.id,stage);}} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3,cursor:'pointer',flex:1,position:'relative'}} title={stage}>
              {i<STAGES.length-1 && <div style={{position:'absolute',top:10,left:'50%',width:'100%',height:3,background:i<stageIdx?color:'rgba(0,0,0,.08)',zIndex:0,transition:'background .2s'}}/>}
              <div style={{width:isCurrent?22:18,height:isCurrent?22:18,borderRadius:'50%',background:isPassed?color:'rgba(0,0,0,.06)',border:isCurrent?`3px solid white`:'none',boxShadow:isCurrent?`0 0 0 2px ${color}`:'none',zIndex:1,transition:'all .2s'}}/>
              <span style={{fontSize:'0.58rem',fontWeight:isCurrent?700:500,color:isCurrent?color:'#bbb',textAlign:'center',lineHeight:1.1}}>{stage.split(' ')[0]}</span>
            </div>
          );
        })}
      </div>

      {/* Stage label + score */}
      <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem'}}>
        <span style={{fontWeight:600,color:STAGE_COLORS[task.stage]}}>{task.stage}</span>
        <span style={{fontWeight:'bold',color:'var(--color-text-muted)'}}>{task.revolutionScore}%</span>
      </div>
    </div>
  );
};

export default TaskCard;
