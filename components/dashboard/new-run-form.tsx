"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition, type FormEvent } from "react";
import { AssetSlot } from "@/components/ui/asset-slot";
import { Statement } from "@/components/ui/statement";
import type { Persona } from "@/lib/agent/types";
import type { AssetAvailability, AssetKey } from "@/lib/assets";
import { api } from "@/lib/client-api";

type Defaults = { url: string; goal: string; maxSteps: number; viewport: "desktop" | "mobile"; network: "fast" | "slow-3g" };

type Props = {
  personas: Persona[];
  assets: AssetAvailability;
  defaults: Defaults;
  allowedOrigins: string[];
  providerProblem: string | null;
  providerLabel: string;
};

type Custom = { name: string; temperament: string; inputMode: "pointer" | "keyboard"; temper: number };

const PORTRAIT: Record<string, AssetKey> = { "first-timer": "wren", impatient: "dash", "keyboard-only": "tabby" };
const GOAL_IDEAS = ["Sign up for a free account", "Find the price of the Pro plan", "Book a demo for next week", "Change the account email"];

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function PersonaCard({ persona, isOn, onToggle, isAvailable, index }: { persona: Persona; isOn: boolean; onToggle: () => void; isAvailable: boolean; index: number }) {
  const portrait = PORTRAIT[persona.id];
  const tilt = index % 3 === 0 ? -2 : index % 3 === 1 ? 1.5 : -1;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isOn}
      onClick={onToggle}
      className={`polaroid relative block w-full text-left ${isOn ? "" : "opacity-55 saturate-50"}`}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <span className="block overflow-hidden rounded-[4px] p-4 text-ink" style={{ background: persona.color }}>
        {portrait ? <AssetSlot asset={portrait} isAvailable={isAvailable} sizes="18rem" /> : null}
      </span>
      <span className="mt-3 flex items-start justify-between gap-3">
        <span>
          <span className="polaroid-num block">{index + 1}</span>
          <span className="mt-1 block text-[22px] font-extrabold leading-none tracking-tight">{persona.name}</span>
          <span className="mt-1 block font-mono text-[12px] opacity-60">{persona.archetype.toLowerCase()}</span>
        </span>
        <span className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-[13px] font-bold ${isOn ? "border-accent bg-accent text-paper" : "border-ink/30"}`} aria-hidden>
          {isOn ? "✓" : ""}
        </span>
      </span>
      <span className="mt-2 block font-serif text-[19px] italic leading-snug opacity-80">{persona.tagline}</span>
      <span className="mt-3 flex gap-2 font-mono text-[11px]">
        <span className="rounded-full bg-ink/10 px-2 py-0.5">{persona.inputMode === "keyboard" ? "keyboard only" : "mouse + keys"}</span>
        <span className="rounded-full bg-ink/10 px-2 py-0.5">temper {persona.temper}</span>
      </span>
    </button>
  );
}

function CustomGhostEditor({ value, onChange, onRemove, index }: { value: Custom; onChange: (v: Custom) => void; onRemove: () => void; index: number }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="panel space-y-4 p-5">
      <div className="flex items-center justify-between">
        <p className="label mb-0">custom ghost #{index + 1}</p>
        <button type="button" onClick={onRemove} className="font-mono text-xs text-mist hover:text-ember">remove</button>
      </div>
      <div className="grid gap-4 md:grid-cols-[12rem_1fr]">
        <div>
          <label className="label" htmlFor={`cg-name-${index}`}>Name</label>
          <input id={`cg-name-${index}`} className="field" maxLength={24} value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} placeholder="Nana" />
        </div>
        <div>
          <label className="label" htmlFor={`cg-temp-${index}`}>Who are they? (second person, 20+ chars)</label>
          <textarea
            id={`cg-temp-${index}`}
            rows={2}
            className="field"
            maxLength={800}
            value={value.temperament}
            onChange={(e) => onChange({ ...value, temperament: e.target.value })}
            placeholder="You are 74, use a tablet with large text, and distrust anything that asks for a phone number."
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex gap-1 rounded-full bg-night p-1 ring-1 ring-line">
          {(["pointer", "keyboard"] as const).map((m) => (
            <button key={m} type="button" onClick={() => onChange({ ...value, inputMode: m })} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${value.inputMode === m ? "bg-cream text-ink" : "text-mist"}`}>
              {m === "pointer" ? "mouse" : "keyboard"}
            </button>
          ))}
        </div>
        <label className="flex flex-1 items-center gap-3 font-mono text-xs text-mist">
          temper
          <input type="range" min={0} max={100} value={value.temper} onChange={(e) => onChange({ ...value, temper: Number(e.target.value) })} className="flex-1 accent-ember" />
          <span className="w-8 text-cream">{value.temper}</span>
        </label>
      </div>
    </motion.div>
  );
}

