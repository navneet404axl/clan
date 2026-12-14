import { describe, expect, it } from "vitest";
import type { CocCurrentWar, CocWarMember } from "./coc/types";
import { buildCurrentWarAccountability, buildWarRecord } from "./war-accountability";

function member(
  tag: string,
  name: string,
  mapPosition: number,
  attacks: Array<{ stars: number; dest: number }> = [],
  townhallLevel = 14,
): CocWarMember {
  return {
    tag,
    name,
    townhallLevel,
    mapPosition,
    opponentAttacks: 0,
    attacks: attacks.map((a, i) => ({
      attackerTag: tag,
      defenderTag: `#D${i}`,
      stars: a.stars,
      destructionPercentage: a.dest,
      order: i + 1,
    })),
  };
}

function war(
  state: CocCurrentWar["state"],
  members: CocWarMember[],
  opts: {
    teamSize?: number;
    attacksPerMember?: number;
    clanStars?: number;
    opponentStars?: number;
    clanDest?: number;
    oppDest?: number;
  } = {},
): CocCurrentWar {
  return {
    state,
    teamSize: opts.teamSize ?? members.length,
    attacksPerMember: opts.attacksPerMember ?? 2,
    clan: {
      name: "Anti Positron",
      members,
      stars: opts.clanStars,
      destructionPercentage: opts.clanDest,
    },
    opponent: {
      name: "Rivals",
      stars: opts.opponentStars,
      destructionPercentage: opts.oppDest,
      members: [],
    },
  };
}

describe("buildCurrentWarAccountability", () => {
  it("returns null when there is no war to show", () => {
    expect(buildCurrentWarAccountability(war("notInWar", []))).toBeNull();
    expect(buildCurrentWarAccountability({ state: "private" })).toBeNull();
  });

  it("prep day: nothing counted, nobody missed, sorted by map position", () => {
    const acc = buildCurrentWarAccountability(
      war("preparation", [member("#B", "Bo", 2), member("#A", "Ava", 1)]),
    )!;
    expect(acc.live).toBe(false);
    expect(acc.members.map((m) => m.mapPosition)).toEqual([1, 2]);
    expect(acc.slackers).toHaveLength(0);
    expect(acc.participationPct).toBe(0);
    expect(acc.members.every((m) => m.missed === false)).toBe(true);
  });

  it("battle day: counts attacks, flags unused, slackers float to the top", () => {
    const acc = buildCurrentWarAccountability(
      war("inWar", [
        member("#A", "Ava", 1, [{ stars: 3, dest: 100 }, { stars: 2, dest: 80 }]), // both used
        member("#B", "Bo", 2, [{ stars: 1, dest: 40 }]), // 1 left
        member("#C", "Cy", 3, []), // 2 left
      ]),
    )!;
    expect(acc.live).toBe(true);
    expect(acc.attacksUsed).toBe(3);
    expect(acc.attacksAvailable).toBe(6);
    expect(acc.members.map((m) => m.name)).toEqual(["Cy", "Bo", "Ava"]);
    expect(acc.slackers.map((m) => m.name)).toEqual(["Cy", "Bo"]);
    expect(acc.participationPct).toBe(33); // 1 of 3 fully used their attacks
    const ava = acc.members.find((m) => m.name === "Ava")!;
    expect(ava.stars).toBe(5);
    expect(ava.missed).toBe(false);
  });

  it("war ended: result decided by stars, then destruction", () => {
    const won = buildCurrentWarAccountability(
      war("warEnded", [member("#A", "Ava", 1, [{ stars: 3, dest: 100 }])], {
        clanStars: 30,
        opponentStars: 25,
      }),
    )!;
    expect(won.result).toBe("win");

    const lostOnDestruction = buildCurrentWarAccountability(
      war("warEnded", [member("#A", "Ava", 1)], {
        clanStars: 20,
        opponentStars: 20,
        clanDest: 90,
        oppDest: 95,
      }),
    )!;
    expect(lostOnDestruction.result).toBe("lose");
  });
});

describe("buildWarRecord", () => {
  it("aggregates each member across battle days and ignores prep-only wars", () => {
    const war1 = war("warEnded", [
      member("#A", "Ava", 1, [{ stars: 3, dest: 100 }, { stars: 3, dest: 100 }]),
      member("#B", "Bo", 2, [{ stars: 2, dest: 70 }]), // missed 1
    ]);
    const war2 = war("inWar", [
      member("#A", "Ava", 1, [{ stars: 2, dest: 80 }]), // missed 1
      member("#B", "Bo", 2, []), // missed 2
    ]);
    const prep = war("preparation", [member("#A", "Ava", 1)]); // not counted

    const rec = buildWarRecord([war2, war1, prep]);
    expect(rec.warsTracked).toBe(3);
    expect(rec.warsCounted).toBe(2);

    const ava = rec.members.find((m) => m.tag === "#A")!;
    expect(ava.warsCounted).toBe(2);
    expect(ava.attacksUsed).toBe(3);
    expect(ava.attacksAvailable).toBe(4);
    expect(ava.missedAttacks).toBe(1);
    expect(ava.totalStars).toBe(8);
    expect(ava.participationPct).toBe(75);

    const bo = rec.members.find((m) => m.tag === "#B")!;
    expect(bo.attacksUsed).toBe(1);
    expect(bo.missedAttacks).toBe(3);

    // most reliable first
    expect(rec.members.map((m) => m.tag)).toEqual(["#A", "#B"]);
  });
});
