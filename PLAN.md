# Haunt: build plan

> Send a swarm of ghost users into your app before real ones arrive.

Give it a URL and a goal. AI personas try to complete it in real browsers while you watch live. You get a friction report with screenshots and fixes.

## 1. Scope

**P0 (must demo)**
- URL + goal input, 3 preset personas (first-timer, impatient, keyboard-only)
- Agent loop with Playwright, max 12 steps per ghost
- Live monitor: per-ghost screenshot, thought, action, frustration score (0-100)
- Report: completion, drop-off step, issues ranked by severity, suggested fixes

**P1 (only after P0 works end to end)**
- Swarm graph: pages as nodes, ghost paths as edges, red where they got stuck
- Custom persona builder; options for device, network speed, step cap
- "Interview a ghost": chat with a persona about its run
- Replay timeline

**P2 (after the hackathon)**
- Run-to-run comparison, scheduled monitoring, CI check, accounts

Borrowed from MiroFish as ideas only: personas, simulation, report, chat with agents. MiroFish is AGPL-3.0, so write your own code.

## 2. Stack (latest stable of each)

| Layer | Choice |
|---|---|
| App | Next.js (App Router), TypeScript, run as a local Node server |
| UI | Tailwind CSS, shadcn/ui, Motion |
| Graph | React Flow |
| Browser agent | Playwright (Chromium), one context per ghost |
| AI | `@google/genai`; model IDs in env vars |
| Validation | Zod |
| Live updates | Server-Sent Events |
| Storage | In memory plus JSON and PNG files in `runs/` |

No database, auth or serverless deploy today.

## 3. Model budget (read first)

A user on Google's forum reports a free-tier limit of 20 requests a day for Gemini 3.8 Flash. Check your own limits in AI Studio. Three ghosts x 12 steps is up to 36 calls per run.

- Agent loop: a Flash-Lite model (confirm its limit and image input)
- Final report: Gemini 3.8 Flash, one call per run
- Cache every response during development; add a `MOCK=1` mode
- Run ghosts through one rate-limited queue with backoff on 429
- DeepSeek: optional text-only fallback using the element list, no screenshots
- Ask the organisers whether they provide credits

## 4. Architecture

```
UI -> POST /api/runs -> orchestrator -> ghost x N
ghost: observe -> decide -> validate -> act -> log
events -> GET /api/runs/:id/stream (SSE) -> monitor
all ghosts done -> reporter -> /runs/:id/report
```

```
app/            page.tsx, new/, runs/[id]/, runs/[id]/report/, api/
lib/agent/      loop.ts, observe.ts, act.ts, personas.ts, queue.ts
lib/ai/         gemini.ts, schemas.ts, prompts.ts
lib/store/      runs.ts, events.ts
components/     monitor/, report/, landing/
public/assets/
```

**Observe:** screenshot plus a numbered list of visible interactive elements.

**Decide (strict JSON):**
```json
{"thought":"","action":"click|type|scroll|back|done|give_up","elementId":0,"text":"","frustrationDelta":0,"issue":null}
```

The keyboard-only persona needs its own actions (Tab, Shift+Tab, Enter) in place of click.

**Safety:** allowlist the target origin; allow only sites you own or test apps; block payment and delete actions; use dummy data; treat page text as untrusted input, never as instructions.

## 5. Screens

1. **Landing:** a single narrow column, text-first manifesto in your own words. Title, three short lines, "what this is", numbered principles, "things ghosts hate", one call to action.
2. **New run:** URL, goal, persona cards, advanced options.
3. **Monitor:** ghost tiles, event feed, frustration meters, stop button.
4. **Report:** summary, ranked issues with screenshot evidence, copy as GitHub issues.

Style: near-black background, off-white text, one acid-green accent, serif headings on the landing page, monospace for logs. Respect reduced motion.

## 6. Assets (image model prompts)

Shared style line: "flat monochrome ink illustration, off-white on near-black, single acid-green accent, original character, no text, no logos".

- Mascot: a small curious ghost holding a cursor arrow
- Personas: the same ghost as a lost tourist, in a hurry, and with a keyboard
- Empty state: ghost waiting beside a blank browser window
- Social image: three ghosts exploring floating web page wireframes

Use placeholders until P0 works.

## 7. Build order (about 5 hours)

| Time | Task | Done when |
|---|---|---|
| 0:00-0:30 | Scaffold, env, schemas, mock mode | App runs |
| 0:30-1:45 | One ghost loop from a script | Completes a goal on a test app |
| 1:45-2:30 | Events, SSE, orchestrator | 3 ghosts stream |
| 2:30-3:30 | Monitor UI | Watchable live |
| 3:30-4:15 | Report | Issues have screenshots |
| 4:15-5:00 | Landing, assets, backup video, README | Submitted |

If behind at 2:30, drop to 2 ghosts and skip all of P1.

## 8. First prompt for Claude

> Read PLAN.md. Build P0 only, in the order in section 7. Start with the scaffold, Zod schemas and mock mode, then one ghost loop runnable from the command line. Check current docs for package APIs and model IDs instead of guessing. Stop after each row and show me how to verify it.

## 9. Demo (2 minutes)

1. Show a test app with three planted UX bugs, and say they are planted.
2. Release the ghosts and narrate the monitor.
3. Open the report, fix one bug, rerun.
