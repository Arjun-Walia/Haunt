import "server-only";
import { z } from "zod";
import { decrypt, encrypt, maskSecret } from "./crypto";
import { query } from "./db";
import { env, PROVIDERS, serverAllowedOrigins, type ProviderId } from "./env";

const originSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    try {
      const u = new URL(v);
      if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("scheme");
      return u.origin;
    } catch {
      ctx.addIssue({ code: "custom", message: `"${v}" is not an http(s) origin` });
      return z.NEVER;
    }
  });

/** What we store (encrypted) per user. Every field optional: missing = use server default. */
const StoredSettingsSchema = z.object({
  provider: z.enum(PROVIDERS).optional(),
  geminiApiKey: z.string().optional(),
  deepseekApiKey: z.string().optional(),
  openaiApiKey: z.string().optional(),
  openaiBaseUrl: z.string().url().optional(),
  openaiModel: z.string().optional(),
  deepseekModel: z.string().optional(),
  deepseekReportModel: z.string().optional(),
  agentModel: z.string().optional(),
  reportModel: z.string().optional(),
  maxSteps: z.number().int().min(3).max(40).optional(),
  rpm: z.number().int().min(1).max(600).optional(),
  viewport: z.enum(["desktop", "mobile"]).optional(),
  network: z.enum(["fast", "slow-3g"]).optional(),
  allowedOrigins: z.array(z.string()).optional(),
  headful: z.boolean().optional(),
  mock: z.boolean().optional(),
});
type StoredSettings = z.infer<typeof StoredSettingsSchema>;

const SECRET_FIELDS = ["geminiApiKey", "deepseekApiKey", "openaiApiKey"] as const;
type SecretField = (typeof SECRET_FIELDS)[number];

/** Body accepted by PUT /api/settings. Secret fields: omitted or "" keeps, null clears. */
export const SettingsUpdateSchema = z.object({
  provider: z.enum(PROVIDERS).nullable().optional(),
  geminiApiKey: z.string().trim().max(400).nullable().optional(),
  deepseekApiKey: z.string().trim().max(400).nullable().optional(),
  openaiApiKey: z.string().trim().max(400).nullable().optional(),
  openaiBaseUrl: z.union([z.literal(""), z.string().trim().url()]).nullable().optional(),
  openaiModel: z.string().trim().max(120).nullable().optional(),
  deepseekModel: z.string().trim().max(120).nullable().optional(),
  deepseekReportModel: z.string().trim().max(120).nullable().optional(),
  agentModel: z.string().trim().max(120).nullable().optional(),
  reportModel: z.string().trim().max(120).nullable().optional(),
  maxSteps: z.number().int().min(3).max(40).nullable().optional(),
  rpm: z.number().int().min(1).max(600).nullable().optional(),
  viewport: z.enum(["desktop", "mobile"]).nullable().optional(),
  network: z.enum(["fast", "slow-3g"]).nullable().optional(),
  allowedOrigins: z.array(originSchema).max(50).nullable().optional(),
  headful: z.boolean().nullable().optional(),
  mock: z.boolean().nullable().optional(),
});
export type SettingsUpdate = z.infer<typeof SettingsUpdateSchema>;

/** Fully resolved settings the run engine uses. Server-only: contains raw keys. */
export interface EffectiveSettings {
  provider: ProviderId;
  geminiApiKey?: string;
  deepseekApiKey?: string;
  deepseekModel: string;
  deepseekReportModel: string;
  openaiApiKey?: string;
  openaiBaseUrl?: string;
  openaiModel?: string;
  agentModel: string;
  reportModel: string;
  maxSteps: number;
  rpm: number;
  viewport: "desktop" | "mobile";
  network: "fast" | "slow-3g";
  allowedOrigins: string[];
  userAllowedOrigins: string[];
  headful: boolean;
  mock: boolean;
}

type Source = "you" | "server" | "none";

/** Safe to send to the browser: no raw secrets. */
export interface SettingsView {
  values: Omit<EffectiveSettings, SecretField | "allowedOrigins">;
  secrets: Record<SecretField, { masked: string | null; source: Source }>;
  serverAllowedOrigins: string[];
  providerReady: boolean;
  providerProblem: string | null;
}

/** The settings that may be shown in the browser: everything except raw keys and the merged allowlist. */
export function withoutSecrets(eff: EffectiveSettings): SettingsView["values"] {
  const hidden = new Set<string>([...SECRET_FIELDS, "allowedOrigins"]);
  return Object.fromEntries(Object.entries(eff).filter(([key]) => !hidden.has(key))) as SettingsView["values"];
}

