import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  type Task, type Stage, type NanoLog, type NenoStep, type StepActivity,
  STAGE_SCORES,
} from '../types';
import { generateNenoStepsWithAI, getFallbackNenoSteps } from '../services/aiService';
import { findTemplateKey } from '../services/workflowTemplates';

// ─────────────────────────────────────────────────────────────
// Context type
// ─────────────────────────────────────────────────────────────
interface TaskContextType {
  tasks: Task[];
  isGeneratingAI: boolean;
  addTask: (taskNumber: string, name: string, category: string, assignedTo: string, assignedRole: string, initialStage?: Stage) => Promise<void>;
  updateTaskStage: (taskId: string, newStage: Stage) => void;
  addNanoLog: (taskId: string, text: string, isVoice: boolean) => void;
  deleteTask: (taskId: string) => void;
  // Rich Neno Steps
  addNenoStep: (taskId: string, name: string) => void;
  updateNenoStep: (taskId: string, stepId: string, updates: Partial<NenoStep>) => void;
  deleteNenoStep: (taskId: string, stepId: string) => void;
  reorderNenoSteps: (taskId: string, newOrderIds: string[]) => void;
  addStepActivity: (taskId: string, stepId: string, text: string, actor: string, type: StepActivity['type']) => void;
  // Legacy aliases
  addNenoTask: (taskId: string, name: string) => void;
  toggleNenoTask: (taskId: string, nenoTaskId: string) => void;
  deleteNenoTask: (taskId: string, nenoTaskId: string) => void;
  reorderNenoTasks: (taskId: string, newOrderIds: string[]) => void;
  overallProgress: number;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);
const LOCAL_STORAGE_KEY = 'nenorevolution_tasks_v2';

