"use client";

import Link from "next/link";
import { useLenis } from "lenis/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { CHAPTERS, PLAIN_TEXT } from "@/lib/landing";
import { useFilm } from "./film";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Fixed HUD: ghost button, file pill with red dot, chapter crumb, watch, pink index pill. */
export function LandingHud({ isSignedIn }: { isSignedIn: boolean }) {
  const { active, tone, setIndexOpen, isIndexOpen } = useFilm();
  const crumb = CHAPTERS.find((c) => c.id === active)?.crumb ?? "";
  const color = isIndexOpen ? "var(--color-ink)" : tone === "dark" ? "var(--color-paper)" : "var(--color-ink)";

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-[var(--pad)] py-4" style={{ color, transition: "color .6s cubic-bezier(.16,1,.3,1)" }}>
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="Haunt, back to the top" className="block h-14 w-14 transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] hover:-rotate-[8deg] hover:scale-105">
          <img src="/assets/brand/haunt-mark.svg" alt="" width={56} height={56} className="h-full w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.25)]" />
        </Link>
        <span className="pill">
          haunt.log <i className="dot" aria-hidden />
        </span>
        <AnimatePresence mode="wait">
          {crumb && (
            <motion.span key={crumb} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.45, ease: EASE }} className="pill hidden md:inline-flex">
              <span className="opacity-50">{crumb.match(/^#+/)?.[0]}</span>
              {crumb.replace(/^#+\s*/, "")}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-1">
        <Link href={isSignedIn ? "/dashboard/new?demo=1" : "/sign-up?next=%2Fdashboard%2Fnew%3Fdemo%3D1"} className="pill">
          watch
        </Link>
        <button type="button" onClick={() => setIndexOpen(!isIndexOpen)} aria-expanded={isIndexOpen} aria-controls="film-index" className="pill pill-pink">
          index
          {isIndexOpen ? (
            <span aria-hidden className="text-lg leading-none">×</span>
          ) : (
            <span aria-hidden className="flex flex-col gap-[3px]">
              <i className="block h-[1.6px] w-3.5 bg-current" />
              <i className="block h-[1.6px] w-3.5 bg-current" />
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

/** Index overlay: chapters as tilted polaroids on an ochre field; the last card opens the plain-text reader. */
export function FilmIndex({ isSignedIn }: { isSignedIn: boolean }) {
  const { isIndexOpen, setIndexOpen, setReaderOpen } = useFilm();
  const lenis = useLenis();

  useEffect(() => {
    if (!isIndexOpen) return;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIndexOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKey);
    };
  }, [isIndexOpen, lenis, setIndexOpen]);

  function go(id: string) {
    setIndexOpen(false);
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el) return;
      if (lenis) lenis.scrollTo(el, { offset: 1, duration: 1.6 });
      else el.scrollIntoView();
    });
  }

  return (
    <AnimatePresence>
      {isIndexOpen && (
        <motion.nav
          id="film-index"
          aria-label="Chapters"
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="fixed inset-0 z-40 overflow-y-auto bg-ocker px-[var(--pad)] pb-16 pt-28 text-ink"
          data-lenis-prevent
        >
          <ol className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {CHAPTERS.map((c, i) => (
              <motion.li key={c.id} initial={{ opacity: 0, y: 60, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: i % 3 === 0 ? -2.5 : i % 3 === 1 ? 1.8 : -1 }} transition={{ delay: 0.15 + i * 0.035, duration: 0.8, ease: EASE }}>
                <button type="button" onClick={() => go(c.id)} className="polaroid block w-full text-left" style={{ transform: `rotate(${i % 3 === 0 ? -2.5 : i % 3 === 1 ? 1.8 : -1}deg)` }}>
                  <span className="grid aspect-square place-items-center rounded-[4px] font-display text-6xl font-extrabold tracking-tight" style={{ background: c.wall, color: c.wall === "#201e1f" || c.wall === "#0f3ed4" || c.wall === "#004edf" || c.wall === "#a67325" ? "#f4efe8" : "#201e1f" }}>
                    {c.mark}
                  </span>
                  <span className="polaroid-num mt-3 block">{c.mark}</span>
                  <span className="mt-1 block text-[15px] font-bold leading-tight">{c.title}</span>
                </button>
              </motion.li>
            ))}
            <motion.li initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0, rotate: 2 }} transition={{ delay: 0.15 + CHAPTERS.length * 0.035, duration: 0.8, ease: EASE }}>
              <button type="button" onClick={() => { setIndexOpen(false); setReaderOpen(true); }} className="polaroid block w-full text-left">
                <span className="block aspect-square overflow-hidden rounded-[4px] bg-ink p-3 font-mono text-[10px] leading-[1.45] text-paper/85">
                  {PLAIN_TEXT.slice(0, 420)}
                </span>
                <span className="polaroid-num mt-3 block">#</span>
                <span className="mt-1 block text-[15px] font-bold">read the .log file</span>
              </button>
            </motion.li>
          </ol>
          <div className="mx-auto mt-14 flex max-w-6xl flex-wrap gap-3">
            <Link href={isSignedIn ? "/dashboard" : "/sign-up"} className="pill pill-ink">
              {isSignedIn ? "open the dashboard" : "release the ghosts"} <i className="dot" aria-hidden />
            </Link>
            {!isSignedIn && (
              <Link href="/sign-in" className="pill pill-paper">
                sign in
              </Link>
            )}
            <Link href="/playground" className="pill pill-ghost">
              the demo target ↗
            </Link>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

/** Plain-text version of the whole film, in mono, like a .log file. */
export function FilmReader() {
  const { isReaderOpen, setReaderOpen } = useFilm();
  const lenis = useLenis();
  useEffect(() => {
    if (!isReaderOpen) return;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setReaderOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKey);
    };
  }, [isReaderOpen, lenis, setReaderOpen]);

  return (
    <AnimatePresence>
      {isReaderOpen && (
        <motion.div role="dialog" aria-modal="true" aria-label="haunt.log as plain text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] overflow-y-auto bg-ink px-[var(--pad)] py-24 text-paper" data-lenis-prevent>
          <button type="button" onClick={() => setReaderOpen(false)} className="pill pill-pink fixed right-[var(--pad)] top-5">
            close <span aria-hidden>×</span>
          </button>
          <pre className="mx-auto max-w-3xl whitespace-pre-wrap font-mono text-[15px] leading-[1.75]">{PLAIN_TEXT}</pre>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
