import { handle, ok, readJson } from "@/lib/api";
import { startRun } from "@/lib/runs/orchestrator";
import { listRuns } from "@/lib/runs/store";
import { NewRunSchema } from "@/lib/runs/types";
import { requireApiUser } from "@/lib/session";

export const GET = handle(async () => {
  const user = await requireApiUser();
  return ok((await listRuns(user.id)).map(({ report, ...run }) => ({ ...run, hasReport: Boolean(report), frictionScore: report?.frictionScore ?? null })));
});

export const POST = handle(async (request: Request) => {
  const user = await requireApiUser();
  const input = NewRunSchema.parse(await readJson(request));
  const run = await startRun(user, input);
  return ok({ id: run.id }, { status: 201 });
});
