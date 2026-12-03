"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { AssetSlot } from "@/components/ui/asset-slot";
import type { AssetAvailability } from "@/lib/assets";
import { OPEN_LINES } from "@/lib/landing";
import { Beat, Scene, Typed } from "./film";

const EASE = [0.16, 1, 0.3, 1] as const;
type A = { assets: AssetAvailability };

/* ── 0. the room ── */

function Title({ progress }: { progress: MotionValue<number> }) {
  const scale = useTransform(progress, [0, 0.55], [1, 1.35]);
  const y = useTransform(progress, [0, 0.55], ["0vh", "-30vh"]);
  const opacity = useTransform(progress, [0.25, 0.5], [1, 0]);
  return (
    <motion.h1 style={{ scale, y, opacity }} className="absolute inset-x-0 top-[14vh] z-10 flex items-baseline justify-center gap-[0.12em] text-paper" aria-label="Haunt dot log">
      <span className="flex font-display text-hero font-extrabold leading-[0.85] tracking-[-0.045em]" aria-hidden>
        {"HAUNT".split("").map((ch, i) => (
          <motion.span key={i} initial={{ y: "0.6em", opacity: 0, rotate: 6 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.25 + i * 0.07, duration: 1.1, ease: EASE }} className="inline-block">
            {ch}
          </motion.span>
        ))}
      </span>
      <motion.span aria-hidden initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.85, duration: 1.1, ease: EASE }} className="font-serif text-[calc(var(--text-hero)*0.48)] leading-none">
        .log
      </motion.span>
    </motion.h1>
  );
}

function Layer({ progress, depth, className, children }: { progress: MotionValue<number>; depth: number; className: string; children: React.ReactNode }) {
  const y = useTransform(progress, [0, 1], ["0vh", `${-depth * 22}vh`]);
  const scale = useTransform(progress, [0, 1], [1, 1 + depth * 0.18]);
  return (
    <motion.div style={{ y, scale }} className={className}>
      {children}
    </motion.div>
  );
}

function OpenLines({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0.16, 0.3], [1, 0]);
  return (
    <motion.blockquote style={{ opacity }} className="absolute bottom-[11vh] left-[var(--pad)] z-10 space-y-1.5 font-mono text-[clamp(11px,0.95vw,15px)] text-ink">
      {OPEN_LINES.map((l, i) => (
        <motion.p key={l} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1 + i * 0.12, duration: 0.8 }}>
          <span className="mr-3 text-accent">&gt;</span>
          {l}
        </motion.p>
      ))}
    </motion.blockquote>
  );
}

export function OpenScene({ assets }: A) {
  return (
    <Scene id="open" vh={230} wall="#0f3ed4" tone="dark" floor="#dccbb0" floorAt={0.2}>
      {(p) => (
        <>
          <Title progress={p} />
          <div aria-hidden className="pointer-events-none absolute right-[4vw] top-[16vh] h-[46vh] w-[46vh] rounded-full bg-[radial-gradient(circle,rgba(255,200,140,0.35),transparent_65%)] [animation:lamp-flicker_8s_infinite]" />
          <Layer progress={p} depth={0.6} className="absolute bottom-[6vh] right-[3vw] w-[min(19vw,240px)]">
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 1.2, ease: EASE }}>
              <AssetSlot asset="lamp" isAvailable={assets.lamp} sizes="240px" priority />
            </motion.div>
          </Layer>
          <Layer progress={p} depth={0.9} className="absolute bottom-[4vh] left-[3vw] w-[min(17vw,220px)]">
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 1.2, ease: EASE }}>
              <AssetSlot asset="planter" isAvailable={assets.planter} sizes="220px" />
            </motion.div>
          </Layer>
          <Layer progress={p} depth={1.6} className="absolute bottom-[3vh] left-1/2 w-[min(30vw,380px)] -translate-x-1/2 md:left-[58%]">
            <motion.div initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 1.4, ease: EASE }}>
              <AssetSlot asset="heroGhost" isAvailable={assets.heroGhost} sizes="380px" priority />
            </motion.div>
          </Layer>
          <OpenLines progress={p} />
          <div className="absolute inset-x-[var(--pad)] bottom-4 z-10 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-ink/70">
            <span>haunt · ghost users for your app</span>
            <span className="hint !bg-transparent !text-ink/70 [animation:hint-bob_1.8s_ease-in-out_infinite]">scroll ↓</span>
            <span>est. dec 2026</span>
          </div>
        </>
      )}
    </Scene>
  );
}

/* ── ? what this is ── */

export function WhatScene() {
  return (
    <Scene id="what" vh={300} wall="#0f3ed4" tone="dark">
      {(p) => (
        <div className="absolute inset-x-[var(--pad)] top-[var(--top)] max-w-[min(1200px,92vw)]">
          <p className="md-h mb-4 text-[15px]" data-md="##">
            what this is
          </p>
          <Typed progress={p} start={0.04} end={0.42} serifWords={["before", "real"]} className="text-say font-light leading-[1.02] tracking-[-0.025em]" text="A swarm of AI ghosts that walk through your app the way real people would, before real people do." />
          <Beat progress={p} at={[0.5, 0.58]} className="mt-[6vh]">
            <Typed progress={p} start={0.52} end={0.86} serifWords={["watch."]} className="text-say font-light leading-[1.02] tracking-[-0.025em] text-pink" text="They click. They hesitate. They give up. You watch." />
          </Beat>
        </div>
      )}
    </Scene>
  );
}

/* ── G the ghosts, lined up behind a table ── */

const TABLE_GHOSTS = [
  { key: "wren" as const, name: "WREN", role: "first-timer" },
  { key: "dash" as const, name: "DASH", role: "in a hurry" },
  { key: "tabby" as const, name: "TABBY", role: "keyboard only" },
];

