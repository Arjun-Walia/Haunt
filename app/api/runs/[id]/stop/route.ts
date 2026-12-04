import { handle, ok } from "@/lib/api";
import { stopRun } from "@/lib/runs/orchestrator";
import { getRun } from "@/lib/runs/store";
import { HttpError, requireApiUser } from "@/lib/session";

export const POST = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireApiUser();
  const { id } = await params;
  if (!(await getRun(user.id, id))) throw new HttpError(404, "Run not found.");
  return ok({ stopping: stopRun(user.id, id) });
});
