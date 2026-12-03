"use client";

import { motion } from "motion/react";
import type { Kpi } from "@/lib/runs/analytics";

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 32;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden className="overflow-visible">
      <motion.path d={d} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} />
      <circle cx={lx} cy={ly} r={4} fill="#fc4109" stroke="currentColor" strokeOpacity={0.0} />
    </svg>
  );
}

const TILE_BG = ["bg-pink", "bg-lemon", "bg-lilac", "bg-mint"];

/** Stat tile: label · value · delta vs previous window · 12-run sparkline (current point in the accent). */
export function StatTile({ kpi, index, rangeLabel }: { kpi: Kpi; index: number; rangeLabel: string }) {
  const value = kpi.value === null ? "—" : kpi.format === "pct" ? `${kpi.value}%` : kpi.value.toLocaleString();
  const isGood = kpi.delta === null || kpi.delta === 0 ? null : kpi.delta > 0 === kpi.upIsGood;
  const arrow = kpi.delta === null || kpi.delta === 0 ? "" : kpi.delta > 0 ? "▲" : "▼";
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={`${TILE_BG[index % TILE_BG.length]} flex flex-col justify-between gap-3 rounded-[6px] p-5 text-ink`}
    >
      <p className="font-mono text-[13px]">{kpi.label}</p>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-[clamp(40px,4.2vw,72px)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">{value}</p>
          <p className="mt-1 font-mono text-[12px]">
            {kpi.delta === null ? (
              <span className="opacity-60">no earlier data</span>
            ) : (
              <>
                <span className={isGood === null ? "" : isGood ? "font-bold" : "font-bold underline decoration-2 underline-offset-2"}>
                  {arrow} {kpi.delta > 0 ? "+" : ""}
                  {kpi.delta}
                  {kpi.format === "pct" ? " pts" : ""}
                </span>
                <span className="opacity-60"> vs prev. {rangeLabel}</span>
                <span className="sr-only">{isGood ? "(better)" : isGood === false ? "(worse)" : ""}</span>
              </>
            )}
          </p>
        </div>
        <Sparkline values={kpi.trend} />
      </div>
    </motion.div>
  );
}
