import { ProviderError } from "./client";

const MAX_RETRIES = 4;
const BASE_BACKOFF_MS = 2000;
const MAX_BACKOFF_MS = 30_000;

interface Limiter {
  nextSlot: number;
  intervalMs: number;
}

const globalForQueue = globalThis as unknown as { __hauntLimiters?: Map<string, Limiter> };
const limiters = (globalForQueue.__hauntLimiters ??= new Map());

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new Error("aborted"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(signal.reason ?? new Error("aborted"));
      },
      { once: true },
    );
  });
}

/** Reserves the next request slot for this key, spacing calls to stay under `rpm`. */
async function waitForSlot(key: string, rpm: number, signal?: AbortSignal): Promise<void> {
  const intervalMs = Math.ceil(60_000 / rpm);
  const limiter = limiters.get(key) ?? { nextSlot: 0, intervalMs };
  limiter.intervalMs = intervalMs;
  const now = Date.now();
  const slot = Math.max(now, limiter.nextSlot);
  limiter.nextSlot = slot + intervalMs;
  limiters.set(key, limiter);
  if (slot > now) await sleep(slot - now, signal);
}

/**
 * Runs `task` through a shared, rate-limited queue keyed by provider+account.
 * Retries 429 / 5xx / network errors with exponential backoff (honours Retry-After).
 */
export async function queued<T>(
  key: string,
  rpm: number,
  task: () => Promise<T>,
  opts: { signal?: AbortSignal; onRetry?: (attempt: number, waitMs: number, err: ProviderError) => void } = {},
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    await waitForSlot(key, rpm, opts.signal);
    try {
      return await task();
    } catch (err) {
      const pe = err instanceof ProviderError ? err : new ProviderError(String(err), null);
      if (opts.signal?.aborted || !pe.retryable || attempt >= MAX_RETRIES) throw pe;
      const wait = Math.min(MAX_BACKOFF_MS, pe.retryAfterMs ?? BASE_BACKOFF_MS * 2 ** attempt);
      opts.onRetry?.(attempt + 1, wait, pe);
      // Push everyone sharing this key back too: a 429 means the account is hot.
      const limiter = limiters.get(key);
      if (limiter) limiter.nextSlot = Math.max(limiter.nextSlot, Date.now() + wait);
      await sleep(wait, opts.signal);
    }
  }
}
