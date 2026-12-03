"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import { ACCENT, CHART, SERIES, SEVERITY_RAMP } from "@/lib/chart-colors";
import type { DropOffBin, FrictionPoint, PersonaStat, RecurringIssue, SeverityColumn, TargetStat } from "@/lib/runs/analytics";
import { ChartCard, DataTable, LegendKey, Tooltip, useWidth } from "./chart-card";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEVERITIES = ["critical", "high", "medium", "low"] as const;
const dateLabel = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const timeLabel = (ms: number) => new Date(ms).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

function Empty({ text }: { text: string }) {
  return <p className="grid h-48 place-items-center font-mono text-[12px] opacity-50">{text}</p>;
}

/** Rounded data-end, square at the baseline (vertical column). */
function columnPath(x: number, y: number, w: number, h: number, r = 4): string {
  if (h <= 0) return "";
  const rr = Math.min(r, h, w / 2);
  return `M${x} ${y + h}V${y + rr}Q${x} ${y} ${x + rr} ${y}H${x + w - rr}Q${x + w} ${y} ${x + w} ${y + rr}V${y + h}Z`;
}

/* ── friction over time: single series line + 10% wash, crosshair tooltip ── */

export function FrictionChart({ points }: { points: FrictionPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const h = 220;
  const pad = { l: 34, r: 40, t: 12, b: 26 };
  const iw = Math.max(0, width - pad.l - pad.r);
  const ih = h - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length < 2 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / 100) * ih;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.score).toFixed(1)}`).join("");
  const area = points.length ? `${line}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z` : "";
  const last = points.at(-1);
  const hp = hover === null ? null : points[hover];

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!points.length) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left - pad.l;
    const i = points.length < 2 ? 0 : Math.round((px / iw) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  }

  return (
    <ChartCard
      title="Friction over time"
      note="per finished run · lower is better"
      className="lg:col-span-2"
      table={<DataTable head={["run", "target", "friction"]} rows={points.map((p) => [timeLabel(p.at), p.url, p.score])} />}
    >
      <div ref={ref} className="relative">
        {!points.length ? (
          <Empty text="no finished runs in this range" />
        ) : (
          width > 0 && (
            <svg width={width} height={h} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={`Friction for ${points.length} runs, latest ${last?.score}`}>
              {[0, 25, 50, 75, 100].map((t) => (
                <g key={t}>
                  <line x1={pad.l} x2={pad.l + iw} y1={y(t)} y2={y(t)} stroke={CHART.grid} strokeWidth={1} />
                  <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={CHART.axis} fontFamily="var(--font-mono)">{t}</text>
                </g>
              ))}
              {points.length > 1 &&
                [0, points.length - 1].map((i) => (
                  <text key={i} x={x(i)} y={h - 6} textAnchor={i ? "end" : "start"} fontSize={11} fill={CHART.axis} fontFamily="var(--font-mono)">
                    {dateLabel(points[i].at)}
                  </text>
                ))}
              <motion.path d={area} fill={ACCENT} fillOpacity={0.1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.4 }} />
              <motion.path d={line} fill="none" stroke={ACCENT} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }} />
              {last && (
                <>
                  <circle cx={x(points.length - 1)} cy={y(last.score)} r={5} fill={ACCENT} stroke={CHART.surface} strokeWidth={2} />
                  <text x={x(points.length - 1) + 10} y={y(last.score) + 4} fontSize={13} fontWeight={700} fill={CHART.text}>{last.score}</text>
                </>
              )}
              {hp && hover !== null && (
                <g>
                  <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke={CHART.muted} strokeWidth={1} />
                  <circle cx={x(hover)} cy={y(hp.score)} r={5} fill={ACCENT} stroke={CHART.surface} strokeWidth={2} />
                </g>
              )}
            </svg>
          )
        )}
        {hp && hover !== null && (
          <Tooltip x={x(hover)} y={y(hp.score)} width={width}>
            <p className="font-mono opacity-60">{timeLabel(hp.at)}</p>
            <p className="font-bold">friction {hp.score}</p>
            <p className="truncate">{hp.goal}</p>
          </Tooltip>
        )}
      </div>
    </ChartCard>
  );
}

/* ── completion rate by ghost: horizontal bars, identity colour per ghost ── */

export function PersonaBars({ personas }: { personas: PersonaStat[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const hasData = personas.some((p) => p.walks > 0);
  return (
    <ChartCard
      title="Who makes it"
      note="share of walks that reached the goal"
      legend={personas.map((p) => <LegendKey key={p.id} color={SERIES[p.id]} label={p.name} />)}
      table={<DataTable head={["ghost", "walks", "made it", "avg frustration", "avg steps"]} rows={personas.map((p) => [p.name, p.walks, `${p.completionRate}%`, p.avgFrustration, p.avgSteps])} />}
    >
      {!hasData ? (
        <Empty text="no walks yet" />
      ) : (
        <ul className="space-y-4" role="list">
          {personas.map((p, i) => (
            <li key={p.id} onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)} className="relative">
              <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
                <span className="font-bold">{p.name}</span>
                <span className="font-mono opacity-60">{hover === p.id ? `${p.completed}/${p.walks} walks · frustration ${p.avgFrustration} · ${p.avgSteps} steps` : `${p.walks} walks`}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative h-[18px] flex-1">
                  <div className="absolute inset-y-0 left-0 right-0 border-l border-paper/30" />
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-r-[4px]"
                    style={{ background: SERIES[p.id] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${p.completionRate}%` }}
                    transition={{ delay: 0.2 + i * 0.1, duration: 1, ease: EASE }}
                  />
                </div>
                <span className="w-12 text-right text-[17px] font-extrabold tabular-nums">{p.completionRate}%</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}

