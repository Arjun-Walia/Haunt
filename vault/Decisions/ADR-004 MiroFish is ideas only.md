---
status: accepted
date: 2026-12-03
tags: [adr, licensing]
---
# ADR-004 MiroFish is ideas only

[MiroFish](https://github.com/666ghj/MiroFish) is AGPL-3.0, Python (Flask) + Vue. Copying its code would make Haunt AGPL and would not fit a TypeScript stack anyway.

Borrowed **ideas** only:
- generated personas with their own temperament → `lib/agent/personas.ts`
- a simulation that streams agent actions → `lib/runs/orchestrator.ts`
- a report agent that reads the whole simulation → `lib/runs/reporter.ts`
- talking to an agent after the run → "Interview a ghost" (`/api/runs/[id]/interview`)

All code in this repo is written fresh.
