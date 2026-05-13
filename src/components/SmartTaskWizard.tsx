import React, { useState, useCallback } from 'react';
import { useTasks } from '../context/TaskContext';
import {
  ECOTROPHY_PRIORITY_OPTIONS,
  type StepPriority,
} from '../types';
import { useOrganization } from '../context/OrganizationContext';
import { Mic, MicOff, Loader2, Sparkles, X, ChevronLeft, ChevronRight } from 'lucide-react';

// ── Types ────────────────────────────────────────────────────
interface WizardData {
  department: string;
  division: string;
  priority: StepPriority | '';
  businessGoal: string;
  taskName: string;
  taskNumber: string;
  deadline: string;
  assignedTo: string;
  assignedRole: string;
  requiresApproval: boolean | null;
  autoGenerateWorkflow: boolean;
  manuallyEditable: boolean;
}

interface Props { onClose: () => void; }

const TOTAL_STEPS = 8;

const STEP_TITLES = [
  'Which department?',
  'Which division?',
  'Task priority?',
  'Process details',
  'Expected deadline?',
  'Team assignment',
  'Approval required?',
  'Workflow settings',
];

const STEP_ICONS = ['🏢','🗂️','🚦','📝','📅','👤','✅','⚙️'];

// ── Styles ────────────────────────────────────────────────────
const overlay: React.CSSProperties = {
  position:'fixed',inset:0,zIndex:9999,
  background:'rgba(15,10,30,0.75)',
  backdropFilter:'blur(8px)',
  display:'flex',alignItems:'center',justifyContent:'center',
  padding:'16px',
};

const card: React.CSSProperties = {
  background:'linear-gradient(145deg,rgba(255,255,255,0.96),rgba(243,232,255,0.98))',
  borderRadius:28,
  boxShadow:'0 32px 80px rgba(142,84,233,0.3), 0 8px 32px rgba(0,0,0,0.15)',
  border:'1px solid rgba(255,255,255,0.8)',
  width:'100%',maxWidth:640,
  maxHeight:'92vh',
  display:'flex',flexDirection:'column',
  overflow:'hidden',
};

const pillBase: React.CSSProperties = {
  display:'inline-flex',alignItems:'center',gap:8,
  padding:'10px 18px',borderRadius:999,border:'2px solid transparent',
  cursor:'pointer',fontWeight:600,fontSize:'0.875rem',
  transition:'all 0.2s',background:'rgba(255,255,255,0.7)',
  color:'#4A3B52',
};

function Pill({ label, icon, selected, color, onClick }: {
  label:string; icon?:string; selected:boolean; color?:string; onClick:()=>void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...pillBase,
        borderColor: selected ? (color||'#8E54E9') : 'rgba(142,84,233,0.15)',
        background: selected
          ? `linear-gradient(135deg,${color||'#8E54E9'}18,${color||'#8E54E9'}30)`
          : 'rgba(255,255,255,0.7)',
        color: selected ? (color||'#6C39C9') : '#4A3B52',
        boxShadow: selected ? `0 4px 16px ${color||'#8E54E9'}30` : 'none',
        transform: selected ? 'translateY(-1px)' : 'none',
      }}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  );
}

