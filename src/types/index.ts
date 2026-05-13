// ──────────────────────────────────────────────────────────────
// Stage (top-level task stage)
// ──────────────────────────────────────────────────────────────
export type Stage = 'Not Started' | 'Planning' | 'In Progress' | 'Review' | 'Done';

// ──────────────────────────────────────────────────────────────
// Neno Step types
// ──────────────────────────────────────────────────────────────
export type StepStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Blocked'
  | 'In Review'
  | 'Approved'
  | 'Done';

export type StepPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type StepPhase =
  | 'Planning'
  | 'Research'
  | 'Approval'
  | 'Execution'
  | 'Review'
  | 'Testing'
  | 'Correction'
  | 'Delivery'
  | 'Follow-up'
  | 'Completion';

export interface StepActivity {
  id: string;
  timestamp: string;
  actor: string;
  text: string;
  type: 'comment' | 'status_change' | 'approval' | 'system' | 'voice';
}

export interface WorkflowSubtask {
  id: string;
  name: string;
  status: StepStatus;
  assignedTo?: string;
  deadline?: string;
}

export interface WorkflowTask {
  id: string;
  name: string;
  status: StepStatus;
  assignedTo?: string;
  deadline?: string;
  subtasks: WorkflowSubtask[];
}

export interface NenoStep {
  id: string;
  order: number;
  phase: StepPhase;
  name: string;
  description: string;
  status: StepStatus;
  priority: StepPriority;
  assignedTo: string;
  assignedRole: string;
  progress: number;           // 0-100
  estimatedDays: number;
  deadline: string;           // ISO date string (empty = not set)
  dependencies: string[];     // IDs of other steps this depends on
  approvalRequired: boolean;
  approvalStatus: 'Not Required' | 'Pending' | 'Approved' | 'Rejected';
  approvedBy: string;
  notes: string;
  activities: StepActivity[];
  workflowTasks?: WorkflowTask[]; // Level 5 (Tasks) inside Level 4 (SOP)
}

// ──────────────────────────────────────────────────────────────
// Legacy NenoTask (kept for backward-compat with localStorage)
// ──────────────────────────────────────────────────────────────
export interface NenoTask {
  id: string;
  name: string;
  isCompleted: boolean;
  order: number;
}

// ──────────────────────────────────────────────────────────────
// Activity / Nano log
// ──────────────────────────────────────────────────────────────
export interface NanoLog {
  id: string;
  timestamp: string;
  text: string;
  stageAtEntry: Stage;
  isVoice: boolean;
}

// ──────────────────────────────────────────────────────────────
// Main Task
// ──────────────────────────────────────────────────────────────
export interface Task {
  id: string;
  taskNumber: string;
  name: string;
  assignedTo: string;
  assignedRole: string;
  category: string;
  stage: Stage;
  revolutionScore: number;
  nenoSteps: NenoStep[];        // rich steps (new)
  nenoTasks: NenoTask[];        // legacy – kept for migration
  logs: NanoLog[];
  createdAt: string;
  updatedAt: string;
  // Ecotrophy Smart Wizard fields (Level 1 & 2)
  department?: string;          // Level 1: Department
  division?: string;            // Level 2: Division
  businessGoal?: string;
  taskPriority?: StepPriority;
  deadline?: string;
  teamMembers?: string[];
  requiresApproval?: boolean;
  autoGenerateWorkflow?: boolean;
  manuallyEditable?: boolean;
}

// ──────────────────────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────────────────────
export const STAGE_SCORES: Record<Stage, number> = {
  'Not Started': 0,
  'Planning':    25,
  'In Progress': 50,
  'Review':      75,
  'Done':        100,
};

export const STAGE_COLORS: Record<Stage, string> = {
  'Not Started': '#B4B2A9',
  'Planning':    '#378ADD',
  'In Progress': '#EF9F27',
  'Review':      '#7F77DD',
  'Done':        '#1D9E75',
};

export const STEP_STATUS_COLORS: Record<StepStatus, string> = {
  'Not Started': '#B4B2A9',
  'In Progress': '#EF9F27',
  'Blocked':     '#EF476F',
  'In Review':   '#7F77DD',
  'Approved':    '#1D9E75',
  'Done':        '#1D9E75',
};

export const STEP_PRIORITY_COLORS: Record<StepPriority, string> = {
  'Critical': '#EF476F',
  'High':     '#EF9F27',
  'Medium':   '#378ADD',
  'Low':      '#B4B2A9',
};

