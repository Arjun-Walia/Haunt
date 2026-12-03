<p align="center">
  <img src="public/assets/brand/haunt-wordmark.svg" alt="Haunt" width="420">
</p>

<p align="center"><strong>Send a swarm of ghost users into your app before real ones arrive.</strong></p>

<p align="center">
  <a href="https://haunt-eta.vercel.app"><strong>Live demo</strong></a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#getting-started">Run it locally</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/Arjun-Walia/Haunt/actions/workflows/ci.yml"><img src="https://github.com/Arjun-Walia/Haunt/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D24-339933.svg" alt="Node 24+">
</p>

<p align="center">
  <img src="public/og.png" alt="Haunt: a ghost in striped pyjamas inspecting a glowing browser window" width="640">
</p>

Give Haunt a URL and a goal in plain words. AI personas ("ghosts") try to reach that goal in real Chromium browsers while you watch them live: every screenshot, every thought, every click, and how frustrated they are getting. When they finish, you get a friction report: problems ranked by how hard they block the goal, the screenshot where each one happened, a concrete fix, and a one-click GitHub issue.

> **Live demo: https://haunt-eta.vercel.app.** Watch the landing film, create an account and explore the dashboard and settings. Ghost runs drive a real Chromium browser, which Vercel's serverless functions cannot host, so to see ghosts walk a site, [run Haunt locally](#getting-started). It takes about five minutes and needs no API key (choose **Mock brain** in Settings).

---

## Contents

