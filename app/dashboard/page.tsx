import Link from "next/link";
import { AssetSlot } from "@/components/ui/asset-slot";
import { RunsTable } from "@/components/dashboard/runs-table";
import { Reveal } from "@/components/ui/reveal";
import { assetAvailability } from "@/lib/assets-server";
import { frictionTone } from "@/lib/format";
import { listRuns } from "@/lib/runs/store";
import { requireUser } from "@/lib/session";
import { getSettingsView } from "@/lib/settings";

export const metadata = { title: "Runs" };

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5 || h >= 22) return "After hours.";
  if (h < 12) return "Morning, haunter.";
  if (h < 18) return "Afternoon shift.";
  return "Lights low.";
}

export default async function DashboardPage() {
  const user = await requireUser();
  const runs = listRuns(user.id);
  const settings = getSettingsView(user.id);
  const assets = assetAvailability();

  const finished = runs.filter((r) => r.report);
  const avgFriction = finished.length ? Math.round(finished.reduce((a, r) => a + (r.report?.frictionScore ?? 0), 0) / finished.length) : null;
  const issueCount = finished.reduce((a, r) => a + (r.report?.issues.length ?? 0), 0);
  const ghostCount = runs.reduce((a, r) => a + r.ghosts.length, 0);

  const stats = [
    { label: "runs", value: String(runs.length) },
    { label: "ghosts released", value: String(ghostCount) },
    { label: "problems found", value: String(issueCount) },
    { label: "avg friction", value: avgFriction === null ? "—" : `${avgFriction}`, tone: avgFriction === null ? "" : frictionTone(avgFriction) },
  ];

  return (
    <div className="space-y-14">
      <section className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <Reveal>
          <p className="log-stamp">[{new Date().toISOString().slice(0, 10)}] {user.name || user.email} signed in</p>
          <h1 className="mt-4 font-display text-[clamp(3.2rem,2rem+5vw,7rem)] font-black leading-[0.88] tracking-[-0.045em] [font-variation-settings:'wdth'_115]">
            {greeting()}
          </h1>
          <p className="mt-5 max-w-xl font-serif text-2xl italic leading-snug text-mist">
            Every run is a little séance. Point the ghosts at a page, give them a goal, and watch where they hesitate.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard/new" className="pill pill-ember h-12 px-6 text-base">
              Release the ghosts <span aria-hidden>→</span>
            </Link>
            <Link href="/dashboard/new?demo=1" className="pill pill-ghost h-12 px-6 text-base">
              Try the planted-bug demo
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <dl className="grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="panel px-5 py-4">
                <dt className="label mb-1">{s.label}</dt>
                <dd className={`font-display text-4xl font-black tracking-tight ${s.tone ?? ""}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {!settings.providerReady && (
        <Reveal>
          <div className="panel flex flex-col gap-4 border-ember/50 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="label text-ember">the ghosts have no brain yet</p>
              <p className="text-lg">{settings.providerProblem}</p>
            </div>
            <Link href="/dashboard/settings" className="pill pill-cream shrink-0">
              Open settings
            </Link>
          </div>
        </Reveal>
      )}

      <section>
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-display text-3xl font-black tracking-tight">Run log</h2>
          <p className="log-stamp">{runs.length} entries</p>
        </div>
        {runs.length ? (
          <RunsTable runs={runs.map(({ report, ...r }) => ({ ...r, frictionScore: report?.frictionScore ?? null, issues: report?.issues.length ?? null }))} />
        ) : (
          <div className="panel grid items-center gap-8 p-8 md:grid-cols-[minmax(0,22rem)_1fr]">
            <AssetSlot asset="emptyRuns" isAvailable={assets.emptyRuns} sizes="22rem" />
            <div>
              <p className="log-stamp">[--:--:--] nothing logged yet</p>
              <p className="mt-3 font-serif text-3xl italic">The house is empty. For now.</p>
              <p className="mt-3 max-w-md text-mist">
                Start with the built-in Lantern Post demo: it has three bugs planted on purpose, so you can watch the ghosts find them.
              </p>
              <Link href="/dashboard/new?demo=1" className="pill pill-cream mt-6">
                Load the demo run
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
