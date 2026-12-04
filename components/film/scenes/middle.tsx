"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { FilmScene, useBeat, useLocalTime } from "../engine";
import { Copy, Counter, EASE, Floor, Kicker, Pop, Prop, SPRING, Thoughts } from "../parts";
import { Say } from "../say";

/* ── 3. release them: real browsers, every step watched ── */

const TRAILS = [
  { d: "M0 320 C 200 140, 380 380, 560 220 S 860 100, 1000 180", c: "#ffabc8" },
  { d: "M0 240 C 160 320, 360 120, 540 280 S 820 340, 1000 140", c: "#f8d867" },
  { d: "M0 160 C 220 80, 300 320, 520 170 S 780 280, 1000 280", c: "#cb9cf8" },
];

const SCREENS = [
  { name: "Wren", color: "#ffabc8", from: 6, to: 24 },
  { name: "Dash", color: "#f8d867", from: 10, to: 47 },
  { name: "Tabby", color: "#cb9cf8", from: 15, to: 88 },
];

function BigWord({ word, at }: { word: string; at: number }) {
  const on = useBeat(at);
  return (
    <motion.span initial={false} animate={on ? { opacity: 1, y: "0em" } : { opacity: 0, y: "0.35em" }} transition={{ duration: on ? 0.8 : 0.25, ease: EASE }} className="mr-[0.2em] inline-block">
      {word}
    </motion.span>
  );
}

function MiniScreen({ i, t }: { i: number; t: MotionValue<number> }) {
  const s = SCREENS[i];
  return (
    <Pop at={9 + i * 0.5} from={{ opacity: 0, y: 60, rotate: 0 }} to={{ opacity: 1, y: 0, rotate: i === 1 ? 1.2 : -1.2 }} transition={SPRING} className="w-[min(22vw,300px)] max-md:-mx-[7vw] max-md:w-[44vw]">
      <div className="polaroid !p-2">
        <div className="flex items-center gap-1.5 pb-1.5">
          <i className="h-2 w-2 rounded-full bg-tomato" />
          <i className="h-2 w-2 rounded-full bg-lemon" />
          <i className="h-2 w-2 rounded-full bg-mint" />
          <span className="ml-1 font-mono text-[10px] opacity-60">localhost:3000/playground</span>
        </div>
        <div className="space-y-1.5 rounded-[3px] bg-[#fbf7ee] p-3">
          <i className="block h-2 w-1/3 rounded bg-ink/15" />
          <i className="block h-5 w-3/4 rounded bg-ink/80" />
          <i className="block h-2 w-2/3 rounded bg-ink/15" />
          <i className="mt-2 block h-6 w-1/2 rounded-full bg-[#c2410c]" />
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[11px]">
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.name}
          </span>
          <span>
            frustration <Counter t={t} range={[9.5, 14]} values={[s.from, s.to]} className="font-bold tabular-nums" />
          </span>
        </div>
      </div>
    </Pop>
  );
}

function ReleaseInner() {
  const t = useLocalTime();
  const x = useTransform(t, [0, 15], ["-48vw", "52vw"]);
  const y = useTransform(t, [0, 7.5, 15], ["4vh", "-3vh", "5vh"]);
  const draw = useTransform(t, [0.4, 8], [0, 1]);
  const swarmOut = useTransform(t, [8.4, 9.4], [1, 0.25]);
  return (
    <>
      <Copy>
        <Kicker>release them</Kicker>
        <Say at={0.5} gap={1.2} phrases={["Real browsers,", "one per ghost."]} className="!text-cap" />
      </Copy>
      <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="none" className="absolute inset-x-0 top-[34vh] h-[40vh] w-full">
        {TRAILS.map((tr) => (
          <motion.path key={tr.c} d={tr.d} fill="none" stroke={tr.c} strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" style={{ pathLength: draw, opacity: swarmOut }} />
        ))}
      </svg>
      <motion.div style={{ x, y, opacity: swarmOut }} className="absolute bottom-[14vh] left-1/2 w-[min(48vw,700px)] -translate-x-1/2 max-md:bottom-[30vh] max-md:w-[92vw]">
        <Prop asset="swarm" sizes="700px" shadow={false} />
      </motion.div>
      <p className="absolute inset-x-[var(--pad)] top-[44vh] z-10 text-word font-normal leading-none tracking-[-0.045em]" aria-label="Every. Step. Watched.">
        <BigWord word="Every." at={4.2} />
        <BigWord word="Step." at={5.2} />
        <BigWord word="Watched." at={6.2} />
      </p>
      <div className="absolute inset-x-[var(--pad)] bottom-[8vh] z-20 flex justify-center gap-[2vw]">
        {SCREENS.map((s, i) => (
          <MiniScreen key={s.name} i={i} t={t} />
        ))}
      </div>
    </>
  );
}

export function ReleaseScene() {
  return (
    <FilmScene id="release">
      <ReleaseInner />
    </FilmScene>
  );
}

/* ── 4. the pause before a click ── */

function WanderingCursor({ t }: { t: MotionValue<number> }) {
  const offset = useTransform(t, [4.5, 11.2], ["0%", "100%"]);
  const opacity = useTransform(t, [4.2, 4.6, 11.6, 12], [0, 1, 1, 0]);
  return (
    <motion.svg
      aria-hidden
      width="34"
      height="34"
      viewBox="0 0 24 24"
      className="cursor-wander absolute left-0 top-0 z-30 drop-shadow-[0_4px_5px_rgba(0,0,0,0.35)]"
      style={{ offsetDistance: offset, opacity }}
    >
      <path d="M3 2 L3 19 L8 14.5 L11.5 22 L14.5 20.6 L11 13.5 L18 13.5 Z" fill="#f4efe8" stroke="#201e1f" strokeWidth="1.4" strokeLinejoin="round" />
    </motion.svg>
  );
}