function TableGhost({ progress, i, assets }: { progress: MotionValue<number>; i: number; assets: AssetAvailability }) {
  const g = TABLE_GHOSTS[i];
  const from = 0.3 + i * 0.12;
  const y = useTransform(progress, [from, from + 0.16], ["70%", "0%"]);
  const rotate = useTransform(progress, [from, from + 0.16], [i === 1 ? -6 : 6, 0]);
  return (
    <div className="relative flex flex-1 flex-col items-center">
      <motion.div style={{ y, rotate }} className="w-[min(24vw,300px)] origin-bottom">
        <AssetSlot asset={g.key} isAvailable={assets[g.key]} sizes="300px" />
      </motion.div>
    </div>
  );
}

function NameTent({ progress, i }: { progress: MotionValue<number>; i: number }) {
  const g = TABLE_GHOSTS[i];
  const from = 0.42 + i * 0.12;
  const opacity = useTransform(progress, [from, from + 0.06], [0, 1]);
  const rotateX = useTransform(progress, [from, from + 0.08], [90, 0]);
  return (
    <motion.div style={{ opacity, rotateX }} className="origin-bottom rounded-[3px] bg-paper px-4 py-2 text-center font-mono text-[12px] text-ink shadow-[0_10px_20px_-10px_rgba(0,0,0,0.35)]">
      {g.name} <span className="opacity-50">· {g.role}</span>
    </motion.div>
  );
}

export function GhostsScene({ assets }: A) {
  return (
    <Scene id="ghosts" vh={330} wall="#ffabc8" tone="light">
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10">
            <Typed progress={p} start={0.04} end={0.26} serifWords={["small"]} className="text-say font-light leading-[1.02] tracking-[-0.025em]" text="three of them, each wanting one small thing" />
          </div>
          <div className="absolute inset-x-[4vw] bottom-[30vh] flex items-end justify-around">
            {TABLE_GHOSTS.map((g, i) => (
              <TableGhost key={g.key} progress={p} i={i} assets={assets} />
            ))}
          </div>
          {/* the tablecloth */}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[32vh] bg-[#f7f3ee] [background-image:repeating-linear-gradient(90deg,rgba(0,0,0,0.05)_0_2px,transparent_2px_90px),linear-gradient(180deg,rgba(0,0,0,0.08),transparent_30%)]" />
          <div className="absolute inset-x-[4vw] bottom-[22vh] flex justify-around [perspective:600px]">
            {TABLE_GHOSTS.map((g, i) => (
              <NameTent key={g.key} progress={p} i={i} />
            ))}
          </div>
        </>
      )}
    </Scene>
  );
}

/* ── 1. door ── */

function UrlTyping({ progress }: { progress: MotionValue<number> }) {
  const url = "localhost:3000/playground";
  const count = useTransform(progress, [0.45, 0.7], [0, url.length]);
  const text = useTransform(count, (c) => url.slice(0, Math.round(c)));
  const okOpacity = useTransform(progress, [0.72, 0.76], [0, 1]);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="pill pill-paper min-w-[min(80vw,380px)] font-mono !font-normal">
        <span className="opacity-40">https://</span>
        <motion.span>{text}</motion.span>
        <span className="ml-0.5 inline-block h-4 w-[2px] bg-current [animation:caret_0.9s_steps(1)_infinite]" />
      </span>
      <motion.span style={{ opacity: okOpacity }} className="pill pill-ink">
        allowed <i className="dot !bg-mint" aria-hidden />
      </motion.span>
    </div>
  );
}

export function DoorScene({ assets }: A) {
  return (
    <Scene id="door" vh={260} wall="#5d9dc5" tone="light" floor="#ffabc8" floorAt={0.3}>
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10 max-w-[60vw] space-y-8">
            <Typed progress={p} start={0.05} end={0.38} serifWords={["own."]} className="text-cap font-light leading-[1.08] tracking-[-0.02em]" text="A door you own. Ghosts never wander past it." />
            <UrlTyping progress={p} />
          </div>
          <Beat progress={p} at={[0.08, 0.3]} y={120} className="absolute bottom-[12vh] right-[10vw] w-[min(26vw,320px)]">
            <AssetSlot asset="door" isAvailable={assets.door} sizes="320px" />
          </Beat>
        </>
      )}
    </Scene>
  );
}

/* ── 2. errand ── */

export function ErrandScene({ assets }: A) {
  return (
    <Scene id="errand" vh={260} wall="#a67325" tone="dark" floor="#26512f" floorAt={0.22}>
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10 max-w-[62vw]">
            <Typed progress={p} start={0.05} end={0.36} serifWords={["person"]} className="text-cap font-light leading-[1.08] tracking-[-0.02em]" text="One sentence, the way a person would say it." />
          </div>
          <Beat progress={p} at={[0.38, 0.5]} y={80} className="absolute left-[var(--pad)] top-[48vh] z-10">
            <motion.div style={{ rotate: -3 }} className="max-w-[min(80vw,560px)] bg-paper px-7 py-6 text-ink shadow-[0_30px_50px_-25px_rgba(0,0,0,0.6)]">
              <p className="font-mono text-[12px] opacity-50">errand.txt</p>
              <p className="mt-2 font-serif text-[clamp(28px,3.2vw,56px)] italic leading-[1.05]">“Subscribe to the newsletter.”</p>
            </motion.div>
          </Beat>
          <Beat progress={p} at={[0.15, 0.4]} y={140} className="absolute bottom-[10vh] right-[8vw] w-[min(28vw,340px)]">
            <AssetSlot asset="errand" isAvailable={assets.errand} sizes="340px" />
          </Beat>
        </>
      )}
    </Scene>
  );
}
