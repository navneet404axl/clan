import { describe, expect, it } from "vitest";
import { buildTrends, type MemberSample } from "./trends";

function sample(
  tag: string,
  name: string,
  iso: string,
  trophies: number,
  donations: number,
  received = 0,
): MemberSample {
  return {
    playerTag: tag,
    name,
    capturedAt: new Date(iso),
    trophies,
    donations,
    donationsReceived: received,
  };
}

describe("buildTrends", () => {
  it("flags not-enough-data with a single capture", () => {
    const t = buildTrends([sample("#A", "Ava", "2026-12-14T09:00:00Z", 5000, 100)]);
    expect(t.enoughData).toBe(false);
    expect(t.captureCount).toBe(1);
    expect(t.members[0].trophyChange).toBe(0);
    expect(t.members[0].donationsGiven).toBe(0);
  });

  it("sums positive donation deltas (reset-safe) and nets trophy change", () => {
    const t = buildTrends([
      sample("#A", "Ava", "2026-12-01T00:00:00Z", 5000, 10),
      sample("#A", "Ava", "2026-12-02T00:00:00Z", 5100, 50),
      sample("#A", "Ava", "2026-12-03T00:00:00Z", 5050, 5), // season reset
      sample("#A", "Ava", "2026-12-04T00:00:00Z", 5200, 30),
    ]);
    const ava = t.members.find((m) => m.tag === "#A")!;
    expect(ava.donationsGiven).toBe(65); // (50-10) + (30-5); the reset drop is ignored
    expect(ava.trophyChange).toBe(200);
    expect(ava.trophiesNow).toBe(5200);
    expect(ava.trophySpark).toEqual([5000, 5100, 5050, 5200]);
    expect(t.enoughData).toBe(true);
    expect(t.captureCount).toBe(4);
  });

  it("ranks leaderboards by donations given and by trophy change", () => {
    const t = buildTrends([
      sample("#A", "Ava", "2026-12-10T00:00:00Z", 5000, 0),
      sample("#A", "Ava", "2026-12-11T00:00:00Z", 5300, 200), // +300, gave 200
      sample("#B", "Bo", "2026-12-10T00:00:00Z", 4000, 0),
      sample("#B", "Bo", "2026-12-11T00:00:00Z", 3900, 500), // -100, gave 500
    ]);
    expect(t.topDonors.map((m) => m.tag)).toEqual(["#B", "#A"]);
    expect(t.topClimbers.map((m) => m.tag)).toEqual(["#A", "#B"]);
  });
});
