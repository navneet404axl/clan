import type { CocCurrentWar, CocWarMember } from "./coc/types";
import { parseCocDate } from "./poller";

export interface WarAttackResult {
  /** Map position + name of the base that was hit (on the other side). */
  targetPosition: number;
  targetName: string;
  stars: number;
  destructionPercentage: number;
}

export interface WarRosterEntry {
  tag: string;
  name: string;
  townhallLevel: number;
  mapPosition: number;
  attacksUsed: number;
  attacksAllowed: number;
  starsEarned: number;
  attacksRemaining: number;
  /** This member's attacks, each resolved to the base they hit (ordered). */
  attacks: WarAttackResult[];
}

export interface WarView {
  state: CocCurrentWar["state"];
  stateLabel: string;
  clanName: string;
  opponentName: string;
  clanStars: number;
  opponentStars: number;
  clanDestruction: number;
  opponentDestruction: number;
  teamSize: number;
  attacksPerMember: number;
  startTime: string | null;
  endTime: string | null;
  roster: WarRosterEntry[];
  opponentRoster: WarRosterEntry[];
  /** Our members who still have at least one attack left. */
  notAttacked: WarRosterEntry[];
}

export function warStateLabel(state: CocCurrentWar["state"]): string {
  switch (state) {
    case "inWar":
      return "Battle Day";
    case "preparation":
      return "Prep Day";
    case "warEnded":
      return "War Ended";
    case "private":
      return "War log is private";
    default:
      return "Not in war";
  }
}

export function memberStars(m: CocWarMember): number {
  return (m.attacks ?? []).reduce((sum, a) => sum + a.stars, 0);
}

type TagIndex = Map<string, { name: string; mapPosition: number }>;

function indexByTag(members: CocWarMember[]): TagIndex {
  const idx: TagIndex = new Map();
  for (const m of members) idx.set(m.tag, { name: m.name, mapPosition: m.mapPosition });
  return idx;
}

/** Build one side's roster, resolving each attack's defender via the other side's index. */
function buildRoster(
  members: CocWarMember[],
  attacksAllowed: number,
  targets: TagIndex,
): WarRosterEntry[] {
  return members
    .map((m) => {
      const raw = m.attacks ?? [];
      const attacks: WarAttackResult[] = raw
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((a) => {
          const t = targets.get(a.defenderTag);
          return {
            targetPosition: t?.mapPosition ?? 0,
            targetName: t?.name ?? "?",
            stars: a.stars,
            destructionPercentage: a.destructionPercentage,
          };
        });
      return {
        tag: m.tag,
        name: m.name,
        townhallLevel: m.townhallLevel,
        mapPosition: m.mapPosition,
        attacksUsed: raw.length,
        attacksAllowed,
        starsEarned: memberStars(m),
        attacksRemaining: Math.max(0, attacksAllowed - raw.length),
        attacks,
      };
    })
    .sort((a, b) => a.mapPosition - b.mapPosition);
}

/** Build the war-room view model. Returns null when there's no war to show. */
export function buildWarView(war: CocCurrentWar): WarView | null {
  if (war.state === "notInWar" || war.state === "private") return null;

  const perMember = war.attacksPerMember ?? 2;
  const clanMembers = war.clan?.members ?? [];
  const oppMembers = war.opponent?.members ?? [];
  const clanIndex = indexByTag(clanMembers);
  const oppIndex = indexByTag(oppMembers);

  // Our attacks hit opponent bases (resolve via oppIndex); theirs hit ours (resolve via clanIndex).
  const roster = buildRoster(clanMembers, perMember, oppIndex);
  const opponentRoster = buildRoster(oppMembers, perMember, clanIndex);

  return {
    state: war.state,
    stateLabel: warStateLabel(war.state),
    clanName: war.clan?.name ?? "Our clan",
    opponentName: war.opponent?.name ?? "Opponent",
    clanStars: war.clan?.stars ?? 0,
    opponentStars: war.opponent?.stars ?? 0,
    clanDestruction: war.clan?.destructionPercentage ?? 0,
    opponentDestruction: war.opponent?.destructionPercentage ?? 0,
    teamSize: war.teamSize ?? roster.length,
    attacksPerMember: perMember,
    startTime: war.startTime ?? null,
    endTime: war.endTime ?? null,
    roster,
    opponentRoster,
    notAttacked: roster.filter((r) => r.attacksRemaining > 0),
  };
}

/** Human "time left" until a CoC endTime. Returns null if missing/past/invalid. */
export function formatTimeLeft(endTime: string | null, now: Date = new Date()): string | null {
  if (!endTime) return null;
  const end = parseCocDate(endTime);
  if (!end) return null;
  const ms = end.getTime() - now.getTime();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export interface WarCountdown {
  value: string;
  label: string;
}

/** What the war is counting down to, by state: prep → battle-day start, inWar → war end. */
export function warCountdown(
  war: { state: CocCurrentWar["state"]; startTime: string | null; endTime: string | null },
  now: Date = new Date(),
): WarCountdown | null {
  if (war.state === "preparation") {
    const value = formatTimeLeft(war.startTime, now);
    return value ? { value, label: "until battle day" } : null;
  }
  if (war.state === "inWar") {
    const value = formatTimeLeft(war.endTime, now);
    return value ? { value, label: "left" } : null;
  }
  return null;
}
