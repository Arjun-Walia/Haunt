/**
 * The landing film, as one master timeline in seconds (the reference's model).
 * Scroll maps to time at RATE viewport-heights per second; holds and walls in the
 * scenes make the page wait for typed lines, like human-md.ai.
 */
export type Tone = "light" | "dark";
export type Enter = "none" | "arch" | "iris" | "wipe" | "fade";

export interface SceneDef {
  id: string;
  /** Length on the master timeline, seconds. */
  dur: number;
  tone: Tone;
  wall: string;
  /** Crumb pill shown in the HUD while the scene is on screen. */
  crumb: string;
  /** Index card title and mark. */
  title: string;
  mark: string;
  /** How this scene appears over the previous one. */
  enter: Enter;
  /** Length of the enter transition (it overlaps the end of the previous scene). */
  enterDur?: number;
  /** Origin for iris enters, as CSS percentages. */
  irisAt?: string;
  /** Illustration shown on the index polaroid. */
  art?: string;
}

/** Viewport heights of scroll per timeline second (desktop / narrow), from the reference. */
export const RATE_DESKTOP = 0.78;
export const RATE_NARROW = 0.62;
/** Scrub lag on top of Lenis, seconds (GSAP scrub: 1.1 in the reference). */
export const SCRUB = 1.1;

export const SCENES: SceneDef[] = [
  { id: "open", dur: 7, tone: "dark", wall: "#0f3ed4", crumb: "", title: "haunt.log", mark: "H", enter: "none", art: "/assets/scene/ghost-hero.webp" },
  { id: "what", dur: 19, tone: "dark", wall: "#0f3ed4", crumb: "## what this is", title: "what this is", mark: "?", enter: "none", art: "/assets/scene/swarm.webp" },
  { id: "ghosts", dur: 17, tone: "light", wall: "#ffabc8", crumb: "## the ghosts", title: "the ghosts", mark: "G", enter: "none", art: "/assets/personas/wren.webp" },
  { id: "door", dur: 13, tone: "light", wall: "#5d9dc5", crumb: "### 1. give them a door", title: "give them a door", mark: "1", enter: "arch", enterDur: 2.4, art: "/assets/scene/door-plinth.webp" },
  { id: "errand", dur: 13, tone: "dark", wall: "#a67325", crumb: "### 2. give them an errand", title: "give them an errand", mark: "2", enter: "iris", enterDur: 2, irisAt: "68% 62%", art: "/assets/scene/errand-note.webp" },
  { id: "release", dur: 15, tone: "dark", wall: "#004edf", crumb: "### 3. release them", title: "release them", mark: "3", enter: "wipe", enterDur: 1.8, art: "/assets/scene/swarm.webp" },
  { id: "hesitate", dur: 15, tone: "light", wall: "#cb9cf8", crumb: "### 4. watch them hesitate", title: "watch them hesitate", mark: "4", enter: "arch", enterDur: 2.4, art: "/assets/scene/hover-ghost.webp" },
  { id: "friction", dur: 16, tone: "dark", wall: "#201e1f", crumb: "### 5. feel the friction", title: "feel the friction", mark: "5", enter: "fade", enterDur: 1.4, art: "/assets/scene/spotlight-ghost.webp" },
  { id: "report", dur: 14, tone: "light", wall: "#69b488", crumb: "### 6. read the report", title: "read the report", mark: "6", enter: "wipe", enterDur: 1.8, art: "/assets/report/stamp.webp" },
  { id: "rerun", dur: 12, tone: "light", wall: "#ffabc8", crumb: "### 7. fix one thing, send them again", title: "fix one thing, send them again", mark: "7", enter: "arch", enterDur: 2.4, art: "/assets/scene/flag.webp" },
  { id: "hate", dur: 18, tone: "light", wall: "#f4efe8", crumb: "± things ghosts hate", title: "things ghosts hate / love", mark: "±", enter: "wipe", enterDur: 1.8 },
  { id: "outro", dur: 11, tone: "dark", wall: "#201e1f", crumb: "— the ghosts", title: "every app is haunted", mark: "— g.", enter: "fade", enterDur: 1.4, art: "/assets/auth/door.webp" },
];

export interface PlacedScene extends SceneDef {
  index: number;
  start: number;
  end: number;
}

/** Scenes with absolute start/end times on the master timeline. */
export function placeScenes(scenes: SceneDef[] = SCENES): { placed: PlacedScene[]; total: number } {
  let t = 0;
  const placed = scenes.map((s, index) => {
    const p = { ...s, index, start: t, end: t + s.dur };
    t += s.dur;
    return p;
  });
  return { placed, total: t };
}
