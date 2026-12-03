# Responsive layout — design

## Intent

Haunt should be usable on phones and tablets, not only desktop. Today several
dashboard controls are unreachable below ~430px wide. Desktop must look exactly
as it does now.

## Goals

- Every page works at 375px (phone), 768px (tablet) and 1280px (desktop):
  no horizontal scroll, no clipped or unreachable controls, no text running
  behind images.
- The dashboard header (all `/dashboard/*` pages) keeps every link reachable
  on phones.

## Non-goals

- No redesign, new components library or new dependency.
- No change to the landing film's choreography or scroll timing.

## Anti-goals

- Changing desktop layout (≥1024px) in any visible way.
- Touching the `/playground` demo: its UX bugs are planted on purpose
  (`app/playground/bugs.ts`, `?fixed=1`).

## Audit (375px, before)

| Page | Problem |
|---|---|
| All dashboard pages | `DashboardHud` nav pills overflow; "settings" and the account menu are off-screen |
| `/dashboard` | Range filter pills clipped at the right edge |
| `/dashboard/settings` | Status pill (`MOCK=1 is set…`) does not wrap |
| `/dashboard/new` | Floating "release ghosts" bar covers the last form fields |
| `/` landing film | "index" pill clipped at the right; intro copy runs behind the ghost illustration |
| `/dashboard/runs/[id]`, report, `/log` | OK |

## Approach (picked)

Targeted fixes with the Tailwind breakpoints the project already uses
(`sm:`/`md:`), mobile overrides only, so desktop classes are untouched.

Considered and rejected:
- **Mobile-first rewrite / bottom tab bar** — large diff, changes desktop look.
- **Separate mobile components** — duplicates markup that must stay in sync.

## Decisions

- Dashboard header on phones (<768px): logo + "haunt.log" pill + account
  button stay; the nav pills move into the existing account menu, with the
  current page marked. Desktop keeps the inline pills.
- Pills get slightly tighter side padding on phones (<640px) so header rows fit.
- Long single-line pills wrap on phones instead of overflowing.
- Landing film: only clipping/overlap fixes via mobile-only spacing; scenes
  and `--film-rate` stay as they are.

## Left to the builder

Exact spacing values, and any further issues found when auditing sign-in /
sign-up (signed out), 768px and the lower overview charts.
