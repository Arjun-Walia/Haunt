import type { Metadata } from "next";
import Link from "next/link";
import { PLAIN_TEXT } from "@/lib/landing";

export const metadata: Metadata = { title: "haunt.log (plain text)" };

/** The whole landing page as plain text. Also the skip-link target. */
export default function LogPage() {
  return (
    <main className="min-h-dvh bg-ink px-[var(--pad)] py-20 text-paper">
      <Link href="/" className="pill pill-pink fixed right-[var(--pad)] top-5">
        back to the film
      </Link>
      <pre className="mx-auto max-w-3xl whitespace-pre-wrap font-mono text-[15px] leading-[1.75]">{PLAIN_TEXT}</pre>
    </main>
  );
}