// ── Voice Hook ────────────────────────────────────────────────
function useVoice(onResult: (t:string)=>void) {
  const [listening, setListening] = useState(false);
  const start = useCallback(() => {
    const SR = (window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition not supported'); return; }
    const r = new SR(); r.continuous=false; r.interimResults=false; r.lang='en-US';
    r.onstart=()=>setListening(true);
    r.onend=()=>setListening(false);
    r.onerror=()=>setListening(false);
    r.onresult=(e:any)=>{ onResult(e.results[0][0].transcript.trim()); setListening(false); };
    r.start();
  },[onResult]);
  return { listening, start };
}

// ── Wizard Component ──────────────────────────────────────────
const SmartTaskWizard: React.FC<Props> = ({ onClose }) => {
  const { addTask } = useTasks();
  const { departments } = useOrganization();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<WizardData>({
    department:'', division:'', priority:'', businessGoal:'',
    taskName:'', taskNumber:'',
    deadline:'', assignedTo:'', assignedRole:'',
    requiresApproval: null,
    autoGenerateWorkflow: true,
    manuallyEditable: true,
  });

  const set = (key: keyof WizardData, val: any) => setData(d=>({...d,[key]:val}));

  // voice for task name
  const nameVoice = useVoice(t => set('taskName', t));
  const assigneeVoice = useVoice(t => set('assignedTo', t));
  const roleVoice = useVoice(t => set('assignedRole', t));

  // Can we advance?
  const canAdvance = (): boolean => {
    if (step===0) return !!data.department;
    if (step===1) return !!data.division;
    if (step===2) return !!data.priority;
    if (step===3) return !!data.taskName.trim();
    if (step===4) return true; // deadline optional
    if (step===5) return !!data.assignedTo.trim();
    if (step===6) return data.requiresApproval !== null;
    return true;
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      const num = data.taskNumber.trim() || `#${Math.floor(Math.random()*9000)+1000}`;
      // Fire and forget: Start creation and close modal immediately for instant feel
      addTask(
        num, 
        data.taskName.trim(), 
        data.department,
        data.assignedTo.trim(), 
        data.assignedRole.trim(),
        'Not Started',
        data.department, 
        data.division, 
        data.priority,
        data.deadline, 
        [],
        data.requiresApproval || false,
        data.autoGenerateWorkflow, 
        data.manuallyEditable
      );
      onClose();
    } catch (err) {
      console.error('Initial setup failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width:'100%',padding:'12px 44px 12px 16px',
    borderRadius:14,border:'1.5px solid rgba(142,84,233,0.25)',
    background:'rgba(255,255,255,0.8)',
    fontFamily:'inherit',fontSize:'0.95rem',color:'#4A3B52',
    outline:'none',transition:'all 0.2s',
  };

  const micBtn = (listening:boolean): React.CSSProperties => ({
    position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',
    width:34,height:34,borderRadius:'50%',border:'none',cursor:'pointer',
    display:'flex',alignItems:'center',justifyContent:'center',
    background: listening
      ? 'linear-gradient(135deg,#ef476f,#c0392b)'
      : 'linear-gradient(135deg,#A87EF0,#8E54E9)',
    color:'white',
    animation: listening ? 'micPulse 1.2s infinite' : 'none',
  });

  return (
    <div style={overlay} onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={card}>

        {/* ── Header ── */}
        <div style={{
          padding:'24px 28px 0',
          background:'linear-gradient(135deg,#8E54E9,#6C39C9)',
          borderRadius:'28px 28px 0 0',
        }}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
            <div>
              <p style={{color:'rgba(255,255,255,0.7)',fontSize:'0.75rem',fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase'}}>
                Ecotrophy Innovations — ₹100 Crore Mission
              </p>
              <h2 style={{color:'white',fontSize:'1.25rem',fontWeight:700,marginTop:2}}>
                {STEP_ICONS[step]} {STEP_TITLES[step]}
              </h2>
            </div>
            <button onClick={onClose} style={{
              width:36,height:36,borderRadius:'50%',border:'none',cursor:'pointer',
              background:'rgba(255,255,255,0.15)',color:'white',
              display:'flex',alignItems:'center',justifyContent:'center',
            }}>
              <X size={18}/>
            </button>
          </div>

          {/* Progress bar */}
          <div style={{display:'flex',gap:4,paddingBottom:20}}>
            {Array.from({length:TOTAL_STEPS}).map((_,i)=>(
              <div key={i} style={{
                flex:1,height:4,borderRadius:999,
                background: i<=step ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)',
                transition:'background 0.3s',
              }}/>
            ))}
          </div>
          <p style={{color:'rgba(255,255,255,0.65)',fontSize:'0.78rem',paddingBottom:16}}>
            Step {step+1} of {TOTAL_STEPS}
          </p>
        </div>

        {/* ── Body ── */}
        <div style={{flex:1,overflowY:'auto',padding:'28px'}}>

          {/* Step 0 — Department */}
          {step===0 && (
            <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
              {departments.map(d=>(
                <Pill key={d.id} label={d.label} icon={d.icon}
                  selected={data.department===d.id}
                  onClick={()=>{ set('department',d.id); set('division',''); }}
                />
              ))}
            </div>
          )}

          {/* Step 1 — Division */}
          {step===1 && (
            <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
              {data.department ? (
                departments.find(d=>d.id===data.department)?.divisions?.map(div=>(
                  <Pill key={div} label={div}
                    selected={data.division===div}
                    onClick={()=>set('division',div)}
                  />
                )) || <p style={{color:'#84758E'}}>No divisions found for this department.</p>
              ) : null}
            </div>
          )}

          {/* Step 2 — Priority */}
          {step===2 && (
            <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
              {ECOTROPHY_PRIORITY_OPTIONS.map(p=>(
                <Pill key={p.id} label={p.label} icon={p.icon}
                  selected={data.priority===p.id} color={p.color}
                  onClick={()=>set('priority',p.id)}
                />
              ))}
            </div>
          )}

          {/* Step 3 — Process Details */}
          {step===3 && (
            <div style={{display:'flex',flexDirection:'column',gap:16}}>
              <div>
                <label style={{fontSize:'0.8rem',fontWeight:600,color:'#8E54E9',display:'block',marginBottom:6}}>
                  Process Name *
                </label>
                <div style={{position:'relative'}}>
                  <input
                    style={inputStyle}
                    value={data.taskName}
                    onChange={e=>set('taskName',e.target.value)}
                    placeholder="e.g. Monthly SEO Report for XYZ Client"
                    autoFocus
                  />
                  <button style={micBtn(nameVoice.listening)} onClick={nameVoice.start} type="button">
                    {nameVoice.listening ? <Mic size={14}/> : <MicOff size={14}/>}
                  </button>
                </div>
              </div>
              <div>
                <label style={{fontSize:'0.8rem',fontWeight:600,color:'#8E54E9',display:'block',marginBottom:6}}>
                  Task Number (optional)
                </label>
                <input
                  style={inputStyle}
                  value={data.taskNumber}
                  onChange={e=>set('taskNumber',e.target.value)}
                  placeholder="#1001 (auto-generated if blank)"
                />
              </div>
            </div>
          )}

          {/* Step 4 — Deadline */}
          {step===4 && (
            <div>
              <label style={{fontSize:'0.8rem',fontWeight:600,color:'#8E54E9',display:'block',marginBottom:10}}>
                Select a deadline date (optional)
              </label>
              <input
                type="date"
                style={{...inputStyle,paddingRight:16}}
                value={data.deadline}
                onChange={e=>set('deadline',e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
              {data.deadline && (
                <p style={{marginTop:10,fontSize:'0.85rem',color:'#1D9E75',fontWeight:600}}>
                  📅 Deadline set: {new Date(data.deadline).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}
                </p>
              )}
            </div>
          )}

          {/* Step 5 — Team Assignment */}
          {step===5 && (
            <div style={{display:'flex',flexDirection:'column',gap:16}}>
              <div>
                <label style={{fontSize:'0.8rem',fontWeight:600,color:'#8E54E9',display:'block',marginBottom:6}}>
                  Assignee Name *
                </label>
                <div style={{position:'relative'}}>
                  <input
                    style={inputStyle}
                    value={data.assignedTo}
                    onChange={e=>set('assignedTo',e.target.value)}
                    placeholder="e.g. Mounnisha"
                    autoFocus
                  />
                  <button style={micBtn(assigneeVoice.listening)} onClick={assigneeVoice.start} type="button">
                    {assigneeVoice.listening ? <Mic size={14}/> : <MicOff size={14}/>}
                  </button>
                </div>
              </div>
              <div>
                <label style={{fontSize:'0.8rem',fontWeight:600,color:'#8E54E9',display:'block',marginBottom:6}}>
                  Role / Designation
                </label>
                <div style={{position:'relative'}}>
                  <input
                    style={inputStyle}
                    value={data.assignedRole}
                    onChange={e=>set('assignedRole',e.target.value)}
                    placeholder="e.g. SEO Specialist"
                  />
                  <button style={micBtn(roleVoice.listening)} onClick={roleVoice.start} type="button">
                    {roleVoice.listening ? <Mic size={14}/> : <MicOff size={14}/>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 6 — Approval */}
          {step===6 && (
            <div style={{display:'flex',gap:16}}>
              {[{val:true,label:'Yes, approval required',icon:'✅',color:'#1D9E75'},
                {val:false,label:'No approval needed',icon:'⚡',color:'#8E54E9'}].map(opt=>(
                <button
                  key={String(opt.val)}
                  onClick={()=>set('requiresApproval',opt.val)}
                  style={{
                    flex:1,padding:'20px 16px',borderRadius:18,cursor:'pointer',
                    border:`2px solid ${data.requiresApproval===opt.val ? opt.color : 'rgba(142,84,233,0.15)'}`,
                    background: data.requiresApproval===opt.val
                      ? `linear-gradient(135deg,${opt.color}15,${opt.color}28)`
                      : 'rgba(255,255,255,0.7)',
                    transition:'all 0.2s',textAlign:'center',
                    color: data.requiresApproval===opt.val ? opt.color : '#4A3B52',
                    fontWeight:700,fontSize:'1rem',
                  }}
                >
                  <div style={{fontSize:'2rem',marginBottom:8}}>{opt.icon}</div>
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Step 7 — Workflow Settings */}
          {step===7 && (
            <div style={{display:'flex',flexDirection:'column',gap:20}}>
              {[
                {key:'autoGenerateWorkflow',label:'AI Auto-Generate Workflow',desc:'AI will build complete Neno steps automatically',icon:'🤖'},
                {key:'manuallyEditable',label:'Allow Manual Editing',desc:'Steps can be edited manually after generation',icon:'✏️'},
              ].map(opt=>(
                <div
                  key={opt.key}
                  onClick={()=>set(opt.key as keyof WizardData, !data[opt.key as keyof WizardData])}
                  style={{
                    display:'flex',alignItems:'center',justifyContent:'space-between',
                    padding:'18px 20px',borderRadius:18,cursor:'pointer',
                    border:`2px solid ${data[opt.key as keyof WizardData] ? '#8E54E9' : 'rgba(142,84,233,0.15)'}`,
                    background: data[opt.key as keyof WizardData]
                      ? 'linear-gradient(135deg,rgba(142,84,233,0.1),rgba(142,84,233,0.18))'
                      : 'rgba(255,255,255,0.7)',
                    transition:'all 0.2s',
                  }}
                >
                  <div style={{display:'flex',alignItems:'center',gap:14}}>
                    <span>{opt.icon}</span>
                    <div>
                      <p style={{fontWeight:700,color:'#4A3B52'}}>{opt.label}</p>
                      <p style={{fontSize:'0.8rem',color:'#84758E',marginTop:2}}>{opt.desc}</p>
                    </div>
                  </div>
                  {/* Toggle */}
                  <div style={{
                    width:48,height:26,borderRadius:999,position:'relative',flexShrink:0,
                    background: data[opt.key as keyof WizardData] ? '#8E54E9' : '#D5C8E0',
                    transition:'background 0.2s',
                  }}>
                    <div style={{
                      position:'absolute',top:3,
                      left: data[opt.key as keyof WizardData] ? 26 : 3,
                      width:20,height:20,borderRadius:'50%',background:'white',
                      boxShadow:'0 2px 6px rgba(0,0,0,0.2)',
                      transition:'left 0.2s',
                    }}/>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Review — shown when step=7 after settings */}
        </div>

        {/* ── Footer ── */}
        <div style={{
          padding:'16px 28px 24px',
          borderTop:'1px solid rgba(142,84,233,0.1)',
          display:'flex', alignItems:'center', justifyContent:'space-between',
          background:'rgba(255,255,255,0.5)',
        }}>
          <button
            onClick={()=>setStep(s=>s-1)}
            disabled={step===0}
            style={{
              display:'flex',alignItems:'center',gap:6,
              padding:'10px 20px',borderRadius:999,border:'none',cursor:step===0?'not-allowed':'pointer',
              background:'rgba(142,84,233,0.1)',color:'#8E54E9',fontWeight:600,
              opacity:step===0?0.4:1,transition:'all 0.2s',
            }}
          >
            <ChevronLeft size={16}/> Back
          </button>

          {/* Summary pills */}
          <div style={{display:'flex',gap:6,flexWrap:'wrap',justifyContent:'center',flex:1,padding:'0 12px'}}>
            {data.department && <span style={{fontSize:'0.7rem',padding:'3px 10px',borderRadius:999,background:'rgba(142,84,233,0.12)',color:'#6C39C9',fontWeight:600}}>{data.department}</span>}
            {data.division && <span style={{fontSize:'0.7rem',padding:'3px 10px',borderRadius:999,background:'rgba(142,84,233,0.12)',color:'#6C39C9',fontWeight:600}}>{data.division}</span>}
            {data.priority && <span style={{fontSize:'0.7rem',padding:'3px 10px',borderRadius:999,background:'rgba(142,84,233,0.12)',color:'#6C39C9',fontWeight:600}}>{data.priority}</span>}
          </div>

          {step < TOTAL_STEPS-1 ? (
            <button
              onClick={()=>setStep(s=>s+1)}
              disabled={!canAdvance()}
              style={{
                display:'flex',alignItems:'center',gap:6,
                padding:'10px 22px',borderRadius:999,border:'none',
                cursor:canAdvance()?'pointer':'not-allowed',
                background: canAdvance()
                  ? 'linear-gradient(135deg,#A87EF0,#8E54E9)'
                  : 'rgba(142,84,233,0.2)',
                color:'white',fontWeight:700,
                boxShadow: canAdvance() ? '0 6px 18px rgba(142,84,233,0.35)' : 'none',
                transition:'all 0.2s',
              }}
            >
              Next <ChevronRight size={16}/>
            </button>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={saving || !canAdvance()}
              style={{
                display:'flex',alignItems:'center',gap:8,
                padding:'10px 22px',borderRadius:999,border:'none',
                cursor:'pointer',fontWeight:700,
                background:'linear-gradient(135deg,#1D9E75,#16896A)',
                color:'white',
                boxShadow:'0 6px 18px rgba(29,158,117,0.4)',
                transition:'all 0.2s',
              }}
            >
              {saving
                ? <><Loader2 size={15} style={{animation:'spin 1s linear infinite'}}/> Creating...</>
                : <><Sparkles size={15}/> Confirm & Generate</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SmartTaskWizard;
