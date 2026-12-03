---
status: accepted
date: 2026-12-03
tags: [adr, design]
---
# ADR-005 Brand and motion direction

**Brand** comes from the poster logo (see `brand/README.md`): cobalt wall `#083FBD`, cream `#ECEBE6`, orange dot `#F75713`, sand floor `#D2C7AB`. This replaces the near-black / acid-green line in `PLAN.md`.

**Reference:** human-md.ai — studied for *structure* (fixed HUD of pills, pinned full-screen scroll scenes, Lenis smooth scroll, letter-by-letter title, words getting circled, grain overlay, an accessible text version behind a skip link). Haunt does its own take, not a copy:

| Reference idea | Haunt's version |
|---|---|
| Kitchen-table manifesto in markdown | The page is a **log file**: `haunt.log`, timestamps instead of `##` |
| Mug button, file pill | Ghost button, `haunt.log ●` pill with a live dot |
| Room scene with lamp + stool | The poster room: blue wall, sand floor, orange lamp, foot planter, ghost |
| Pink index pill | Cream "index" pill with the orange dot |
| Words circled | Words get **cursor-clicked**: a ghost cursor flies in and leaves an orange ring |
| Camera through rooms | Camera pushes *into the ghost's glowing browser window* |

Two moods: **lights on** (landing, blue room) and **after hours** (dashboard, dark room lit by the lamp). Fonts: Archivo (display), Newsreader (serif accents), IBM Plex Mono (logs).

Reduced motion: Lenis off, scenes render as static stacked panels.
