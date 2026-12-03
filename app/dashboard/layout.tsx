import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardHud } from "@/components/dashboard/hud";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Haunt" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-ink text-paper">
      <div className="grain" aria-hidden />
      <DashboardHud user={{ name: user.name, email: user.email, image: user.image }} />
      <main className="relative mx-auto w-full max-w-[96rem] px-[var(--pad)] pb-28 pt-[max(15vh,112px)]">{children}</main>
    </div>
  );
}
