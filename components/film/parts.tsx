"use client";

import Image from "next/image";
import { AnimatePresence, motion, useTransform, type MotionValue, type TargetAndTransition } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { ASSETS, type AssetKey } from "@/lib/assets";
import { useBeat } from "./engine";

export const EASE = [0.16, 1, 0.3, 1] as const;
export const SPRING = { type: "spring", stiffness: 140, damping: 18, mass: 0.9 } as const;

/** A cut-out illustration standing on the floor, with a soft contact shadow. */
export function Prop({ asset, className = "", sizes = "40vw", priority = false, shadow = true, style }: { asset: AssetKey; className?: string; sizes?: string; priority?: boolean; shadow?: boolean; style?: CSSProperties }) {
  const a = ASSETS[asset];
  return (
    <div className={`relative ${className}`} style={style}>
      {shadow && <i aria-hidden className="absolute -bottom-[2%] left-[12%] right-[12%] h-[5%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(32,30,31,0.32),transparent)] blur-[2px]" />}
      <Image src={a.src} alt={a.alt} width={a.width} height={a.height} sizes={sizes} priority={priority} draggable={false} className="relative h-auto w-full select-none" />
    </div>
  );
}

/** Appears when the film reaches `at` (scene-local), with its own easing; reverses when scrolled back. */
export function Pop({
  at,
  children,
  className = "",
  from = { opacity: 0, y: 40 },
  to = { opacity: 1, y: 0 },
  transition,
  style,
}: {
  at: number;
  children: ReactNode;
  className?: string;
  from?: TargetAndTransition;
  to?: TargetAndTransition;
  transition?: TargetAndTransition["transition"];
  style?: CSSProperties;
}) {
  const on = useBeat(at);
  return (
    <motion.div className={className} style={style} initial={false} animate={on ? to : from} transition={transition ?? { duration: on ? 0.9 : 0.35, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** A number scrubbed by scene time. */
export function Counter({ t, range, values, className = "", style }: { t: MotionValue<number>; range: [number, number]; values: [number, number]; className?: string; style?: CSSProperties }) {
  const v = useTransform(t, range, values);
  const text = useTransform(v, (n) => String(Math.round(n)));
  return (
    <motion.span className={className} style={style}>
      {text}
    </motion.span>
  );
}

/** Thought bubble that swaps lines on beats. */
export function Thoughts({ lines, className = "" }: { lines: { at: number; text: string }[]; className?: string }) {
  const states = lines.map((l) => l.at);
  return (
    <div className={className}>
      <ThoughtSwap states={states} lines={lines.map((l) => l.text)} />
    </div>
  );
}

function ThoughtSwap({ states, lines }: { states: number[]; lines: string[] }) {
  const a = useBeat(states[0] ?? 1e9);
  const b = useBeat(states[1] ?? 1e9);
  const c = useBeat(states[2] ?? 1e9);
  const d = useBeat(states[3] ?? 1e9);
  const idx = [a, b, c, d].lastIndexOf(true);
  return (
    <AnimatePresence mode="wait">
      {idx >= 0 && (
        <motion.p
          key={idx}
          initial={{ opacity: 0, y: 14, scale: 0.92, rotate: -2 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={{ duration: 0.55, ease: EASE }}
          className="inline-block rounded-[30px] rounded-bl-md bg-paper px-6 py-4 font-serif text-[clamp(24px,2.6vw,48px)] italic leading-tight text-ink shadow-[0_24px_40px_-24px_rgba(0,0,0,0.45)]"
        >
          {lines[idx]}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Characters type in one by one when the beat fires (time-based, not scrubbed). */
export function TypeOn({ at, text, speed = 45, className = "", caret = true }: { at: number; text: string; speed?: number; className?: string; caret?: boolean }) {
  const on = useBeat(at);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>
        {text.split("").map((ch, i) => (
          <motion.span key={i} initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.01, delay: on ? i * (speed / 1000) : 0 }}>
            {ch}
          </motion.span>
        ))}
        {caret && <span className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.12em] bg-current [animation:caret_0.9s_steps(1)_infinite]" />}
      </span>
    </span>
  );
}

/** Small "## heading" above a statement, like the reference's section label. */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="md-h mb-3 text-[15px]" data-md="##">
      {children}
    </p>
  );
}

/** Top-left text block placement used by every scene. */
export function Copy({ children, className = "" }: { children: ReactNode; className?: string }) {
  const width = className.includes("max-w-") ? "" : "max-w-[min(1180px,88vw)]";
  return <div className={`absolute left-[var(--pad)] right-[var(--pad)] top-[max(13vh,96px)] z-20 ${width} ${className}`}>{children}</div>;
}

/** Flat floor band at the bottom of a room. */
export function Floor({ color, height, children }: { color: string; height: string; children?: ReactNode }) {
  return (
    <div aria-hidden className="absolute inset-x-0 bottom-0" style={{ height, background: color }}>
      <i className="absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-black/10 to-transparent" />
      {children}
    </div>
  );
}
