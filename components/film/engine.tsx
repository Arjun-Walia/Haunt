"use client";

import Lenis from "lenis";
import { MotionConfig, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { placeScenes, RATE_DESKTOP, RATE_NARROW, SCRUB, type PlacedScene } from "@/lib/film-script";

/* ────────────────────────────────────────────────────────────────────────────
   The film engine. Same model as the reference:
   - the page is one tall spacer; scroll position maps to a master time (seconds)
   - Lenis glides the scroll (duration 1.7, expo out)
   - the displayed time trails the scroll by a 1.1 s scrub
   - "walls" stop the scroll until a beat (a typed line) has finished
   ──────────────────────────────────────────────────────────────────────────── */

interface Wall {
  at: number;
  ready: () => boolean;
}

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
  isIdle: boolean;
  seek: (t: number) => void;
  addWall: (w: Wall) => () => void;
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

const expoOut = (x: number) => Math.min(1, 1.001 - 2 ** (-10 * x));
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const BRAKE_PX = 360;
const IDLE_MS = 1400;

function scrollMax(): number {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

export function FilmProvider({ children }: { children: ReactNode }) {
  const { placed, total } = useMemo(() => placeScenes(), []);
  const isReduced = Boolean(useReducedMotion());
  const time = useMotionValue(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isIndexOpen, setIndexOpen] = useState(false);
  const [isReaderOpen, setReaderOpen] = useState(false);
  const [isIdle, setIdle] = useState(true);
  const lenisRef = useRef<Lenis | null>(null);
  const walls = useRef<Wall[]>([]);
  const seeking = useRef(false);
  const rawRef = useRef(0);

  const yOf = useCallback((t: number) => (t / total) * scrollMax(), [total]);

  const wallY = useCallback((): number => {
    if (isReduced) return Number.POSITIVE_INFINITY;
    const now = time.get();
    for (const w of walls.current) {
      if (w.at < now - 0.02 || w.ready()) continue;
      return yOf(w.at);
    }
    return Number.POSITIVE_INFINITY;
  }, [isReduced, time, yOf]);

  // Lenis with the reference's settings, plus the wall brake on wheel/touch input.
  useEffect(() => {
    if (isReduced) return;
    const lenis = new Lenis({
      duration: 1.7,
      easing: expoOut,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      autoRaf: true,
      virtualScroll: (data) => {
        const dy = data.deltaY;
        if (!(dy > 0) || seeking.current) return true;
        const wy = wallY();
        if (wy === Number.POSITIVE_INFINITY) return true;
        const room = wy - lenis.targetScroll;
        const isTouch = data.event.type.includes("touch");
        if (room > 1 && !isTouch) {
          data.deltaY = Math.min(dy * clamp(room / BRAKE_PX, 0.25, 1), room);
          return true;
        }
        if (room > dy) return true;
        if (data.event.cancelable) data.event.preventDefault();
        return false;
      },
    });
    // Keyboard, scrollbar and touch flings can overshoot: pull back to the wall.
    lenis.on("scroll", () => {
      if (seeking.current) return;
      const wy = wallY();
      if (lenis.scroll - wy > 2) lenis.scrollTo(wy, { immediate: true, force: true });
    });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isReduced, wallY]);

  // Master clock: raw time from scroll, displayed time trails it (scrub).
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let lastRaw = -1;
    rawRef.current = (window.scrollY / scrollMax()) * total;
    time.set(rawRef.current);
    const tau = SCRUB / 4;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const raw = (window.scrollY / scrollMax()) * total;
      rawRef.current = raw;
      const cur = time.get();
      const next = isReduced || seeking.current ? raw : cur + (raw - cur) * (1 - Math.exp(-dt / tau));
      if (Math.abs(next - cur) > 1e-4) time.set(Math.abs(raw - next) < 1e-3 ? raw : next);
      if (seeking.current && Math.abs(raw - time.get()) < 1e-3) seeking.current = false;
      if (Math.abs(raw - lastRaw) > 1e-4) {
        lastRaw = raw;
        setIdle(false);
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => setIdle(true), IDLE_MS);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idleTimer);
    };
  }, [isReduced, time, total]);

  useMotionValueEvent(time, "change", (t) => {
    let i = placed.length - 1;
    while (i > 0 && t < placed[i].start) i -= 1;
    if (i !== activeIndex) setActiveIndex(i);
  });

  const seek = useCallback(
    (t: number) => {
      seeking.current = true;
      const y = yOf(clamp(t, 0, total));
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: "instant" });
      time.set((y / scrollMax()) * total);
    },
    [time, total, yOf],
  );

  const addWall = useCallback((w: Wall) => {
    walls.current = [...walls.current, w].sort((a, b) => a.at - b.at);
    return () => {
      walls.current = walls.current.filter((x) => x !== w);
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isIndexOpen || isReaderOpen) lenis.stop();
    else lenis.start();
  }, [isIndexOpen, isReaderOpen]);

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
    isIdle,
    seek,
    addWall,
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

/** Registers a wall at a scene-local time; the scroll waits there until `ready()`. */
export function useWalls(localTimes: readonly number[], isReady: (index: number) => boolean): void {
  const scene = useScene();
  const { addWall, isReduced } = useFilm();
  const readyRef = useRef(isReady);
  useEffect(() => {
    readyRef.current = isReady;
  });
  const key = localTimes.join(",");
  useEffect(() => {
    if (isReduced) return;
    const times = key ? key.split(",").map(Number) : [];
    const removers = times.map((at, i) => addWall({ at: scene.start + at, ready: () => readyRef.current(i) }));
    return () => removers.forEach((remove) => remove());
  }, [addWall, isReduced, key, scene.start]);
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
