/** Chapters of the landing film. Shared by the HUD crumb, the index overlay and the plain-text reader. */
export interface Chapter {
  id: string;
  mark: string;
  title: string;
  /** Crumb shown in the HUD while this chapter is on screen. */
  crumb: string;
  /** Wall colour used for the index polaroid. */
  wall: string;
}

export const CHAPTERS: Chapter[] = [
  { id: "open", mark: "H", title: "haunt.log", crumb: "", wall: "#0f3ed4" },
  { id: "what", mark: "?", title: "what this is", crumb: "## what this is", wall: "#0f3ed4" },
  { id: "ghosts", mark: "G", title: "the ghosts", crumb: "## the ghosts", wall: "#ffabc8" },
  { id: "door", mark: "1", title: "give them a door", crumb: "### 1. give them a door", wall: "#5d9dc5" },
  { id: "errand", mark: "2", title: "give them an errand", crumb: "### 2. give them an errand", wall: "#a67325" },
  { id: "release", mark: "3", title: "release them", crumb: "### 3. release them", wall: "#004edf" },
  { id: "hesitate", mark: "4", title: "watch them hesitate", crumb: "### 4. watch them hesitate", wall: "#cb9cf8" },
  { id: "friction", mark: "5", title: "feel the friction", crumb: "### 5. feel the friction", wall: "#201e1f" },
  { id: "report", mark: "6", title: "read the report", crumb: "### 6. read the report", wall: "#69b488" },
  { id: "rerun", mark: "7", title: "fix one thing, send them again", crumb: "### 7. fix one thing, send them again", wall: "#ffabc8" },
  { id: "hate", mark: "±", title: "things ghosts hate / love", crumb: "## things ghosts hate", wall: "#f4efe8" },
  { id: "outro", mark: "— g.", title: "every app is haunted. might as well know by whom.", crumb: "— the ghosts", wall: "#201e1f" },
];

export const OPEN_LINES = [
  "a field guide for the people who build the doors.",
  "not a test suite. not a heatmap. not a survey.",
  "written after midnight, by ghosts, mostly.",
];

export const GHOSTS_HATE = [
  "buttons that are secretly divs",
  "errors that only say “something went wrong”",
  "focus rings set to none",
  "checkboxes the size of a crumb",
  "spinners with no end",
  "forms that forget what you typed",
];

export const GHOSTS_LOVE = [
  "labels that say exactly what happens next",
  "one obvious way forward",
  "errors that tell you how to fix them",
  "a page that answers before they ask",
  "being able to leave, and come back",
];

/** The whole landing as plain text, for the reader overlay and /log. */
export const PLAIN_TEXT = `# haunt.log

ghost users for your app · est. 2026

> ${OPEN_LINES.join("\n> ")}

## what this is

A swarm of AI ghosts that walk through your app the way real people would, before real people do. They click. They hesitate. They give up. You watch.

## the ghosts

Three of them, each wanting one small thing.

- Wren, the first-timer. Has never seen your product. Reads every label twice.
- Dash, the one in a hurry. Gives each screen four seconds. Clicks the biggest thing.
- Tabby, keyboard only. Tab, Shift+Tab, Enter, Space. If focus vanishes, so do they.

### 1. give them a door

A URL you own. Ghosts refuse to wander anywhere else.

### 2. give them an errand

One sentence. "Subscribe to the newsletter." "Find the price of the Pro plan." Plain words, the way a person would say it.

### 3. release them

Real browsers, one per ghost. Every. Step. Watched. Screenshot, thought, action, frustration, live.

### 4. watch them hesitate

"Is this the button? It looks like a button." The pause before a click is the most honest data you will ever get.

### 5. feel the friction

Frustration climbs one confusing moment at a time. At a hundred, they leave, like people do.

### 6. read the report

Every problem ranked by how hard it blocks the goal, with the screenshot where it happened and a fix you can paste into a GitHub issue.

### 7. fix one thing, send them again

Then watch the number fall.

## things ghosts hate

${GHOSTS_HATE.map((l) => `- ${l}`).join("\n")}

## things ghosts love

${GHOSTS_LOVE.map((l) => `- ${l}`).join("\n")}

Every app is haunted. Might as well know by whom.

— the ghosts.
`;
