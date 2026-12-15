import { describe, expect, it } from "vitest";
import type { CocClan, CocMember, CocWarLogEntry } from "./coc/types";
import { gradeFor, scoreClan, type ScoutInput } from "./scout";

function member(tag: string, name: string, trophies: number, donations: number): CocMember {
  return {
    tag,
    name,
    role: "member",
    expLevel: 100,
    trophies,
    donations,
    donationsReceived: 0,
    clanRank: 1,
  };
}

function clan(over: Partial<CocClan> = {}): CocClan {
  return {
    tag: "#C",
    name: "Test Clan",
    clanLevel: 10,
    members: 0,
    clanPoints: 0,
    warWins: 0,
    warWinStreak: 0,
    ...over,
  };
}

function warEntry(result: CocWarLogEntry["result"]): CocWarLogEntry {
  return { result, clan: {}, opponent: {} };
}

function baseInput(over: Partial<ScoutInput> = {}): ScoutInput {
  return {
    clan: clan(),
    members: [member("#A", "Ava", 5000, 1000), member("#B", "Bo", 4000, 0)],
    warLog: null,
    currentWar: null,
    ...over,
  };
}

describe("gradeFor", () => {
  it("maps scores to letter grades", () => {
    expect(gradeFor(95)).toBe("A+");
    expect(gradeFor(72)).toBe("B");
    expect(gradeFor(40)).toBe("F");
  });
});

describe("scoreClan", () => {
  it("marks war consistency unavailable when the war log is private", () => {
    const r = scoreClan(baseInput({ warLog: null }));
    const war = r.metrics.find((m) => m.key === "war")!;
    expect(war.available).toBe(false);
    expect(war.detail).toMatch(/private/i);
  });

  it("scores war consistency from the win rate", () => {
    const r = scoreClan(
      baseInput({
        warLog: [
          warEntry("win"),
          warEntry("win"),
          warEntry("win"),
          warEntry("lose"),
          warEntry("lose"),
        ],
      }),
    );
    const war = r.metrics.find((m) => m.key === "war")!;
    expect(war.available).toBe(true);
    expect(war.score).toBe(60); // 3 of 5 decided
  });

  it("scores donation health from the share of members donating", () => {
    const don = scoreClan(baseInput()).metrics.find((m) => m.key === "donations")!;
    expect(don.score).toBe(50); // 1 of 2 donating
  });

  it("crowns the strongest member and explains why", () => {
    const best = scoreClan(baseInput()).bestPlayer;
    expect(best?.name).toBe("Ava");
    expect(best?.why).toMatch(/donor|trophies/i);
  });

  it("overall averages only the available metrics", () => {
    const r = scoreClan(baseInput({ warLog: null }));
    const available = r.metrics.filter((m) => m.available);
    expect(available).toHaveLength(3); // donations, roster, activity (war private)
    const manual = Math.round(available.reduce((s, m) => s + m.score, 0) / available.length);
    expect(r.overallScore).toBe(manual);
  });
});
