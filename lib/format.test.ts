import { describe, expect, it } from "vitest";
import { durationLabel, shortUrl, timeAgo } from "./format";

describe("timeAgo", () => {
  const now = 1_000_000_000_000;
  it.each([
    [10_000, "just now"],
    [5 * 60_000, "5 min ago"],
    [3 * 3_600_000, "3 h ago"],
    [24 * 3_600_000, "yesterday"],
    [3 * 24 * 3_600_000, "3 days ago"],
  ])("%i ms ago → %s", (ago, label) => {
    expect(timeAgo(now - ago, now)).toBe(label);
  });

  it("never shows a negative age for clock skew", () => {
    expect(timeAgo(now + 60_000, now)).toBe("just now");
  });
});

describe("shortUrl", () => {
  it("drops the scheme and a bare slash", () => {
    expect(shortUrl("https://example.com/")).toBe("example.com");
    expect(shortUrl("http://localhost:3000/playground")).toBe("localhost:3000/playground");
  });

  it("returns non-URLs unchanged", () => {
    expect(shortUrl("not a url")).toBe("not a url");
  });
});

describe("durationLabel", () => {
  it("formats seconds and minutes", () => {
    expect(durationLabel(0, 42_000)).toBe("42s");
    expect(durationLabel(0, 164_000)).toBe("2m 44s");
    expect(durationLabel(0, null)).toBe("—");
  });
});
