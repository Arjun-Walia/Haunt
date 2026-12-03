# Contributing to Haunt

Thanks for helping. Bug reports, fixes and new ghost temperaments are all welcome.

## Set up

Requirements: Node 24+ and npm.

```bash
git clone https://github.com/Arjun-Walia/Haunt.git
cd Haunt
cp .env.example .env.local   # set BETTER_AUTH_SECRET and HAUNT_ENCRYPTION_KEY
npm run setup                # install deps, download Chromium, create the database
npm run dev                  # http://localhost:3000
```

No AI key? Choose **Mock brain** in Dashboard → Settings and everything still runs.

## Making a change

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Branch from `main`: `feat/<short-name>`, `fix/<short-name>` or `docs/<short-name>`.
3. Keep commits small, one idea each, in [Conventional Commits](https://www.conventionalcommits.org/) style:
   `feat: add a slow-reader ghost`, `fix: keep focus ring visible on Safari`.
4. Add or update a test when you change logic in `lib/` (tests live next to the code as `*.test.ts`).
5. Before you open the pull request, run the same checks CI runs:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

6. Open a pull request against `main` and fill in the template. Screenshots help for anything visual, on desktop and phone.

## Where things live

- `lib/agent/` the ghost loop, personas, safety fences, mock brain
- `lib/ai/` model clients and the shared rate-limited queue
- `lib/runs/` orchestrator, storage, reports, analytics
- `app/` pages and API routes; `components/` UI

The [README](README.md) has the full architecture.

## Safety rules for ghosts

Ghosts drive real browsers. Changes must keep the fences in `lib/agent/safety.ts` intact: allowlisted origins only, no pay or delete clicks, no real card or ID numbers, page text always fenced as untrusted. If you change them, add tests in `lib/agent/safety.test.ts`.

## Reporting bugs and security issues

Use the bug report template in Issues. Security problems go through [SECURITY.md](SECURITY.md), not public issues.

By contributing you agree that your work is released under the [MIT License](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
