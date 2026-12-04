import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AssetSlot } from "@/components/ui/asset-slot";
import { assetAvailability } from "@/lib/assets-server";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const assets = assetAvailability();
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="grain" aria-hidden />
      <aside className="relative hidden overflow-hidden bg-cobalt lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[20%] bg-floor" />
        <div aria-hidden className="absolute -right-24 top-24 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,140,0.35),transparent_65%)] [animation:lamp-flicker_7s_infinite]" />
        <Link href="/" className="pill relative z-10 w-fit text-paper">
          <Image src="/assets/brand/haunt-mark.svg" alt="" width={28} height={28} priority />
          haunt.log <i className="dot" aria-hidden />
        </Link>
        <div className="relative z-10 mx-auto w-[min(70%,26rem)] [animation:float-bob_6s_ease-in-out_infinite]">
          <AssetSlot asset="authDoor" isAvailable={assets.authDoor} sizes="30vw" priority />
        </div>
        <blockquote className="relative z-10 space-y-1 font-mono text-[13px] text-ink">
          <p><span className="mr-3 text-accent">&gt;</span>the house is quieter with you here.</p>
          <p><span className="mr-3 text-accent">&gt;</span>come in, the ghosts are already walking.</p>
        </blockquote>
      </aside>
      <main className="flex items-center justify-center px-6 py-16">{children}</main>
    </div>
  );
}
