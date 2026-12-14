import { describe, it, expect } from "vitest";
import { buildWarView, formatTimeLeft, warCountdown, warStateLabel } from "./war";
import type { CocCurrentWar } from "./coc/types";

const war: CocCurrentWar = {
  state: "inWar",
  teamSize: 2,
  attacksPerMember: 2,
  endTime: "20260115T120000.000Z",
  clan: {
    name: "Us",
    stars: 5,
    destructionPercentage: 70,
    members: [
      {
        tag: "#A",
        name: "Alice",
        townhallLevel: 15,
        mapPosition: 2,
        opponentAttacks: 0,
        attacks: [{ attackerTag: "#A", defenderTag: "#O1", stars: 3, destructionPercentage: 100, order: 1 }],
      },
      { tag: "#B", name: "Bob", townhallLevel: 14, mapPosition: 1, opponentAttacks: 0, attacks: [] },
    ],
  },
  opponent: {
    name: "Them",
    stars: 3,
    destructionPercentage: 60,
    members: [
      { tag: "#O1", name: "Opp1", townhallLevel: 15, mapPosition: 1, opponentAttacks: 0, attacks: [] },
    ],
  },
};

describe("buildWarView", () => {
  it("sorts the roster by map position and computes attacks + stars", () => {
    const v = buildWarView(war)!;
    expect(v.roster.map((r) => r.name)).toEqual(["Bob", "Alice"]);
    const alice = v.roster.find((r) => r.name === "Alice")!;
    expect(alice.attacksUsed).toBe(1);
    expect(alice.starsEarned).toBe(3);
    expect(alice.attacksRemaining).toBe(1);
  });

  it("flags every member who still has an attack left", () => {
    const v = buildWarView(war)!;
    expect(v.notAttacked.map((r) => r.name).sort()).toEqual(["Alice", "Bob"]);
  });

  it("builds the opponent roster from the same payload", () => {
    const v = buildWarView(war)!;
    expect(v.opponentRoster).toHaveLength(1);
    expect(v.opponentRoster[0].name).toBe("Opp1");
  });

  it("resolves each attack to the base it hit", () => {
    const v = buildWarView(war)!;
    const alice = v.roster.find((r) => r.name === "Alice")!;
    expect(alice.attacks).toHaveLength(1);
    expect(alice.attacks[0]).toMatchObject({ targetPosition: 1, targetName: "Opp1", stars: 3 });
  });

  it("returns null when not in a war", () => {
    expect(buildWarView({ state: "notInWar" })).toBeNull();
    expect(buildWarView({ state: "private" })).toBeNull();
  });
});

describe("warStateLabel", () => {
  it("labels the key states", () => {
    expect(warStateLabel("inWar")).toBe("Battle Day");
    expect(warStateLabel("preparation")).toBe("Prep Day");
  });
});

describe("formatTimeLeft", () => {
  it("formats hours and minutes", () => {
    const now = new Date("2026-01-15T10:00:00Z");
    expect(formatTimeLeft("20260115T120000.000Z", now)).toBe("2h 0m");
  });

  it("returns null once the end time has passed", () => {
    const now = new Date("2026-01-15T13:00:00Z");
    expect(formatTimeLeft("20260115T120000.000Z", now)).toBeNull();
  });
});

describe("warCountdown", () => {
  const now = new Date("2026-01-14T12:00:00Z");

  it("prep day counts down to battle-day start", () => {
    const c = warCountdown(
      { state: "preparation", startTime: "20260115T073000.000Z", endTime: "20260116T073000.000Z" },
      now,
    );
    expect(c).toEqual({ value: "19h 30m", label: "until battle day" });
  });

  it("battle day counts down to the war end", () => {
    const c = warCountdown(
      { state: "inWar", startTime: "20260113T120000.000Z", endTime: "20260115T073000.000Z" },
      now,
    );
    expect(c).toEqual({ value: "19h 30m", label: "left" });
  });

  it("has no countdown once the war has ended", () => {
    expect(
      warCountdown({ state: "warEnded", startTime: null, endTime: "20260115T073000.000Z" }, now),
    ).toBeNull();
  });
});