- [Why we built it](#why-we-built-it)
- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Meet the ghosts](#meet-the-ghosts)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [AI models](#ai-models)
- [Safety](#safety)
- [The landing page](#the-landing-page)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Commands](#commands)
- [HTTP API](#http-api)
- [Status and roadmap](#status-and-roadmap)
- [Contributing and license](#contributing-and-license)
- [Credits](#credits)

---

## Why we built it

Most usability problems are found by the first real users, after launch, one support ticket at a time. Usability testing with people is slow and expensive, analytics only show *that* people dropped off, not *why*, and automated tests check that a button exists, not whether anyone can find it.

The most honest signal in UX is the pause before a click: the moment someone hesitates, rereads a label, or gives up. Haunt makes that moment visible before launch. Each ghost has a temperament (a first-timer who reads everything, someone in a hurry, someone who can only use a keyboard), so the same page gets judged the way different people would judge it. You watch where they hesitate, and you get a list of what to fix first.

## What it does

| | |
|---|---|
| **Run** | Point Haunt at a page you own, write the errand ("Subscribe to the newsletter"), pick ghosts, press go. |
| **Watch live** | One tile per ghost: latest screenshot, its thought in its own words, the action it took, a frustration meter, and a streaming log. |
| **Report** | Friction score, completion rate, problems ranked by severity with screenshot evidence and a suggested fix, copy-as-GitHub-issue, a map of where each ghost walked, a step-by-step replay. |
| **Interview a ghost** | Ask a ghost about its own run ("Where did you almost give up?"). It answers in character from its own log. |
| **Analytics** | Friction over time, which ghosts make it, issues by severity, where ghosts quit, problems that keep coming back, per-site best and latest. |
| **Configure** | Each user sets provider, API keys, models, step cap, device, network speed and allowed sites in Settings. Keys are encrypted and never sent back to the browser. |

A demo target ships with the app: **Lantern Post** (`/playground`), a small newsletter site with three UX bugs planted on purpose. `/playground?fixed=1` serves the repaired version, so you can show the before-and-after in one minute.

## Screenshots

| | |
|---|---|
| ![The landing film: a ghost in striped pyjamas with a magnifying glass under a lamp](docs/screenshots/landing.png) | ![The overview dashboard: friction, completion, blocking issues and steps, with charts per ghost](docs/screenshots/dashboard.png) |
| **Landing film.** A scroll-driven story of what Haunt does. | **Overview.** Friction over time, which ghosts make it, where they quit. |

![A friction report: 3 of 3 ghosts did not make it, friction 48, with a card per ghost](docs/screenshots/report.png)

**Report.** The verdict, friction score and each ghost's walk, followed by ranked problems with screenshot evidence and fixes. (A demo run against Lantern Post with the mock brain.)

## Meet the ghosts

| Ghost | Temperament | Input | What it catches |
|---|---|---|---|
| **Wren**, the first-timer | Has never seen your product. Reads every label twice, worries about surprise errors. | mouse + keys | Unclear wording, two buttons that look equally important, missing hints |
| **Dash**, in a hurry | Four seconds per screen, clicks the biggest thing, leaves at the second failure. | mouse + keys | Extra steps, slow pages, long forms, weak calls to action |
| **Tabby**, keyboard only | No mouse. Tab, Shift+Tab, Enter, Space. | keyboard | Fake buttons, invisible focus rings, broken tab order |

You can add up to two custom ghosts per run (name, temperament in plain words, input mode, temper).

## How it works

Each ghost runs this loop until it finishes, gives up, rage-quits at 100 frustration, or hits the step cap:

```mermaid
flowchart LR
    O[Observe<br/>screenshot + numbered<br/>interactive elements<br/>+ page text] --> D[Decide<br/>model returns strict JSON:<br/>thought, action, target,<br/>frustration, issue]
    D --> V[Validate<br/>Zod schema, allowed<br/>actions for this ghost]
    V --> G[Guard<br/>allowlisted origin, no pay/delete,<br/>no card or ID numbers]
    G --> A[Act<br/>Playwright click / type /<br/>tab / scroll / back]
    A --> L[Log<br/>screenshot, step, issues<br/>→ Postgres + live stream]
    L --> O
```

- **Observe.** A script in the page tags every visible interactive element with a number and records its role, accessible name, size, focusability and whether it is a "fake" button (a `div` with a click handler). Haunt also reads what has keyboard focus and whether a focus ring is visible.
- **Decide.** The model gets the ghost's temperament, the goal, the last six steps, the numbered element list and the screenshot, and must answer in a fixed JSON shape. Page text is wrapped in `<untrusted>` tags so the model treats it as data, never as instructions.
- **Detect.** Besides what the ghost reports, Haunt flags problems itself: going in circles, controls that stop responding, slow responses after an action.
- **Report.** When every ghost is done, a report model merges duplicate notes, ranks them and writes one implementable fix each. Without a model, a heuristic report is produced instead.

## Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser (Next.js client)"]
        Land[Landing film]
        Dash[Dashboard + analytics]
        New[New run form]
        Mon[Live monitor]
        Rep[Report + interview]
        Set[Settings]
    end

    subgraph Server["Next.js 16 server (Node)"]
        Auth[Better Auth<br/>email, GitHub, Google]
        API["/api/runs, /api/settings"]
        SSE["/api/runs/:id/stream (SSE)"]
        Orch[Orchestrator]
        Ghost["Ghost loop × N"]
        AI[Model clients<br/>+ rate-limited queue]
        Reporter[Reporter]
        Bus[Event bus]
    end

    subgraph Local["Storage"]
        DB[(Postgres, e.g. Supabase<br/>users, sessions, settings,<br/>runs, events, interviews)]
        Shots[(Screenshots<br/>data/runs/:id)]
        Chrome[Chromium<br/>one context per ghost]
    end

    LLM[(Gemini API · DeepSeek ·<br/>any OpenAI-compatible)]

    New -->|POST /api/runs| API --> Orch
    Orch --> Ghost --> Chrome
    Ghost --> AI --> LLM
    Ghost -->|events| Bus
    Bus --> DB
    Bus --> SSE --> Mon
    Ghost --> Shots
    Orch --> Reporter --> AI
    Reporter --> DB
    Rep --> API
    Set --> API
    Dash --> DB
    Auth --> DB
```

**Request path of a run.**

1. `POST /api/runs` validates the body with Zod, checks the target origin is allowed for this user and that the chosen provider has a key, stores the run and returns its id immediately.
2. The orchestrator launches one Chromium, gives each ghost its own isolated browser context (desktop or phone viewport, optional slow-3G throttling), and runs the ghosts in parallel.
3. Every step emits events (`thinking`, `step`, `issue`, `ghost_status`, `run_status`, `log`). Each event is written to Postgres with a sequence number and published on an in-process bus.
4. The monitor opens an `EventSource` on `/api/runs/:id/stream`. The stream replays everything after `Last-Event-ID`, then forwards live events, so a reload or a dropped connection never loses a step.
5. When all ghosts end, the reporter writes the report and the stream closes with `run_status: done`.

**Model calls.** All ghosts on the same provider account share one rate-limited queue (requests per minute is configurable) with exponential backoff on 429 and 5xx that honours `Retry-After`. Replies are validated against the schema; an invalid reply gets one self-correcting retry. In development, responses are cached by model, prompt and screenshot.

**Data.** Accounts, settings, runs, events and interviews live in Postgres at `DATABASE_URL` (Supabase in production), so every server instance shares them. Screenshots stay on disk in `data/runs/<id>/`. Screenshots are served only through an authenticated route that checks the run belongs to you. Per-user settings are one AES-256-GCM encrypted blob; API keys are shown back only as `••••last4`.

## AI models

| Provider | Ghost steps | Report and interviews | Sees screenshots |
|---|---|---|---|
| **Google Gemini** (default) via `@google/genai` | `gemini-3.5-flash-lite` | `gemini-3.8-flash` | Yes, image part + `responseJsonSchema` structured output |
| **DeepSeek** | `deepseek-flash` | `deepseek-v4-pro` | Yes for Flash (falls back to text-only if an image is rejected) |
| **Any OpenAI-compatible** `/chat/completions` endpoint | your model | your model | No, element list + page text |
| **Mock brain** | scripted | heuristic | No API calls at all |

Gemini is the default provider. Each ghost step sends the screenshot as an inline image and asks for a reply that must match the decision schema (`responseJsonSchema`, generated from the Zod schema), so a step is one call with no parsing guesswork. The report model reads every ghost's full path and the raw issues, merges duplicates and writes fixes. Settings can list the models your key can use, and every model name is editable.

The mock brain is a real heuristic, not canned replies: it follows the goal's words, fills forms with a dummy identity, tabs like a keyboard user, and catches fake buttons, invisible focus, vague errors and tiny targets. It makes the whole app demo-able with no key.

**Verified so far:** a live DeepSeek run on Lantern Post with three ghosts took 2 min 44 s. Wren and Dash subscribed in 6 steps; Tabby rage-quit at step 10 after correctly identifying "Get the letter" as a non-focusable `div` and flagging the invisible focus ring. The report model merged 13 raw notes into 4 ranked issues.

## Safety

Ghosts drive a real browser, so they are fenced in:

- **Allowed sites only.** Top-level navigation to any origin outside the server's and the user's allowlist is aborted in Playwright. A ghost that lands off-site is pulled back.
- **No irreversible actions.** Clicks and Enter on controls labelled pay, buy, checkout, delete, close account, transfer and similar are refused.
- **No real personal data.** Ghosts fill forms with a fixed dummy identity; typed text that looks like a card number or ID number is refused.
- **Prompt-injection hardening.** Page text and element names reach the model inside `<untrusted>` tags, with an explicit rule that they are never instructions.
- **No downloads, no permissions.** Contexts have downloads, geolocation and notifications off and service workers blocked.
- **Accounts.** Better Auth sessions in httpOnly cookies, rate-limited auth endpoints, every server read checks the session, every run read is scoped to its owner.

## The landing page

The landing page is a scroll-driven film modelled on the scroll engine of [human-md.ai](https://www.human-md.ai/) (its visual system and motion, with Haunt's own words and illustrations):

- One fixed stage and a **master clock in seconds**. Scroll position maps to film time at 0.78 viewport heights per second (0.62 on narrow screens); the displayed time trails the scroll by a 1.1 s scrub.
- **Lenis** smooth scroll with `duration 1.7` and an exponential ease-out.
- **Beats and walls.** Typed lines play at their own pace when you reach them; the wheel brakes within 360 px and waits until the line is typed. Scrolling back reverses them.
- **Camera transitions** between rooms: the opening room tilts away as the title letters scatter, a giant pink "ghosts" rises with the three ghosts inside its letters and the camera flies through it, then arch, iris, wipe and fade reveals.
- A pill HUD with a chapter crumb, an index of polaroids, and the whole page as plain text at `/log`. Respects reduced motion.

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5 |
| Styling and motion | Tailwind CSS 4.3, Motion 14, Lenis 1.3 |
| Charts and graphs | Hand-built SVG charts, React Flow 13 (swarm graph) |
| Browser automation | Playwright 1.65 (Chromium) |
| AI | Google Gemini API (`@google/genai` 3.7), DeepSeek API, OpenAI-compatible APIs |
| Auth | Better Auth 1.7 (email + password, GitHub and Google OAuth) |
| Data | PostgreSQL through `pg` (Supabase in production) |
| Validation | Zod 4 |
| Live updates | Server-Sent Events |
| Images | sharp (icon pipeline, asset import), potrace (wordmark tracing) |

## Project structure

```
app/
  page.tsx                 landing film
  log/                     the landing as plain text
  (auth)/sign-in, sign-up  auth screens
  dashboard/               overview (analytics), new run, live monitor, report, settings
  playground/              Lantern Post, the demo target with planted bugs
  api/auth/[...all]        Better Auth handler
  api/runs/                create/list, detail, stop, SSE stream, screenshots, interview
  api/settings/            read/update settings, list models
components/
  film/                    landing engine (clock, walls, beats), HUD, typing, scenes
  analytics/               KPI tiles and charts
  monitor/  report/  settings/  dashboard/  auth/  ui/
lib/
  agent/                   personas, observe, act, safety, loop, prompts, mock brain, browser
  ai/                      Gemini and OpenAI-compatible clients, rate-limited queue, JSON calls
  runs/                    orchestrator, store, event bus, reporter, analytics, interview
  auth.ts  session.ts  settings.ts  crypto.ts  db.ts  env.ts  film-script.ts
scripts/                   ghost CLI, migrations, asset import, brand pipeline
public/                    icons, social card, brand files, illustrations
```

## Getting started

Requirements: Node 24+, npm, a Postgres database (a free [Supabase](https://supabase.com) project works), Windows, macOS or Linux.

```bash
git clone https://github.com/Arjun-Walia/Haunt.git
cd Haunt
cp .env.example .env.local     # then fill in DATABASE_URL, BETTER_AUTH_SECRET and HAUNT_ENCRYPTION_KEY
npm run setup                  # install deps, download Chromium, create the database
npm run dev                    # http://localhost:3000
```

1. Open http://localhost:3000 and create an account.
2. **Dashboard → Settings**: paste a Gemini (or DeepSeek) key, or choose **Mock brain** to run with no key.
3. **Dashboard → demo run**: the ghosts walk Lantern Post and find its planted bugs. Open the report, then run again against `/playground?fixed=1` and watch the friction score drop.

## Configuration

All variables are in `.env.example`. Users can override provider, keys, models, step cap, device, network and allowed sites in Settings.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. On Supabase use **Connect → Transaction pooler** (port 6543) and URL-encode special characters in the password |
| `BETTER_AUTH_URL` | Public URL of the app (auth callbacks) |
| `BETTER_AUTH_SECRET`, `HAUNT_ENCRYPTION_KEY` | Session signing and settings encryption (32+ random characters each) |
| `HAUNT_SIGNUPS_ENABLED` | Allow new email sign-ups |
| `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET` | Optional OAuth; the buttons appear when both halves are set |
| `HAUNT_PROVIDER` | Default provider: `gemini`, `deepseek`, `openai-compatible` or `mock` |
| `GEMINI_API_KEY`, `HAUNT_AGENT_MODEL`, `HAUNT_REPORT_MODEL` | Gemini defaults |
| `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`, `DEEPSEEK_REPORT_MODEL` | DeepSeek defaults |
| `OPENAI_COMPAT_BASE_URL`, `OPENAI_COMPAT_API_KEY`, `OPENAI_COMPAT_MODEL` | Any OpenAI-compatible endpoint |
| `HAUNT_RPM` | Shared requests per minute across all ghosts |
| `MOCK=1` | Force the mock brain for everyone |
| `HAUNT_ALLOWED_ORIGINS` | Extra sites ghosts may visit (the app's own origin is always allowed) |
| `HAUNT_DATA_DIR`, `HAUNT_HEADFUL`, `HAUNT_CACHE` | Folder for screenshots and the dev cache, visible Chromium window, dev response cache |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js app |
| `npm run ghost -- --url <url> --goal "<goal>" [--persona keyboard-only] [--steps 12] [--mock] [--headful]` | Run ghosts from the terminal, no dashboard |
| `npm run db:migrate` | Create or update the Postgres schema at `DATABASE_URL` (also runs on server start) |
| `npm run assets:import` | Convert images in `brand/incoming/` into the illustration slots (see [ASSETS.md](ASSETS.md)) |
| `npm run brand:assets` | Rebuild favicon, app icons and the social card |
| `npm test` | Unit tests (Vitest): redirect guard, ghost safety fences, key encryption, analytics, formatting |
| `npm run typecheck`, `npm run lint` | Checks |

## HTTP API

All routes need a signed-in session and return `{ success, data, error }`.

| Method and route | Purpose |
|---|---|
| `GET /api/runs` · `POST /api/runs` | List your runs · start a run (`url`, `goal`, `personas`, `customPersonas`, `maxSteps`, `viewport`, `network`) |
| `GET /api/runs/:id` · `DELETE /api/runs/:id` | Run detail · delete a run and its screenshots |
| `POST /api/runs/:id/stop` | Stop a run in flight |
| `GET /api/runs/:id/stream` | Server-Sent Events, resumable with `Last-Event-ID` |
| `GET /api/runs/:id/shots/:name` | One screenshot (owner only) |
| `GET/POST /api/runs/:id/interview` | Read or continue an interview with a ghost |
| `GET/PUT /api/settings` · `POST /api/settings/models` | Read or update settings · test the provider and list models |

## Status and roadmap

Working today: accounts, encrypted settings, the ghost engine with four providers, live monitor, reports with evidence, interviews, swarm graph, replay, analytics, the landing film and the demo target. Every push and pull request runs lint, typecheck, unit tests and `next build` in [GitHub Actions](.github/workflows/ci.yml).

Not yet:

- End-to-end tests of a full ghost run in CI (unit tests cover the safety and data logic today).
- A live run on the Gemini API (the integration is built; the runs so far used DeepSeek and the mock brain).
- Run-to-run comparison, scheduled runs and a CI check that fails a build when friction rises.

## Contributing and license

Contributions are welcome: read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, conventions and the checks to run, and follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md).

Haunt is released under the [MIT License](LICENSE).

## Credits

- Visual system and scroll mechanics inspired by [human-md.ai](https://www.human-md.ai/); copy and illustrations are Haunt's own.
- The ideas of personas, a simulation, a report agent and interviewing agents were inspired by [MiroFish](https://github.com/666ghj/MiroFish). No code was copied (it is AGPL-3.0).
- Illustrations generated with ChatGPT from the brief in [ASSETS.md](ASSETS.md). Build plan: [PLAN.md](PLAN.md). Brand files: [brand/README.md](brand/README.md).
- Built with Claude Code.
