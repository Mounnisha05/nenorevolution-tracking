import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  collection, doc, updateDoc, deleteDoc, onSnapshot, query, setDoc, getDocs
} from 'firebase/firestore';
import { db } from '../firebase';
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
  addTask: (
    taskNumber: string, name: string, category: string,
    assignedTo: string, assignedRole: string,
    initialStage?: Stage,
    // Smart Wizard extra fields
    department?: string, division?: string, taskPriority?: string,
    deadline?: string, teamMembers?: string[],
    requiresApproval?: boolean, autoGenerateWorkflow?: boolean, manuallyEditable?: boolean
  ) => Promise<void>;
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
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // ── Sync with Firestore ──
  useEffect(() => {
    const q = query(collection(db, 'tasks'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id // Ensure we use the Firestore doc ID
      } as Task));
      setTasks(list);
    });
    return () => unsubscribe();
  }, []);

  // ── Initial Migration (Local -> Cloud) ──
  useEffect(() => {
    const migrate = async () => {
      const snapshot = await getDocs(collection(db, 'tasks'));
      if (snapshot.empty) {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY) || localStorage.getItem('nenorevolution_tasks');
        if (saved) {
          const localTasks: Task[] = JSON.parse(saved);
          for (const task of localTasks) {
            await setDoc(doc(db, 'tasks', task.id), task);
          }
          console.log('Migration complete');
        }
      }
    };
    migrate();
  }, []);

  // Listen for bulk workflow replace/merge from WorkflowUploader
  useEffect(() => {
    const handleReplace = async (e: Event) => {
      const { taskId, steps } = (e as CustomEvent).detail;
      await updateDoc(doc(db, 'tasks', taskId), { nenoSteps: steps, updatedAt: new Date().toISOString() });
    };
    const handleMerge = async (e: Event) => {
      const { taskId, steps } = (e as CustomEvent).detail;
      const target = tasks.find(t => t.id === taskId);
      if (target) {
        await updateDoc(doc(db, 'tasks', taskId), { 
          nenoSteps: [...(target.nenoSteps || []), ...steps], 
          updatedAt: new Date().toISOString() 
        });
      }
    };
    window.addEventListener('neno-replace-steps', handleReplace);
    window.addEventListener('neno-merge-steps', handleMerge);
    return () => {
      window.removeEventListener('neno-replace-steps', handleReplace);
      window.removeEventListener('neno-merge-steps', handleMerge);
    };
  }, [tasks]);

  // ── Add Task ──────────────────────────────────────────────
  const addTask = async (
    taskNumber: string, name: string, category: string,
    assignedTo: string, assignedRole: string,
    initialStage: Stage = 'Not Started',
    // Smart Wizard extra fields
    department?: string, division?: string, taskPriority?: string,
    deadline?: string, teamMembers?: string[],
    requiresApproval?: boolean, autoGenerateWorkflow?: boolean, manuallyEditable?: boolean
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
      // Smart Wizard metadata
      department,
      division,
      taskPriority: (taskPriority as any) || undefined,
      deadline,
      teamMembers,
      requiresApproval,
      autoGenerateWorkflow,
      manuallyEditable,
    };
    
    try {
      await setDoc(doc(db, 'tasks', id), newTask);
    } catch (err) {
      console.error('Firestore task creation failed:', err);
      return; // Stop if we can't create the base task
    }

    // Only call AI if auto-generate is on AND no local template matched
    const shouldCallAI = autoGenerateWorkflow !== false;
    if (!hasTemplate && shouldCallAI) {
      setIsGeneratingAI(true);
      // Run AI generation in background so UI returns immediately
      (async () => {
        try {
          const aiSteps = await generateNenoStepsWithAI(
            name, category, assignedTo, assignedRole,
            department, division, taskPriority
          );
          if (aiSteps.length > 0) {
            await updateDoc(doc(db, 'tasks', id), { nenoSteps: aiSteps, updatedAt: new Date().toISOString() });
          }
        } catch (err) {
          console.error('Background AI generation failed:', err);
        } finally {
          setIsGeneratingAI(false);
        }
      })();
    }
  };

  const updateTaskStage = async (taskId: string, newStage: Stage) =>
    await updateDoc(doc(db, 'tasks', taskId), { 
      stage: newStage, 
      revolutionScore: STAGE_SCORES[newStage], 
      updatedAt: new Date().toISOString() 
    });

  const addNanoLog = async (taskId: string, text: string, isVoice: boolean) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const log: NanoLog = { id: uuidv4(), timestamp: new Date().toISOString(), text, stageAtEntry: target.stage, isVoice };
    await updateDoc(doc(db, 'tasks', taskId), { 
      logs: [...target.logs, log], 
      updatedAt: new Date().toISOString() 
    });
  };

  const deleteTask = async (taskId: string) =>
    await deleteDoc(doc(db, 'tasks', taskId));

  // ── Rich NenoStep functions ───────────────────────────────
  const addNenoStep = async (taskId: string, name: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const step: NenoStep = {
      id: uuidv4(), order: target.nenoSteps.length, phase: 'Execution', name,
      description: '', status: 'Not Started', priority: 'Medium',
      assignedTo: target.assignedTo, assignedRole: target.assignedRole,
      progress: 0, estimatedDays: 1, deadline: '', dependencies: [],
      approvalRequired: false, approvalStatus: 'Not Required',
      approvedBy: '', notes: '', activities: [],
    };
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: [...target.nenoSteps, step], 
      updatedAt: new Date().toISOString() 
    });
  };

  const updateNenoStep = async (taskId: string, stepId: string, updates: Partial<NenoStep>) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const newSteps = target.nenoSteps.map(s => s.id === stepId ? { ...s, ...updates } : s);
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: newSteps, 
      updatedAt: new Date().toISOString() 
    });
  };

  const deleteNenoStep = async (taskId: string, stepId: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const remaining = target.nenoSteps.filter(s => s.id !== stepId).map((s, i) => ({ ...s, order: i }));
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: remaining, 
      updatedAt: new Date().toISOString() 
    });
  };

  const reorderNenoSteps = async (taskId: string, newOrderIds: string[]) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const reordered = [...target.nenoSteps]
      .sort((a, b) => newOrderIds.indexOf(a.id) - newOrderIds.indexOf(b.id))
      .map((s, i) => ({ ...s, order: i }));
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: reordered, 
      updatedAt: new Date().toISOString() 
    });
  };

  const addStepActivity = async (
    taskId: string, stepId: string, text: string,
    actor: string, type: StepActivity['type']
  ) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const activity: StepActivity = {
      id: uuidv4(), timestamp: new Date().toISOString(), actor, text, type,
    };
    const newSteps = target.nenoSteps.map(s =>
      s.id === stepId ? { ...s, activities: [...s.activities, activity] } : s
    );
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: newSteps, 
      updatedAt: new Date().toISOString() 
    });
  };

  // ── Legacy aliases (keep old components working) ──────────
  const addNenoTask = addNenoStep;

  const toggleNenoTask = async (taskId: string, stepId: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;
    const newSteps = target.nenoSteps.map(s =>
      s.id === stepId
        ? { ...s, status: s.status === 'Done' ? 'Not Started' : 'Done', progress: s.status === 'Done' ? 0 : 100 }
        : s
    );
    await updateDoc(doc(db, 'tasks', taskId), { 
      nenoSteps: newSteps, 
      updatedAt: new Date().toISOString() 
    });
  };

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
