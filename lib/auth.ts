import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import { authSecret, env } from "./env";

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
    secret: authSecret(),
    database: db(),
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

export function auth(): Auth {
  globalForAuth.__hauntAuth ??= createAuth();
  return globalForAuth.__hauntAuth;
}

/** Options object for Better Auth's migrator (same config the server uses). */
export function authOptions() {
  return auth().options;
}
