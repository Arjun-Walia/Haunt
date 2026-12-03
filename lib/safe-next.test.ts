import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/dashboard/runs/abc?tab=report")).toBe("/dashboard/runs/abc?tab=report");
  });

  it.each(["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "dashboard", ""])("rejects %j", (value) => {
    expect(safeNext(value)).toBe("/dashboard");
  });

  it("uses the first value of a repeated query param", () => {
    expect(safeNext(["/runs/1", "//evil.com"])).toBe("/runs/1");
  });

  it("falls back when missing, with a custom fallback", () => {
    expect(safeNext(undefined, "/home")).toBe("/home");
  });
});
