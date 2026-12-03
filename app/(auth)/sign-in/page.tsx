import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { env, oauthProviders } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return <AuthForm mode="sign-in" next={next} providers={oauthProviders()} canSignUp={env().HAUNT_SIGNUPS_ENABLED} />;
}
