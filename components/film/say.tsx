"use client";

import { motion } from "motion/react";
import { useBeatCount, useFilm } from "./engine";

type Props = {
  /** Scene-local time the first phrase starts. */
  at: number;
  /** Seconds between phrases. */
  gap?: number;
  /** Start a phrase with "\n" to break the line. */
  phrases: string[];
  /** Words (exact, punctuation included) set in Instrument Serif italic. */
  serif?: string[];
  className?: string;
  /** Hide the trailing dot once everything is typed. */
  dropDot?: boolean;
};

/** Reveals each phrase as a short stagger when the timeline reaches its beat. */
export function Say({ at, gap = 1.4, phrases, serif = [], className = "", dropDot = false }: Props) {
  const { isReduced } = useFilm();
  const active = useBeatCount(phrases.map((_, i) => at + i * gap));
  const words = phrases.flatMap((phrase, phraseIndex) =>
    phrase.trim().split(/\s+/).filter(Boolean).map((word, wordIndex) => ({
      word,
      phraseIndex,
      wordIndex,
      lineBreak: phrase.startsWith("\n") && wordIndex === 0,
    })),
  );
  const shown = words.filter((item) => item.phraseIndex < active).length;
  const text = words.map((item) => item.word).join(" ");

  return (
    <p className={`text-say font-light leading-[1.04] tracking-[-0.025em] ${className}`} aria-label={text}>
      <span aria-hidden>
        {words.map(({ word, phraseIndex, wordIndex, lineBreak }, index) => (
          <span key={`${phraseIndex}-${wordIndex}`}>
            {lineBreak && <br />}
            <motion.span
              className={`relative mr-[0.24em] inline-block ${serif.includes(word) ? "font-serif italic tracking-normal" : ""}`}
              initial={false}
              animate={index < shown ? { opacity: 1, y: "0em" } : { opacity: 0, y: "0.18em" }}
              transition={{
                duration: isReduced ? 0 : 0.22,
                delay: isReduced || index >= shown ? 0 : Math.min(wordIndex * 0.025, 0.15),
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
              {index === shown - 1 && !(shown === words.length && dropDot) && (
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
