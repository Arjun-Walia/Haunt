"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Persona } from "@/lib/agent/types";
import { shortUrl, STATUS_LABEL } from "@/lib/format";
import type { GhostView } from "./use-run-stream";

function Typewriter({ text }: { text: string }) {
  const isReduced = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (isReduced) return;
    const id = setInterval(() => setCount((c) => (c >= text.length ? c : c + 2)), 18);
    return () => clearInterval(id);
  }, [text, isReduced]);
  const shown = isReduced ? text : text.slice(0, count);
  return (
    <span>
      {shown}
      {shown.length < text.length && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-current [animation:caret_0.8s_steps(1)_infinite]" />}
    </span>
  );
}

export function FrustrationMeter({ value }: { value: number }) {
  const tone = value >= 75 ? "#e83729" : value >= 45 ? "#fc4109" : "#201e1f";
  return (
    <div className="flex items-center gap-3" aria-label={`Frustration ${value} of 100`}>
      <div className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-ink/15">
        <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: tone }} animate={{ width: `${value}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
        {[25, 50, 75].map((t) => (
          <span key={t} className="absolute inset-y-0 w-px bg-ink/20" style={{ left: `${t}%` }} />
        ))}
      </div>
      <motion.span key={value} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="w-12 text-right font-display text-[28px] font-extrabold tabular-nums leading-none" style={{ color: tone }}>
        {value}
      </motion.span>
    </div>
  );
}

type Props = { runId: string; persona: Persona; ghost: GhostView; index: number };

/** One ghost's live room: its wall colour, the latest screenshot framed like a picture, thought, action, frustration. */
export function GhostTile({ runId, persona, ghost, index }: Props) {
  const last = ghost.steps.at(-1);
  const isDone = !["waiting", "starting", "walking"].includes(ghost.phase);
  const tilt = index % 2 ? 0.6 : -0.6;
  return (
    <motion.article
      initial={{ opacity: 0, y: 50, rotate: tilt * 3 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: index * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] }}
      className="relative flex flex-col overflow-hidden rounded-[6px] text-ink"
      style={{ background: persona.color }}
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <div>
          <p className="text-[26px] font-extrabold leading-none tracking-tight">{persona.name}</p>
          <p className="mt-1 font-mono text-[12px] opacity-70">{persona.archetype.toLowerCase()}</p>
        </div>
        <span className="pill pill-ink !h-9 font-mono !text-[12px] !font-normal">
          {!isDone && <i className="live-dot" aria-hidden />}
          {STATUS_LABEL[ghost.phase] ?? ghost.phase}
          {last && <span className="opacity-60">· {last.step}</span>}
        </span>
      </div>

      <div className="relative mx-5 mt-5 bg-paper p-2 shadow-[0_18px_30px_-16px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-1.5 px-1 pb-2">
          <i className="h-2 w-2 rounded-full bg-tomato" />
          <i className="h-2 w-2 rounded-full bg-lemon" />
          <i className="h-2 w-2 rounded-full bg-mint" />
          <span className="ml-2 truncate font-mono text-[11px] opacity-60">{ghost.url ? shortUrl(ghost.url) : "about:blank"}</span>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden bg-ink">
          <AnimatePresence initial={false}>
            {ghost.shot ? (
              <motion.img
                key={ghost.shot}
                src={`/api/runs/${runId}/shots/${ghost.shot}`}
                alt={`${persona.name}'s view at step ${last?.step ?? 1}`}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center font-mono text-[12px] text-paper/60">{ghost.phase === "starting" ? "opening the door…" : "waiting at the threshold"}</div>
            )}
          </AnimatePresence>
          {ghost.isThinking && <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(244,239,232,0.18)_50%,transparent_70%)] bg-[length:250%_100%] [animation:shimmer_1.4s_linear_infinite]" />}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <p className="min-h-[3.4rem] font-serif text-[22px] italic leading-snug">
          {ghost.message && isDone ? ghost.message : last ? <Typewriter key={last.step} text={`“${last.thought}”`} /> : <span className="opacity-50">…</span>}
        </p>
        {last && (
          <p className="font-mono text-[12px]">
            &gt; {last.action}
            {last.target && <> → {last.target}</>}
            <span className={`ml-2 ${last.ok ? "" : "text-tomato"}`}>{last.ok ? "ok" : "failed"}</span>
          </p>
        )}
        <div className="mt-auto">
          <p className="mb-2 font-mono text-[12px] opacity-70">frustration</p>
          <FrustrationMeter value={ghost.frustration} />
        </div>
        {ghost.issues.length > 0 && (
          <p className="rounded-[4px] bg-ink px-3 py-2 font-mono text-[12px] text-paper">
            ! {ghost.issues.length} problem{ghost.issues.length > 1 ? "s" : ""} · {ghost.issues.at(-1)?.title}
          </p>
        )}
      </div>
    </motion.article>
  );
}
