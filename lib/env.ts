import "server-only";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const bool = z
  .string()
  .optional()
  .transform((v) => v === "1" || v?.toLowerCase() === "true");

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

export const PROVIDERS = ["gemini", "deepseek", "openai-compatible", "mock"] as const;
export type ProviderId = (typeof PROVIDERS)[number];

const EnvSchema = z.object({
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: optional,
  BETTER_AUTH_SECRET: optional,
  HAUNT_ENCRYPTION_KEY: optional,
  HAUNT_SIGNUPS_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === undefined || v === "" || v === "1" || v.toLowerCase() === "true"),
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  HAUNT_PROVIDER: z.enum(PROVIDERS).catch("gemini").default("gemini"),
  GEMINI_API_KEY: optional,
  HAUNT_AGENT_MODEL: z.string().default("gemini-3.5-flash-lite"),
  HAUNT_REPORT_MODEL: z.string().default("gemini-3.8-flash"),
  DEEPSEEK_API_KEY: optional,
  DEEPSEEK_MODEL: z.string().default("deepseek-flash"),
  DEEPSEEK_REPORT_MODEL: z.string().default("deepseek-v4-pro"),
  OPENAI_COMPAT_BASE_URL: optional,
  OPENAI_COMPAT_API_KEY: optional,
  OPENAI_COMPAT_MODEL: optional,
  HAUNT_RPM: z.coerce.number().int().min(1).max(600).catch(12).default(12),
  MOCK: bool,
  HAUNT_CACHE: z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? process.env.NODE_ENV !== "production" : v === "1" || v.toLowerCase() === "true")),
  HAUNT_DATA_DIR: z.string().default("./data"),
  HAUNT_ALLOWED_ORIGINS: z.string().default(""),
  HAUNT_HEADFUL: bool,
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

/** Validated server environment. Throws with a readable message on bad values. */
export function env(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export function dataDir(): string {
  return path.resolve(process.cwd(), env().HAUNT_DATA_DIR);
}

let devSecret: string | null = null;

/**
 * Secret used to sign sessions. In development, if none is configured, a random one
 * is generated once and kept in $HAUNT_DATA_DIR/.dev-secret so sessions survive restarts.
 */
export function authSecret(): string {
  const secret = env().BETTER_AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET is required in production. See .env.example.");
  }
  if (devSecret) return devSecret;
  const file = path.join(dataDir(), ".dev-secret");
  if (fs.existsSync(file)) {
    devSecret = fs.readFileSync(file, "utf8").trim();
  } else {
    fs.mkdirSync(dataDir(), { recursive: true });
    devSecret = randomBytes(32).toString("base64url");
    fs.writeFileSync(file, devSecret, { mode: 0o600 });
  }
  return devSecret;
}

export function oauthProviders() {
  const e = env();
  return {
    github: Boolean(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET),
    google: Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET),
  };
}

export function serverAllowedOrigins(): string[] {
  const e = env();
  const list = e.HAUNT_ALLOWED_ORIGINS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set([new URL(e.BETTER_AUTH_URL).origin, ...list])];
}
