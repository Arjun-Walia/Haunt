import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardHud } from "@/components/dashboard/hud";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Haunt" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-night">
      <div className="grain" aria-hidden />
      {/* The lamp in the corner of the dark room. */}
      <div aria-hidden className="pointer-events-none fixed -right-40 -top-40 h-[42rem] w-[42rem] rounded-full bg-[radial-gradient(circle,rgba(255,150,78,0.22),transparent_62%)] [animation:lamp-flicker_9s_infinite]" />
      <div aria-hidden className="pointer-events-none fixed -left-60 bottom-[-20rem] h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(circle,rgba(8,63,189,0.35),transparent_65%)]" />
      <DashboardHud user={{ name: user.name, email: user.email, image: user.image }} />
      <main className="relative mx-auto w-full max-w-[88rem] px-5 pb-24 pt-28 md:px-10">{children}</main>
    </div>
  );
}
