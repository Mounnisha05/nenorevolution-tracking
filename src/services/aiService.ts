import { GoogleGenAI } from '@google/genai';
import type { NenoStep, StepPhase, StepPriority } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { WORKFLOW_TEMPLATES, findTemplateKey } from './workflowTemplates';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (API_KEY && API_KEY !== 'your_gemini_api_key_here') {
  ai = new GoogleGenAI({ apiKey: API_KEY });
}

// ── Convert template steps → NenoStep objects ──────────────
function templateToSteps(key: string, assignedTo: string, assignedRole: string): NenoStep[] {
  return (WORKFLOW_TEMPLATES[key] || []).map((t, i): NenoStep => ({
    id: uuidv4(), order: i,
    phase: t.phase, name: t.name, description: t.description,
    status: 'Not Started', priority: t.priority,
    assignedTo, assignedRole,
    progress: 0, estimatedDays: t.estimatedDays, deadline: '',
    dependencies: i > 0 ? [WORKFLOW_TEMPLATES[key][i - 1].name] : [],
    approvalRequired: t.approvalRequired,
    approvalStatus: t.approvalRequired ? 'Pending' : 'Not Required',
    approvedBy: '', notes: '', activities: [],
  }));
}

// ── Public: get fallback steps (used immediately on task create) ──
export function getFallbackNenoSteps(
  taskName: string, category: string,
  assignedTo: string, assignedRole: string
): NenoStep[] {
  const key = findTemplateKey(taskName, category);
  if (key) return templateToSteps(key, assignedTo, assignedRole);

  // Generic 11-step fallback
  const generic: Array<{ phase: StepPhase; name: string; desc: string; priority: StepPriority; days: number; approval?: boolean }> = [
    { phase:'Planning',   name:'Requirement Analysis',  desc:'Gather all requirements from stakeholders',         priority:'High',     days:1 },
    { phase:'Research',   name:'Research & Analysis',   desc:'Deep research into the task domain',                priority:'High',     days:2 },
    { phase:'Approval',   name:'Plan Approval',         desc:'Stakeholder approval on scope and approach',        priority:'Critical', days:1, approval:true },
    { phase:'Execution',  name:'Core Execution',        desc:'Execute the primary deliverables',                  priority:'Critical', days:5 },
    { phase:'Execution',  name:'Secondary Tasks',       desc:'Complete supporting work and documentation',        priority:'High',     days:2 },
    { phase:'Review',     name:'Internal Review',       desc:'Internal quality review of all outputs',            priority:'High',     days:1 },
    { phase:'Testing',    name:'Testing & Validation',  desc:'Test all deliverables against requirements',        priority:'High',     days:2 },
    { phase:'Correction', name:'Revisions & Fixes',     desc:'Address feedback and fix identified issues',        priority:'Medium',   days:1 },
    { phase:'Approval',   name:'Client Approval',       desc:'Client reviews and approves final deliverables',    priority:'Critical', days:1, approval:true },
    { phase:'Delivery',   name:'Final Delivery',        desc:'Deliver final output to client',                    priority:'Critical', days:1 },
    { phase:'Completion', name:'Project Closure',       desc:'Archive, invoice, and formally close the project',  priority:'Low',      days:1 },
  ];
  return generic.map((g, i): NenoStep => ({
    id: uuidv4(), order: i,
    phase: g.phase, name: g.name, description: g.desc,
    status: 'Not Started', priority: g.priority,
    assignedTo, assignedRole,
    progress: 0, estimatedDays: g.days, deadline: '',
    dependencies: i > 0 ? [generic[i - 1].name] : [],
    approvalRequired: g.approval || false,
    approvalStatus: g.approval ? 'Pending' : 'Not Required',
    approvedBy: '', notes: '', activities: [],
  }));
}

