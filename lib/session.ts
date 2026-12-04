import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

/** Current user or null. The Data Access Layer entry point for every server read. */
export async function getUser(): Promise<SessionUser | null> {
  // headers() first: it marks the page dynamic before auth() needs the database.
  const requestHeaders = await headers();
  // No cookie, no session: signed-out visitors never cost a database round-trip.
  if (!getSessionCookie(requestHeaders, { cookiePrefix: "haunt" })) return null;
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
}

/** For pages: redirects to sign-in when signed out. */
export async function requireUser(next = "/dashboard"): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** For route handlers: throws a 401 HttpError when signed out. */
export async function requireApiUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) throw new HttpError(401, "Sign in first.");
  return user;
}
