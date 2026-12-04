"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { OPEN_LINES } from "@/lib/landing";
import { FilmScene, useLocalTime } from "../engine";
import { Copy, EASE, Floor, Kicker, Prop } from "../parts";
import { Say } from "../say";

/* ── 0. the room ─────────────────────────────────────────────────────────────
   Load: title letters rise one by one, props settle.
   Scroll: the camera tilts up. Letters scatter upward at their own speeds,
   the floor and everything on it drops out of frame, leaving the bare wall. */

const LETTERS = ["H", "A", "U", "N", "T"];
// Per-letter flight: [rise vh, drift vw, spin deg] — fixed so server and client agree.
const FLIGHT: [number, number, number][] = [
  [-118, -6, -14],
  [-92, -2, 9],
  [-135, 1, -6],
  [-104, 3, 16],
  [-126, 7, -11],
];
const TILT_END = 3.4;
const easeIn = (x: number) => x * x * (3 - 2 * x) * x;

function FlyingLetter({ ch, i, t }: { ch: string; i: number; t: MotionValue<number> }) {
  const [rise, drift, spin] = FLIGHT[i];
  const p = useTransform(t, [0.15 + i * 0.12, TILT_END - 0.4 + i * 0.08], [0, 1], { ease: easeIn });
  const y = useTransform(p, (v) => `${v * rise}vh`);
  const x = useTransform(p, (v) => `${v * drift}vw`);
  const rotate = useTransform(p, (v) => v * spin);
  return (
    <motion.span style={{ y, x, rotate }} className="inline-block">
      <motion.span initial={{ y: "0.55em", opacity: 0, rotate: 7 }} animate={{ y: "0em", opacity: 1, rotate: 0 }} transition={{ delay: 0.25 + i * 0.075, duration: 1.15, ease: EASE }} className="inline-block">
        {ch}
      </motion.span>
    </motion.span>
  );
}

function Title({ t }: { t: MotionValue<number> }) {
  const logY = useTransform(t, [0.3, TILT_END], ["0vh", "-110vh"], { ease: easeIn });
  const logX = useTransform(t, [0.3, TILT_END], ["0vw", "9vw"]);
  const dotScale = useTransform(t, [0, 0.6, 1.4], [1, 1.6, 0]);
  return (
    <h1 className="absolute inset-x-0 top-[13vh] z-10 flex items-baseline justify-center text-paper" aria-label="Haunt, dot log">
      <span aria-hidden className="flex font-display text-[clamp(84px,15vw,280px)] font-extrabold leading-[0.82] tracking-[-0.05em]">
        {LETTERS.map((ch, i) => (
          <FlyingLetter key={ch} ch={ch} i={i} t={t} />
        ))}
      </span>
      <motion.i aria-hidden style={{ scale: dotScale }} className="dot mx-[0.5vw] !h-[1.6vw] !w-[1.6vw] min-h-[10px] min-w-[10px] self-end mb-[1.6vw]" />
      <motion.span aria-hidden style={{ y: logY, x: logX }} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.75, duration: 1.2, ease: EASE }} className="font-serif text-[clamp(44px,7.4vw,136px)] leading-none">
        log
      </motion.span>
    </h1>
  );
}

