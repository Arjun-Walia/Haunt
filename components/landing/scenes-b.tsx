"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { useState } from "react";
import { AssetSlot } from "@/components/ui/asset-slot";
import type { AssetAvailability } from "@/lib/assets";
import { GHOSTS_HATE, GHOSTS_LOVE } from "@/lib/landing";
import { Beat, Scene, Typed, useFilm } from "./film";

type A = { assets: AssetAvailability };

/** A number driven by scroll progress. */
function Counter({ progress, range, values, className }: { progress: MotionValue<number>; range: [number, number]; values: [number, number]; className?: string }) {
  const v = useTransform(progress, range, values);
  const text = useTransform(v, (n) => String(Math.round(n)));
  return <motion.span className={className}>{text}</motion.span>;
}

/* ── 3. release: "Every. Step. Watched." ── */

function BigWord({ progress, word, at }: { progress: MotionValue<number>; word: string; at: number }) {
  const opacity = useTransform(progress, [at, at + 0.05], [0, 1]);
  const y = useTransform(progress, [at, at + 0.08], ["0.4em", "0em"]);
  return (
    <motion.span style={{ opacity, y }} className="mr-[0.22em] inline-block">
      {word}
    </motion.span>
  );
}

export function ReleaseScene({ assets }: A) {
  return (
    <Scene id="release" vh={280} wall="#004edf" tone="dark">
      {(p) => <ReleaseInner progress={p} assets={assets} />}
    </Scene>
  );
}

function ReleaseInner({ progress, assets }: { progress: MotionValue<number> } & A) {
  const x = useTransform(progress, [0, 1], ["-35vw", "40vw"]);
  const draw = useTransform(progress, [0.1, 0.9], [0, 1]);
  const dotOpacity = useTransform(progress, [0.6, 0.62], [0, 1]);
  return (
    <>
      <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10">
        <Typed progress={progress} start={0.03} end={0.2} className="text-cap font-light leading-[1.08]" text="Real browsers, one per ghost." />
      </div>
      <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="none" className="absolute inset-x-0 top-[38vh] h-[40vh] w-full">
        {[
          { d: "M0 300 C 200 120, 380 360, 560 200 S 860 80, 1000 160", c: "#ffabc8" },
          { d: "M0 220 C 160 300, 360 100, 540 260 S 820 320, 1000 120", c: "#fc4109" },
          { d: "M0 140 C 220 60, 300 300, 520 150 S 780 260, 1000 260", c: "#cb9cf8" },
        ].map((t) => (
          <motion.path key={t.c} d={t.d} fill="none" stroke={t.c} strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" style={{ pathLength: draw }} />
        ))}
      </svg>
      <motion.div style={{ x }} className="absolute bottom-[8vh] left-1/2 w-[min(46vw,600px)] -translate-x-1/2">
        <AssetSlot asset="swarm" isAvailable={assets.swarm} sizes="600px" />
      </motion.div>
      <p className="absolute inset-x-[var(--pad)] top-[52vh] z-10 text-word font-normal leading-none tracking-[-0.04em]" aria-label="Every. Step. Watched.">
        <BigWord progress={progress} word="Every." at={0.3} />
        <BigWord progress={progress} word="Step." at={0.42} />
        <BigWord progress={progress} word="Watched." at={0.54} />
        <motion.i aria-hidden style={{ opacity: dotOpacity }} className="dot !h-[0.12em] !w-[0.12em] align-baseline" />
      </p>
    </>
  );
}

/* ── 4. hesitate ── */

const THOUGHTS = ["“Is this the button?”", "“It looks like a button.”", "“…it is not a button.”"];

function Thought({ progress, i }: { progress: MotionValue<number>; i: number }) {
  const at = 0.3 + i * 0.16;
  return (
    <Beat progress={progress} at={[at, at + 0.05]} out={i < THOUGHTS.length - 1 ? [at + 0.15, at + 0.17] : undefined} y={16} className="absolute left-[var(--pad)] top-[44vh] z-10">
      <p className="rounded-[28px] rounded-bl-md bg-paper px-6 py-4 font-serif text-[clamp(26px,3vw,52px)] italic text-ink shadow-[0_20px_40px_-20px_rgba(0,0,0,0.4)]">{THOUGHTS[i]}</p>
    </Beat>
  );
}

function WanderingCursor({ progress }: { progress: MotionValue<number> }) {
  const offset = useTransform(progress, [0.2, 0.85], ["0%", "100%"]);
  return (
    <motion.svg aria-hidden width="28" height="28" viewBox="0 0 24 24" className="absolute z-20 drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)]" style={{ offsetPath: "path('M 120 520 C 340 380, 520 640, 700 460 S 940 300, 860 560 S 600 620, 760 470')", offsetDistance: offset, offsetRotate: "0deg" }}>
      <path d="M3 2 L3 19 L8 14.5 L11.5 22 L14.5 20.6 L11 13.5 L18 13.5 Z" fill="#f4efe8" stroke="#201e1f" strokeWidth="1.4" strokeLinejoin="round" />
    </motion.svg>
  );
}

