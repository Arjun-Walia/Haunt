"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { AssetSlot } from "@/components/ui/asset-slot";
import { Reveal } from "@/components/ui/reveal";
import type { StepRecord } from "@/lib/agent/types";
import { durationLabel, shortUrl, STATUS_LABEL } from "@/lib/format";
import type { Report, Run } from "@/lib/runs/types";
import { Interview } from "./interview";
import { IssueCard } from "./issue-card";
import { Replay } from "./replay";
import { ScoreDial } from "./score-dial";
import { SwarmGraph } from "./swarm-graph";

type Props = { run: Run & { report: Report }; steps: Record<string, StepRecord[]>; hasStamp: boolean };

function SectionTitle({ index, title, note }: { index: string; title: string; note?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-3">
      <h2 className="font-display text-3xl font-black tracking-tight">
        <span className="mr-3 font-mono text-sm font-medium text-ember">{index}</span>
        {title}
      </h2>
      {note && <p className="log-stamp">{note}</p>}
    </div>
  );
}

export function ReportView({ run, steps, hasStamp }: Props) {
  const { report } = run;
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);
  const [replayGhost, setReplayGhost] = useState(run.ghosts[0]?.ghostId ?? "");
  const [copiedAll, setCopiedAll] = useState(false);
  const names = new Map(run.ghosts.map((g) => [g.ghostId, g.persona.name]));
  const colors = new Map(run.ghosts.map((g) => [g.ghostId, g.persona.color]));

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLightbox(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  async function copyAll() {
    await navigator.clipboard.writeText(report.issues.map((i) => i.githubIssue).join("\n\n---\n\n"));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  }

  const replay = run.ghosts.find((g) => g.ghostId === replayGhost);

  return (
    <div className="space-y-20">
      <header className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
        <Reveal>
          <p className="log-stamp">
            [report.md] {shortUrl(run.url)} · {durationLabel(run.createdAt, run.finishedAt)} · written by {report.generatedBy === "model" ? run.options.provider : "heuristics"}
          </p>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.8rem,1.8rem+4vw,6rem)] font-black leading-[0.92] tracking-[-0.045em] [font-variation-settings:'wdth'_112]">
            {report.headline}
          </h1>
          <p className="mt-6 max-w-3xl font-serif text-2xl leading-snug text-cream/85">{report.summary}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/dashboard/runs/${run.id}`} className="pill pill-ghost">Watch the replay log</Link>
            {report.issues.length > 0 && (
              <button type="button" onClick={copyAll} className="pill pill-cream">{copiedAll ? "Copied ✓" : `Copy all ${report.issues.length} as GitHub issues`}</button>
            )}
          </div>
        </Reveal>
        <Reveal delay={0.15} className="relative flex items-center gap-6">
          <ScoreDial score={report.frictionScore} />
          <div className="space-y-3">
            <div>
              <p className="label mb-0">made it</p>
              <p className="font-display text-4xl font-black">{Math.round(report.completionRate * 100)}%</p>
            </div>
            <div className="w-24 -rotate-12 opacity-90">
              <AssetSlot asset="reportStamp" isAvailable={hasStamp} sizes="6rem" className="!rounded-full" />
            </div>
          </div>
        </Reveal>
      </header>

      <section>
        <SectionTitle index="01" title="The ghosts" note={`${run.ghosts.length} walked`} />
        <div className="grid gap-5 md:grid-cols-3">
          {report.ghosts.map((g, i) => (
            <Reveal key={g.ghostId} delay={i * 0.08}>
              <article className="panel h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-display text-2xl font-black">
                    <i className="h-3 w-3 rounded-full" style={{ background: colors.get(g.ghostId) }} />
                    {g.name}
                  </span>
                  <span className={`rounded-full px-3 py-1 font-mono text-[11px] ${g.status === "completed" ? "bg-moss/15 text-moss" : "bg-alarm/15 text-alarm"}`}>{STATUS_LABEL[g.status] ?? g.status}</span>
                </div>
                <p className="mt-4 font-serif text-xl italic leading-snug">{g.verdict}</p>
                <p className="mt-4 font-mono text-xs text-mist">
                  {g.steps} steps · frustration {g.frustration}
                  {g.dropOffStep !== null && ` · dropped off at step ${g.dropOffStep}`}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle index="02" title="What got in the way" note="ranked by how hard it blocks the goal" />
        {report.issues.length ? (
          <ol className="space-y-5">
            {report.issues.map((issue, i) => (
              <IssueCard key={issue.id} issue={issue} rank={i + 1} runId={run.id} names={names} colors={colors} onOpenShot={(src, caption) => setLightbox({ src, caption })} />
            ))}
          </ol>
        ) : (
          <p className="panel p-8 font-serif text-2xl italic">Nothing snagged. Either the path is clean, or the ghosts need a harder errand.</p>
        )}
      </section>

      <section>
        <SectionTitle index="03" title="Where they walked" note="red = where someone stopped" />
        <SwarmGraph paths={run.ghosts.map((g) => ({ ghostId: g.ghostId, name: g.persona.name, color: g.persona.color, steps: steps[g.ghostId] ?? [], status: report.ghosts.find((r) => r.ghostId === g.ghostId)?.status ?? "" }))} />
      </section>

      <section>
        <SectionTitle index="04" title="Replay" note="scrub through each step" />
        <div className="mb-4 flex flex-wrap gap-2">
          {run.ghosts.map((g) => (
            <button key={g.ghostId} type="button" onClick={() => setReplayGhost(g.ghostId)} className={`pill h-9 ${replayGhost === g.ghostId ? "pill-cream" : "pill-ghost"}`}>
              <i className="h-2.5 w-2.5 rounded-full" style={{ background: g.persona.color }} />
              {g.persona.name}
            </button>
          ))}
        </div>
        {replay && <Replay key={replay.ghostId} runId={run.id} name={replay.persona.name} color={replay.persona.color} steps={steps[replay.ghostId] ?? []} />}
      </section>

      <section>
        <SectionTitle index="05" title="Interview a ghost" note="answers come from its own run log" />
        <Interview runId={run.id} ghosts={run.ghosts.map((g) => ({ ghostId: g.ghostId, name: g.persona.name, color: g.persona.color }))} />
      </section>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.caption}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[70] grid place-items-center bg-night/90 p-6 backdrop-blur-sm"
          >
            <motion.figure initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} className="max-w-5xl">
              <img src={lightbox.src} alt={lightbox.caption} className="max-h-[80vh] rounded-xl ring-1 ring-line" />
              <figcaption className="mt-3 text-center font-mono text-sm text-mist">{lightbox.caption} · click or Esc to close</figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
