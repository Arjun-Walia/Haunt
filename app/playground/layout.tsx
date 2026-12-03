import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Lantern Post (demo target)",
  robots: { index: false, follow: false },
};

/** A tiny fake product for ghosts to walk through. It has three planted UX bugs on purpose. */
export default function PlaygroundLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#fbf7ee] font-serif text-[#2b2620] [font-family:var(--font-newsreader)]">
      <div className="bg-[#2b2620] px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-[#fbf7ee]">
        Demo target for Haunt · planted bugs on purpose · add <code>?fixed=1</code> to see the repaired version
      </div>
      {children}
    </div>
  );
}
