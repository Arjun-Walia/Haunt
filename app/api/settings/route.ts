import { handle, ok, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/session";
import { getSettingsView, SettingsUpdateSchema, updateSettings } from "@/lib/settings";

export const GET = handle(async () => {
  const user = await requireApiUser();
  return ok(getSettingsView(user.id));
});

export const PUT = handle(async (request: Request) => {
  const user = await requireApiUser();
  const update = SettingsUpdateSchema.parse(await readJson(request));
  return ok(updateSettings(user.id, update));
});