async function readStored(userId: string): Promise<StoredSettings> {
  const [row] = await query<{ payload: string }>("SELECT payload FROM user_settings WHERE user_id = $1", [userId]);
  if (!row) return {};
  try {
    return StoredSettingsSchema.parse(JSON.parse(decrypt(row.payload)));
  } catch (err) {
    console.error(`[settings] could not read settings for ${userId}; using defaults`, err);
    return {};
  }
}

async function writeStored(userId: string, value: StoredSettings): Promise<void> {
  const payload = encrypt(JSON.stringify(StoredSettingsSchema.parse(value)));
  await query(
    `INSERT INTO user_settings (user_id, payload, updated_at) VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    [userId, payload, Date.now()],
  );
}

export async function getEffectiveSettings(userId: string): Promise<EffectiveSettings> {
  return resolveSettings(await readStored(userId));
}

function resolveSettings(s: StoredSettings): EffectiveSettings {
  const e = env();
  const userAllowedOrigins = s.allowedOrigins ?? [];
  return {
    provider: e.MOCK || s.mock ? "mock" : (s.provider ?? e.HAUNT_PROVIDER),
    geminiApiKey: s.geminiApiKey ?? e.GEMINI_API_KEY,
    deepseekApiKey: s.deepseekApiKey ?? e.DEEPSEEK_API_KEY,
    deepseekModel: s.deepseekModel ?? e.DEEPSEEK_MODEL,
    deepseekReportModel: s.deepseekReportModel ?? e.DEEPSEEK_REPORT_MODEL,
    openaiApiKey: s.openaiApiKey ?? e.OPENAI_COMPAT_API_KEY,
    openaiBaseUrl: s.openaiBaseUrl ?? e.OPENAI_COMPAT_BASE_URL,
    openaiModel: s.openaiModel ?? e.OPENAI_COMPAT_MODEL,
    agentModel: s.agentModel ?? e.HAUNT_AGENT_MODEL,
    reportModel: s.reportModel ?? e.HAUNT_REPORT_MODEL,
    maxSteps: s.maxSteps ?? 12,
    rpm: s.rpm ?? e.HAUNT_RPM,
    viewport: s.viewport ?? "desktop",
    network: s.network ?? "fast",
    allowedOrigins: [...new Set([...serverAllowedOrigins(), ...userAllowedOrigins])],
    userAllowedOrigins,
    headful: s.headful ?? e.HAUNT_HEADFUL,
    mock: Boolean(e.MOCK || s.mock),
  };
}

/** The model that drives ghost steps for the chosen provider. */
export function agentModelFor(s: EffectiveSettings): string {
  switch (s.provider) {
    case "mock":
      return "scripted";
    case "deepseek":
      return s.deepseekModel;
    case "openai-compatible":
      return s.openaiModel ?? "";
    case "gemini":
      return s.agentModel;
  }
}

/** Returns null when the chosen provider can run, otherwise a human-readable reason. */
export function providerProblem(s: EffectiveSettings): string | null {
  switch (s.provider) {
    case "mock":
      return null;
    case "gemini":
      return s.geminiApiKey ? null : "Add a Gemini API key, or switch on mock mode.";
    case "deepseek":
      return s.deepseekApiKey ? null : "Add a DeepSeek API key, or pick another provider.";
    case "openai-compatible":
      if (!s.openaiBaseUrl || !s.openaiApiKey || !s.openaiModel) {
        return "OpenAI-compatible needs a base URL, an API key and a model name.";
      }
      return null;
  }
}

export async function getSettingsView(userId: string): Promise<SettingsView> {
  const stored = await readStored(userId);
  const eff = resolveSettings(stored);
  const secret = (field: SecretField): SettingsView["secrets"][SecretField] => {
    const value = eff[field];
    const source: Source = stored[field] ? "you" : value ? "server" : "none";
    return { masked: maskSecret(value), source };
  };
  const values = withoutSecrets(eff);
  const problem = providerProblem(eff);
  return {
    values,
    secrets: {
      geminiApiKey: secret("geminiApiKey"),
      deepseekApiKey: secret("deepseekApiKey"),
      openaiApiKey: secret("openaiApiKey"),
    },
    serverAllowedOrigins: serverAllowedOrigins(),
    providerReady: problem === null,
    providerProblem: problem,
  };
}

export async function updateSettings(userId: string, update: SettingsUpdate): Promise<SettingsView> {
  const current = await readStored(userId);
  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(update)) {
    if (value === undefined) continue;
    const isSecret = (SECRET_FIELDS as readonly string[]).includes(key);
    if (isSecret && value === "") continue; // blank secret field = keep the stored one
    if (value === null || value === "") {
      delete next[key];
      continue;
    }
    next[key] = value;
  }
  await writeStored(userId, next as StoredSettings);
  return getSettingsView(userId);
}
