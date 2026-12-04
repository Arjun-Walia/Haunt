import { handle, ok } from "@/lib/api";
import { isRunActive, stopRun } from "@/lib/runs/orchestrator";
import { deleteRun, getRun } from "@/lib/runs/store";
import { HttpError, requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const user = await requireApiUser();
  const { id } = await params;
  const run = await getRun(user.id, id);
  if (!run) throw new HttpError(404, "Run not found.");
  return ok({ ...run, active: isRunActive(id) });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const user = await requireApiUser();
  const { id } = await params;
  stopRun(user.id, id);
  if (!(await deleteRun(user.id, id))) throw new HttpError(404, "Run not found.");
  return ok({ deleted: true });
});
