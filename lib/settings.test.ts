import { describe, expect, it } from "vitest";
import { withoutSecrets, type EffectiveSettings } from "./settings";

const effective: EffectiveSettings = {
  provider: "deepseek",
  geminiApiKey: "gemini-secret-value",
  deepseekApiKey: "deepseek-secret-value",
  deepseekModel: "deepseek-flash",
  deepseekReportModel: "deepseek-v4-pro",
  openaiApiKey: "openai-secret-value",
  openaiBaseUrl: "https://api.example.com/v1",
  openaiModel: "some-model",
  agentModel: "gemini-3.5-flash-lite",
  reportModel: "gemini-3.8-flash",
  maxSteps: 12,
  rpm: 12,
  viewport: "desktop",
  network: "fast",
  allowedOrigins: ["http://localhost:3000", "https://staging.example.com"],
  userAllowedOrigins: ["https://staging.example.com"],
  headful: false,
  mock: false,
};

describe("withoutSecrets", () => {
  it("drops every API key and the merged allowlist", () => {
    const view = withoutSecrets(effective);
    expect(view).not.toHaveProperty("geminiApiKey");
    expect(view).not.toHaveProperty("deepseekApiKey");
    expect(view).not.toHaveProperty("openaiApiKey");
    expect(view).not.toHaveProperty("allowedOrigins");
  });

  it("never lets a key value reach the browser payload", () => {
    const payload = JSON.stringify(withoutSecrets(effective));
    expect(payload).not.toContain("secret-value");
  });

  it("keeps the settings the form needs", () => {
    const view = withoutSecrets(effective);
    expect(view).toMatchObject({
      provider: "deepseek",
      deepseekModel: "deepseek-flash",
      deepseekReportModel: "deepseek-v4-pro",
      openaiBaseUrl: "https://api.example.com/v1",
      maxSteps: 12,
      userAllowedOrigins: ["https://staging.example.com"],
    });
  });

  it("does not change its input", () => {
    const copy = structuredClone(effective);
    withoutSecrets(effective);
    expect(effective).toEqual(copy);
  });
});
