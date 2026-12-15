// Scout any clan — turn one live fetch of a public clan into a report card.
// Pure and testable: feed it the fetched data, get scored metrics back.
// We don't bank other clans' history, so every metric works off a single
// snapshot and degrades gracefully when war log / current war are private.

import type { CocClan, CocCurrentWar, CocMember, CocWarLogEntry } from "./coc/types";

export interface ScoutInput {
  clan: CocClan;
  members: CocMember[];
  /** null = war log is private/unavailable. */
  warLog: CocWarLogEntry[] | null;
  /** null or { state: "private" } = current war unavailable. */
  currentWar: CocCurrentWar | null;
}

export interface ScoutMetric {
  key: "war" | "donations" | "roster" | "activity";
  label: string;
  score: number; // 0-100
  grade: string;
  detail: string;
  available: boolean;
}

export interface ScoutBestPlayer {
  tag: string;
  name: string;
  why: string;
}

export interface ScoutReport {
  clanTag: string;
  clanName: string;
  clanLevel: number;
  memberCount: number;
  overallScore: number;
  overallGrade: string;
  metrics: ScoutMetric[];
  bestPlayer: ScoutBestPlayer | null;
}

export function gradeFor(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

const clamp = (n: number): number => Math.max(0, Math.min(100, Math.round(n)));
const pctLabel = (ratio: number): number => Math.round(ratio * 100);

function warMetric(input: ScoutInput): ScoutMetric {
  const base = { key: "war" as const, label: "War consistency" };
  if (!input.warLog || input.warLog.length === 0) {
    return { ...base, score: 0, grade: "–", detail: "War log is private", available: false };
  }
  const decided = input.warLog.filter(
    (w) => w.result === "win" || w.result === "lose" || w.result === "tie",
  );
  if (decided.length === 0) {
    return { ...base, score: 0, grade: "–", detail: "No recent decided wars", available: false };
  }
  const wins = decided.filter((w) => w.result === "win").length;
  const streak = input.clan.warWinStreak ?? 0;
  const score = clamp((wins / decided.length) * 100);
  const detail = `Won ${wins} of last ${decided.length} wars${
    streak > 0 ? ` · ${streak}-win streak` : ""
  }`;
  return { ...base, score, grade: gradeFor(score), detail, available: true };
}

function donationMetric(input: ScoutInput): ScoutMetric {
  const base = { key: "donations" as const, label: "Donation health" };
  const n = input.members.length;
  if (n === 0) return { ...base, score: 0, grade: "–", detail: "No members", available: false };
  const donating = input.members.filter((m) => m.donations > 0).length;
  const avg = Math.round(input.members.reduce((s, m) => s + m.donations, 0) / n);
  const score = clamp((donating / n) * 100);
  return {
    ...base,
    score,
    grade: gradeFor(score),
    detail: `${pctLabel(donating / n)}% donating · avg ${avg} given`,
    available: true,
  };
}

function rosterMetric(input: ScoutInput): ScoutMetric {
  const base = { key: "roster" as const, label: "Roster strength" };
  const n = input.members.length;
  if (n === 0) return { ...base, score: 0, grade: "–", detail: "No members", available: false };
  const avgTrophies = Math.round(input.members.reduce((s, m) => s + m.trophies, 0) / n);
  const trophyScore = Math.min(100, avgTrophies / 55); // ~5500 avg trophies ≈ 100
  const fullness = (n / 50) * 100;
  const score = clamp(trophyScore * 0.75 + fullness * 0.25);
  return {
    ...base,
    score,
    grade: gradeFor(score),
    detail: `Avg ${avgTrophies} trophies · ${n}/50 members`,
    available: true,
  };
}

function activityMetric(input: ScoutInput): ScoutMetric {
  const base = { key: "activity" as const, label: "Activity" };
  const n = input.members.length;
  if (n === 0) return { ...base, score: 0, grade: "–", detail: "No members", available: false };
  const donating = input.members.filter((m) => m.donations > 0).length;
  const state = input.currentWar?.state;
  const atWar = state === "inWar" || state === "preparation";
  const score = clamp((donating / n) * 70 + (atWar ? 30 : 0));
  const detail = atWar
    ? `${pctLabel(donating / n)}% active · currently at war`
    : `${pctLabel(donating / n)}% active donators`;
  return { ...base, score, grade: gradeFor(score), detail, available: true };
}

function pickBestPlayer(input: ScoutInput): ScoutBestPlayer | null {
  if (input.members.length === 0) return null;
  const topTrophies = [...input.members].sort((a, b) => b.trophies - a.trophies)[0];
  const topDonor = [...input.members].sort((a, b) => b.donations - a.donations)[0];
  const best = [...input.members]
    .map((m) => ({ m, s: m.trophies + m.donations * 0.5 }))
    .sort((a, b) => b.s - a.s)[0].m;

  let why: string;
  if (best.tag === topDonor.tag && topDonor.donations > 0) {
    why = `Clan's top donor — ${topDonor.donations} given`;
  } else if (best.tag === topTrophies.tag) {
    why = `Highest trophies — ${topTrophies.trophies}`;
  } else {
    why = `${best.trophies} trophies · ${best.donations} donated`;
  }
  return { tag: best.tag, name: best.name, why };
}

export function scoreClan(input: ScoutInput): ScoutReport {
  const metrics = [
    warMetric(input),
    donationMetric(input),
    rosterMetric(input),
    activityMetric(input),
  ];
  const available = metrics.filter((m) => m.available);
  const overallScore = available.length
    ? clamp(available.reduce((s, m) => s + m.score, 0) / available.length)
    : 0;

  return {
    clanTag: input.clan.tag,
    clanName: input.clan.name,
    clanLevel: input.clan.clanLevel,
    memberCount: input.members.length,
    overallScore,
    overallGrade: gradeFor(overallScore),
    metrics,
    bestPlayer: pickBestPlayer(input),
  };
}