export function HesitateScene({ assets }: A) {
  return (
    <Scene id="hesitate" vh={300} wall="#cb9cf8" tone="light" floor="#e83729" floorAt={0.22}>
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10 max-w-[64vw]">
            <Typed progress={p} start={0.04} end={0.26} serifWords={["honest"]} className="text-cap font-light leading-[1.08] tracking-[-0.02em]" text="The pause before a click is the most honest data you will ever get." />
          </div>
          {THOUGHTS.map((_, i) => (
            <Thought key={i} progress={p} i={i} />
          ))}
          <WanderingCursor progress={p} />
          <Beat progress={p} at={[0.1, 0.3]} y={120} className="absolute bottom-[10vh] right-[9vw] w-[min(30vw,380px)]">
            <AssetSlot asset="hover" isAvailable={assets.hover} sizes="380px" />
          </Beat>
        </>
      )}
    </Scene>
  );
}

/* ── 5. friction (dark, spotlight) ── */

function Meter({ progress }: { progress: MotionValue<number> }) {
  const width = useTransform(progress, [0.25, 0.8], ["0%", "100%"]);
  const color = useTransform(progress, [0.25, 0.55, 0.8], ["#69b488", "#fc4109", "#e83729"]);
  return (
    <div className="w-[min(36vw,420px)]">
      <div className="flex items-baseline justify-between font-mono text-[13px]">
        <span>tabby · frustration</span>
        <Counter progress={progress} range={[0.25, 0.8]} values={[8, 100]} className="font-display text-[clamp(48px,6vw,110px)] font-extrabold tabular-nums leading-none" />
      </div>
      <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-paper/15">
        <motion.div style={{ width, background: color }} className="h-full rounded-full" />
      </div>
    </div>
  );
}

export function FrictionScene({ assets }: A) {
  return (
    <Scene id="friction" vh={280} wall="#201e1f" tone="dark" floor="#ffabc8" floorAt={0.2}>
      {(p) => (
        <>
          <div aria-hidden className="absolute left-1/2 top-[8vh] h-[72vh] w-[72vh] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#efe6d6_0%,#d9cdb8_55%,transparent_70%)] opacity-90" />
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10 max-w-[38vw]">
            <Typed progress={p} start={0.04} end={0.24} className="text-cap font-light leading-[1.08] tracking-[-0.02em]" text="Frustration climbs, one confusing moment at a time." />
          </div>
          <Beat progress={p} at={[0.15, 0.3]} y={100} className="absolute bottom-[12vh] left-1/2 w-[min(22vw,280px)] -translate-x-1/2">
            <AssetSlot asset="spotlight" isAvailable={assets.spotlight} sizes="280px" />
          </Beat>
          <Beat progress={p} at={[0.22, 0.3]} className="absolute right-[var(--pad)] top-[var(--top)] z-10">
            <Meter progress={p} />
          </Beat>
          <Beat progress={p} at={[0.82, 0.9]} y={20} className="absolute bottom-[24vh] right-[var(--pad)] z-10 max-w-[34vw] text-right">
            <p className="font-serif text-[clamp(26px,2.8vw,52px)] italic leading-tight">At a hundred, they leave. Like people do.</p>
          </Beat>
        </>
      )}
    </Scene>
  );
}

/* ── 6. report ── */

const ISSUES = [
  { sev: "critical", title: "“Get the letter” can’t be reached by keyboard", who: "Tabby", c: "#e83729" },
  { sev: "high", title: "Error says “something went wrong” and nothing else", who: "Wren, Dash", c: "#fc4109" },
  { sev: "high", title: "Focus ring is invisible", who: "Tabby", c: "#fc4109" },
];

