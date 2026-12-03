"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Measures an element's width so SVG charts can draw at real pixel size. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

type Props = {
  title: string;
  note?: string;
  legend?: ReactNode;
  table: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Card shell for every chart: title, optional legend, and a chart ⇄ table toggle. */
export function ChartCard({ title, note, legend, table, className = "", children }: Props) {
  const [isTable, setTable] = useState(false);
  return (
    <section className={`flex flex-col rounded-[6px] bg-ink-2 p-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold">{title}</h2>
          {note && <p className="font-mono text-[12px] opacity-60">{note}</p>}
        </div>
        <button type="button" onClick={() => setTable((v) => !v)} aria-pressed={isTable} className="rounded-full px-2.5 py-1 font-mono text-[11px] opacity-60 ring-1 ring-paper/20 transition hover:opacity-100">
          {isTable ? "chart" : "table"}
        </button>
      </header>
      {legend && !isTable && <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px] opacity-80">{legend}</div>}
      <div className="min-h-0 flex-1">{isTable ? <div className="max-h-72 overflow-auto">{table}</div> : children}</div>
    </section>
  );
}

export function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} aria-hidden />
      {label}
    </span>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full font-mono text-[12px]">
      <thead>
        <tr className="text-left opacity-60">
          {head.map((h) => (
            <th key={h} className="pb-2 pr-3 font-normal">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-paper/10">
            {r.map((c, j) => (
              <td key={j} className="py-1.5 pr-3 tabular-nums">{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Floating tooltip positioned inside a relative container. */
export function Tooltip({ x, y, children, width }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x + 12, 0), Math.max(0, width - 190));
  return (
    <div role="status" className="pointer-events-none absolute z-10 w-[180px] rounded-[6px] bg-paper px-3 py-2 text-[12px] text-ink shadow-[0_12px_24px_-10px_rgba(0,0,0,0.6)]" style={{ left, top: Math.max(0, y - 10) }}>
      {children}
    </div>
  );
}
