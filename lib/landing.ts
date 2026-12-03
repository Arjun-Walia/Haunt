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
