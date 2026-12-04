import { handle, ok, readJson } from "@/lib/api";
import { interviewGhost, interviewHistory, InterviewSchema } from "@/lib/runs/interview";
import { getRun } from "@/lib/runs/store";
import { HttpError, requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (request: Request, { params }: Ctx) => {
  const user = await requireApiUser();
  const { id } = await params;
  if (!(await getRun(user.id, id))) throw new HttpError(404, "Run not found.");
  const ghostId = new URL(request.url).searchParams.get("ghost") ?? "";
  if (!/^g\d{1,2}$/.test(ghostId)) throw new HttpError(400, "ghost must look like g1.");
  return ok(await interviewHistory(id, ghostId));
});

export const POST = handle(async (request: Request, { params }: Ctx) => {
  const user = await requireApiUser();
  const { id } = await params;
  const { ghostId, message } = InterviewSchema.parse(await readJson(request));
  return ok(await interviewGhost(user.id, id, ghostId, message));
});
