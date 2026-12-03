# Architecture overview

```
app/                 routes: / (film), /log, /sign-in, /sign-up, /dashboard/*, /playground/*, /api/*
components/landing/  Film (Lenis + scene state), Scene, Typed, HUD, index, scenes
components/dashboard monitor/ report/ settings/ auth/ ui/
lib/agent/           types, personas, observe, act, safety, loop, brain, mock-brain, prompts, browser
lib/ai/              client interface, gemini, openai-compatible, queue, callJson (+cache)
lib/runs/            store (SQLite), bus (EventEmitter), orchestrator, reporter, interview
lib/                 env, db, auth, session, settings (encrypted), crypto, assets, landing copy
scripts/             ghost CLI, migrate, import-assets, brand tracing/generation
```

Data: `$HAUNT_DATA_DIR/haunt.db` (auth + runs + events + settings + interviews), screenshots in `runs/<id>/`.

Related: [[Decisions/ADR-001 Stack]], [[Decisions/ADR-002 Auth and storage]]
