// Phase 4 — war accountability.
// Two views, both pure: the CURRENT war (who's used their attacks) and a
// cross-war RECORD that accumulates reliability as battle days get banked.

import type { CocCurrentWar } from "./coc/types";
import { memberStars, warStateLabel } from "./war";

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// --- Current war -----------------------------------------------------------

export interface MemberWarStatus {
  tag: string;
  name: string;
  townhallLevel: number;
  mapPosition: number;
  attacksUsed: number;
  attacksAllowed: number;
  attacksRemaining: number;
  stars: number;
  /** Battle day is underway/over AND this member left an attack unused. */
  missed: boolean;
}

export interface CurrentWarAccountability {
  state: CocCurrentWar["state"];
  stateLabel: string;
  clanName: string;
  teamSize: number;
  attacksPerMember: number;
  /** Attacks count now (battle day started or ended). */
  live: boolean;
  /** Sorted: slackers first on battle day, else by map position. */
  members: MemberWarStatus[];
  /** Members who have left attacks unused on battle day. */
  slackers: MemberWarStatus[];
  attacksUsed: number;
  attacksAvailable: number;
  /** Share of the roster that used ALL their attacks (0 on prep day). */
  participationPct: number;
  startTime: string | null;
  endTime: string | null;
  clanStars: number;
  opponentStars: number;
  result: "win" | "lose" | "tie" | null;
}

export function buildCurrentWarAccountability(
  war: CocCurrentWar,
): CurrentWarAccountability | null {
  if (war.state === "notInWar" || war.state === "private") return null;

  const perMember = war.attacksPerMember ?? 2;
  const roster = war.clan?.members ?? [];
  const live = war.state === "inWar" || war.state === "warEnded";

  const members: MemberWarStatus[] = roster.map((m) => {
    const used = (m.attacks ?? []).length;
    const remaining = Math.max(0, perMember - used);
    return {
      tag: m.tag,
      name: m.name,
      townhallLevel: m.townhallLevel,
      mapPosition: m.mapPosition,
      attacksUsed: used,
      attacksAllowed: perMember,
      attacksRemaining: remaining,
      stars: memberStars(m),
      missed: live && remaining > 0,
    };
  });

  members.sort((a, b) =>
    live
      ? b.attacksRemaining - a.attacksRemaining || a.mapPosition - b.mapPosition
      : a.mapPosition - b.mapPosition,
  );

  const teamSize = war.teamSize ?? roster.length;
  const attacksUsed = members.reduce((s, m) => s + m.attacksUsed, 0);
  const fullyUsed = members.filter((m) => m.attacksRemaining === 0).length;

  let result: CurrentWarAccountability["result"] = null;
  const clanStars = war.clan?.stars ?? 0;
  const opponentStars = war.opponent?.stars ?? 0;
  if (war.state === "warEnded") {
    const clanDest = war.clan?.destructionPercentage ?? 0;
    const oppDest = war.opponent?.destructionPercentage ?? 0;
    result =
      clanStars > opponentStars
        ? "win"
        : clanStars < opponentStars
          ? "lose"
          : clanDest > oppDest
            ? "win"
            : clanDest < oppDest
              ? "lose"
              : "tie";
  }

  return {
    state: war.state,
    stateLabel: warStateLabel(war.state),
    clanName: war.clan?.name ?? "Our clan",
    teamSize,
    attacksPerMember: perMember,
    live,
    members,
    slackers: members.filter((m) => m.missed),
    attacksUsed,
    attacksAvailable: teamSize * perMember,
    participationPct: teamSize ? Math.round((fullyUsed / teamSize) * 100) : 0,
    startTime: war.startTime ?? null,
    endTime: war.endTime ?? null,
    clanStars,
    opponentStars,
    result,
  };
}

// --- Cross-war record ------------------------------------------------------

export interface MemberWarRecord {
  tag: string;
  name: string;
  /** Battle days this member was on the war map for. */
  warsCounted: number;
  attacksUsed: number;
  attacksAvailable: number;
  missedAttacks: number;
  totalStars: number;
  /** Stars per attack actually used. */
  avgStars: number;
  /** attacksUsed / attacksAvailable. */
  participationPct: number;
}

export interface WarRecordSummary {
  /** Distinct wars observed, any state. */
  warsTracked: number;
  /** Wars that reached battle day (attacks were possible). */
  warsCounted: number;
  /** Most reliable first. */
  members: MemberWarRecord[];
}

/** Aggregate a member's war reliability across a list of (deduped) wars. */
export function buildWarRecord(wars: CocCurrentWar[]): WarRecordSummary {
  const counted = wars.filter(
    (w) => w.state === "inWar" || w.state === "warEnded",
  );
  const byMember = new Map<string, MemberWarRecord>();

  for (const war of counted) {
    const perMember = war.attacksPerMember ?? 2;
    for (const m of war.clan?.members ?? []) {
      const rec =
        byMember.get(m.tag) ??
        {
          tag: m.tag,
          name: m.name,
          warsCounted: 0,
          attacksUsed: 0,
          attacksAvailable: 0,
          missedAttacks: 0,
          totalStars: 0,
          avgStars: 0,
          participationPct: 0,
        };
      const used = (m.attacks ?? []).length;
      rec.name = m.name; // keep the most recent name
      rec.warsCounted += 1;
      rec.attacksUsed += used;
      rec.attacksAvailable += perMember;
      rec.missedAttacks += Math.max(0, perMember - used);
      rec.totalStars += memberStars(m);
      byMember.set(m.tag, rec);
    }
  }

  const members = [...byMember.values()]
    .map((r) => ({
      ...r,
      avgStars: r.attacksUsed ? round1(r.totalStars / r.attacksUsed) : 0,
      participationPct: r.attacksAvailable
        ? Math.round((r.attacksUsed / r.attacksAvailable) * 100)
        : 0,
    }))
    .sort(
      (a, b) =>
        b.participationPct - a.participationPct ||
        b.totalStars - a.totalStars ||
        a.name.localeCompare(b.name),
    );

  return {
    warsTracked: wars.length,
    warsCounted: counted.length,
    members,
  };
}
