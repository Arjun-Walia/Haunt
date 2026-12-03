"use client";

import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { StepRecord } from "@/lib/agent/types";

type GhostPath = { ghostId: string; name: string; color: string; steps: StepRecord[]; status: string };

function pageKey(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname || "/";
  } catch {
    return url;
  }
}

/** Pages as nodes, ghost paths as edges, red where a ghost got stuck or left. */
export function SwarmGraph({ paths }: { paths: GhostPath[] }) {
  const pages: string[] = [];
  const visits = new Map<string, number>();
  const stuck = new Set<string>();
  const edgeMap = new Map<string, Edge>();

  for (const p of paths) {
    const seq = p.steps.map((s) => pageKey(s.url));
    seq.forEach((k) => {
      if (!pages.includes(k)) pages.push(k);
      visits.set(k, (visits.get(k) ?? 0) + 1);
    });
    if (p.status !== "completed" && seq.length) stuck.add(seq[seq.length - 1]);
    for (let i = 1; i < seq.length; i += 1) {
      if (seq[i] === seq[i - 1]) continue;
      const id = `${p.ghostId}:${seq[i - 1]}->${seq[i]}`;
      if (edgeMap.has(id)) continue;
      edgeMap.set(id, {
        id,
        source: seq[i - 1],
        target: seq[i],
        animated: true,
        label: p.name,
        style: { stroke: p.color, strokeWidth: 2.5 },
        labelStyle: { fill: p.color, fontFamily: "var(--font-mono)", fontSize: 11 },
        labelBgStyle: { fill: "#201e1f" },
        markerEnd: { type: MarkerType.ArrowClosed, color: p.color },
      });
    }
  }

  const nodes: Node[] = pages.map((k, i) => ({
    id: k,
    position: { x: i * 260, y: i % 2 ? 110 : 0 },
    data: { label: `${k}  ·  ${visits.get(k)} views` },
    style: {
      background: stuck.has(k) ? "#e83729" : "#f4efe8",
      color: stuck.has(k) ? "#f4efe8" : "#201e1f",
      border: "none",
      borderRadius: 999,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      fontWeight: 600,
      padding: "10px 16px",
      width: "auto",
      boxShadow: stuck.has(k) ? "0 0 0 6px rgba(232,55,41,0.25)" : "0 10px 24px -12px rgba(0,0,0,0.5)",
    },
  }));

  if (!nodes.length) return <p className="font-mono text-sm opacity-60">No pages visited.</p>;

  return (
    <div className="h-[24rem] overflow-hidden rounded-[6px] bg-cobalt">
      <ReactFlow nodes={nodes} edges={[...edgeMap.values()]} fitView fitViewOptions={{ padding: 0.3 }} nodesConnectable={false} proOptions={{ hideAttribution: true }}>
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="rgba(244,239,232,0.25)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
