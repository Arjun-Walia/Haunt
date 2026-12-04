import { notFound } from "next/navigation";
import { RunMonitor } from "@/components/monitor/run-monitor";
import { getRun } from "@/lib/runs/store";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Live run" };

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/runs/${id}`);
  const run = await getRun(user.id, id);
  if (!run) notFound();
  return <RunMonitor run={run} />;
}
