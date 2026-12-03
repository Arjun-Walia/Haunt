"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { api } from "@/lib/client-api";

type Message = { role: "user" | "assistant"; content: string; at: number };
type Ghost = { ghostId: string; name: string; color: string };

const STARTERS = ["What was the worst moment?", "Where did you almost give up?", "What one change would have helped most?"];

/** Chat with a ghost about its own run (MiroFish-style "talk to the agent", our own take). */
export function Interview({ runId, ghosts }: { runId: string; ghosts: Ghost[] }) {
  const [active, setActive] = useState(ghosts[0]?.ghostId ?? "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const ghost = ghosts.find((g) => g.ghostId === active);

  useEffect(() => {
    if (!active) return;
    let isCurrent = true;
    api<Message[]>(`/api/runs/${runId}/interview?ghost=${active}`)
      .then((m) => isCurrent && setMessages(m))
      .catch((err: Error) => isCurrent && setError(err.message));
    return () => {
      isCurrent = false;
    };
  }, [runId, active]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, isPending]);

  function send(text: string) {
    const message = text.trim();
    if (!message) return;
    setDraft("");
    setError(null);
    setMessages((m) => [...m, { role: "user", content: message, at: Date.now() }]);
    startTransition(async () => {
      try {
        setMessages(await api<Message[]>(`/api/runs/${runId}/interview`, { method: "POST", json: { ghostId: active, message } }));
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  return (
    <div className="overflow-hidden rounded-[6px] bg-ink-2">
      <div className="flex flex-wrap gap-2 border-b border-paper/10 p-3">
        {ghosts.map((g) => (
          <button
            key={g.ghostId}
            type="button"
            onClick={() => {
              setMessages([]);
              setActive(g.ghostId);
            }}
            className={`pill ${active === g.ghostId ? "pill-pink" : "pill-ghost"}`}
          >
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
            {g.name}
          </button>
        ))}
      </div>
      <div ref={listRef} className="h-80 space-y-3 overflow-y-auto p-5" aria-live="polite">
        {!messages.length && (
          <div className="space-y-3">
            <p className="font-serif text-[26px] italic opacity-80">Ask {ghost?.name} anything about the walk.</p>
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-paper/20 px-3 py-1.5 font-mono text-[12px] opacity-75 hover:border-pink hover:opacity-100">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <motion.div key={`${m.at}-${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[80%] whitespace-pre-wrap rounded-[22px] px-5 py-3 ${m.role === "user" ? "rounded-br-md bg-pink text-ink" : "rounded-bl-md bg-paper font-serif text-[20px] italic text-ink"}`}>{m.content}</p>
          </motion.div>
        ))}
        {isPending && <p className="font-mono text-[12px] opacity-60">{ghost?.name} is remembering…</p>}
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-paper/10 p-3">
        <label htmlFor="interview-input" className="sr-only">Message {ghost?.name}</label>
        <input id="interview-input" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={800} className="field" placeholder={`Ask ${ghost?.name ?? "the ghost"}…`} />
        <button type="submit" disabled={isPending || !draft.trim()} className="pill pill-pink shrink-0 disabled:opacity-50">
          Ask
        </button>
      </form>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-tomato">{error}</p>}
    </div>
  );
}
