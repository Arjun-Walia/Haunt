"use client";

import Lenis from "lenis";
import { MotionConfig, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { placeScenes, type PlacedScene } from "@/lib/film-script";


interface FilmApi {
  time: MotionValue<number>;
  total: number;
  scenes: PlacedScene[];
  active: PlacedScene;
  isReduced: boolean;
  isIndexOpen: boolean;
  setIndexOpen: (v: boolean) => void;
  isReaderOpen: boolean;
  setReaderOpen: (v: boolean) => void;
  seek: (t: number) => void;
}

const FilmContext = createContext<FilmApi | null>(null);
const SceneContext = createContext<PlacedScene | null>(null);

export function useFilm(): FilmApi {
  const ctx = use(FilmContext);
  if (!ctx) throw new Error("useFilm must be used inside <FilmProvider>");
  return ctx;
}

export function useScene(): PlacedScene {
  const ctx = use(SceneContext);
  if (!ctx) throw new Error("useScene must be used inside <FilmScene>");
  return ctx;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const MOTION_PREFERENCE = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const media = window.matchMedia(MOTION_PREFERENCE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function scrollMax(): number {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

export function FilmProvider({ children }: { children: ReactNode }) {
  const { placed, total } = useMemo(() => placeScenes(), []);
  const isReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(MOTION_PREFERENCE).matches,
    () => false,
  );
  const time = useMotionValue(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isIndexOpen, setIndexOpen] = useState(false);
  const [isReaderOpen, setReaderOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  // Ease mouse-wheel input once. Touch, keyboard and scrollbar input stay native.
  useEffect(() => {
    if (isReduced) return;
    const lenis = new Lenis({
      lerp: 0.18,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      autoRaf: true,
    });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isReduced]);

  // Follow the scroll position directly so the stage doesn't drift after input stops.
  useEffect(() => {
    const sync = () => time.set(clamp(window.scrollY / scrollMax(), 0, 1) * total);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [time, total]);

  useMotionValueEvent(time, "change", (t) => {
    let i = placed.length - 1;
    while (i > 0 && t < placed[i].start) i -= 1;
    if (i !== activeIndex) setActiveIndex(i);
  });

  const seek = useCallback(
    (t: number) => {
      const next = clamp(t, 0, total);
      const y = (next / total) * scrollMax();
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: "instant" });
      time.set(next);
    },
    [time, total],
  );

  useEffect(() => {
    if (!isIndexOpen && !isReaderOpen) return;
    const lenis = lenisRef.current;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    lenis?.stop();
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
      lenis?.start();
    };
  }, [isIndexOpen, isReaderOpen, isReduced]);

  // Dev-only handle for checking frames: window.__hauntFilm.seek(seconds).
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __hauntFilm?: unknown };
    w.__hauntFilm = { seek, now: () => time.get(), total, scenes: placed.map((s) => [s.id, s.start, s.end]) };
    return () => {
      delete w.__hauntFilm;
    };
  }, [seek, time, total, placed]);

  const api: FilmApi = {
    time,
    total,
    scenes: placed,
    active: placed[activeIndex],
    isReduced,
    isIndexOpen,
    setIndexOpen,
    isReaderOpen,
    setReaderOpen,
    seek,
  };

  return (
    <MotionConfig reducedMotion="user">
      <FilmContext value={api}>
        {/* The scroll length. Height in CSS so it is right before hydration. */}
        <div aria-hidden className="film-spacer" style={{ height: `calc(100lvh * (1 + ${total} * var(--film-rate)))` }} />
        {children}
      </FilmContext>
    </MotionConfig>
  );
}

/** True once the displayed time has passed `at` (absolute seconds). Flips back when scrolling up. */
export function useBeatAt(at: number): boolean {
  const { time } = useFilm();
  const [on, setOn] = useState(() => time.get() >= at);
  const onRef = useRef(on);
  useMotionValueEvent(time, "change", (t) => {
    const next = t >= at;
    if (next !== onRef.current) {
      onRef.current = next;
      setOn(next);
    }
  });
  return on;
}

/** Beat relative to the current scene's start. */
export function useBeat(localAt: number): boolean {
  const scene = useScene();
  return useBeatAt(scene.start + localAt);
}

/** How many of the given local times have been reached. */
export function useBeatCount(localTimes: readonly number[]): number {
  const scene = useScene();
  const { time } = useFilm();
  const count = (t: number) => localTimes.filter((x) => t >= scene.start + x).length;
  const [n, setN] = useState(() => count(time.get()));
  const ref = useRef(n);
  useMotionValueEvent(time, "change", (t) => {
    const next = count(t);
    if (next !== ref.current) {
      ref.current = next;
      setN(next);
    }
  });
  return n;
}

/** Scene-local time in seconds (negative before the scene starts). */
export function useLocalTime(): MotionValue<number> {
  const scene = useScene();
  const { time } = useFilm();
  return useTransform(time, (t) => t - scene.start);
}

/* ── a scene layer on the fixed stage ── */

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function enterClip(scene: PlacedScene, local: number): { clip: string; opacity: number } {
  const d = scene.enterDur ?? 0;
  if (scene.enter === "none" || d <= 0 || local >= 0) return { clip: "none", opacity: 1 };
  const e = easeInOut(clamp((local + d) / d, 0, 1));
  switch (scene.enter) {
    case "arch": {
      const top = (1 - e) * 100;
      const side = (1 - e) * 34;
      const r = (1 - e) * 40 + 0.0001;
      return { clip: `inset(${top}% ${side}% 0% ${side}% round ${r}vw ${r}vw 0 0)`, opacity: 1 };
    }
    case "iris":
      return { clip: `circle(${e * 150}% at ${scene.irisAt ?? "50% 50%"})`, opacity: 1 };
    case "wipe":
      return { clip: `inset(${(1 - e) * 100}% 0% 0% 0%)`, opacity: 1 };
    case "fade":
      return { clip: "none", opacity: e };
    default:
      return { clip: "none", opacity: 1 };
  }
}

type SceneProps = {
  id: string;
  className?: string;
  children: ReactNode;
};

/** One full-screen scene on the fixed stage, shown only around its slot on the timeline. */
export function FilmScene({ id, className = "", children }: SceneProps) {
  const { time, scenes } = useFilm();
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`Unknown scene ${id}`);
  const next = scenes[scene.index + 1];
  const from = scene.start - (scene.enterDur ?? 0) - 0.05;
  const to = scene.end + (next?.enterDur ?? 0) + 0.05;
  const display = useTransform(time, (t) => (t >= from && t <= to ? "block" : "none"));
  const clipPath = useTransform(time, (t) => enterClip(scene, t - scene.start).clip);
  const opacity = useTransform(time, (t) => enterClip(scene, t - scene.start).opacity);

  return (
    <SceneContext value={scene}>
      <motion.section
        id={id}
        aria-label={scene.title}
        className={`fixed inset-0 overflow-hidden ${className}`}
        style={{
          display,
          clipPath,
          opacity,
          zIndex: 10 + scene.index,
          background: scene.wall,
          color: scene.tone === "dark" ? "var(--color-paper)" : "var(--color-ink)",
        }}
      >
        {children}
      </motion.section>
    </SceneContext>
  );
}
