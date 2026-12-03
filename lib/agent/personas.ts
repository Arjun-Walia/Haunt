import { z } from "zod";
import type { Persona } from "./types";

export const PRESET_PERSONAS: readonly Persona[] = [
  {
    id: "first-timer",
    name: "Wren",
    archetype: "The first-timer",
    tagline: "Has never seen your product. Reads every label twice.",
    temperament:
      "You have never used this product and have no idea what its words mean. You read headings and labels before acting, you hover over jargon, and you hesitate when two buttons look equally important. Unclear wording, missing hints and surprise errors worry you. You only give up after trying a few honest routes.",
    inputMode: "pointer",
    temper: 35,
    color: "#ECEBE6",
  },
  {
    id: "impatient",
    name: "Dash",
    archetype: "The one in a hurry",
    tagline: "Gives each screen four seconds. Clicks the biggest thing.",
    temperament:
      "You are on your phone between two meetings. You skim, you never read paragraphs, you click the most prominent thing that might work. Spinners, extra steps, modals, long forms and anything that asks you to read make you annoyed fast. If the second attempt fails, you leave.",
    inputMode: "pointer",
    temper: 80,
    color: "#F75713",
  },
  {
    id: "keyboard-only",
    name: "Tabby",
    archetype: "The keyboard-only",
    tagline: "No mouse at all. Tab, Shift+Tab, Enter, Space.",
    temperament:
      "You cannot use a mouse. You move with Tab and Shift+Tab, activate with Enter or Space, and type into whatever has focus. You get frustrated when focus disappears, when the focus ring is invisible, when the tab order jumps around, or when something that looks like a button never receives focus.",
    inputMode: "keyboard",
    temper: 55,
    color: "#8FB3FF",
  },
];

export const PRESET_IDS = PRESET_PERSONAS.map((p) => p.id) as [string, ...string[]];

export const CustomPersonaSchema = z.object({
  name: z.string().trim().min(1).max(24),
  temperament: z.string().trim().min(20).max(800),
  inputMode: z.enum(["pointer", "keyboard"]),
  temper: z.number().int().min(0).max(100),
});
export type CustomPersonaInput = z.infer<typeof CustomPersonaSchema>;

const CUSTOM_COLORS = ["#D2C7AB", "#B9F18C", "#F7A6C9"];

export function customPersona(input: CustomPersonaInput, index: number): Persona {
  return {
    id: `custom-${index + 1}`,
    name: input.name,
    archetype: "Custom ghost",
    tagline: input.temperament.slice(0, 80),
    temperament: input.temperament,
    inputMode: input.inputMode,
    temper: input.temper,
    color: CUSTOM_COLORS[index % CUSTOM_COLORS.length],
    custom: true,
  };
}

export function presetPersona(id: string): Persona | undefined {
  return PRESET_PERSONAS.find((p) => p.id === id);
}

/** Dummy identity every ghost uses when a form asks for personal data. */
export const DUMMY_IDENTITY = {
  name: "Casper Hollow",
  firstName: "Casper",
  lastName: "Hollow",
  email: "casper.hollow@example.com",
  password: "Gh0st-Walk-2026!",
  phone: "555-0100",
  company: "Hollow & Sons",
  city: "Springfield",
  zip: "00000",
} as const;
