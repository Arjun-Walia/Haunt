"use client";

import { ReactLenis } from "lenis/react";
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { createContext, use, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* ── shared state: which chapter is on screen, and whether its wall is light or dark ── */

type Tone = "light" | "dark";
interface FilmState {
  active: string;
  tone: Tone;
  setActive: (id: string, tone: Tone) => void;
  isIndexOpen: boolean;
  setIndexOpen: (v: boolean) => void;
  isReaderOpen: boolean;
  setReaderOpen: (v: boolean) => void;
}

const FilmContext = createContext<FilmState | null>(null);

export function useFilm(): FilmState {
  const ctx = use(FilmContext);
  if (!ctx) throw new Error("useFilm must be used inside <Film>");
  return ctx;
}

/** Root of the landing: Lenis smooth scroll (off for reduced motion) + film state. */
export function Film({ children }: { children: ReactNode }) {
  const isReduced = useReducedMotion();
  const [active, setActiveId] = useState("open");
  const [tone, setTone] = useState<Tone>("dark");
  const [isIndexOpen, setIndexOpen] = useState(false);
  const [isReaderOpen, setReaderOpen] = useState(false);
  const value: FilmState = {
    active,
    tone,
    setActive: (id, t) => {
      setActiveId(id);
      setTone(t);
    },
    isIndexOpen,
    setIndexOpen,
    isReaderOpen,
    setReaderOpen,
  };
  const body = <FilmContext value={value}>{children}</FilmContext>;
  if (isReduced) return body;
  return (
    <ReactLenis root options={{ lerp: 0.09, wheelMultiplier: 0.9, smoothWheel: true }}>
      {body}
    </ReactLenis>
  );
}

/* ── a pinned, scroll-scrubbed scene ── */

type SceneProps = {
  id: string;
  /** Scroll length in viewport heights. The scene stays pinned for (vh - 100)vh. */
  vh: number;
  wall: string;
  tone: Tone;
  floor?: string;
  /** Floor height as a fraction of the viewport (0 = no floor). */
  floorAt?: number;
  className?: string;
  children: (progress: MotionValue<number>) => ReactNode;
};

export function Scene({ id, vh, wall, tone, floor, floorAt = 0, className = "", children }: SceneProps) {
  const ref = useRef<HTMLElement>(null);
  const isReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const still = useMotionValue(1);
  const { setActive } = useFilm();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setActive(id, tone), { rootMargin: "-50% 0px -50% 0px" });
    io.observe(el);
    return () => io.disconnect();
    // setActive identity changes every render; the observer only needs id/tone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, tone]);

  const style: CSSProperties = { background: wall, color: tone === "dark" ? "var(--color-paper)" : "var(--color-ink)" };
  const progress = isReduced ? still : scrollYProgress;

  return (
    <section ref={ref} id={id} aria-label={id} className="relative" style={{ ...style, height: isReduced ? "100svh" : `${vh}svh` }}>
      <div className={`sticky top-0 h-[100svh] overflow-hidden ${className}`}>
        {floor && floorAt > 0 && <div aria-hidden className="absolute inset-x-0 bottom-0" style={{ height: `${floorAt * 100}%`, background: floor }} />}
        {children(progress)}
      </div>
    </section>
  );
}

/* ── typing: words appear one by one as you scroll; the red dot rides after the newest word ── */

function Word({ word, progress, from, to, next, serif }: { word: string; progress: MotionValue<number>; from: number; to: number; next: number; serif?: boolean }) {
  const opacity = useTransform(progress, [from, to], [0, 1]);
  const y = useTransform(progress, [from, to], ["0.25em", "0em"]);
  // The dot shows after this word until the next word lands (ranges must stay inside 0..1).
  const hide = Math.min(Math.max(next, to + 0.0002), 0.9998);
  const dot = useTransform(progress, next >= 1 ? [from, to] : [from, to, hide, hide + 0.0001], next >= 1 ? [0, 1] : [0, 1, 1, 0]);
  return (
    <motion.span style={{ opacity, y }} className={`relative mr-[0.26em] inline-block ${serif ? "font-serif italic" : ""}`}>
      {word}
      <motion.i aria-hidden style={{ opacity: dot }} className="dot absolute -right-[0.22em] top-[0.12em] !h-[0.14em] !w-[0.14em] min-h-[6px] min-w-[6px]" />
    </motion.span>
  );
}

type TypedProps = {
  text: string;
  progress: MotionValue<number>;
  start: number;
  end: number;
  className?: string;
  /** Words (exact match) to set in Instrument Serif italic. */
  serifWords?: string[];
  /** When true the last word keeps its dot after typing ends. */
  keepDot?: boolean;
};

export function Typed({ text, progress, start, end, className = "", serifWords = [], keepDot = true }: TypedProps) {
  const words = text.split(" ");
  const step = (end - start) / words.length;
  return (
    <p className={className} aria-label={text}>
      <span aria-hidden>
        {words.map((w, i) => {
          const from = start + i * step;
          const to = from + step * 0.9;
          const next = i === words.length - 1 ? (keepDot ? 2 : end + 0.04) : start + (i + 1) * step + step * 0.9;
          return <Word key={`${w}-${i}`} word={w} progress={progress} from={from} to={to} next={next} serif={serifWords.includes(w)} />;
        })}
      </span>
    </p>
  );
}

/** Fades/slides a block between two progress points. */
export function Beat({ progress, at, out, children, className = "", y = 40, style }: { progress: MotionValue<number>; at: [number, number]; out?: [number, number]; children: ReactNode; className?: string; y?: number; style?: CSSProperties }) {
  const input = out ? [at[0], at[1], out[0], out[1]] : [at[0], at[1]];
  const opacity = useTransform(progress, input, out ? [0, 1, 1, 0] : [0, 1]);
  const ty = useTransform(progress, input, out ? [y, 0, 0, -y] : [y, 0]);
  return (
    <motion.div style={{ ...style, opacity, y: ty }} className={className}>
      {children}
    </motion.div>
  );
}
