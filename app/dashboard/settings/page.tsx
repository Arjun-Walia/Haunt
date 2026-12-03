import { SettingsForm } from "@/components/settings/settings-form";
import { env, oauthProviders } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { getSettingsView } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/dashboard/settings");
  return (
    <SettingsForm
      initial={await getSettingsView(user.id)}
      account={{ name: user.name, email: user.email }}
      server={{ mockForced: env().MOCK, oauth: oauthProviders(), signups: env().HAUNT_SIGNUPS_ENABLED }}
    />
  );
}
