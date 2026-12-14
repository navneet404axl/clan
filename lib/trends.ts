// Phase 4 (slice 2) — member trends from the banked snapshot series.
// Pure: feed it MemberSnapshot samples, get per-member deltas + leaderboards.
// CoC `donations` resets to 0 each season, so "given" sums only positive
// deltas between consecutive snapshots — the reset drop is ignored, not
// counted as negative.

export interface MemberSample {
  playerTag: string;
  name: string;
  capturedAt: Date;
  trophies: number;
  donations: number;
  donationsReceived: number;
}

export interface MemberTrend {
  tag: string;
  name: string;
  samples: number;
  trophiesNow: number;
  trophyChange: number;
  donationsGiven: number;
  donationsReceivedTotal: number;
  /** Trophy values over the window, for a sparkline. */
  trophySpark: number[];
}

export interface TrendsSummary {
  windowStart: Date | null;
  windowEnd: Date | null;
  captureCount: number;
  enoughData: boolean;
  members: MemberTrend[];
  topDonors: MemberTrend[];
  topClimbers: MemberTrend[];
}

function sumPositiveDeltas(values: number[]): number {
  let total = 0;
  for (let i = 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    if (d > 0) total += d;
  }
  return total;
}

export function buildTrends(samples: MemberSample[]): TrendsSummary {
  const byMember = new Map<string, MemberSample[]>();
  const captureTimes = new Set<number>();

  for (const s of samples) {
    captureTimes.add(s.capturedAt.getTime());
    const arr = byMember.get(s.playerTag);
    if (arr) arr.push(s);
    else byMember.set(s.playerTag, [s]);
  }

  const members: MemberTrend[] = [];
  for (const [tag, arr] of byMember) {
    arr.sort((a, b) => a.capturedAt.getTime() - b.capturedAt.getTime());
    const first = arr[0];
    const last = arr[arr.length - 1];
    members.push({
      tag,
      name: last.name,
      samples: arr.length,
      trophiesNow: last.trophies,
      trophyChange: last.trophies - first.trophies,
      donationsGiven: sumPositiveDeltas(arr.map((s) => s.donations)),
      donationsReceivedTotal: sumPositiveDeltas(arr.map((s) => s.donationsReceived)),
      trophySpark: arr.map((s) => s.trophies),
    });
  }

  members.sort((a, b) => a.name.localeCompare(b.name));

  const times = [...captureTimes].sort((a, b) => a - b);
  const topDonors = [...members]
    .sort((a, b) => b.donationsGiven - a.donationsGiven)
    .slice(0, 5);
  const topClimbers = [...members]
    .sort((a, b) => b.trophyChange - a.trophyChange)
    .slice(0, 5);

  return {
    windowStart: times.length ? new Date(times[0]) : null,
    windowEnd: times.length ? new Date(times[times.length - 1]) : null,
    captureCount: times.length,
    enoughData: times.length >= 2,
    members,
    topDonors,
    topClimbers,
  };
}
