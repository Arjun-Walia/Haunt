import { describe, expect, it } from "vitest";
import { computeAnalytics } from "./analytics";
import type { Run } from "./types";

const DAY = 864e5;
const NOW = 1_800_000_000_000;

function run(id: string, daysAgo: number): Run {
  return {
    id,
    userId: "u1",
    url: "https://example.com/signup",
    goal: "Sign up",
    status: "done",
    options: {} as Run["options"],
    ghosts: [],
    report: null,
    error: null,
    createdAt: NOW - daysAgo * DAY,
    finishedAt: null,
  };
}

describe("computeAnalytics", () => {
  it("handles a user with no runs", () => {
    const a = computeAnalytics([], "30d", NOW);
    expect(a.totalRuns).toBe(0);
    expect(a.friction).toEqual([]);
    expect(a.dropOff.map((b) => b.count)).toEqual([0, 0, 0, 0, 0]);
  });

  it("counts only runs inside the selected range", () => {
    const runs = [run("a", 1), run("b", 5), run("c", 20), run("d", 90)];
    expect(computeAnalytics(runs, "7d", NOW).totalRuns).toBe(2);
    expect(computeAnalytics(runs, "30d", NOW).totalRuns).toBe(3);
    expect(computeAnalytics(runs, "all", NOW).totalRuns).toBe(4);
  });
});
