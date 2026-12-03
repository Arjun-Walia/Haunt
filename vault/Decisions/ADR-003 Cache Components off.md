---
status: accepted
date: 2026-12-03
tags: [adr]
---
# ADR-003 Cache Components off

`create-next-app` 16.5 turns on `cacheComponents` and `partialPrefetching`. Every dashboard screen reads the session and live run state, so nearly everything would sit behind `<Suspense>` with `use cache: private`, for little gain in a local tool. We set `cacheComponents: false` and render dashboard routes at request time.

Revisit if the landing page needs a static shell for hosting.