/* ── issues by severity per run: stacked columns, 2px surface gaps ── */

export function SeverityStack({ columns }: { columns: SeverityColumn[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const h = 200;
  const pad = { l: 26, r: 6, t: 8, b: 22 };
  const ih = h - pad.t - pad.b;
  const max = Math.max(4, ...columns.map((c) => SEVERITIES.reduce((a, s) => a + c.counts[s], 0)));
  const slot = columns.length ? (width - pad.l - pad.r) / columns.length : 0;
  const bw = Math.min(24, slot * 0.6);
  const gap = 2;
  const hc = hover === null ? null : columns[hover];

  return (
    <ChartCard
      title="Issues by severity"
      note="last 14 runs"
      legend={SEVERITIES.map((s) => <LegendKey key={s} color={SEVERITY_RAMP[s]} label={s} />)}
      table={<DataTable head={["run", ...SEVERITIES]} rows={columns.map((c) => [timeLabel(c.at), ...SEVERITIES.map((s) => c.counts[s])])} />}
    >
      <div ref={ref} className="relative">
        {!columns.length ? (
          <Empty text="no reports yet" />
        ) : (
          width > 0 && (
            <svg width={width} height={h} role="img" aria-label="Stacked issue counts per run by severity" onPointerLeave={() => setHover(null)}>
              {[0, Math.round(max / 2), max].map((t) => (
                <g key={t}>
                  <line x1={pad.l} x2={width - pad.r} y1={pad.t + ih - (t / max) * ih} y2={pad.t + ih - (t / max) * ih} stroke={CHART.grid} />
                  <text x={pad.l - 6} y={pad.t + ih - (t / max) * ih + 4} textAnchor="end" fontSize={11} fill={CHART.axis} fontFamily="var(--font-mono)">{t}</text>
                </g>
              ))}
              {columns.map((c, i) => {
                const cx = pad.l + slot * i + (slot - bw) / 2;
                let yCursor = pad.t + ih;
                const order = [...SEVERITIES].reverse();
                const segs = order.filter((s) => c.counts[s] > 0);
                return (
                  <g key={c.runId} onPointerEnter={() => setHover(i)}>
                    <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="transparent" />
                    {segs.map((s, k) => {
                      const segH = (c.counts[s] / max) * ih;
                      const top = yCursor - segH;
                      const isTop = k === segs.length - 1;
                      const drawH = Math.max(0, segH - (isTop ? 0 : gap));
                      const el = isTop ? (
                        <motion.path key={s} d={columnPath(cx, top, bw, drawH)} fill={SEVERITY_RAMP[s]} initial={{ opacity: 0 }} animate={{ opacity: hover === null || hover === i ? 1 : 0.45 }} transition={{ delay: i * 0.03 }} />
                      ) : (
                        <motion.rect key={s} x={cx} y={top + gap} width={bw} height={drawH} fill={SEVERITY_RAMP[s]} initial={{ opacity: 0 }} animate={{ opacity: hover === null || hover === i ? 1 : 0.45 }} transition={{ delay: i * 0.03 }} />
                      );
                      yCursor = top;
                      return el;
                    })}
                  </g>
                );
              })}
            </svg>
          )
        )}
        {hc && hover !== null && (
          <Tooltip x={pad.l + slot * hover + slot / 2} y={pad.t} width={width}>
            <p className="font-mono opacity-60">{timeLabel(hc.at)}</p>
            {SEVERITIES.map((s) => (
              <p key={s} className="flex justify-between">
                <span>{s}</span>
                <span className="font-bold tabular-nums">{hc.counts[s]}</span>
              </p>
            ))}
          </Tooltip>
        )}
      </div>
    </ChartCard>
  );
}

/* ── where ghosts drop off: histogram of the last step before giving up ── */

export function DropOffChart({ bins }: { bins: DropOffBin[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const h = 200;
  const pad = { l: 8, r: 8, t: 22, b: 24 };
  const ih = h - pad.t - pad.b;
  const max = Math.max(1, ...bins.map((b) => b.count));
  const slot = (width - pad.l - pad.r) / bins.length;
  const bw = Math.min(24, slot * 0.55);
  const total = bins.reduce((a, b) => a + b.count, 0);
  return (
    <ChartCard title="Where they quit" note="step at which a ghost gave up" table={<DataTable head={["steps", "ghosts"]} rows={bins.map((b) => [b.label, b.count])} />}>
      <div ref={ref} className="relative">
        {!total ? (
          <Empty text="nobody quit. nice." />
        ) : (
          width > 0 && (
            <svg width={width} height={h} role="img" aria-label="Histogram of drop-off steps" onPointerLeave={() => setHover(null)}>
              <line x1={pad.l} x2={width - pad.r} y1={pad.t + ih} y2={pad.t + ih} stroke={CHART.grid} />
              {bins.map((b, i) => {
                const bh = (b.count / max) * ih;
                const x = pad.l + slot * i + (slot - bw) / 2;
                return (
                  <g key={b.label} onPointerEnter={() => setHover(i)}>
                    <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="transparent" />
                    <motion.path d={columnPath(x, pad.t + ih - bh, bw, bh)} fill={ACCENT} initial={{ opacity: 0 }} animate={{ opacity: hover === null || hover === i ? 1 : 0.45 }} transition={{ delay: 0.1 + i * 0.06 }} />
                    {b.count > 0 && (
                      <text x={x + bw / 2} y={pad.t + ih - bh - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={CHART.text}>{b.count}</text>
                    )}
                    <text x={x + bw / 2} y={h - 6} textAnchor="middle" fontSize={11} fill={CHART.axis} fontFamily="var(--font-mono)">{b.label}</text>
                  </g>
                );
              })}
            </svg>
          )
        )}
      </div>
    </ChartCard>
  );
}

/* ── recurring problems: ranked, bar length = runs it appeared in ── */

export function RecurringIssues({ issues }: { issues: RecurringIssue[] }) {
  const max = Math.max(1, ...issues.map((i) => i.runs));
  return (
    <ChartCard
      title="Problems that keep coming back"
      note="across runs in this range"
      className="lg:col-span-2"
      legend={SEVERITIES.map((s) => <LegendKey key={s} color={SEVERITY_RAMP[s]} label={s} />)}
      table={<DataTable head={["problem", "severity", "runs", "ghosts"]} rows={issues.map((i) => [i.title, i.severity, i.runs, i.ghosts.join(", ")])} />}
    >
      {!issues.length ? (
        <Empty text="no problems found yet" />
      ) : (
        <ol className="space-y-3">
          {issues.map((issue, i) => (
            <li key={issue.title}>
              <Link href={`/dashboard/runs/${issue.lastRunId}/report`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
                <span className="flex min-w-0 items-center gap-2 text-[14px]">
                  <i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: SEVERITY_RAMP[issue.severity] }} aria-hidden />
                  <span className="truncate group-hover:underline">{issue.title}</span>
                </span>
                <span className="font-mono text-[12px] opacity-60">{issue.ghosts.join(" · ")}</span>
                <div className="col-span-2 flex items-center gap-3">
                  <div className="relative h-[8px] flex-1">
                    <motion.div className="absolute inset-y-0 left-0 rounded-r-[4px]" style={{ background: SEVERITY_RAMP[issue.severity] }} initial={{ width: 0 }} animate={{ width: `${(issue.runs / max) * 100}%` }} transition={{ delay: 0.15 + i * 0.07, duration: 0.9, ease: EASE }} />
                  </div>
                  <span className="w-14 text-right font-mono text-[12px] tabular-nums">{issue.runs} run{issue.runs > 1 ? "s" : ""}</span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}

/* ── targets: latest vs best friction per URL ── */

export function TargetsList({ targets }: { targets: TargetStat[] }) {
  return (
    <ChartCard title="Sites" note="latest friction · best ever" table={<DataTable head={["target", "runs", "latest", "best"]} rows={targets.map((t) => [t.target, t.runs, t.latest ?? "—", t.best ?? "—"])} />}>
      {!targets.length ? (
        <Empty text="no sites yet" />
      ) : (
        <ul className="divide-y divide-paper/10">
          {targets.map((t) => (
            <li key={t.target}>
              <Link href={`/dashboard/runs/${t.lastRunId}/report`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[13px]">{t.target}</span>
                  <span className="font-mono text-[11px] opacity-55">{t.runs} run{t.runs > 1 ? "s" : ""}</span>
                </span>
                <span className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-[22px] font-extrabold">{t.latest ?? "—"}</span>
                  <span className="font-mono text-[12px] opacity-55">best {t.best ?? "—"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
