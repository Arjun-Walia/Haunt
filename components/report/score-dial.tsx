"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

const R = 70;
const C = 2 * Math.PI * R;

/** Friction score as a lamp-dial: arc fills and the number counts up when scrolled into view. */
export function ScoreDial({ score, label = "friction" }: { score: number; label?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const isInView = useInView(ref, { once: true });
  const value = useMotionValue(0);
  const rounded = useTransform(value, (v) => Math.round(v));
  const dash = useTransform(value, (v) => C - (v / 100) * C * 0.75);
  const tone = score >= 60 ? "#ff4d4d" : score >= 35 ? "#f75713" : "#9ccf7a";

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(value, score, { duration: 1.6, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [isInView, score, value]);

  return (
    <div className="relative grid place-items-center">
      <svg ref={ref} viewBox="0 0 180 180" className="h-48 w-48 -rotate-[135deg]" aria-hidden>
        <circle cx="90" cy="90" r={R} fill="none" stroke="#2a2f4d" strokeWidth="14" strokeDasharray={`${C * 0.75} ${C}`} strokeLinecap="round" />
        <motion.circle cx="90" cy="90" r={R} fill="none" stroke={tone} strokeWidth="14" strokeDasharray={C} style={{ strokeDashoffset: dash }} strokeLinecap="round" />
      </svg>
      <div className="absolute text-center">
        <motion.p className="font-display text-6xl font-black tabular-nums" style={{ color: tone }}>
          {rounded}
        </motion.p>
        <p className="label mb-0">{label}</p>
      </div>
      <span className="sr-only">
        {label} score {score} out of 100
      </span>
    </div>
  );
}
