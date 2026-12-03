---
status: accepted
date: 2026-12-03
tags: [adr, ai]
---
# ADR-006 DeepSeek models

The key on this machine lists two models: `deepseek-flash` and `deepseek-v4-pro`.

- **Ghost steps → `deepseek-flash`.** Cheapest and fastest, and DeepSeek's `/models` listing says it accepts image input, so ghosts get the screenshot as an `image_url` part. If an endpoint ever rejects the image (400/422) the client switches that run to text-only instead of failing.
- **Report + interviews → `deepseek-v4-pro`.** One call per run; better at merging duplicate notes and writing specific fixes.
- The JSON Schema of the expected reply is now sent in the system prompt for every OpenAI-compatible provider (Gemini gets it natively through `responseJsonSchema`).

Both are editable in Settings → The brain. Server defaults: `DEEPSEEK_MODEL`, `DEEPSEEK_REPORT_MODEL`.

Related: [[ADR-001 Stack]]
