"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { PLAIN_TEXT } from "@/lib/landing";
import { useFilm } from "./engine";

const EASE = [0.16, 1, 0.3, 1] as const;
const DARK_WALLS = new Set(["#201e1f", "#0f3ed4", "#004edf", "#a67325"]);

/** Fixed HUD, as in the reference: ghost button, file pill with the red dot, crumb, watch, pink index. */
export function FilmHud({ isSignedIn }: { isSignedIn: boolean }) {
  const { active, isIndexOpen, setIndexOpen, seek } = useFilm();
  const tone = isIndexOpen ? "light" : active.tone;
  const crumb = active.crumb;
  const demoHref = isSignedIn ? "/dashboard/new?demo=1" : "/sign-up?next=%2Fdashboard%2Fnew%3Fdemo%3D1";

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-[var(--pad)] py-4"
      style={{ color: tone === "dark" ? "var(--color-paper)" : "var(--color-ink)", transition: "color .6s cubic-bezier(.16,1,.3,1)" }}
    >
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button type="button" onClick={() => seek(0)} aria-label="Back to the start" className="block h-14 w-14 transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] hover:-rotate-[8deg] hover:scale-105">
          <Image src="/assets/brand/haunt-mark.svg" alt="" width={56} height={56} className="h-full w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.25)]" priority />
        </button>
        <span className="pill">
          haunt.log <i className="dot" aria-hidden />
        </span>
        <AnimatePresence mode="wait">
          {crumb && (
            <motion.span key={crumb} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.5, ease: EASE }} className="pill hidden md:inline-flex">
              <span className="opacity-45">{crumb.match(/^[#±—]+/)?.[0]}</span>
              {crumb.replace(/^[#±—]+\s*/, "")}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="pointer-events-auto flex items-center gap-1">
        <Link href={demoHref} className="pill">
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

/** Ochre field of tilted polaroids, one per chapter; the last card opens the plain-text reader. */
export function FilmIndex({ isSignedIn }: { isSignedIn: boolean }) {
  const { scenes, isReduced, isIndexOpen, setIndexOpen, setReaderOpen, seek } = useFilm();

  useEffect(() => {
    if (!isIndexOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIndexOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isIndexOpen, setIndexOpen]);

  function go(time: number) {
    setIndexOpen(false);
    requestAnimationFrame(() => seek(time));
  }

  const tilt = (i: number) => (i % 4 === 0 ? -2.6 : i % 4 === 1 ? 1.8 : i % 4 === 2 ? -1.1 : 2.4);

  return (
    <AnimatePresence>
      {isIndexOpen && (
        <motion.nav
          id="film-index"
          aria-label="Chapters"
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: isReduced ? 0 : 0.35, ease: EASE }}
          className="fixed inset-0 z-[55] overflow-y-auto bg-ocker px-[var(--pad)] pb-20 pt-28 text-ink"
          data-lenis-prevent
        >
          <ol className="mx-auto grid max-w-5xl grid-cols-3 gap-x-5 gap-y-7 sm:grid-cols-4 lg:grid-cols-5">
            {scenes.map((s, i) => (
              <motion.li key={s.id} initial={{ opacity: 0, y: 24, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: tilt(i) }} transition={{ delay: isReduced ? 0 : i * 0.02, duration: isReduced ? 0 : 0.35, ease: EASE }}>
                <button type="button" onClick={() => go(s.start + s.previewAt)} className="polaroid block w-full text-left">
                  <span className="relative block aspect-square overflow-hidden rounded-[4px]" style={{ background: s.wall }}>
                    {s.art ? (
                      <Image src={s.art} alt="" fill sizes="(max-width: 640px) 45vw, 260px" className="object-contain p-3" />
                    ) : (
                      <span className="grid h-full place-items-center font-display text-6xl font-extrabold" style={{ color: DARK_WALLS.has(s.wall) ? "#f4efe8" : "#201e1f" }}>
                        {s.mark}
                      </span>
                    )}
                  </span>
                  <span className="polaroid-num mt-3 block">{s.mark}</span>
                  <span className="mt-1 block text-[15px] font-bold leading-tight">{s.title}</span>
                </button>
              </motion.li>
            ))}
            <motion.li initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, rotate: 2 }} transition={{ delay: isReduced ? 0 : scenes.length * 0.02, duration: isReduced ? 0 : 0.35, ease: EASE }}>
              <button type="button" onClick={() => { setIndexOpen(false); setReaderOpen(true); }} className="polaroid block w-full text-left">
                <span className="block aspect-square overflow-hidden rounded-[4px] bg-ink p-3 font-mono text-[10px] leading-[1.45] text-paper/85">{PLAIN_TEXT.slice(0, 460)}</span>
                <span className="polaroid-num mt-3 block">#</span>
                <span className="mt-1 block text-[15px] font-bold">read the .log file</span>
              </button>
            </motion.li>
          </ol>
          <div className="mx-auto mt-14 flex max-w-5xl flex-wrap gap-2">
            <Link href="/dashboard" className="pill pill-ink">
              Open dashboard <i className="dot" aria-hidden />
            </Link>
            {!isSignedIn && (
              <Link href="/sign-up" className="pill pill-paper">
                Create an account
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

/** The whole film as plain text, like opening the .log file. */
export function FilmReader() {
  const { isReaderOpen, setReaderOpen } = useFilm();
  useEffect(() => {
    if (!isReaderOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setReaderOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isReaderOpen, setReaderOpen]);
  return (
    <AnimatePresence>
      {isReaderOpen && (
        <motion.div role="dialog" aria-modal="true" aria-label="haunt.log as plain text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] overflow-y-auto bg-ink px-[var(--pad)] py-24 text-paper" data-lenis-prevent>
          <button type="button" onClick={() => setReaderOpen(false)} className="pill pill-pink fixed right-[var(--pad)] top-5">
            close <span aria-hidden>×</span>
          </button>
          <pre className="mx-auto max-w-3xl whitespace-pre-wrap font-mono text-[15px] leading-[1.75]">{PLAIN_TEXT}</pre>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Shortcuts move between readable frames of the film. */
export function ChapterControls() {
  const { active, scenes, isIndexOpen, isReaderOpen, seek } = useFilm();
  if (isIndexOpen || isReaderOpen) return null;

  const previous = scenes[active.index - 1];
  const next = scenes[active.index + 1];

  return (
    <nav aria-label="Chapter navigation" className="fixed right-[var(--pad)] bottom-[max(16px,env(safe-area-inset-bottom))] z-[52] flex items-center gap-1">
      {previous && (
        <button type="button" className="pill pill-ink !h-11 !px-3" onClick={() => seek(previous.start + previous.previewAt)} aria-label="Previous chapter">
          <ChevronUp size={18} aria-hidden />
        </button>
      )}
      {next && (
        <button type="button" className="pill pill-ink !h-11" onClick={() => seek(next.start + next.previewAt)}>
          Next chapter <ChevronDown size={18} aria-hidden />
        </button>
      )}
    </nav>
  );
}
