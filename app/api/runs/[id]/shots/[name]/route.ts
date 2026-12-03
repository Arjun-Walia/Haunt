import fs from "node:fs/promises";
import path from "node:path";
import { fail } from "@/lib/api";
import { getRun, runDir } from "@/lib/runs/store";
import { getUser } from "@/lib/session";

const SHOT_NAME = /^g\d{1,2}-\d{2}\.jpg$/;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const user = await getUser();
  if (!user) return fail(401, "Sign in first.");
  const { id, name } = await params;
  if (!SHOT_NAME.test(name) || !(await getRun(user.id, id))) return fail(404, "Not found.");
  try {
    const data = await fs.readFile(path.join(runDir(id), name));
    return new Response(new Uint8Array(data), {
      headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" },
    });
  } catch {
    return fail(404, "Screenshot not found.");
  }
}
