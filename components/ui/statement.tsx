"use client";

import { motion, useReducedMotion } from "motion/react";

type Props = {
  text: string;
  serifWords?: string[];
  className?: string;
  as?: "h1" | "h2" | "p";
  delay?: number;
};

const EASE = [0.16, 1, 0.3, 1] as const;

/** A light-weight statement that types itself in word by word, ending on the red dot. */
export function Statement({ text, serifWords = [], className = "", as = "h1", delay = 0 }: Props) {
  const isReduced = useReducedMotion();
  const words = text.split(" ");
  const Tag = motion[as];
  return (
    <Tag aria-label={text} className={`text-say font-light leading-[1.02] tracking-[-0.025em] ${className}`}>
      <span aria-hidden>
        {words.map((w, i) => (
          <motion.span
            key={`${w}-${i}`}
            initial={isReduced ? false : { opacity: 0, y: "0.3em" }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: delay + i * 0.06, duration: 0.8, ease: EASE }}
            className={`mr-[0.24em] inline-block ${serifWords.includes(w) ? "font-serif italic" : ""}`}
          >
            {w}
          </motion.span>
        ))}
        <motion.i initial={isReduced ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay + words.length * 0.06, duration: 0.5, ease: EASE }} className="dot -ml-[0.18em] !h-[0.13em] !w-[0.13em] align-[0.6em]" />
      </span>
    </Tag>
  );
}