// ─────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────
export const TaskProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      // Try new key first
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed: Task[] = JSON.parse(saved);
        // Ensure every task has nenoSteps (migrate old tasks that only have nenoTasks)
        return parsed.map(t => ({
          ...t,
          nenoSteps: Array.isArray(t.nenoSteps) && t.nenoSteps.length > 0
            ? t.nenoSteps
            : getFallbackNenoSteps(t.name, t.category, t.assignedTo, t.assignedRole),
          nenoTasks: t.nenoTasks || [],
        }));
      }
      // Migrate from old key
      const old = localStorage.getItem('nenorevolution_tasks');
      if (old) {
        const parsed: any[] = JSON.parse(old);
        return parsed.map(t => ({
          ...t,
          nenoSteps: Array.isArray(t.nenoSteps) && t.nenoSteps.length > 0
            ? t.nenoSteps
            : getFallbackNenoSteps(t.name, t.category, t.assignedTo || '', t.assignedRole || ''),
          nenoTasks: t.nenoTasks || [],
        }));
      }
    } catch {}
    return [];
  });
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  // ── Add Task ──────────────────────────────────────────────
  const addTask = async (
    taskNumber: string, name: string, category: string,
    assignedTo: string, assignedRole: string,
    initialStage: Stage = 'Not Started'
  ) => {
    const id = uuidv4();
    const hasTemplate = !!findTemplateKey(name, category);

    // Get steps immediately (from template if known, or generic fallback)
    const initialSteps = getFallbackNenoSteps(name, category, assignedTo, assignedRole);

    const newTask: Task = {
      id, taskNumber, name, category, assignedTo, assignedRole,
      stage: initialStage,
      revolutionScore: STAGE_SCORES[initialStage],
      nenoSteps: initialSteps,
      nenoTasks: [],
      logs: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTasks(prev => [...prev, newTask]);

    // Only call AI if no local template matched (saves time and API quota)
    if (!hasTemplate) {
      setIsGeneratingAI(true);
      try {
        const aiSteps = await generateNenoStepsWithAI(name, category, assignedTo, assignedRole);
        if (aiSteps.length > 0) {
          setTasks(prev => prev.map(t =>
            t.id === id ? { ...t, nenoSteps: aiSteps, updatedAt: new Date().toISOString() } : t
          ));
        }
      } catch { /* keep template/generic fallback */ }
      finally { setIsGeneratingAI(false); }
    }
  };

  const updateTaskStage = (taskId: string, newStage: Stage) =>
    setTasks(prev => prev.map(t =>
      t.id === taskId
        ? { ...t, stage: newStage, revolutionScore: STAGE_SCORES[newStage], updatedAt: new Date().toISOString() }
        : t
    ));

  const addNanoLog = (taskId: string, text: string, isVoice: boolean) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const log: NanoLog = { id: uuidv4(), timestamp: new Date().toISOString(), text, stageAtEntry: t.stage, isVoice };
      return { ...t, logs: [...t.logs, log], updatedAt: new Date().toISOString() };
    }));

  const deleteTask = (taskId: string) =>
    setTasks(prev => prev.filter(t => t.id !== taskId));

  // ── Rich NenoStep functions ───────────────────────────────
  const addNenoStep = (taskId: string, name: string) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const step: NenoStep = {
        id: uuidv4(), order: t.nenoSteps.length, phase: 'Execution', name,
        description: '', status: 'Not Started', priority: 'Medium',
        assignedTo: t.assignedTo, assignedRole: t.assignedRole,
        progress: 0, estimatedDays: 1, deadline: '', dependencies: [],
        approvalRequired: false, approvalStatus: 'Not Required',
        approvedBy: '', notes: '', activities: [],
      };
      return { ...t, nenoSteps: [...t.nenoSteps, step], updatedAt: new Date().toISOString() };
    }));

  const updateNenoStep = (taskId: string, stepId: string, updates: Partial<NenoStep>) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        nenoSteps: t.nenoSteps.map(s => s.id === stepId ? { ...s, ...updates } : s),
        updatedAt: new Date().toISOString(),
      };
    }));

  const deleteNenoStep = (taskId: string, stepId: string) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const remaining = t.nenoSteps.filter(s => s.id !== stepId).map((s, i) => ({ ...s, order: i }));
      return { ...t, nenoSteps: remaining, updatedAt: new Date().toISOString() };
    }));

  const reorderNenoSteps = (taskId: string, newOrderIds: string[]) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const reordered = [...t.nenoSteps]
        .sort((a, b) => newOrderIds.indexOf(a.id) - newOrderIds.indexOf(b.id))
        .map((s, i) => ({ ...s, order: i }));
      return { ...t, nenoSteps: reordered, updatedAt: new Date().toISOString() };
    }));

  const addStepActivity = (
    taskId: string, stepId: string, text: string,
    actor: string, type: StepActivity['type']
  ) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const activity: StepActivity = {
        id: uuidv4(), timestamp: new Date().toISOString(), actor, text, type,
      };
      return {
        ...t,
        nenoSteps: t.nenoSteps.map(s =>
          s.id === stepId ? { ...s, activities: [...s.activities, activity] } : s
        ),
        updatedAt: new Date().toISOString(),
      };
    }));

  // ── Legacy aliases (keep old components working) ──────────
  const addNenoTask = addNenoStep;

  const toggleNenoTask = (taskId: string, stepId: string) =>
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        nenoSteps: t.nenoSteps.map(s =>
          s.id === stepId
            ? { ...s, status: s.status === 'Done' ? 'Not Started' : 'Done', progress: s.status === 'Done' ? 0 : 100 }
            : s
        ),
        updatedAt: new Date().toISOString(),
      };
    }));

  const deleteNenoTask = deleteNenoStep;
  const reorderNenoTasks = reorderNenoSteps;

  // ── Overall progress ──────────────────────────────────────
  const overallProgress = tasks.length === 0
    ? 0
    : tasks.reduce((sum, t) => sum + t.revolutionScore, 0) / tasks.length;

  return (
    <TaskContext.Provider value={{
      tasks, isGeneratingAI,
      addTask, updateTaskStage, addNanoLog, deleteTask,
      addNenoStep, updateNenoStep, deleteNenoStep, reorderNenoSteps, addStepActivity,
      addNenoTask, toggleNenoTask, deleteNenoTask, reorderNenoTasks,
      overallProgress,
    }}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used within TaskProvider');
  return ctx;
};
