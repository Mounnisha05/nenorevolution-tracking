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
