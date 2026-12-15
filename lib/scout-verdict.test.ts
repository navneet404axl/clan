import { describe, expect, it } from "vitest";
import type { ScoutMetric, ScoutReport } from "./scout";
import { buildVerdict } from "./scout-verdict";

function metric(
  key: ScoutMetric["key"],
  label: string,
  score: number,
  available = true,
): ScoutMetric {
  return { key, label, score, grade: "B", detail: "", available };
}

function report(over: Partial<ScoutReport> = {}): ScoutReport {
  return {
    clanTag: "#C",
    clanName: "Testers",
    clanLevel: 10,
    memberCount: 40,
    overallScore: 55,
    overallGrade: "D",
    metrics: [
      metric("donations", "Donation health", 50),
      metric("roster", "Roster strength", 60),
    ],
    bestPlayer: { tag: "#A", name: "Ava", why: "Top donor" },
    ...over,
  };
}

describe("buildVerdict", () => {
  it("always returns a non-empty hype and roast", () => {
    const v = buildVerdict(report());
    expect(v.hype.trim().length).toBeGreaterThan(0);
    expect(v.roast.trim().length).toBeGreaterThan(0);
  });

  it("hypes a top clan and admits the roast is hard", () => {
    const v = buildVerdict(report({ clanName: "Alpha", overallScore: 92, overallGrade: "A+" }));
    expect(v.hype).toContain("Alpha");
    expect(v.roast.toLowerCase()).toMatch(/hard to roast|peaking/);
  });

  it("roasts a weak clan by name using its worst metric", () => {
    const v = buildVerdict(
      report({
        clanName: "Beta",
        overallScore: 30,
        overallGrade: "F",
        metrics: [
          metric("donations", "Donation health", 15),
          metric("roster", "Roster strength", 65),
        ],
      }),
    );
    expect(v.roast).toContain("Beta");
    expect(v.roast.toLowerCase()).toContain("donation"); // the worst metric
  });

  it("ignores unavailable metrics when picking the worst", () => {
    const v = buildVerdict(
      report({
        overallScore: 30,
        metrics: [
          metric("war", "War consistency", 0, false), // private → ignored
          metric("donations", "Donation health", 70, true),
          metric("roster", "Roster strength", 40, true),
        ],
      }),
    );
    expect(v.roast.toLowerCase()).toContain("roster"); // worst *available* is roster(40)
  });
});
