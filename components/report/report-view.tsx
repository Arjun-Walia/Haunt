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
import { Statement } from "@/components/ui/statement";
import { SwarmGraph } from "./swarm-graph";

type Props = { run: Run & { report: Report }; steps: Record<string, StepRecord[]>; hasStamp: boolean };

function SectionTitle({ index, title, note }: { index: string; title: string; note?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <h2 className="text-[clamp(22px,2.2vw,40px)] font-light tracking-[-0.02em]">
        <span className="mr-3 font-serif text-[1.1em] italic text-pink">{index}</span>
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
          <p className="md-h mb-4 text-[15px]" data-md="##">
            report · {shortUrl(run.url)} · {durationLabel(run.createdAt, run.finishedAt)} · written by {report.generatedBy === "model" ? run.options.provider : "heuristics"}
          </p>
          <Statement text={report.headline} className="max-w-[22ch]" />
          <p className="mt-8 max-w-3xl font-serif text-[clamp(22px,2vw,34px)] italic leading-snug opacity-85">{report.summary}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/dashboard/runs/${run.id}`} className="pill pill-ghost">the live log</Link>
            {report.issues.length > 0 && (
              <button type="button" onClick={copyAll} className="pill pill-pink">{copiedAll ? "copied ✓" : `copy all ${report.issues.length} as GitHub issues`} <i className="dot" aria-hidden /></button>
            )}
          </div>
        </Reveal>
        <Reveal delay={0.15} className="relative flex items-center gap-6">
          <ScoreDial score={report.frictionScore} />
          <div className="space-y-3">
            <div>
              <p className="font-mono text-[12px] opacity-60">made it</p>
              <p className="font-display text-[48px] font-extrabold leading-none">{Math.round(report.completionRate * 100)}%</p>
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
              <article className="h-full rounded-[6px] p-6 text-ink" style={{ background: colors.get(g.ghostId), transform: `rotate(${i % 2 ? 0.8 : -0.8}deg)` }}>
                <div className="flex items-center justify-between">
                  <span className="text-[28px] font-extrabold tracking-tight">{g.name}</span>
                  <span className="pill pill-ink !h-8 font-mono !text-[12px] !font-normal">{STATUS_LABEL[g.status] ?? g.status}</span>
                </div>
                <p className="mt-4 font-serif text-[22px] italic leading-snug">{g.verdict}</p>
                <p className="mt-4 font-mono text-[12px] opacity-70">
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
          <p className="rounded-[6px] bg-mint p-8 font-serif text-[clamp(24px,2.4vw,40px)] italic text-ink">Nothing snagged. Either the path is clean, or the ghosts need a harder errand.</p>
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
            <button key={g.ghostId} type="button" onClick={() => setReplayGhost(g.ghostId)} className={`pill ${replayGhost === g.ghostId ? "pill-pink" : "pill-ghost"}`}>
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
            className="fixed inset-0 z-[70] grid place-items-center bg-ink/92 p-6"
          >
            <motion.figure initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} className="max-w-5xl">
              {/* Authenticated screenshot at its natural size; Next's image optimiser cannot fetch it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lightbox.src} alt={lightbox.caption} className="max-h-[80vh] bg-paper p-2" />
              <figcaption className="mt-3 text-center font-mono text-[13px] opacity-70">{lightbox.caption} · click or Esc to close</figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
