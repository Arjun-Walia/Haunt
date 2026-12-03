import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./session";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiEnvelope<T>>({ success: true, data, error: null }, init);
}

export function fail(status: number, error: string) {
  return NextResponse.json<ApiEnvelope<null>>({ success: false, data: null, error }, { status });
}

/** Wraps a route handler: turns thrown HttpError / ZodError into clean JSON responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return fail(err.status, err.message);
      if (err instanceof ZodError) {
        const msg = err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
        return fail(400, msg);
      }
      console.error("[api] unhandled error", err);
      return fail(500, "Something broke on our side. Check the server log.");
    }
  };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Body must be JSON.");
  }
}
