<p align="center">
  <img src="public/assets/brand/haunt-wordmark.svg" alt="Haunt" width="420">
</p>

<p align="center"><strong>Send a swarm of ghost users into your app before real ones arrive.</strong></p>

Give Haunt a URL and a goal. AI personas (Wren the first-timer, Dash who is in a hurry, Tabby who only uses a keyboard) try to complete it in real Chromium browsers while you watch live. You get a friction report: problems ranked by how hard they block the goal, the screenshot where each happened, a suggested fix, and a one-click GitHub issue.

## Quick start

```bash
npm run setup          # install deps, download Chromium, create the database
npm run dev            # http://localhost:3000
```

1. Open http://localhost:3000, create an account (email + password works out of the box).
2. **Dashboard → Settings**: paste a Gemini key, or pick **Mock brain** to try everything with zero API calls.
3. **Dashboard → try the planted-bug demo**: ghosts walk the built-in Lantern Post site, which has three UX bugs on purpose. Open the report, then rerun against `/playground?fixed=1` and watch the score drop.

`.env.local` holds server-wide defaults (copy `.env.example`). Every user can override provider, keys, models, step cap, device, network and allowed sites in **Settings**; keys are stored AES-256-GCM encrypted and never sent back to the browser.

| Variable | What it does |
|---|---|
| `BETTER_AUTH_SECRET`, `HAUNT_ENCRYPTION_KEY` | Session signing and settings encryption. Generate with the one-liner in `.env.example`. |
| `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET` | Optional OAuth sign-in. Buttons appear when both halves are set. |
| `GEMINI_API_KEY`, `HAUNT_AGENT_MODEL`, `HAUNT_REPORT_MODEL` | Default model provider. |
| `DEEPSEEK_API_KEY`, `OPENAI_COMPAT_*` | Text-only alternatives. |
| `HAUNT_RPM` | Shared rate limit across all ghosts (429s back off automatically). |
| `MOCK=1` | Force the scripted mock brain for everyone. |
| `HAUNT_ALLOWED_ORIGINS` | Sites ghosts may visit, on top of each user's list. |

## Commands

| Command | |
|---|---|
| `npm run dev` / `build` / `start` | Next.js app |
| `npm run ghost -- --url … --goal "…" [--persona keyboard-only] [--mock]` | Run ghosts from the terminal |
| `npm run db:migrate` | Create / update the SQLite schema (also runs on server start) |
| `npm run assets:import` | Import generated illustrations from `brand/incoming/` (see [ASSETS.md](ASSETS.md)) |
| `npm run brand:assets` | Rebuild favicon, icons and the social card |
| `npm run typecheck`, `npm run lint` | Checks |

## How it works

```
New run → POST /api/runs → orchestrator → one Chromium context per ghost
ghost loop: observe (screenshot + numbered elements) → model decides (strict JSON)
          → safety guard → act → log → repeat (step cap, give up, or rage-quit at 100)
events → SQLite + SSE /api/runs/:id/stream → live monitor
all ghosts done → reporter (model or heuristics) → /dashboard/runs/:id/report
```

Safety: ghosts only visit allowed origins (top-level navigations elsewhere are aborted), never click pay/delete-style controls, never type card or ID numbers, use a dummy identity, and treat page text as untrusted data.

## Project notes

- Build plan: [PLAN.md](PLAN.md) · Asset brief: [ASSETS.md](ASSETS.md) · Brand: [brand/README.md](brand/README.md)
- Working log, decisions and handover live in the owner's Obsidian vault (`Haunt/` folder), outside the repo.
- Ideas (personas, simulation, report agent, interviewing agents) borrowed from MiroFish; no code copied (it is AGPL-3.0).