export function NewRunForm({ personas, assets, defaults, allowedOrigins, providerProblem, providerLabel }: Props) {
  const router = useRouter();
  const [url, setUrl] = useState(defaults.url);
  const [goal, setGoal] = useState(defaults.goal);
  const [picked, setPicked] = useState<string[]>(personas.map((p) => p.id));
  const [customs, setCustoms] = useState<Custom[]>([]);
  const [maxSteps, setMaxSteps] = useState(defaults.maxSteps);
  const [viewport, setViewport] = useState(defaults.viewport);
  const [network, setNetwork] = useState(defaults.network);
  const [isAdvancedOpen, setAdvancedOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const origin = originOf(url);
  const isOriginAllowed = origin ? allowedOrigins.includes(origin) : true;
  const ghostTotal = picked.length + customs.length;

  function togglePersona(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await api<{ id: string }>("/api/runs", {
          method: "POST",
          json: { url, goal, personas: picked, customPersonas: customs, maxSteps, viewport, network },
        });
        router.push(`/dashboard/runs/${id}`);
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-14">
      <header>
        <p className="md-h mb-4 text-[15px]" data-md="##">
          brain: {providerLabel}
        </p>
        <Statement text="Where should they wander?" serifWords={["wander?"]} />
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <label htmlFor="url" className="label">01 · the door (URL)</label>
          <input id="url" type="url" required className="field h-14 font-mono text-[16px]" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="http://localhost:3000/playground" />
          {!isOriginAllowed && (
            <p className="mt-2 text-sm text-ember">
              {origin} isn&apos;t on your allowed sites yet. <Link href="/dashboard/settings#sites" className="underline">Add it in settings</Link> first; ghosts only visit sites you own.
            </p>
          )}
        </div>
        <div>
          <label htmlFor="goal" className="label">02 · the errand (goal)</label>
          <input id="goal" required minLength={8} maxLength={400} className="field h-14 text-[16px]" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Sign up for a free account" />
          <div className="mt-2 flex flex-wrap gap-2">
            {GOAL_IDEAS.map((g) => (
              <button key={g} type="button" onClick={() => setGoal(g)} className="rounded-full border border-paper/20 px-3 py-1 font-mono text-[12px] opacity-70 transition hover:border-pink hover:opacity-100">
                {g}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <p className="label mb-0">03 · the ghosts ({ghostTotal} of 4)</p>
          {customs.length < 2 && ghostTotal < 4 && (
            <button type="button" onClick={() => setCustoms((c) => [...c, { name: "", temperament: "", inputMode: "pointer", temper: 50 }])} className="pill pill-ghost">
              + build a custom ghost
            </button>
          )}
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {personas.map((p, i) => (
            <PersonaCard key={p.id} index={i} persona={p} isOn={picked.includes(p.id)} onToggle={() => togglePersona(p.id)} isAvailable={assets[PORTRAIT[p.id]] ?? false} />
          ))}
        </div>
        <div className="mt-5 space-y-4">
          <AnimatePresence>
            {customs.map((c, i) => (
              <CustomGhostEditor
                key={i}
                index={i}
                value={c}
                onChange={(v) => setCustoms((all) => all.map((x, j) => (j === i ? v : x)))}
                onRemove={() => setCustoms((all) => all.filter((_, j) => j !== i))}
              />
            ))}
          </AnimatePresence>
        </div>
      </section>

      <section>
        <button type="button" onClick={() => setAdvancedOpen((v) => !v)} aria-expanded={isAdvancedOpen} className="label mb-0 flex items-center gap-2 hover:text-cream">
          04 · conditions <span aria-hidden className={`transition ${isAdvancedOpen ? "rotate-90" : ""}`}>›</span>
        </button>
        <AnimatePresence initial={false}>
          {isAdvancedOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid gap-6 pt-5 md:grid-cols-3">
                <label className="panel block p-5">
                  <span className="label">step cap per ghost</span>
                  <input type="range" min={3} max={40} value={maxSteps} onChange={(e) => setMaxSteps(Number(e.target.value))} className="w-full accent-ember" />
                  <span className="font-display text-3xl font-black">{maxSteps}</span>
                  <span className="ml-2 font-mono text-xs text-mist">≈ {maxSteps * ghostTotal} model calls</span>
                </label>
                <div className="panel p-5">
                  <span className="label">device</span>
                  <div className="flex gap-2">
                    {(["desktop", "mobile"] as const).map((v) => (
                      <button key={v} type="button" onClick={() => setViewport(v)} className={`pill ${viewport === v ? "pill-pink" : "pill-ghost"}`}>{v}</button>
                    ))}
                  </div>
                </div>
                <div className="panel p-5">
                  <span className="label">network</span>
                  <div className="flex gap-2">
                    {(["fast", "slow-3g"] as const).map((v) => (
                      <button key={v} type="button" onClick={() => setNetwork(v)} className={`pill ${network === v ? "pill-pink" : "pill-ghost"}`}>{v}</button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <footer className="z-30 md:sticky md:bottom-4">
        <div className="flex flex-col gap-4 rounded-[24px] bg-paper md:rounded-full p-2 pl-6 text-ink shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] md:flex-row md:items-center md:justify-between">
          <p className="font-mono text-[13px]">
            {providerProblem ? <span className="text-tomato">{providerProblem}</span> : <>Ghosts use a dummy identity and never pay, delete or leave your allowed sites.</>}
          </p>
          {error && <p role="alert" className="px-2 text-sm text-alarm">{error}</p>}
          <button type="submit" disabled={isPending || ghostTotal === 0 || !isOriginAllowed} className="pill pill-pink shrink-0 disabled:cursor-not-allowed disabled:opacity-50">
            {isPending ? "opening the door…" : `release ${ghostTotal} ghost${ghostTotal === 1 ? "" : "s"}`} <i className="dot" aria-hidden />
          </button>
        </div>
      </footer>
    </form>
  );
}
