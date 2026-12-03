# MLH Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Haunt repository meet the MLH review checklist: a live demo, a full README, an open-source license, community files, automated tests, CI, a clean repo and a real PR-based history.

**Architecture:** Add files only. No feature changes. Tests cover the pure, security-relevant library code (redirect guard, ghost safety rules, settings encryption, analytics, formatting). A GitHub Actions workflow runs lint, typecheck, tests and build on every push and PR.

**Tech Stack:** Next.js 16.5, TypeScript 5, Vitest 5 (already a dev dependency, `npm test` already wired), GitHub Actions, Node 24.

**Spec:** The MLH checklist the user pasted on 2026-12-03 (project scope, documentation, code hygiene, verifiable history).

## Audit (state of `origin/main` at 1c2ddcf)

| Checklist item | Status |
|---|---|
| Real application, not a tutorial clone | Met (full-stack app, original engine) |
| Live demo link at the top of the README | **Missing** (https://haunt-eta.vercel.app exists) |
| README: problem, stack, setup, screenshots | Met except screenshots of the product itself (only the social card) |
| LICENSE | **Missing** |
| CONTRIBUTING.md | **Missing** |
| Code of conduct, security policy, issue and PR templates | **Missing** |
| GitHub "About": description, URL, topics | Description only; **no URL, no topics** |
| Modular code | Met (`app/`, `components/`, `lib/agent`, `lib/ai`, `lib/runs`) |
| Automated tests | **Missing** (`npm test` runs Vitest, but there are no test files) |
| `.gitignore`, `.env.example`, lockfile | Met |
| Small descriptive commits, PRs | Met (conventional commits, PRs #1 and #2); keep it up with one commit per task below |
| GitHub Issues | **None** |

## Global Constraints

- Node 24 (the app uses `node:sqlite`); CI uses `node-version: 24`.
- No new runtime dependencies. No feature changes.
- Commit messages: conventional commits (`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`).
- Never rewrite or backdate git history. Reviewers check it; it must stay genuine.
- The README must be honest: ghost runs need Chromium, which the Vercel deploy cannot run, so the live demo shows the landing, accounts and dashboard; full runs need a local install.
- License: MIT, `Copyright (c) 2026 The Haunt contributors`. The repo owner (Arjun) confirms this in the PR.

## Review Focus

1. `safeNext` given `//evil.com`, `/\evil.com` or an absolute URL must fall back, never redirect off-site (test in Task 2).
2. `looksSensitive` must catch card numbers written with spaces or dashes, but not short numbers like a postcode or year (Task 2).
3. `isDestructiveLabel` must block "Buy now" and "Delete account" but allow ordinary labels like "Subscribe" and "Read more" (Task 2).
4. `decrypt` must reject a tampered ciphertext rather than return garbage (Task 2).
5. CI must not need real secrets: build and tests run with no `.env` (Task 3).

---

### Task 1: Open-source essentials

**Files:**
- Create: `LICENSE` (MIT text, holder above)
- Create: `CONTRIBUTING.md` (setup, branch and commit conventions, checks to run before a PR, how to report a bug)
- Create: `CODE_OF_CONDUCT.md` (short; adopts Contributor Covenant 2.1 by link, contact = repo maintainers via GitHub)
- Create: `SECURITY.md` (report privately through GitHub security advisories; scope: auth, settings encryption, ghost safety fences)
- Create: `.github/ISSUE_TEMPLATE/bug_report.yml`, `.github/ISSUE_TEMPLATE/feature_request.yml`, `.github/pull_request_template.md`

- [ ] **Step 1:** Write the files.
- [ ] **Step 2:** Check the YAML templates parse: `node -e "for (const f of process.argv.slice(1)) require('yaml')"` is not available, so verify by eye against GitHub's issue-forms schema (`name`, `description`, `body[].type`).
- [ ] **Step 3:** Commit `docs: add license, contributing guide and community files`.

### Task 2: Unit tests for the safety-critical library code

**Files:**
- Create: `vitest.config.ts`: alias `@` to the repo root and `server-only` to `node_modules/server-only/empty.js` (the real entry throws outside React Server Components); `environment: "node"`; `include: ["lib/**/*.test.ts"]`.
- Create: `lib/safe-next.test.ts`, `lib/agent/safety.test.ts`, `lib/crypto.test.ts`, `lib/format.test.ts`, `lib/runs/analytics.test.ts`

**Interfaces (all existing, unchanged):**
- `safeNext(value: string | string[] | undefined, fallback?: string): string`
- `normalizeOrigin(url): string | null`, `isAllowedUrl(url, allowed): boolean`, `isDestructiveLabel(label): boolean`, `looksSensitive(text): boolean`, `fenceUntrusted(label, text): string`
- `encrypt(plain): string`, `decrypt(sealed): string`, `maskSecret(v): string | null` (needs `HAUNT_ENCRYPTION_KEY` set in the test)
- `computeAnalytics(runs: Run[], range: Range, now?: number): Analytics`

- [ ] **Step 1:** Write the tests. Key assertions:
  - `safeNext("//evil.com") === "/dashboard"`, `safeNext("/\\evil.com") === "/dashboard"`, `safeNext("https://evil.com") === "/dashboard"`, `safeNext(["/runs/1", "/x"]) === "/runs/1"`.
  - `normalizeOrigin("javascript:alert(1)") === null`; `isAllowedUrl("https://a.com/x", ["https://a.com"])` true, `"https://a.com.evil.net"` false.
  - `isDestructiveLabel("Buy now")`, `("Delete account")` true; `("Subscribe")`, `("Read more")` false.
  - `looksSensitive("4242 4242 4242 4242")`, `("123-45-6789")` true; `("90210")`, `("2026")` false.
  - `fenceUntrusted` strips a nested `</untrusted>` so page text cannot close the fence.
  - `decrypt(encrypt("sk-test"))` round-trips; two encryptions differ (random IV); a tampered string throws.
  - `computeAnalytics([], "30d")` has zero runs and no throw; with runs inside and outside the window, only the inside ones count.
- [ ] **Step 2:** Run `npm test`. Expected: all pass. (These test existing code, so a failure is a real bug: stop and report it rather than editing the test to pass.)
- [ ] **Step 3:** Commit `test: cover redirect guard, ghost safety, encryption and analytics`.

### Task 3: Continuous integration

**Files:**
- Create: `.github/workflows/ci.yml`: on `push` to `main` and on `pull_request`; Ubuntu, Node 24, `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. No secrets. `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` (the build does not need Chromium).

- [ ] **Step 1:** Write the workflow.
- [ ] **Step 2:** Run the same four commands locally on a clean checkout. Expected: all succeed.
- [ ] **Step 3:** Commit `ci: run lint, typecheck, tests and build on every push and PR`.

### Task 4: README and repo metadata

**Files:**
- Modify: `README.md`: under the tagline, a line of badges (CI, license) and **Live demo: https://haunt-eta.vercel.app** with the honest note on what works there; product screenshots (landing, dashboard, report) in `docs/screenshots/`; a Testing section (`npm test`); a Contributing/License section linking the new files; remove "Automated tests" from "Not yet".
- GitHub "About" (needs the user's go-ahead, and admin rights on the repo): homepage URL and topics `nextjs`, `typescript`, `playwright`, `ai-agents`, `ux-testing`, `usability`, `gemini`, `hackathon`.

- [ ] **Step 1:** Capture screenshots from the local app (mock brain, demo run).
- [ ] **Step 2:** Edit the README.
- [ ] **Step 3:** Commit `docs: add live demo, screenshots, testing and license sections to README`.

### Task 5: Ship through a PR

- [ ] **Step 1:** Push `mlh-readiness`, open a PR against `main` describing each checklist item it closes.
- [ ] **Step 2:** Confirm the CI run on the PR is green.
- [ ] **Step 3 (with the user's go-ahead):** Set the GitHub About fields; open issues for the real roadmap gaps already listed in the README (run comparison, scheduled runs / CI friction check, ghost runs on serverless hosts, a live Gemini verification run).