function PressFlash() {
  const on = useBeat(12);
  return <motion.div aria-hidden initial={false} animate={on ? { opacity: [0, 0.85, 0] } : { opacity: 0 }} transition={{ duration: 0.5, times: [0, 0.2, 1] }} className="pointer-events-none absolute inset-0 z-40 bg-paper" />;
}

function HesitateInner() {
  const t = useLocalTime();
  return (
    <>
      <Floor color="#e83729" height="22vh" />
      <Copy className="max-w-[58vw] max-md:max-w-none">
        <Kicker>watch them hesitate</Kicker>
        <Say at={0.4} gap={1.3} serif={["honest"]} phrases={["The pause before a click", "\nis the most honest data", "you will ever get."]} className="!text-cap" />
      </Copy>
      <Thoughts
        className="absolute left-[var(--pad)] top-[52vh] z-20 max-md:top-[38vh] max-md:max-w-[80vw]"
        lines={[
          { at: 5.2, text: "“Is this the button?”" },
          { at: 7.2, text: "“It looks like a button.”" },
          { at: 9.2, text: "“…it is not a button.”" },
        ]}
      />
      <div className="absolute bottom-[12vh] right-[8vw] w-[min(30vw,440px)] max-md:bottom-[9vh] max-md:right-[-4vw] max-md:w-[62vw]">
        <Pop at={0.2} from={{ opacity: 0, y: 140 }} to={{ opacity: 1, y: 0 }} transition={SPRING}>
          <Prop asset="hover" sizes="(max-width: 767px) 62vw, 440px" />
        </Pop>
      </div>
      <WanderingCursor t={t} />
      <PressFlash />
    </>
  );
}

export function HesitateScene() {
  return (
    <FilmScene id="hesitate">
      <HesitateInner />
    </FilmScene>
  );
}

/* ── 5. frustration, under a spotlight ── */

function Meter({ t }: { t: MotionValue<number> }) {
  const width = useTransform(t, [5.6, 11.4], ["0%", "100%"]);
  const color = useTransform(t, [5.6, 8.6, 11.4], ["#69b488", "#fc4109", "#e83729"]);
  return (
    <div className="w-[min(34vw,440px)] max-md:w-[64vw]">
      <div className="flex items-baseline justify-between font-mono text-[13px]">
        <span>tabby · frustration</span>
        <Counter t={t} range={[5.6, 11.4]} values={[8, 100]} className="font-display text-[clamp(56px,6.4vw,120px)] font-extrabold leading-none tabular-nums" />
      </div>
      <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-paper/15">
        <motion.div style={{ width, background: color }} className="h-full rounded-full" />
      </div>
    </div>
  );
}

function FrictionInner() {
  const t = useLocalTime();
  const walk = useTransform(t, [12.6, 15.6], ["0vw", "60vw"]);
  const ghostFade = useTransform(t, [14.6, 15.8], [1, 0]);
  const light = useTransform(t, [12.8, 15.8], [1, 0.25]);
  const lightOn = useBeat(0.3);
  return (
    <>
      <Floor color="#ffabc8" height="20vh" />
      <motion.div aria-hidden style={{ opacity: light }} className="absolute left-1/2 top-[6vh] h-[80vh] w-[80vh] -translate-x-1/2 max-md:top-[50vh] max-md:h-[100vw] max-md:w-[100vw]">
        <motion.div initial={false} animate={lightOn ? { opacity: [0, 0.7, 0.3, 1], scale: 1 } : { opacity: 0, scale: 0.8 }} transition={{ duration: 1.1, times: [0, 0.25, 0.4, 1] }} className="h-full w-full rounded-full bg-[radial-gradient(circle,#f1e8d8_0%,#dccfb9_56%,transparent_71%)]" />
      </motion.div>
      <Copy className="max-w-[40vw] max-md:max-w-[80vw]">
        <Kicker>feel the friction</Kicker>
        <Say at={1.4} gap={1.3} phrases={["Frustration climbs,", "\none confusing moment", "\nat a time."]} className="!text-cap" />
      </Copy>
      <motion.div style={{ x: walk, opacity: ghostFade }} className="absolute bottom-[13vh] left-1/2 w-[min(19vw,270px)] -translate-x-1/2 max-md:bottom-[11vh] max-md:w-[40vw]">
        <Pop at={0.8} from={{ opacity: 0, y: 60 }} to={{ opacity: 1, y: 0 }} transition={SPRING}>
          <Prop asset="spotlight" sizes="270px" />
        </Pop>
      </motion.div>
      <Pop at={5.2} className="absolute right-[var(--pad)] top-[34vh] z-20 max-md:top-[28vh]">
        <Meter t={t} />
      </Pop>
      <Pop at={12} from={{ opacity: 0, y: 20 }} to={{ opacity: 1, y: 0 }} className="absolute bottom-[26vh] right-[var(--pad)] z-20 max-w-[30vw] text-right max-md:bottom-auto max-md:top-[41vh] max-md:max-w-[70vw]">
        <p className="font-serif text-[clamp(26px,2.8vw,52px)] italic leading-tight">At a hundred, they leave. Like people do.</p>
      </Pop>
    </>
  );
}

export function FrictionScene() {
  return (
    <FilmScene id="friction">
      <FrictionInner />
    </FilmScene>
  );
}