export function ReportScene() {
  return (
    <Scene id="report" vh={280} wall="#69b488" tone="light" floor="#26512f" floorAt={0.2}>
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10 max-w-[60vw]">
            <Typed progress={p} start={0.04} end={0.26} serifWords={["happened."]} className="text-cap font-light leading-[1.08] tracking-[-0.02em]" text="Every snag, ranked, with the screenshot where it happened." />
          </div>
          <div className="absolute inset-x-[var(--pad)] top-[44vh] z-10 grid max-w-5xl gap-4 md:grid-cols-3">
            {ISSUES.map((issue, i) => (
              <Beat key={issue.title} progress={p} at={[0.3 + i * 0.1, 0.4 + i * 0.1]} y={90} style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg` }} className="polaroid">
                <span className="grid aspect-[16/10] place-items-center rounded-[4px] bg-ink font-mono text-[11px] text-paper/60">step {7 + i * 2}.jpg</span>
                <span className="mt-3 inline-block rounded-full px-2 py-0.5 font-mono text-[11px] text-paper" style={{ background: issue.c }}>
                  {issue.sev}
                </span>
                <span className="mt-2 block text-[15px] font-bold leading-tight">{issue.title}</span>
                <span className="mt-1 block font-mono text-[11px] opacity-60">hit by {issue.who}</span>
              </Beat>
            ))}
          </div>
          <Beat progress={p} at={[0.65, 0.72]} y={20} className="absolute bottom-[7vh] left-[var(--pad)] z-10">
            <span className="pill pill-ink">copy as GitHub issue <i className="dot" aria-hidden /></span>
          </Beat>
        </>
      )}
    </Scene>
  );
}

/* ── 7. rerun ── */

export function RerunScene({ assets }: A) {
  return (
    <Scene id="rerun" vh={260} wall="#ffabc8" tone="light" floor="#0f3ed4" floorAt={0.22}>
      {(p) => (
        <>
          <div className="absolute inset-x-[var(--pad)] top-[var(--top)] z-10">
            <Typed progress={p} start={0.04} end={0.24} serifWords={["again."]} className="text-say font-light leading-[1.02] tracking-[-0.025em]" text="Fix one thing. Send them again." />
          </div>
          <Beat progress={p} at={[0.3, 0.38]} className="absolute left-[var(--pad)] top-[48vh] z-10 flex items-end gap-10">
            <div>
              <p className="font-mono text-[13px] opacity-60">friction, before</p>
              <p className="font-display text-[clamp(64px,9vw,170px)] font-extrabold leading-none tracking-[-0.04em] text-tomato">74</p>
            </div>
            <div>
              <p className="font-mono text-[13px] opacity-60">after</p>
              <Counter progress={p} range={[0.4, 0.75]} values={[74, 12]} className="font-display text-[clamp(64px,9vw,170px)] font-extrabold leading-none tracking-[-0.04em] tabular-nums" />
            </div>
          </Beat>
          <Beat progress={p} at={[0.1, 0.3]} y={140} className="absolute bottom-[14vh] right-[12vw] w-[min(14vw,180px)]">
            <AssetSlot asset="flag" isAvailable={assets.flag} sizes="180px" />
          </Beat>
        </>
      )}
    </Scene>
  );
}

/* ── ± things ghosts hate / love, on lined paper with a pink highlighter ── */

function HighlightItem({ progress, at, text }: { progress: MotionValue<number>; at: number; text: string }) {
  const [isOn, setOn] = useState(false);
  useMotionValueEvent(progress, "change", (v) => setOn(v >= at));
  return (
    <li className="h-8 leading-8">
      <span className={`highlight ${isOn ? "is-on" : ""}`}>{text}</span>
    </li>
  );
}

export function HateScene() {
  return (
    <Scene id="hate" vh={300} wall="#f4efe8" tone="light" className="notebook [--margin:min(9vw,120px)]">
      {(p) => (
        <div className="absolute inset-y-0 left-[calc(min(9vw,120px)+24px)] right-[var(--pad)] top-[var(--top)] grid gap-12 md:grid-cols-2">
          <div>
            <p className="md-h mb-6 text-[clamp(20px,1.8vw,30px)]" data-md="±">
              things ghosts hate
            </p>
            <ul className="text-[clamp(16px,1.4vw,22px)]">
              {GHOSTS_HATE.map((t, i) => (
                <HighlightItem key={t} progress={p} at={0.08 + i * 0.07} text={t} />
              ))}
            </ul>
          </div>
          <div>
            <p className="md-h mb-6 text-[clamp(20px,1.8vw,30px)]" data-md="±">
              things ghosts love
            </p>
            <ul className="text-[clamp(16px,1.4vw,22px)]">
              {GHOSTS_LOVE.map((t, i) => (
                <HighlightItem key={t} progress={p} at={0.55 + i * 0.07} text={t} />
              ))}
            </ul>
          </div>
        </div>
      )}
    </Scene>
  );
}

/* ── — the ghosts. ── */

export function OutroScene({ isSignedIn }: { isSignedIn: boolean }) {
  const { setReaderOpen } = useFilm();
  return (
    <Scene id="outro" vh={170} wall="#201e1f" tone="dark">
      {(p) => (
        <div className="absolute inset-x-[var(--pad)] top-[var(--top)] flex h-[70vh] flex-col justify-between">
          <div>
            <Typed progress={p} start={0.05} end={0.3} keepDot={false} className="text-say font-light leading-[1.02] tracking-[-0.025em]" text="Every app is haunted." />
            <Typed progress={p} start={0.32} end={0.5} serifWords={["Might", "as", "well", "know", "by", "whom."]} className="text-say leading-[1.02] text-pink" text="Might as well know by whom." />
            <Beat progress={p} at={[0.52, 0.6]} className="mt-6">
              <p className="font-serif text-[clamp(24px,2.4vw,44px)] italic">— the ghosts.</p>
            </Beat>
          </div>
          <Beat progress={p} at={[0.55, 0.65]} className="flex flex-wrap items-center gap-3">
            <Link href={isSignedIn ? "/dashboard/new" : "/sign-up"} className="pill pill-pink">
              release the ghosts <i className="dot" aria-hidden />
            </Link>
            <button type="button" onClick={() => setReaderOpen(true)} className="pill pill-ghost">
              read the .log file
            </button>
            <Link href="/playground" className="pill pill-ghost">
              the demo target ↗
            </Link>
            <span className="ml-auto font-mono text-[12px] opacity-50">haunt · {new Date().getFullYear()} · ghosts use dummy data and never pay or delete</span>
          </Beat>
        </div>
      )}
    </Scene>
  );
}
