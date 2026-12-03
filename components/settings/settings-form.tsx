"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition, type ReactNode } from "react";
import { api } from "@/lib/client-api";
import type { SettingsView } from "@/lib/settings";
import { SecretField } from "./secret-field";
import { SitesEditor } from "./sites-editor";

type Provider = SettingsView["values"]["provider"];

type Props = {
  initial: SettingsView;
  account: { name: string; email: string };
  server: { mockForced: boolean; oauth: { github: boolean; google: boolean }; signups: boolean };
};

const PROVIDERS: { id: Provider; name: string; note: string }[] = [
  { id: "gemini", name: "Gemini", note: "Sees screenshots. Recommended." },
  { id: "deepseek", name: "DeepSeek", note: "Text only: element list + page text." },
  { id: "openai-compatible", name: "OpenAI-compatible", note: "Any /chat/completions endpoint. Text only." },
  { id: "mock", name: "Mock brain", note: "Scripted ghosts. Zero API calls." },
];

function Section({ id, index, title, lead, children }: { id?: string; index: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-28 gap-6 border-t border-line pt-10 lg:grid-cols-[18rem_1fr]">
      <div>
        <p className="font-mono text-sm text-ember">{index}</p>
        <h2 className="mt-1 font-display text-2xl font-black tracking-tight">{title}</h2>
        <p className="mt-2 text-sm text-mist">{lead}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function SettingsForm({ initial, account, server }: Props) {
  const [view, setView] = useState(initial);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [models, setModels] = useState<string[] | null>(null);
  const [isSaving, startSave] = useTransition();
  const [isTesting, startTest] = useTransition();

  const v = { ...view.values, ...draft } as SettingsView["values"] & Record<string, unknown>;
  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));
  const isDirty = Object.keys(draft).length > 0;

  function flash(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  }

  function save(extra: Record<string, unknown> = {}) {
    const body = { ...draft, ...extra };
    startSave(async () => {
      try {
        const next = await api<SettingsView>("/api/settings", { method: "PUT", json: body });
        setView(next);
        setDraft({});
        flash("ok", "Saved. New runs use these settings.");
      } catch (err) {
        flash("err", (err as Error).message);
      }
    });
  }

  function testConnection() {
    startTest(async () => {
      try {
        const res = await api<{ provider: string; models: string[] }>("/api/settings/models", { method: "POST" });
        setModels(res.models);
        flash("ok", res.provider === "mock" ? "Mock brain needs no connection." : `Connected. ${res.models.length} models available.`);
      } catch (err) {
        flash("err", (err as Error).message);
      }
    });
  }

  const provider = (v.provider as Provider) ?? "gemini";

  return (
    <div className="space-y-12">
      <header>
        <p className="log-stamp">[settings.env] stored encrypted · keys never leave the server</p>
        <h1 className="mt-4 font-display text-[clamp(3rem,2rem+4vw,6rem)] font-black leading-[0.9] tracking-[-0.045em] [font-variation-settings:'wdth'_115]">
          Wiring &amp; <span className="font-serif font-normal italic tracking-normal text-ember">fuses</span>
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className={`flex items-center gap-2 rounded-full px-4 py-2 font-mono text-xs ${view.providerReady ? "bg-moss/15 text-moss" : "bg-ember/15 text-ember"}`}>
            <i className={`h-2 w-2 rounded-full ${view.providerReady ? "bg-moss" : "bg-ember"}`} />
            {view.providerReady ? `ready · ${view.values.provider}` : view.providerProblem}
          </span>
          {server.mockForced && <span className="rounded-full bg-sky/15 px-4 py-2 font-mono text-xs text-sky">MOCK=1 is set on the server: every run uses the mock brain</span>}
        </div>
      </header>

      <Section index="01" title="The brain" lead="Which model drives the ghosts. Your keys override the server's .env defaults.">
        <div className="grid gap-3 sm:grid-cols-2">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => set("provider", p.id)}
              aria-pressed={provider === p.id}
              className={`rounded-2xl border p-4 text-left transition ${provider === p.id ? "border-ember bg-ember/10" : "border-line hover:border-mist/50"}`}
            >
              <p className="font-display text-lg font-black">{p.name}</p>
              <p className="text-sm text-mist">{p.note}</p>
            </button>
          ))}
        </div>

        {provider === "gemini" && (
          <div className="grid gap-5 md:grid-cols-2">
            <SecretField label="Gemini API key" hint="aistudio.google.com → Get API key" secret={view.secrets.geminiApiKey} onChange={(val) => set("geminiApiKey", val)} onClear={() => save({ geminiApiKey: null })} />
            <div />
            <div>
              <label className="label" htmlFor="agentModel">ghost model (every step)</label>
              <input id="agentModel" className="field font-mono" value={String(v.agentModel ?? "")} onChange={(e) => set("agentModel", e.target.value)} list="model-list" />
            </div>
            <div>
              <label className="label" htmlFor="reportModel">report model (once per run)</label>
              <input id="reportModel" className="field font-mono" value={String(v.reportModel ?? "")} onChange={(e) => set("reportModel", e.target.value)} list="model-list" />
            </div>
          </div>
        )}
        {provider === "deepseek" && (
          <div className="grid gap-5 md:grid-cols-2">
            <SecretField label="DeepSeek API key" hint="platform.deepseek.com → API keys" secret={view.secrets.deepseekApiKey} onChange={(val) => set("deepseekApiKey", val)} onClear={() => save({ deepseekApiKey: null })} />
            <div>
              <label className="label" htmlFor="deepseekModel">model</label>
              <input id="deepseekModel" className="field font-mono" value={String(v.deepseekModel ?? "")} onChange={(e) => set("deepseekModel", e.target.value)} list="model-list" />
            </div>
          </div>
        )}
        {provider === "openai-compatible" && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label" htmlFor="openaiBaseUrl">base URL (ends before /chat/completions)</label>
              <input id="openaiBaseUrl" className="field font-mono" value={String(v.openaiBaseUrl ?? "")} onChange={(e) => set("openaiBaseUrl", e.target.value)} placeholder="https://openrouter.ai/api/v1" />
            </div>
            <SecretField label="API key" secret={view.secrets.openaiApiKey} onChange={(val) => set("openaiApiKey", val)} onClear={() => save({ openaiApiKey: null })} />
            <div>
              <label className="label" htmlFor="openaiModel">model</label>
              <input id="openaiModel" className="field font-mono" value={String(v.openaiModel ?? "")} onChange={(e) => set("openaiModel", e.target.value)} list="model-list" />
            </div>
          </div>
        )}
        {provider === "mock" && <p className="rounded-2xl bg-haze p-4 text-sm text-mist">Mock ghosts follow your goal&apos;s words, fill forms with the dummy identity and catch the classic problems (unreachable buttons, invisible focus, vague errors, tiny targets). Good for demos and for testing Haunt itself.</p>}

        <datalist id="model-list">{models?.map((m) => <option key={m} value={m} />)}</datalist>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={testConnection} disabled={isTesting || isDirty} className="pill pill-ghost disabled:opacity-50" title={isDirty ? "Save first" : undefined}>
            {isTesting ? "Knocking…" : "Test connection & list models"}
          </button>
          <label className="flex items-center gap-3 text-sm text-mist">
            requests / minute
            <input type="number" min={1} max={600} className="field h-10 w-24 font-mono" value={Number(v.rpm ?? 12)} onChange={(e) => set("rpm", Number(e.target.value))} />
          </label>
        </div>
        {models && models.length > 0 && <p className="font-mono text-xs text-mist">Available: {models.slice(0, 18).join(" · ")}{models.length > 18 ? " …" : ""}</p>}
      </Section>

      <Section index="02" title="Run defaults" lead="Used when the New Run form doesn't override them.">
        <div className="grid gap-5 md:grid-cols-3">
          <label className="panel block p-5">
            <span className="label">step cap</span>
            <input type="range" min={3} max={40} value={Number(v.maxSteps)} onChange={(e) => set("maxSteps", Number(e.target.value))} className="w-full accent-ember" />
            <span className="font-display text-3xl font-black">{String(v.maxSteps)}</span>
          </label>
          <div className="panel p-5">
            <span className="label">device</span>
            <div className="flex gap-2">
              {(["desktop", "mobile"] as const).map((d) => (
                <button key={d} type="button" onClick={() => set("viewport", d)} className={`pill h-9 ${v.viewport === d ? "pill-cream" : "pill-ghost"}`}>{d}</button>
              ))}
            </div>
          </div>
          <div className="panel p-5">
            <span className="label">network</span>
            <div className="flex gap-2">
              {(["fast", "slow-3g"] as const).map((n) => (
                <button key={n} type="button" onClick={() => set("network", n)} className={`pill h-9 ${v.network === n ? "pill-cream" : "pill-ghost"}`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={Boolean(v.headful)} onChange={(e) => set("headful", e.target.checked)} className="h-5 w-5 accent-ember" />
          Open a visible Chromium window on the server while ghosts walk (local machine only)
        </label>
      </Section>

      <Section id="sites" index="03" title="Allowed sites" lead="Ghosts refuse to visit anything else. Only add sites you own or test apps.">
        <SitesEditor server={view.serverAllowedOrigins} value={(v.userAllowedOrigins as string[]) ?? []} onChange={(list) => set("allowedOrigins", list)} />
      </Section>

      <Section index="04" title="Account" lead="Who's holding the lantern.">
        <div className="panel grid gap-1 p-5 font-mono text-sm">
          <p><span className="text-mist">name </span>{account.name || "—"}</p>
          <p><span className="text-mist">email </span>{account.email}</p>
          <p><span className="text-mist">oauth on this server </span>{[server.oauth.github && "GitHub", server.oauth.google && "Google"].filter(Boolean).join(", ") || "none (add client ids to .env.local)"}</p>
          <p><span className="text-mist">sign-ups </span>{server.signups ? "open" : "closed"}</p>
        </div>
      </Section>

      <AnimatePresence>
        {(isDirty || toast) && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
            <div className="panel flex items-center gap-4 py-2 pl-5 pr-2 backdrop-blur-md">
              {toast ? <p className={`text-sm ${toast.kind === "ok" ? "text-moss" : "text-alarm"}`} role="status">{toast.text}</p> : <p className="text-sm text-mist">Unsaved changes</p>}
              {isDirty && (
                <>
                  <button type="button" onClick={() => setDraft({})} className="pill pill-ghost h-10">Discard</button>
                  <button type="button" onClick={() => save()} disabled={isSaving} className="pill pill-ember h-10">{isSaving ? "Saving…" : "Save"}</button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
