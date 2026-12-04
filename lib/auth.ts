import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";
import { authSecret, env } from "./env";

const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

function developmentOrigins(baseURL: string): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  const url = new URL(baseURL);
  if (!LOOPBACK_HOSTS.includes(url.hostname)) return [];

  return LOOPBACK_HOSTS.filter((host) => host !== url.hostname).map((host) => {
    const alias = new URL(url.origin);
    alias.hostname = host;
    return alias.origin;
  });
}

function socialProviders() {
  const e = env();
  return {
    ...(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET
      ? { github: { clientId: e.GITHUB_CLIENT_ID, clientSecret: e.GITHUB_CLIENT_SECRET } }
      : {}),
    ...(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET } }
      : {}),
  };
}

function createAuth() {
  const e = env();
  return betterAuth({
    appName: "Haunt",
    baseURL: e.BETTER_AUTH_URL,
    trustedOrigins: developmentOrigins(e.BETTER_AUTH_URL),
    secret: authSecret(),
    database: pool(),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !e.HAUNT_SIGNUPS_ENABLED,
      minPasswordLength: 10,
    },
    socialProviders: socialProviders(),
    session: {
      expiresIn: 60 * 60 * 24 * 14,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    rateLimit: { enabled: true, window: 60, max: 60 },
    advanced: { cookiePrefix: "haunt" },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __hauntAuth?: Auth };
let developmentAuth: Auth | undefined;

export function auth(): Auth {
  if (process.env.NODE_ENV === "development") {
    return (developmentAuth ??= createAuth());
  }
  globalForAuth.__hauntAuth ??= createAuth();
  return globalForAuth.__hauntAuth;
}

/** Options object for Better Auth's migrator (same config the server uses). */
export function authOptions() {
  return auth().options;
}
