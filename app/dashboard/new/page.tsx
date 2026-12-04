import { NewRunForm } from "@/components/dashboard/new-run-form";
import { PRESET_PERSONAS } from "@/lib/agent/personas";
import { assetAvailability } from "@/lib/assets-server";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { getSettingsView } from "@/lib/settings";

export const metadata = { title: "New run" };

export default async function NewRunPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/dashboard/new");
  const isDemo = (await searchParams).demo === "1";
  const settings = await getSettingsView(user.id);
  const base = new URL(env().BETTER_AUTH_URL).origin;
  return (
    <NewRunForm
      personas={[...PRESET_PERSONAS]}
      assets={assetAvailability()}
      defaults={{
        url: isDemo ? `${base}/playground` : "",
        goal: isDemo ? "Subscribe to the Lantern Post newsletter" : "",
        maxSteps: settings.values.maxSteps,
        viewport: settings.values.viewport,
        network: settings.values.network,
      }}
      allowedOrigins={[...new Set([...settings.serverAllowedOrigins, ...settings.values.userAllowedOrigins])]}
      providerProblem={settings.providerProblem}
      providerLabel={settings.values.provider === "mock" ? "mock brain (no API calls)" : `${settings.values.provider} · ${settings.values.provider === "deepseek" ? settings.values.deepseekModel : settings.values.provider === "openai-compatible" ? (settings.values.openaiModel ?? "") : settings.values.agentModel}`}
    />
  );
}
