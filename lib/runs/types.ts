import { z } from "zod";
import type { RunStatus } from "../agent/events";
import { CustomPersonaSchema, PRESET_IDS } from "../agent/personas";
import type { GhostStatus, Persona, Severity } from "../agent/types";

export const NewRunSchema = z
  .object({
    url: z.string().trim().url().max(2000),
    goal: z.string().trim().min(8, "Describe the goal in a sentence.").max(400),
    personas: z.array(z.enum(PRESET_IDS)).max(3).default([]),
    customPersonas: z.array(CustomPersonaSchema).max(2).default([]),
    maxSteps: z.number().int().min(3).max(40).optional(),
    viewport: z.enum(["desktop", "mobile"]).optional(),
    network: z.enum(["fast", "slow-3g"]).optional(),
  })
  .refine((v) => v.personas.length + v.customPersonas.length >= 1, { message: "Pick at least one ghost.", path: ["personas"] })
  .refine((v) => v.personas.length + v.customPersonas.length <= 4, { message: "Four ghosts at most per run.", path: ["personas"] });
export type NewRunInput = z.infer<typeof NewRunSchema>;

export interface RunGhost {
  ghostId: string;
  persona: Persona;
  status: GhostStatus | "waiting" | "walking";
  frustration: number;
  steps: number;
  dropOffStep: number | null;
  error?: string;
}

export interface RunOptions {
  maxSteps: number;
  viewport: "desktop" | "mobile";
  network: "fast" | "slow-3g";
  provider: string;
  agentModel: string;
}

export interface ReportIssue {
  id: string;
  title: string;
  severity: Severity;
  detail: string;
  fix: string;
  ghosts: string[];
  evidence: { ghostId: string; step: number; shot: string; url: string }[];
  githubIssue: string;
}

export interface Report {
  generatedBy: "model" | "heuristic";
  headline: string;
  summary: string;
  frictionScore: number;
  completionRate: number;
  ghosts: { ghostId: string; name: string; status: string; frustration: number; steps: number; dropOffStep: number | null; verdict: string }[];
  issues: ReportIssue[];
  createdAt: number;
}

export interface Run {
  id: string;
  userId: string;
  url: string;
  goal: string;
  status: RunStatus;
  options: RunOptions;
  ghosts: RunGhost[];
  report: Report | null;
  error: string | null;
  createdAt: number;
  finishedAt: number | null;
}

export const SEVERITY_RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
