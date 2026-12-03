"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const STYLE = "inline-flex items-center justify-center rounded-full bg-[#c2410c] px-8 py-4 text-lg font-semibold text-white shadow-lg transition hover:bg-[#9a3412]";

/** Bug 1: the main call to action is a <div> with a click handler. No focus, no role, no keyboard. */
export function FakeCta({ fixed }: { fixed: boolean }) {
  const router = useRouter();
  if (fixed) {
    return (
      <Link href="/playground/join?fixed=1" className={STYLE}>
        Get the letter
      </Link>
    );
  }
  return (
    <div className={`${STYLE} cursor-pointer select-none`} onClick={() => router.push("/playground/join")}>
      Get the letter
    </div>
  );
}