export const PHASE_ORDER: StepPhase[] = [
  'Planning', 'Research', 'Approval', 'Execution',
  'Review', 'Testing', 'Correction', 'Delivery', 'Follow-up', 'Completion',
];

export const PHASE_ICONS: Record<StepPhase, string> = {
  'Planning':   '🗺️',
  'Research':   '🔍',
  'Approval':   '✅',
  'Execution':  '⚙️',
  'Review':     '👁️',
  'Testing':    '🧪',
  'Correction': '🔧',
  'Delivery':   '🚀',
  'Follow-up':  '📞',
  'Completion': '🏁',
};

export const NEOMORPHIC_COLORS = {
  primaryPurple:   '#8E54E9',
  secondaryLilac:  '#C8A2C8',
  accentGold:      '#E6C27A',
  backgroundLight: '#F3E8FF',
  textDark:        '#4A3B52',
  cardBg:          '#FFFFFF',
};

// ──────────────────────────────────────────────────────────────
// Ecotrophy Enterprise Departments & Divisions
// ──────────────────────────────────────────────────────────────
export interface DepartmentDef {
  id: string;
  label: string;
  icon: string;
  divisions: string[];
}

export const INITIAL_DEPARTMENTS: DepartmentDef[] = [
  { id: 'Marketing', label: 'Marketing', icon: '📣', divisions: ['Brand Strategy', 'Social Media', 'Content Production', 'Performance Marketing', 'SEO & Website', 'CRM Marketing', 'Partnership & Outreach'] },
  { id: 'Sales', label: 'Sales', icon: '💰', divisions: ['Lead Qualification', 'Corporate Sales', 'School & College Sales', 'Political & Campaign Sales', 'Retail & B2C Sales', 'CRM & Follow-Up', 'Quotation & Proposal'] },
  { id: 'Operations/Production', label: 'Operations/Production', icon: '🏭', divisions: ['Production Planning', 'CNC Operations', 'Laser Operations', 'UV Printing', 'Assembly', 'Quality Control', 'Packing & Dispatch', 'Inventory & Material', 'Maintenance'] },
  { id: 'Accounts & Finance', label: 'Accounts & Finance', icon: '📈', divisions: ['Billing', 'Receivables', 'Costing & Pricing', 'Audit & Compliance', 'Procurement Finance', 'Financial Intelligence'] },
  { id: 'Research & Development', label: 'Research & Development', icon: '🔬', divisions: ['Trophy Innovation', 'Functional Product', 'Material Innovation', 'Design Psychology', 'Packaging Innovation', 'Software & Automation', 'Process Innovation'] },
  { id: 'Human Resources', label: 'Human Resources', icon: '👥', divisions: ['Recruitment', 'Training', 'Performance Management', 'Employee Welfare', 'Attendance & Payroll', 'Internal Communication', 'Leadership Development'] },
  { id: 'Management', label: 'Management', icon: '🏢', divisions: ['Founder Office', 'Strategic Planning', 'Business Intelligence', 'Operations Command Center', 'Legal & Risk', 'Innovation Council', 'Expansion'] },
];

export const ECOTROPHY_BUSINESS_GOALS = [
  { id: 'Revenue Growth',        label: 'Revenue Growth',        icon: '📈', color: '#1D9E75' },
  { id: 'Lead Generation',       label: 'Lead Generation',       icon: '🎯', color: '#378ADD' },
  { id: 'Brand Awareness',       label: 'Brand Awareness',       icon: '🌟', color: '#E6C27A' },
  { id: 'SEO Ranking',           label: 'SEO Ranking',           icon: '🔍', color: '#8E54E9' },
  { id: 'Process Automation',    label: 'Process Automation',    icon: '⚙️', color: '#EF9F27' },
  { id: 'Customer Retention',    label: 'Customer Retention',    icon: '🤝', color: '#C8A2C8' },
  { id: 'Production Optimization',label:'Production Optimization',icon: '🏭', color: '#EF476F' },
] as const;

export const ECOTROPHY_PRIORITY_OPTIONS: { id: StepPriority; label: string; color: string; icon: string }[] = [
  { id: 'Critical', label: 'Critical', color: '#EF476F', icon: '🔴' },
  { id: 'High',     label: 'High',     color: '#EF9F27', icon: '🟠' },
  { id: 'Medium',   label: 'Medium',   color: '#378ADD', icon: '🔵' },
  { id: 'Low',      label: 'Low',      color: '#B4B2A9', icon: '⚪' },
];
