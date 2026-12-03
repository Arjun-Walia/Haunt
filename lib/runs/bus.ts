import "server-only";
import { EventEmitter } from "node:events";
import type { StoredEvent } from "../agent/events";

const globalForBus = globalThis as unknown as { __hauntBus?: EventEmitter };
const bus = (globalForBus.__hauntBus ??= new EventEmitter().setMaxListeners(200));

export function publish(runId: string, event: StoredEvent): void {
  bus.emit(runId, event);
}

export function subscribe(runId: string, listener: (event: StoredEvent) => void): () => void {
  bus.on(runId, listener);
  return () => bus.off(runId, listener);
}
