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

export function FrustrationMeter({ value, color }: { value: number; color: string }) {
  const tone = value >= 75 ? "#ff4d4d" : value >= 45 ? "#f75713" : color;
  return (
    <div className="flex items-center gap-3" aria-label={`Frustration ${value} of 100`}>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-night ring-1 ring-line">
        <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: tone }} animate={{ width: `${value}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
        {[25, 50, 75].map((t) => (
          <span key={t} className="absolute inset-y-0 w-px bg-line" style={{ left: `${t}%` }} />
        ))}
      </div>
      <motion.span key={value} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="w-9 text-right font-display text-xl font-black tabular-nums" style={{ color: tone }}>
        {value}
      </motion.span>
    </div>
  );
}

type Props = { runId: string; persona: Persona; ghost: GhostView; index: number };

/** One ghost's live window: latest screenshot, thought bubble, last action, frustration. */
export function GhostTile({ runId, persona, ghost, index }: Props) {
  const last = ghost.steps.at(-1);
  const isDone = !["waiting", "starting", "walking"].includes(ghost.phase);
  return (
    <motion.article
      initial={{ opacity: 0, y: 40, rotate: index % 2 ? 1.5 : -1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: index * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className="panel flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full font-display text-sm font-black text-ink" style={{ background: persona.color }}>
            {persona.name.slice(0, 1)}
          </span>
          <div>
            <p className="font-display text-lg font-black leading-none">{persona.name}</p>
            <p className="font-mono text-[11px] text-mist">{persona.archetype.toLowerCase()}</p>
          </div>
        </div>
        <span className={`flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] ${isDone ? (ghost.phase === "completed" ? "bg-moss/15 text-moss" : "bg-alarm/15 text-alarm") : "bg-ember/15 text-ember"}`}>
          {!isDone && <i className="live-dot" aria-hidden />}
          {STATUS_LABEL[ghost.phase] ?? ghost.phase}
          {last && <span className="opacity-60">· {last.step}</span>}
        </span>
      </div>

      <div className="relative mx-4 mt-4 overflow-hidden rounded-xl bg-night ring-1 ring-line">
        <div className="flex items-center gap-1.5 border-b border-line bg-haze/60 px-3 py-2">
          <i className="h-2 w-2 rounded-full bg-alarm/70" />
          <i className="h-2 w-2 rounded-full bg-lamp/70" />
          <i className="h-2 w-2 rounded-full bg-moss/70" />
          <span className="ml-2 truncate font-mono text-[10px] text-mist">{ghost.url ? shortUrl(ghost.url) : "about:blank"}</span>
        </div>
        <div className="relative aspect-[16/10]">
          <AnimatePresence initial={false}>
            {ghost.shot ? (
              <motion.img
                key={ghost.shot}
                src={`/api/runs/${runId}/shots/${ghost.shot}`}
                alt={`${persona.name}'s view at step ${last?.step ?? 1}`}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center font-mono text-xs text-mist">{ghost.phase === "starting" ? "opening the door…" : "waiting at the threshold"}</div>
            )}
          </AnimatePresence>
          {ghost.isThinking && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(236,235,230,0.12)_50%,transparent_70%)] bg-[length:250%_100%] [animation:shimmer_1.4s_linear_infinite]" />
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <p className="min-h-[3.5rem] font-serif text-lg italic leading-snug text-cream/90">
          {ghost.message && isDone ? ghost.message : last ? <Typewriter key={last.step} text={`“${last.thought}”`} /> : <span className="text-mist">…</span>}
        </p>
        {last && (
          <p className="font-mono text-xs text-mist">
            <span className="text-cream">{last.action}</span>
            {last.target && <> → <span className="text-cream">{last.target}</span></>}
            <span className={`ml-2 ${last.ok ? "text-moss" : "text-alarm"}`}>{last.ok ? "ok" : "failed"}</span>
          </p>
        )}
        <div className="mt-auto">
          <p className="label mb-2">frustration</p>
          <FrustrationMeter value={ghost.frustration} color={persona.color} />
        </div>
        {ghost.issues.length > 0 && (
          <p className="font-mono text-[11px] text-ember">
            {ghost.issues.length} problem{ghost.issues.length > 1 ? "s" : ""} noted · latest: {ghost.issues.at(-1)?.title}
          </p>
        )}
      </div>
    </motion.article>
  );
}
