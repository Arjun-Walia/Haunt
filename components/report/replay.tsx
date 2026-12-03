"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { StepRecord } from "@/lib/agent/types";

type Props = { runId: string; name: string; color: string; steps: StepRecord[] };

/** Replay one ghost's walk: scrub through screenshots with the thought at each step. */
export function Replay({ runId, name, color, steps }: Props) {
  const [index, setIndex] = useState(0);
  if (!steps.length) return <p className="font-mono text-sm text-mist">{name} took no steps.</p>;
  const step = steps[Math.min(index, steps.length - 1)];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="relative overflow-hidden rounded-xl bg-night ring-1 ring-line">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={step.shot}
            src={`/api/runs/${runId}/shots/${step.shot}`}
            alt={`${name} at step ${step.step}`}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.35 }}
            className="aspect-[16/10] w-full object-cover object-top"
          />
        </AnimatePresence>
      </div>
      <div className="flex flex-col gap-4">
        <p className="log-stamp">
          step {step.step} / {steps.length} · frustration {step.frustration}
        </p>
        <p className="font-serif text-2xl italic leading-snug">“{step.thought}”</p>
        <p className="font-mono text-xs text-mist">
          <span className="text-cream">{step.action}</span>
          {step.target && <> → {step.target}</>}
          {step.text && <> · typed “{step.text}”</>}
          <br />
          {step.result}
        </p>
        <input
          type="range"
          min={0}
          max={steps.length - 1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
          aria-label={`Scrub ${name}'s replay`}
          className="mt-auto w-full"
          style={{ accentColor: color }}
        />
        <div className="flex gap-1" aria-hidden>
          {steps.map((s, i) => (
            <button
              key={s.step}
              type="button"
              tabIndex={-1}
              onClick={() => setIndex(i)}
              className="h-6 flex-1 rounded-sm transition"
              style={{ background: i === index ? color : `color-mix(in oklab, ${color} ${10 + s.frustration * 0.6}%, #141729)` }}
              title={`step ${s.step}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
