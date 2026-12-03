import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { env, oauthProviders } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  if (!env().HAUNT_SIGNUPS_ENABLED) redirect("/sign-in");
  return <AuthForm mode="sign-up" next={next} providers={oauthProviders()} canSignUp />;
}
