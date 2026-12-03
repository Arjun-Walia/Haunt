/**
 * Every illustration the UI expects. Until a file exists at `src`, the UI renders
 * a labelled placeholder (components/ui/asset-slot.tsx). The prompts to generate
 * each one are in ASSETS.md.
 */
export interface AssetSpec {
  key: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Short brief shown inside the placeholder. */
  brief: string;
}

export const ASSETS = {
  heroGhost: {
    key: "heroGhost",
    src: "/assets/scene/ghost-hero.webp",
    width: 1000,
    height: 1250,
    alt: "A ghost in blue-striped pyjamas peering through a magnifying glass at a glowing browser window",
    brief: "Ghost in striped pyjamas, magnifier, glowing orange browser. Transparent bg.",
  },
  lamp: {
    key: "lamp",
    src: "/assets/scene/lamp.webp",
    width: 520,
    height: 1400,
    alt: "A tall orange floor lamp",
    brief: "Tall orange arc floor lamp, light on. Transparent bg.",
  },
  planter: {
    key: "planter",
    src: "/assets/scene/foot-planter.webp",
    width: 640,
    height: 820,
    alt: "A plant growing out of a ceramic planter shaped like a foot",
    brief: "Cream ceramic foot-shaped planter with a leafy plant. Transparent bg.",
  },
  browserGlow: {
    key: "browserGlow",
    src: "/assets/scene/browser-glow.webp",
    width: 1400,
    height: 900,
    alt: "A glowing orange browser window floating in the dark",
    brief: "Close-up glowing orange browser window, three dots, soft bloom.",
  },
  swarm: {
    key: "swarm",
    src: "/assets/scene/swarm.webp",
    width: 1600,
    height: 1000,
    alt: "Three small ghosts exploring floating web page wireframes",
    brief: "Three ghosts drifting between floating page wireframes. Transparent bg.",
  },
  wren: {
    key: "wren",
    src: "/assets/personas/wren.webp",
    width: 800,
    height: 800,
    alt: "Wren, the first-timer ghost, holding a paper map upside down",
    brief: "Wren: lost-tourist ghost with a map + bucket hat. Cream tint.",
  },
  dash: {
    key: "dash",
    src: "/assets/personas/dash.webp",
    width: 800,
    height: 800,
    alt: "Dash, the hurried ghost, sprinting with a coffee cup",
    brief: "Dash: ghost mid-sprint, coffee + phone, speed lines. Orange tint.",
  },
  tabby: {
    key: "tabby",
    src: "/assets/personas/tabby.webp",
    width: 800,
    height: 800,
    alt: "Tabby, the keyboard-only ghost, hugging a mechanical keyboard",
    brief: "Tabby: ghost hugging a keyboard, Tab key glowing. Sky-blue tint.",
  },
  emptyRuns: {
    key: "emptyRuns",
    src: "/assets/empty/no-runs.webp",
    width: 900,
    height: 700,
    alt: "A ghost waiting patiently beside an empty browser window",
    brief: "Ghost sitting beside a blank browser window, waiting.",
  },
  authDoor: {
    key: "authDoor",
    src: "/assets/auth/door.webp",
    width: 900,
    height: 1200,
    alt: "A ghost peeking out from behind a half-open door, lamp light spilling out",
    brief: "Ghost peeking from a half-open door, warm lamp light. Tall.",
  },
  reportStamp: {
    key: "reportStamp",
    src: "/assets/report/stamp.webp",
    width: 600,
    height: 600,
    alt: "A round rubber stamp reading 'haunted & tested'",
    brief: "Round ink stamp 'HAUNTED & TESTED' with a tiny ghost.",
  },
  door: {
    key: "door",
    src: "/assets/scene/door-plinth.webp",
    width: 800,
    height: 1100,
    alt: "A small freestanding door on a white plinth, slightly ajar",
    brief: "Freestanding door on a white plinth, ajar, warm light inside. Transparent bg.",
  },
  errand: {
    key: "errand",
    src: "/assets/scene/errand-note.webp",
    width: 800,
    height: 900,
    alt: "A ghost holding up a handwritten shopping-list note",
    brief: "Ghost holding up a handwritten note with one errand. Transparent bg.",
  },
  hover: {
    key: "hover",
    src: "/assets/scene/hover-ghost.webp",
    width: 900,
    height: 1100,
    alt: "A ghost with one finger hovering over a huge red button, unsure",
    brief: "Ghost hovering a finger over a giant red button, hesitant. Transparent bg.",
  },
  spotlight: {
    key: "spotlight",
    src: "/assets/scene/spotlight-ghost.webp",
    width: 700,
    height: 1100,
    alt: "A tired ghost standing alone in a spotlight, holding a wilted flower",
    brief: "Tired ghost alone in a spotlight, wilted rose. Transparent bg.",
  },
  flag: {
    key: "flag",
    src: "/assets/scene/flag.webp",
    width: 500,
    height: 1100,
    alt: "A blue pennant flag on a steel pole",
    brief: "Blue triangular pennant on a tall steel pole. Transparent bg.",
  },
} as const satisfies Record<string, AssetSpec>;

export type AssetKey = keyof typeof ASSETS;
export type AssetAvailability = Record<AssetKey, boolean>;
