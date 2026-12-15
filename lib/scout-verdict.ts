// Scout S2 — the Hype/Roast verdict.
// Pure: turn a scored report into a meme one-liner, two flavors. Rule-based
// off score tiers + the clan's strongest/weakest *available* metric (so a
// private war log never leaks into the burn). LLM-generated verdicts can slot
// in behind this same shape later.

import type { ScoutMetric, ScoutReport } from "./scout";

export interface ScoutVerdict {
  hype: string;
  roast: string;
}

function availableMetrics(metrics: ScoutMetric[]): ScoutMetric[] {
  return metrics.filter((m) => m.available);
}

function strongest(metrics: ScoutMetric[]): ScoutMetric | null {
  const a = availableMetrics(metrics);
  return a.length ? a.reduce((x, y) => (y.score > x.score ? y : x)) : null;
}

function weakest(metrics: ScoutMetric[]): ScoutMetric | null {
  const a = availableMetrics(metrics);
  return a.length ? a.reduce((x, y) => (y.score < x.score ? y : x)) : null;
}

export function buildVerdict(report: ScoutReport): ScoutVerdict {
  const name = report.clanName;
  const score = report.overallScore;
  const grade = report.overallGrade;
  const best = strongest(report.metrics);
  const worst = weakest(report.metrics);
  const star = report.bestPlayer;
  const bestLabel = best ? best.label.toLowerCase() : "";
  const worstLabel = worst ? worst.label.toLowerCase() : "";

  let hype: string;
  if (score >= 85) {
    hype = `${name} is built different — ${grade} tier across the board${
      best ? `, and that ${bestLabel} is genuinely scary` : ""
    }. Carry-the-server energy.`;
  } else if (score >= 65) {
    hype = `${name} is quietly cracked${best ? `, especially the ${bestLabel}` : ""}.${
      star ? ` ${star.name} is carrying real weight.` : ""
    } Don't sleep on them.`;
  } else if (score >= 45) {
    hype = `${name} has the bones of something real${
      best ? ` — the ${bestLabel} is already there` : ""
    }. One good month and they're a problem.`;
  } else {
    hype = `Every dynasty starts at the bottom, and ${name} is officially at the bottom${
      star ? ` — though ${star.name} is already showing up` : ""
    }. The glow-up is loading.`;
  }

  let roast: string;
  if (score >= 85) {
    roast = `Genuinely hard to roast ${name} — they're ${grade} tier. Best I've got: imagine peaking in Clash of Clans.`;
  } else if (score >= 65) {
    roast = `${name} looks solid until you check ${
      worst ? `the ${worstLabel}, which is holding the whole thing hostage` : "the fine print"
    }. Good-but-not-scary coded.`;
  } else if (score >= 45) {
    roast = `${name} is the human embodiment of "mid"${
      worst ? ` — the ${worstLabel} is actively embarrassing` : ""
    }. Participation-trophy tier.`;
  } else {
    roast = `${name}… ${
      worst ? `the ${worstLabel} is on life support` : "it's rough out here"
    }. This isn't a clan, it's a group project where one person does everything${
      star ? ` (hi ${star.name})` : ""
    }.`;
  }

  return { hype, roast };
}