// ── AI-powered generation (upgrades fallback after task created) ──
export async function generateNenoStepsWithAI(
  taskName: string, category: string,
  assignedTo: string = '', assignedRole: string = '',
  // Ecotrophy Smart Wizard context
  department?: string, businessGoal?: string, taskPriority?: string
): Promise<NenoStep[]> {

  // 1. Try local template first (instant, most accurate for known categories)
  const key = findTemplateKey(taskName, category);
  if (key) {
    return templateToSteps(key, assignedTo, assignedRole);
  }

  // 2. Fall back to AI for unknown categories
  if (!ai) return [];

  const knownCategories = Object.keys(WORKFLOW_TEMPLATES).join(', ');

  // Build Ecotrophy-specific context string
  const ecotrophyContext = `COMPANY CONTEXT:
- Company: Ecotrophy Innovations Pvt. Ltd. (India)
- Revenue Target: ₹100 Crore within 1 year
- Department: ${department || category}
- Business Goal: ${businessGoal || 'Business Growth'}
- Task Priority: ${taskPriority || 'High'}
- Assignee: ${assignedTo || 'Team'} (${assignedRole || 'Team Member'})

IMPORTANT: Every step MUST directly contribute to the ₹100 Crore revenue goal.
Steps should be hyper-specific to "${department || category}" — not generic.
Include measurable outcomes, KPIs, and business impact in each step description.`;

  const prompt = `You are a senior project manager at Ecotrophy Innovations Pvt. Ltd., a fast-growing Indian digital agency targeting ₹100 Crore revenue.

${ecotrophyContext}

Task: "${taskName}"
Category: "${category}"

Known workflow templates for reference: ${knownCategories}

REQUIREMENTS:
- Generate 12-16 steps covering the COMPLETE process from start to finish
- Steps must be SPECIFIC to "${department || category}" department — not generic boilerplate
- Every step description must mention measurable outcomes or KPIs
- Cover these workflow phases in order: Planning → Research → Approval → Execution → Review → Testing → Correction → Delivery → Follow-up → Completion
- Each step name should be an actionable title (3-6 words)
- Mark client/management-facing checkpoints with approvalRequired: true
- Set realistic estimatedDays for each step based on actual Indian agency timelines

Return ONLY a JSON array — no markdown, no explanation:
[{"phase":"Planning","name":"...","description":"...","priority":"High","estimatedDays":1,"approvalRequired":false,"approvalStatus":"Not Required"},...]

Valid phase values: "Planning"|"Research"|"Approval"|"Execution"|"Review"|"Testing"|"Correction"|"Delivery"|"Follow-up"|"Completion"
Valid priority values: "Critical"|"High"|"Medium"|"Low"`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
    });
    const text = (response.text || '').trim()
      .replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    const parsed: any[] = JSON.parse(text);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];

    return parsed.map((item, i): NenoStep => ({
      id: uuidv4(), order: i,
      phase: (item.phase as StepPhase) || 'Execution',
      name: item.name || `Step ${i + 1}`,
      description: item.description || '',
      status: 'Not Started',
      priority: (item.priority as StepPriority) || 'Medium',
      assignedTo: assignedTo || '',
      assignedRole: assignedRole || '',
      progress: 0,
      estimatedDays: Number(item.estimatedDays) || 1,
      deadline: '',
      dependencies: i > 0 ? [parsed[i - 1].name] : [],
      approvalRequired: Boolean(item.approvalRequired),
      approvalStatus: item.approvalRequired ? 'Pending' : 'Not Required',
      approvedBy: '', notes: '', activities: [],
    }));
  } catch (err) {
    console.error('AI step generation failed:', err);
    return [];
  }
}

// ── Voice transcript correction ─────────────────────────────
export async function correctVoiceTranscriptWithAI(transcript: string): Promise<{
  correctedText: string;
  taskName?: string; category?: string;
  assignedTo?: string; assignedRole?: string; taskNumber?: string;
}> {
  if (!ai) return { correctedText: transcript };

  const prompt = `Fix this voice input for a task manager at Ecotrophy Innovations Pvt. Ltd. and extract fields.
Input: "${transcript}"
Return ONLY JSON: {"correctedText":"...","taskName":"...","category":"...","assignedTo":"...","assignedRole":"...","taskNumber":"..."}`;

  try {
    const response = await ai.models.generateContent({ model: 'gemini-2.0-flash', contents: prompt });
    const text = (response.text || '').trim().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const p = JSON.parse(text);
    return {
      correctedText: p.correctedText || transcript,
      taskName: p.taskName || '', category: p.category || '',
      assignedTo: p.assignedTo || '', assignedRole: p.assignedRole || '',
      taskNumber: p.taskNumber || '',
    };
  } catch {
    return { correctedText: transcript };
  }
}

// Backward compat alias
export const generateNenoTasksWithAI = generateNenoStepsWithAI;
