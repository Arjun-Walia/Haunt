"use client";

import type { ApiEnvelope } from "./api-types";

/** fetch + unwrap the { success, data, error } envelope. Throws Error(message) on failure. */
export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error(`Server returned ${res.status} without JSON.`);
  }
  if (!res.ok || !body.success) throw new Error(body.error ?? `Request failed (${res.status}).`);
  return body.data as T;
}
