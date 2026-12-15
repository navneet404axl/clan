// Minimal shapes for the Clash of Clans API fields we actually use.

export interface CocClan {
  tag: string;
  name: string;
  clanLevel: number;
  members: number;
  clanPoints: number;
  warWins: number;
  warWinStreak: number;
  badgeUrls?: { small: string; medium: string; large: string };
  memberList?: CocMember[];
}

export interface CocMember {
  tag: string;
  name: string;
  role: string;
  expLevel: number;
  trophies: number;
  donations: number;
  donationsReceived: number;
  clanRank: number;
}

export type WarState =
  | "notInWar"
  | "preparation"
  | "inWar"
  | "warEnded"
  | "private";

export interface CocWarAttack {
  attackerTag: string;
  defenderTag: string;
  stars: number;
  destructionPercentage: number;
  order: number;
}

export interface CocWarMember {
  tag: string;
  name: string;
  townhallLevel: number;
  mapPosition: number;
  attacks?: CocWarAttack[];
  opponentAttacks: number;
}

export interface CocWarClan {
  tag?: string;
  name?: string;
  clanLevel?: number;
  stars?: number;
  destructionPercentage?: number;
  attacks?: number;
  members?: CocWarMember[];
}

export interface CocCurrentWar {
  state: WarState;
  teamSize?: number;
  attacksPerMember?: number;
  preparationStartTime?: string;
  startTime?: string;
  endTime?: string;
  clan?: CocWarClan;
  opponent?: CocWarClan;
}

export interface CocPlayer {
  tag: string;
  name: string;
  townHallLevel: number;
  trophies: number;
  expLevel: number;
  role?: string;
  clan?: { tag: string; name: string };
}

export interface CocWarLogClan {
  tag?: string;
  name?: string;
  clanLevel?: number;
  stars?: number;
  destructionPercentage?: number;
  attacks?: number;
  expEarned?: number;
}

/** One entry in a clan's war log. `result` is null for CWL / undecided wars. */
export interface CocWarLogEntry {
  result: "win" | "lose" | "tie" | null;
  endTime?: string;
  teamSize?: number;
  attacksPerMember?: number;
  clan: CocWarLogClan;
  opponent: CocWarLogClan;
}