function Room({ t }: { t: MotionValue<number> }) {
  // Camera tilt: the floor plane and everything on it falls out of frame (parallax by depth).
  const floorY = useTransform(t, [0.2, TILT_END], ["0vh", "105vh"], { ease: easeIn });
  const lampY = useTransform(t, [0.2, TILT_END], ["0vh", "112vh"], { ease: easeIn });
  const ghostY = useTransform(t, [0.25, TILT_END], ["0vh", "125vh"], { ease: easeIn });
  const plantY = useTransform(t, [0.2, TILT_END], ["0vh", "118vh"], { ease: easeIn });
  const glow = useTransform(t, [0, 1.6], [1, 0]);
  return (
    <>
      <motion.div aria-hidden style={{ opacity: glow }} className="pointer-events-none absolute right-[2vw] top-[22vh] h-[58vh] w-[58vh]">
        <i className="block h-full w-full rounded-full bg-[radial-gradient(circle,rgba(255,206,150,0.42),transparent_64%)] [animation:lamp-flicker_8s_infinite]" />
      </motion.div>
      <motion.div style={{ y: floorY }} className="absolute inset-x-0 bottom-0 h-[19vh]">
        <Floor color="#dccbb0" height="100%" />
      </motion.div>
      <motion.div style={{ y: plantY }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 1.3, ease: EASE }} className="absolute bottom-[10vh] left-[4vw] w-[min(17vw,250px)] max-md:bottom-[13vh] max-md:left-[-7vw] max-md:w-[36vw]">
        <Prop asset="planter" sizes="250px" priority />
      </motion.div>
      <motion.div style={{ y: ghostY }} className="absolute bottom-[7vh] left-[64%] w-[min(24vw,390px)] -translate-x-1/2 max-md:left-1/2 max-md:w-[60vw]">
        <motion.div initial={{ opacity: 0, y: 70 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 1.4, ease: EASE }}>
          <Prop asset="heroGhost" sizes="400px" priority />
        </motion.div>
      </motion.div>
      <motion.div style={{ y: lampY }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 1.4 }} className="absolute bottom-[9vh] right-[2.5vw] w-[min(21vw,330px)] max-md:bottom-[12vh] max-md:right-[-14vw] max-md:w-[44vw]">
        <Prop asset="lamp" sizes="330px" priority shadow={false} />
      </motion.div>
      <motion.div style={{ y: floorY }} className="absolute inset-x-[var(--pad)] bottom-0 z-10 h-[19vh]">
        {/* Phones: the floor strip is too short for these beside the props; the same lines live on /log. */}
        <blockquote className="absolute bottom-[34%] left-[17%] space-y-1 max-md:hidden font-mono text-[clamp(11px,0.95vw,15px)] text-ink">
          {OPEN_LINES.map((l, i) => (
            <motion.p key={l} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2 + i * 0.13, duration: 0.8 }}>
              <span className="mr-3 text-accent">&gt;</span>
              {l}
            </motion.p>
          ))}
        </blockquote>
        <div className="absolute inset-x-0 bottom-4 flex justify-between font-mono max-md:hidden text-[11px] uppercase tracking-[0.12em] text-ink/70">
          <span>haunt · ghost users for your app</span>
          <span>est. dec 2026</span>
        </div>
      </motion.div>
    </>
  );
}

function OpenInner() {
  const t = useLocalTime();
  return (
    <>
      <Title t={t} />
      <Room t={t} />
    </>
  );
}

export function OpenScene() {
  return (
    <FilmScene id="open">
      <OpenInner />
    </FilmScene>
  );
}

/* ── ? what this is ───────────────────────────────────────────────────────────
   The statement types in on the bare wall. Then a giant pink word rises with the
   three ghosts standing inside its letters, and the camera flies into the stem
   of the "h": pink fills the screen and the next room is pink. */

const WORD_UP: [number, number] = [6.6, 9.6];
const ZOOM: [number, number] = [11.2, 16.8];

function GhostWord({ t }: { t: MotionValue<number> }) {
  const wordRef = useRef<HTMLSpanElement>(null);
  const hRef = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState("30% 60%");
  const y = useTransform(t, WORD_UP, ["78vh", "0vh"], { ease: (x) => 1 - (1 - x) ** 3 });
  const scale = useTransform(t, ZOOM, [1, 90], { ease: (x) => x ** 3.2 });
  const fill = useTransform(t, [ZOOM[1] - 0.6, ZOOM[1]], [0, 1]);

  useLayoutEffect(() => {
    const measure = () => {
      const w = wordRef.current;
      const h = hRef.current;
      if (!w || !h) return;
      const wr = w.getBoundingClientRect();
      const hr = h.getBoundingClientRect();
      // The stem of the "h": a solid area, so zooming in fills the screen with pink.
      const ox = hr.left - wr.left + hr.width * 0.2;
      const oy = hr.top - wr.top + hr.height * 0.62;
      setOrigin(`${ox}px ${oy}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wordRef.current) ro.observe(wordRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <>
      <motion.div style={{ y }} className="absolute inset-x-0 bottom-[-4vh] z-10 flex justify-center will-change-transform">
        <motion.span
          ref={wordRef}
          style={{ scale, transformOrigin: origin }}
          aria-hidden
          className="ghost-word block whitespace-nowrap font-display text-[clamp(96px,31vw,620px)] font-extrabold leading-[0.8] tracking-[-0.06em] will-change-transform max-md:text-[29vw]"
        >
          g<span ref={hRef}>h</span>osts
        </motion.span>
      </motion.div>
      <motion.div aria-hidden style={{ opacity: fill }} className="absolute inset-0 z-30 bg-pink" />
    </>
  );
}

function WhatInner() {
  const t = useLocalTime();
  const copyOpacity = useTransform(t, [ZOOM[0], ZOOM[0] + 1.2], [1, 0]);
  return (
    <>
      <motion.div style={{ opacity: copyOpacity }}>
        <Copy>
          <Kicker>what this is</Kicker>
          <Say at={0.5} gap={1.5} serif={["real", "before"]} phrases={["A swarm of AI ghosts", "\nwalking through your app", "\nthe way real people would,", "\nbefore real people do."]} />
        </Copy>
      </motion.div>
      <GhostWord t={t} />
    </>
  );
}

export function WhatScene() {
  return (
    <FilmScene id="what">
      <WhatInner />
    </FilmScene>
  );
}
