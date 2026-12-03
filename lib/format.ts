export function logStamp(ms: number): string {
  const d = new Date(ms);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.host}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return url;
  }
}

export function durationLabel(start: number, end: number | null): string {
  if (!end) return "—";
  const s = Math.round((end - start) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export const STATUS_LABEL: Record<string, string> = {
  queued: "queued",
  running: "walking",
  reporting: "writing report",
  done: "done",
  failed: "failed",
  stopped: "stopped",
  interrupted: "interrupted",
  waiting: "waiting",
  starting: "entering",
  walking: "walking",
  completed: "made it",
  gave_up: "gave up",
  rage_quit: "rage-quit",
  out_of_steps: "out of steps",
  error: "crashed",
};

export function frictionTone(score: number): string {
  if (score >= 60) return "text-alarm";
  if (score >= 35) return "text-ember";
  return "text-moss";
}
