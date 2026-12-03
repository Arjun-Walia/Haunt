# Responsive Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Haunt page works at 375px, 768px and 1280px with no clipped or unreachable controls, and desktop looks unchanged.

**Architecture:** Mobile-only overrides (Tailwind `max-sm:`/`max-md:` or `md:`-gated classes, plus one `@media (max-width: 639px)` rule in `app/globals.css`). No new components or dependencies.

**Tech Stack:** Next.js 16 (App Router), Tailwind CSS 4, motion/react.

**Spec:** `docs/superpowers/specs/2026-12-03-responsive-layout-design.md`

## Global Constraints

- Desktop (≥1024px) must render identically to `main`.
- Do not edit anything under `app/playground/` (planted demo bugs).
- Do not change film scene timing, `--film-rate`, or scroll choreography.
- No new dependencies.

## Review Focus

- Dashboard account menu on phones: every nav link (runs, new run, settings) and sign out reachable, current page marked with `aria-current="page"`.
- Menu closes after choosing a nav link on phones (otherwise it stays over the new page).
- Long user-supplied text (run URL, goal) on live run / report pages wraps instead of widening the page.
- New-run form on phones: submit button reachable and no field hidden behind it.
- Tablet (768px): header switches to inline pills without overlapping the logo row.

## Verification tool (used by every task)

Layout has no unit tests in this repo; each task is checked in the browser with
this overflow audit at 375px, then 768px and 1280px:

```js
(() => { const W = innerWidth, out = [];
  document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect();
    if (r.width && r.right > W + 2 && e.parentElement.getBoundingClientRect().right <= W + 2 && !e.classList.contains('grain'))
      out.push(e.tagName + '.' + (e.className?.baseVal ?? e.className)); });
  return { scrollW: document.documentElement.scrollWidth, W, offenders: out }; })()
```

Pass = `scrollW === W` and `offenders` empty (the `.grain` texture overlay is decorative and excluded), plus a screenshot that shows nothing overlapping.

---

### Task 1: Phone-width pills and film header

**Files:**
- Modify: `app/globals.css` (after the existing `@media (max-width: 759px)` block)

- [ ] **Step 1:** Audit `/` at 375px. Expected FAIL: `DIV.pointer-events-auto flex items-center gap-1` (watch + index pills) right edge > 375.
- [ ] **Step 2:** Add `@media (max-width: 639px) { .pill { padding: 0 13px; } }` inside `@layer components` so it overrides `.pill`'s `padding: 0 17px` only on phones.
- [ ] **Step 3:** Audit `/` at 375px → PASS for the header row; audit at 1280px → pills still 17px padding.
- [ ] **Step 4:** Commit `fix: tighten pill padding on phones so header rows fit`.

### Task 2: Dashboard header menu on phones

**Files:**
- Modify: `components/dashboard/hud.tsx`

**Interfaces:** reuses the existing `NAV` array and `isMenuOpen` state; no new exports.

- [ ] **Step 1:** Audit `/dashboard` at 375px. Expected FAIL: `DIV.flex items-center gap-1` (nav + account) overflows; "settings" off-screen.
- [ ] **Step 2:** Give the inline `<nav aria-label="Dashboard">` `hidden md:flex`.
- [ ] **Step 3:** In the `role="menu"` panel, before "settings & keys", render `NAV` items as `role="menuitem"` links with `md:hidden`, `aria-current="page"` and the `bg-pink` style when `item.match(pathname)`, each calling `setMenuOpen(false)` on click. Give the existing "settings & keys" item `hidden md:block` so phones show settings once (from `NAV`).
- [ ] **Step 4:** Audit `/dashboard`, `/dashboard/new`, `/dashboard/settings` at 375px → PASS; open the menu, click "new run" → navigates and menu closes; at 768px and 1280px inline pills show and the menu has no duplicate nav links.
- [ ] **Step 5:** Commit `feat: move dashboard nav into the account menu on phones`.

### Task 3: Overview, settings and new-run layouts

**Files:**
- Modify: `app/dashboard/page.tsx:28` (title + range row)
- Modify: `components/settings/settings-form.tsx:96` (mock-forced pill)
- Modify: `components/dashboard/new-run-form.tsx:248-249` (footer)

- [ ] **Step 1:** Audit at 375px. Expected FAIL: `/dashboard` `DIV.flex items-center gap-3` (w≈416); `/dashboard/settings` `SPAN.pill bg-sky…` (w≈483).
- [ ] **Step 2:** `page.tsx:28` → add `flex-wrap`.
- [ ] **Step 3:** Settings pill → on phones allow wrapping: `max-sm:h-auto max-sm:whitespace-normal max-sm:py-2 max-sm:rounded-[18px]`.
- [ ] **Step 4:** New-run footer → sticky only from `md` (`md:sticky md:bottom-4`), and the inner bar `rounded-[24px] md:rounded-full` so the stacked phone layout isn't a pill-shaped blob.
- [ ] **Step 5:** Audit all three at 375/768/1280 → PASS; on `/dashboard/new` at 375px scroll to the end: every field visible, submit button below the form.
- [ ] **Step 6:** Commit `fix: wrap overview, settings and new-run layouts on phones`.

### Task 4: Landing film opening copy

**Files:**
- Modify: `components/film/scenes/opening.tsx:87-99`

- [ ] **Step 1:** Screenshot `/` at 375px. Expected FAIL: the `OPEN_LINES` blockquote runs behind the ghost/lamp props; "est. dec 2026" collides with the "Next chapter" button.
- [ ] **Step 2:** Mobile-only placement: floor `max-md:h-[30vh]`, blockquote `max-md:left-0 max-md:right-0 max-md:bottom-auto max-md:top-0`, small text; footer row `max-md:hidden` for "est. dec 2026" only. If the lines still collide with the props at 375px, hide the blockquote below `md` (the same lines live on `/log`).
- [ ] **Step 3:** Screenshot `/` at 375px and 1280px → copy readable and clear of props on phone; desktop pixel-identical position.
- [ ] **Step 4:** Commit `fix: keep the landing intro copy clear of the props on phones`.

### Task 5: Finish the audit and fix what it finds

**Files:** whatever the audit names (expected: `app/(auth)/layout.tsx`, `components/auth/auth-form.tsx`, `components/analytics/*`, `components/report/*`).

- [ ] **Step 1:** Signed out, audit `/sign-in` and `/sign-up` at 375/768. Signed in, audit every dashboard page at 768, and scroll the overview charts and report at 375.
- [ ] **Step 2:** For each offender, apply the smallest mobile-only class (`flex-wrap`, `min-w-0`, `break-words`, `overflow-x-auto` for tables/charts).
- [ ] **Step 3:** Re-audit → PASS everywhere.
- [ ] **Step 4:** Commit `fix: remaining phone/tablet overflow`.

### Task 6: Full check and PR

- [ ] **Step 1:** `npm run typecheck`, `npm run lint`, `npm test`, `npx next build` → all pass.
- [ ] **Step 2:** Audit every page (`/`, `/log`, `/sign-in`, `/sign-up`, `/dashboard`, `/dashboard/new`, `/dashboard/settings`, `/dashboard/runs/[id]`, `/dashboard/runs/[id]/report`) at 375/768/1280 → PASS.
- [ ] **Step 3:** Push `responsive-layout` and open a PR against `main` with the before/after table and screenshots.
