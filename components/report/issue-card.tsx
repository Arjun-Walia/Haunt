"use client";

import { motion } from "motion/react";
import { useState } from "react";
import type { ReportIssue } from "@/lib/runs/types";

const SEVERITY: Record<string, string> = {
  critical: "bg-tomato text-paper",
  high: "bg-accent text-paper",
  medium: "bg-lemon text-ink",
  low: "bg-floor text-ink",
};

type Props = {
  issue: ReportIssue;
  rank: number;
  runId: string;
  names: Map<string, string>;
  colors: Map<string, string>;
  onOpenShot: (src: string, caption: string) => void;
};

export function IssueCard({ issue, rank, runId, names, colors, onOpenShot }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(issue.githubIssue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="notebook grid gap-6 rounded-[6px] py-6 pl-4 pr-6 [--margin:76px] lg:grid-cols-[3.5rem_1fr_minmax(0,22rem)]"
    >
      <span className="polaroid-num !text-[48px] leading-none">{rank}</span>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${SEVERITY[issue.severity]}`}>{issue.severity}</span>
          {issue.ghosts.map((g) => (
            <span key={g} className="flex items-center gap-1.5 rounded-full bg-ink/10 px-2.5 py-1 font-mono text-[11px]">
              <i className="h-2 w-2 rounded-full" style={{ background: colors.get(g) }} />
              {names.get(g) ?? g}
            </span>
          ))}
        </div>
        <h3 className="text-[clamp(22px,2vw,34px)] font-bold leading-tight tracking-[-0.015em]">
          <span className="highlight highlight-on">{issue.title}</span>
        </h3>
        <p className="leading-8">{issue.detail}</p>
        <div>
          <p className="font-mono text-[12px] text-bottle">&gt; suggested fix</p>
          <p className="font-serif text-[22px] italic leading-8">{issue.fix}</p>
        </div>
        <button type="button" onClick={handleCopy} className="pill pill-ink">
          {copied ? "copied ✓" : "copy as GitHub issue"}
        </button>
      </div>
      <div className="grid grid-cols-2 content-start gap-2">
        {issue.evidence.slice(0, 4).map((ev) => {
          const src = `/api/runs/${runId}/shots/${ev.shot}`;
          const caption = `${names.get(ev.ghostId) ?? ev.ghostId}, step ${ev.step}`;
          return (
            <button key={`${ev.ghostId}-${ev.step}`} type="button" onClick={() => onOpenShot(src, caption)} className="polaroid group relative !p-1.5 !pb-6" style={{ transform: `rotate(${ev.step % 2 ? 1.5 : -1.5}deg)` }}>
              {/* Screenshots sit behind the signed-in user's cookie, which Next's image optimiser does not forward. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Evidence: ${caption}`} className="aspect-[16/10] w-full object-cover object-top transition duration-500 group-hover:scale-105" loading="lazy" />
              <span className="absolute inset-x-0 bottom-1 px-2 text-left font-mono text-[10px]">{caption}</span>
            </button>
          );
        })}
        {!issue.evidence.length && <p className="col-span-2 font-mono text-[12px] opacity-60">no screenshot attached</p>}
      </div>
    </motion.li>
  );
}
