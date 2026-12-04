import { createModelClient } from "@/lib/ai";
import { handle, ok } from "@/lib/api";
import { HttpError, requireApiUser } from "@/lib/session";
import { getEffectiveSettings, providerProblem } from "@/lib/settings";

/** Tests the saved provider settings by listing the models the key can use. */
export const POST = handle(async () => {
  const user = await requireApiUser();
  const settings = await getEffectiveSettings(user.id);
  if (settings.provider === "mock") return ok({ provider: "mock", models: [] as string[] });
  const problem = providerProblem(settings);
  if (problem) throw new HttpError(400, problem);
  const client = createModelClient(settings);
  if (!client) throw new HttpError(400, "Provider is not configured.");
  try {
    const models = await client.listModels();
    return ok({ provider: settings.provider, models });
  } catch (err) {
    throw new HttpError(502, `Could not reach ${client.label}: ${(err as Error).message.slice(0, 200)}`);
  }
});
