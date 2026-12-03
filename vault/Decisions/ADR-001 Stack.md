---
status: accepted
date: 2026-12-03
tags: [adr]
---
# ADR-001 Stack

- **Next.js 16.5** App Router, TypeScript, run as a local Node server (`next start`), not serverless. Ghost runs hold a Chromium open for minutes.
- **Tailwind CSS 4.3** via `@tailwindcss/turbopack` (the scaffold default in 16.5).
- **Motion 14** + **Lenis 1.3** for scroll scenes and smooth scroll.
- **Playwright 1.65** (Chromium), one browser context per ghost.
- **@google/genai 3.7** for Gemini; DeepSeek and any OpenAI-compatible endpoint through plain `fetch`.
- **Zod 4** for every model response and every API body.
- **SSE** for live run updates.

Rejected: shadcn/ui (we want the HUD-pill look, not stock components), React Flow on the landing page (only in the run graph).

Related: [[ADR-002 Auth and storage]]
