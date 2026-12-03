/**
 * Run ghosts from the command line, no dashboard needed.
 *
 *   npm run ghost -- --url http://localhost:3000/playground --goal "Subscribe to the newsletter"
 *   npm run ghost -- --url ... --goal ... --persona keyboard-only --steps 15 --mock
 *
 * Uses server-wide settings from .env.local (the dashboard's per-user settings don't apply).
 * Screenshots go to $HAUNT_DATA_DIR/cli/<timestamp>/.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      url: { type: "string" },
      goal: { type: "string" },
      persona: { type: "string", multiple: true },
      steps: { type: "string", default: "12" },
      mock: { type: "boolean", default: false },
      headful: { type: "boolean", default: false },
    },
  });
  if (!values.url || !values.goal) {
    console.error('Usage: npm run ghost -- --url <url> --goal "<goal>" [--persona first-timer] [--steps 12] [--mock] [--headful]');
    process.exit(2);
  }
  if (values.mock) process.env.MOCK = "1";

  // Imported after env tweaks so lib/env.ts sees them.
  const { migrateAppTables } = await import("../lib/db");
  const { dataDir } = await import("../lib/env");
  const { getEffectiveSettings, providerProblem } = await import("../lib/settings");
  const { createModelClient } = await import("../lib/ai");
  const { createDecider } = await import("../lib/agent/brain");
  const { launchBrowser, ghostContext, ghostPage } = await import("../lib/agent/browser");
  const { runGhost } = await import("../lib/agent/loop");
  const { PRESET_PERSONAS } = await import("../lib/agent/personas");
  const { normalizeOrigin } = await import("../lib/agent/safety");

  await migrateAppTables();
  const base = await getEffectiveSettings("__cli__");
  const origin = normalizeOrigin(values.url);
  if (!origin) throw new Error(`Not an http(s) URL: ${values.url}`);
  const settings = { ...base, headful: values.headful || base.headful, allowedOrigins: [...new Set([...base.allowedOrigins, origin])] };
  const problem = providerProblem(settings);
  if (problem) throw new Error(`${problem} Or pass --mock.`);

  const ids = values.persona?.length ? values.persona : ["first-timer"];
  const personas = ids.map((id) => {
    const p = PRESET_PERSONAS.find((x) => x.id === id);
    if (!p) throw new Error(`Unknown persona "${id}". Pick from: ${PRESET_PERSONAS.map((x) => x.id).join(", ")}`);
    return p;
  });

  const outDir = path.join(dataDir(), "cli", new Date().toISOString().replace(/[:.]/g, "-"));
  await fs.mkdir(outDir, { recursive: true });
  const client = createModelClient(settings);
  console.log(`\n  haunt.log  ${client ? `${client.label} · ${settings.agentModel}` : "mock brain"}  →  ${values.url}\n  goal: ${values.goal}\n`);

  const browser = await launchBrowser(settings.headful);
  const abort = new AbortController();
  process.once("SIGINT", () => abort.abort());
  try {
    const results = await Promise.all(
      personas.map(async (persona, i) => {
        const ghostId = `g${i + 1}`;
        const context = await ghostContext(browser, { viewport: settings.viewport, network: settings.network, allowedOrigins: settings.allowedOrigins });
        const page = await ghostPage(context, settings.network);
        await page.goto(values.url as string, { waitUntil: "domcontentloaded" });
        const emit = (e: import("../lib/agent/events").RunEvent) => {
          if (e.type === "step") {
            const r = e.record;
            console.log(`  ${persona.name.padEnd(6)} #${String(r.step).padStart(2)}  ${r.action.padEnd(11)} ${(r.target ?? "").slice(0, 28).padEnd(28)}  ${String(r.frustration).padStart(3)}%  ${r.thought.slice(0, 70)}`);
          } else if (e.type === "issue") {
            console.log(`  ${persona.name.padEnd(6)}  ! [${e.issue.severity}] ${e.issue.title}`);
          } else if (e.type === "log") {
            console.log(`  ${persona.name.padEnd(6)}  · ${e.message}`);
          }
        };
        const result = await runGhost({
          ghostId,
          persona,
          goal: values.goal as string,
          page,
          maxSteps: Number(values.steps) || 12,
          allowedOrigins: settings.allowedOrigins,
          decide: createDecider(client, settings, emit, ghostId),
          emit,
          saveShot: (name, data) => fs.writeFile(path.join(outDir, name), data),
          signal: abort.signal,
        });
        await context.close();
        return { persona, result };
      }),
    );
    console.log("\n  summary");
    for (const { persona, result } of results) {
      console.log(`  ${persona.name.padEnd(6)} ${result.status.padEnd(13)} steps=${result.steps.length} frustration=${result.frustration} issues=${result.issues.length}`);
    }
    console.log(`\n  screenshots: ${outDir}\n`);
  } finally {
    await browser.close();
    await (await import("../lib/db")).pool().end();
  }
}

main().catch((err: unknown) => {
  console.error(`\n  ghost run failed: ${(err as Error).message}\n`);
  process.exit(1);
});
