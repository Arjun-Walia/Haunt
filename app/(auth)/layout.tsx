import Link from "next/link";
import type { ReactNode } from "react";
import { AssetSlot } from "@/components/ui/asset-slot";
import { assetAvailability } from "@/lib/assets-server";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const assets = assetAvailability();
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="grain" aria-hidden />
      <aside className="relative hidden overflow-hidden bg-wall lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[18%] bg-sand" />
        <div aria-hidden className="absolute -right-24 top-24 h-[30rem] w-[30rem] rounded-full bg-lamp/30 blur-3xl [animation:lamp-flicker_7s_infinite]" />
        <Link href="/" className="relative z-10 flex items-center gap-3 font-display text-xl font-black tracking-tight text-cream">
          <img src="/icon.svg" alt="" width={36} height={36} />
          <span>
            HAUNT<span className="text-ember">.</span>
          </span>
        </Link>
        <div className="relative z-10 mx-auto w-[min(70%,26rem)] [animation:float-bob_6s_ease-in-out_infinite]">
          <AssetSlot asset="authDoor" isAvailable={assets.authDoor} sizes="30vw" priority />
        </div>
        <p className="relative z-10 max-w-sm font-serif text-2xl italic leading-snug text-ink">
          &ldquo;The house is quieter with you here. Come in, the ghosts are already walking.&rdquo;
        </p>
      </aside>
      <main className="flex items-center justify-center px-6 py-16">{children}</main>
    </div>
  );
}
