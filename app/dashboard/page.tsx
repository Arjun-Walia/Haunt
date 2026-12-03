import Link from "next/link";
import { DropOffChart, FrictionChart, PersonaBars, RecurringIssues, SeverityStack, TargetsList } from "@/components/analytics/charts";
import { StatTile } from "@/components/analytics/stat-tile";
import { RunsTable } from "@/components/dashboard/runs-table";
import { AssetSlot } from "@/components/ui/asset-slot";
import { assetAvailability } from "@/lib/assets-server";
import { computeAnalytics, RANGES, type Range } from "@/lib/runs/analytics";
import { listRuns } from "@/lib/runs/store";
import { requireUser } from "@/lib/session";
import { getSettingsView } from "@/lib/settings";

export const metadata = { title: "Overview" };

const LOG_ROWS = 8;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const requested = (await searchParams).range;
  const range: Range = RANGES.some((r) => r.id === requested) ? (requested as Range) : "30d";
  const [runs, settings] = await Promise.all([listRuns(user.id, 500), getSettingsView(user.id)]);
  const a = computeAnalytics(runs, range);
  const rangeLabel = RANGES.find((r) => r.id === range)?.label ?? "";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="md-h text-[clamp(22px,2vw,32px)]" data-md="##">
            overview
          </h1>
          <nav aria-label="Time range" className="flex gap-1">
            {RANGES.map((r) => (
              <Link key={r.id} href={`/dashboard?range=${r.id}`} aria-current={r.id === range ? "true" : undefined} className={`pill !h-9 ${r.id === range ? "pill-paper" : "pill-ghost"}`}>
                {r.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex gap-1">
          <Link href="/dashboard/new?demo=1" className="pill pill-ghost !h-9">demo run</Link>
          <Link href="/dashboard/new" className="pill pill-pink !h-9">
            new run <i className="dot" aria-hidden />
          </Link>
        </div>
      </header>

      {!settings.providerReady && (
        <p className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] bg-tomato px-4 py-2.5 font-mono text-[13px] text-paper">
          <span>! {settings.providerProblem}</span>
          <Link href="/dashboard/settings" className="underline underline-offset-4">settings →</Link>
        </p>
      )}

      {runs.length === 0 ? (
        <EmptyState isAvailable={assetAvailability().emptyRuns} />
      ) : (
        <>
          <section aria-label="Key numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {a.kpis.map((k, i) => (
              <StatTile key={k.label} kpi={k} index={i} rangeLabel={rangeLabel} />
            ))}
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <FrictionChart points={a.friction} />
            <PersonaBars personas={a.personas} />
            <SeverityStack columns={a.severity} />
            <DropOffChart bins={a.dropOff} />
            <TargetsList targets={a.targets} />
            <RecurringIssues issues={a.recurring} />
            <section className="flex flex-col justify-between rounded-[6px] bg-cobalt p-5">
              <p className="font-mono text-[12px] opacity-70">runs in range</p>
              <p className="font-display text-[clamp(56px,6vw,104px)] font-extrabold leading-none tracking-[-0.04em]">{a.totalRuns}</p>
              <Link href="/dashboard/new" className="pill pill-paper w-fit">
                send more ghosts <i className="dot" aria-hidden />
              </Link>
            </section>
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-[17px] font-bold">Recent runs</h2>
              <p className="log-stamp">
                latest {Math.min(LOG_ROWS, runs.length)} of {runs.length}
              </p>
            </div>
            <RunsTable runs={runs.slice(0, LOG_ROWS).map(({ report, ...r }) => ({ ...r, frictionScore: report?.frictionScore ?? null, issues: report?.issues.length ?? null }))} />
          </section>
        </>
      )}
    </div>
  );
}

function EmptyState({ isAvailable }: { isAvailable: boolean }) {
  return (
    <div className="grid items-center gap-10 rounded-[6px] bg-cobalt p-8 md:grid-cols-[minmax(0,22rem)_1fr]">
      <AssetSlot asset="emptyRuns" isAvailable={isAvailable} sizes="22rem" />
      <div>
        <p className="font-serif text-[clamp(30px,3vw,56px)] italic leading-tight">No data yet.</p>
        <p className="mt-2 font-mono text-[13px] opacity-75">Charts fill in after your first run. The demo has 3 planted bugs.</p>
        <Link href="/dashboard/new?demo=1" className="pill pill-pink mt-6">
          run the demo <i className="dot" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
