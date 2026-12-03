import { z } from "zod";

export const POINTER_ACTIONS = ["click", "type", "scroll_down", "scroll_up", "back", "wait", "done", "give_up"] as const;
export const KEYBOARD_ACTIONS = ["tab", "shift_tab", "enter", "space", "type", "scroll_down", "scroll_up", "back", "wait", "done", "give_up"] as const;
export const ALL_ACTIONS = [...new Set([...POINTER_ACTIONS, ...KEYBOARD_ACTIONS])] as [string, ...string[]];

export type InputMode = "pointer" | "keyboard";
export type Severity = "low" | "medium" | "high" | "critical";
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;

export interface Persona {
  id: string;
  name: string;
  archetype: string;
  tagline: string;
  /** Written in second person; becomes part of the system prompt. */
  temperament: string;
  inputMode: InputMode;
  /** 0-100: how fast frustration builds. Higher = boils over sooner. */
  temper: number;
  color: string;
  custom?: boolean;
}

export interface ElementInfo {
  id: number;
  tag: string;
  role: string;
  name: string;
  type?: string;
  href?: string;
  value?: string;
  disabled: boolean;
  checked?: boolean;
  /** True for elements that look clickable but are not buttons/links/inputs (div with a click handler). */
  fake: boolean;
  focusable: boolean;
  box: { x: number; y: number; w: number; h: number };
}

export interface Observation {
  url: string;
  title: string;
  text: string;
  elements: ElementInfo[];
  focused: { id: number | null; name: string; visibleRing: boolean } | null;
  scroll: { y: number; max: number };
  screenshot: Buffer;
}

/**
 * Model output. Flat on purpose (no unions or nulls) so every provider's JSON mode
 * can follow it: elementId -1 means "no element", empty strings mean "none".
 */
export const DecisionSchema = z.object({
  thought: z.string().max(600).describe("One or two sentences, first person, in character."),
  action: z.enum(ALL_ACTIONS),
  elementId: z.number().int().describe("Numbered element to act on, or -1."),
  text: z.string().max(300).describe("Text to type, or empty."),
  frustrationDelta: z.number().int().min(-20).max(40),
  issueTitle: z.string().max(140).describe("Short UX problem you just hit, or empty."),
  issueSeverity: z.enum(SEVERITIES),
  issueDetail: z.string().max(600).describe("What went wrong and why it matters, or empty."),
});
export type Decision = z.infer<typeof DecisionSchema>;

export interface StepRecord {
  step: number;
  url: string;
  shot: string;
  thought: string;
  action: string;
  target: string | null;
  text: string | null;
  result: string;
  ok: boolean;
  frustration: number;
}

export interface GhostIssue {
  id: string;
  ghostId: string;
  step: number;
  title: string;
  severity: Severity;
  detail: string;
  url: string;
  shot: string;
  source: "ghost" | "detector";
}

export type GhostStatus = "completed" | "gave_up" | "rage_quit" | "out_of_steps" | "stopped" | "error";

export interface GhostResult {
  ghostId: string;
  personaId: string;
  status: GhostStatus;
  steps: StepRecord[];
  issues: GhostIssue[];
  frustration: number;
  dropOffStep: number | null;
  error?: string;
}
