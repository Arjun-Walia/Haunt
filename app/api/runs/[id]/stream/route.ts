import type { StoredEvent } from "@/lib/agent/events";
import { fail } from "@/lib/api";
import { subscribe } from "@/lib/runs/bus";
import { isRunActive } from "@/lib/runs/orchestrator";
import { eventsSince, getRun } from "@/lib/runs/store";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const HEARTBEAT_MS = 15_000;

/** Server-Sent Events: replays stored events after Last-Event-ID, then streams live ones. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return fail(401, "Sign in first.");
  const { id } = await params;
  if (!(await getRun(user.id, id))) return fail(404, "Run not found.");

  const url = new URL(request.url);
  const after = Number(request.headers.get("last-event-id") ?? url.searchParams.get("after") ?? 0) || 0;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let lastSeq = after;
      let closed = false;
      const send = (event: StoredEvent) => {
        if (closed || event.seq <= lastSeq) return;
        lastSeq = event.seq;
        controller.enqueue(encoder.encode(`id: ${event.seq}\nevent: run\ndata: ${JSON.stringify(event)}\n\n`));
      };
      const close = () => {
        if (closed) return;
        closed = true;
        unsubscribe();
        clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      const deliver = (event: StoredEvent) => {
        send(event);
        if (event.type === "run_status" && ["done", "failed", "stopped"].includes(event.status)) setTimeout(close, 250);
      };
      // Subscribe first, then replay, so nothing slips between the two; live events wait until the replay is out.
      let live: StoredEvent[] | null = [];
      const unsubscribe = subscribe(id, (event) => (live ? live.push(event) : deliver(event)));
      for (const event of await eventsSince(id, after)) send(event);
      const held = live;
      live = null;
      held.forEach(deliver);
      if (!isRunActive(id)) {
        controller.enqueue(encoder.encode("event: idle\ndata: {}\n\n"));
      }
      const heartbeat = setInterval(() => !closed && controller.enqueue(encoder.encode(": ping\n\n")), HEARTBEAT_MS);
      request.signal.addEventListener("abort", close, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
