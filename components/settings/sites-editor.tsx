"use client";

import { useState, type FormEvent } from "react";

type Props = { server: string[]; value: string[]; onChange: (list: string[]) => void };

function toOrigin(input: string): string | null {
  try {
    const u = new URL(input.includes("://") ? input : `https://${input}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

export function SitesEditor({ server, value, onChange }: Props) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const origin = toOrigin(draft.trim());
    if (!origin) return setError("That doesn't look like a web address.");
    if (value.includes(origin) || server.includes(origin)) return setError("Already allowed.");
    onChange([...value, origin]);
    setDraft("");
    setError(null);
  }

  return (
    <div className="space-y-4">
      <ul className="flex flex-wrap gap-2">
        {server.map((o) => (
          <li key={o} className="rounded-full bg-haze px-3 py-1.5 font-mono text-xs text-mist" title="Set by the server (.env)">
            🔒 {o}
          </li>
        ))}
        {value.map((o) => (
          <li key={o} className="flex items-center gap-2 rounded-full bg-cream py-1.5 pl-3 pr-1.5 font-mono text-xs text-ink">
            {o}
            <button type="button" aria-label={`Remove ${o}`} onClick={() => onChange(value.filter((x) => x !== o))} className="grid h-5 w-5 place-items-center rounded-full bg-ink/10 hover:bg-alarm hover:text-cream">
              ×
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={handleAdd} className="flex gap-2">
        <label htmlFor="site-input" className="sr-only">Add an allowed site</label>
        <input id="site-input" className="field font-mono" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://staging.myapp.dev" />
        <button type="submit" className="pill pill-cream h-[2.9rem] shrink-0">Allow</button>
      </form>
      {error && <p className="text-sm text-ember">{error}</p>}
    </div>
  );
}
