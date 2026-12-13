import type { CocCurrentWar, CocWarMember } from "./coc/types";
import { parseCocDate } from "./poller";

export interface WarRosterEntry {
  tag: string;
  name: string;
  townhallLevel: number;
  mapPosition: number;
  attacksUsed: number;
  attacksAllowed: number;
  starsEarned: number;
  attacksRemaining: number;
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

function buildRoster(members: CocWarMember[], attacksAllowed: number): WarRosterEntry[] {
  return members
    .map((m) => {
      const attacksUsed = (m.attacks ?? []).length;
      return {
        tag: m.tag,
        name: m.name,
        townhallLevel: m.townhallLevel,
        mapPosition: m.mapPosition,
        attacksUsed,
        attacksAllowed,
        starsEarned: memberStars(m),
        attacksRemaining: Math.max(0, attacksAllowed - attacksUsed),
      };
    })
    .sort((a, b) => a.mapPosition - b.mapPosition);
}

/** Build the war-room view model. Returns null when there's no war to show. */
export function buildWarView(war: CocCurrentWar): WarView | null {
  if (war.state === "notInWar" || war.state === "private") return null;

  const perMember = war.attacksPerMember ?? 2;
  const roster = buildRoster(war.clan?.members ?? [], perMember);
  const opponentRoster = buildRoster(war.opponent?.members ?? [], perMember);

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
