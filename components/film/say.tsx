"use client";

import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBeatCount, useFilm, useWalls } from "./engine";

const WORD_MS = 70;
const BACK_MS = 16;

type Props = {
  /** Scene-local time the first phrase starts. */
  at: number;
  /** Seconds between phrases. */
  gap?: number;
  /** Each phrase types in as one beat. Start a phrase with "\n" to break the line. */
  phrases: string[];
  /** Words (exact, punctuation included) set in Instrument Serif italic. */
  serif?: string[];
  className?: string;
  /** Hide the trailing dot once everything is typed. */
  dropDot?: boolean;
};

/**
 * A typed statement, the way the reference does it: each phrase is a beat that
 * types itself in at a fixed pace once the film reaches it (and un-types when you
 * scroll back). The scroll waits at every phrase until its words are on screen.
 */
export function Say({ at, gap = 1.4, phrases, serif = [], className = "", dropDot = false }: Props) {
  const { isReduced } = useFilm();
  const parsed = useMemo(
    () =>
      phrases.map((p) => ({
        br: p.startsWith("\n"),
        words: p.replace(/^\n/, "").split(" ").filter(Boolean),
      })),
    [phrases],
  );
  const cumulative = useMemo(() => parsed.reduce<number[]>((acc, p) => [...acc, (acc.at(-1) ?? 0) + p.words.length], []), [parsed]);
  const times = useMemo(() => parsed.map((_, k) => at + k * gap), [parsed, at, gap]);
  const active = useBeatCount(times);
  const target = active === 0 ? 0 : cumulative[active - 1];
  const [typed, setTyped] = useState(0);
  // Reduced motion: no typing, the words are simply there.
  const shown = isReduced ? target : typed;
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });

  useEffect(() => {
    if (isReduced || typed === target) return;
    const id = setTimeout(() => setTyped((s) => s + Math.sign(target - s)), typed < target ? WORD_MS : BACK_MS);
    return () => clearTimeout(id);
  }, [typed, target, isReduced]);

  // One wall per phrase, just after it starts: the scroll waits until it is typed.
  const wallTimes = useMemo(() => times.map((x) => x + 0.35), [times]);
  useWalls(wallTimes, (k) => shownRef.current >= cumulative[k]);

  const all = parsed.flatMap((p, k) => p.words.map((w, i) => ({ w, br: p.br && i === 0, key: `${k}-${i}` })));
  const text = parsed.map((p) => p.words.join(" ")).join(" ");
  const isDone = shown === all.length;

  return (
    <p className={`text-say font-light leading-[1.04] tracking-[-0.025em] ${className}`} aria-label={text}>
      <span aria-hidden>
        {all.map((item, idx) => (
          <span key={item.key}>
            {item.br && <br />}
            <motion.span
              className={`relative mr-[0.24em] inline-block ${serif.includes(item.w) ? "font-serif italic tracking-normal" : ""}`}
              initial={false}
              animate={idx < shown ? { opacity: 1, y: "0em" } : { opacity: 0, y: "0.18em" }}
              transition={{ duration: idx < shown ? 0.38 : 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              {item.w}
              {idx === shown - 1 && !(isDone && dropDot) && (
                <motion.i
                  layoutId={`say-dot-${text.slice(0, 24)}`}
                  className="dot absolute -right-[0.24em] top-[0.14em] !h-[0.13em] !w-[0.13em] min-h-[6px] min-w-[6px]"
                  transition={{ type: "spring", stiffness: 520, damping: 34 }}
                  aria-hidden
                />
              )}
            </motion.span>
          </span>
        ))}
      </span>
    </p>
  );
}
