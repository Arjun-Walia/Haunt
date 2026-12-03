import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report/report-view";
import type { StepRecord } from "@/lib/agent/types";
import { assetAvailability } from "@/lib/assets-server";
import { eventsSince, getRun } from "@/lib/runs/store";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Friction report" };

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/runs/${id}/report`);
  const run = await getRun(user.id, id);
  if (!run) notFound();
  if (!run.report) {
    return (
      <div className="panel mx-auto max-w-xl p-10 text-center">
        <p className="log-stamp">[report.md] not written yet</p>
        <p className="mt-4 font-serif text-3xl italic">The ghosts are still out.</p>
        <Link href={`/dashboard/runs/${id}`} className="pill pill-cream mt-8">
          Watch them live
        </Link>
      </div>
    );
  }
  const steps: Record<string, StepRecord[]> = {};
  for (const e of await eventsSince(id, 0)) {
    if (e.type === "step") steps[e.ghostId] = [...(steps[e.ghostId] ?? []), e.record];
  }
  return <ReportView run={{ ...run, report: run.report }} steps={steps} hasStamp={assetAvailability().reportStamp} />;
}
