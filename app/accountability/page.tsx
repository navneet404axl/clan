import type { CocCurrentWar } from "@/lib/coc/types";
import { prisma } from "@/lib/db";
import { normalizeTag } from "@/lib/env";
import {
  buildCurrentWarAccountability,
  buildWarRecord,
  type CurrentWarAccountability,
  type WarRecordSummary,
} from "@/lib/war-accountability";
import { warCountdown } from "@/lib/war";

export const revalidate = 300; // war history moves slowly

type Data =
  | { kind: "unconfigured" }
  | { kind: "error" }
  | {
      kind: "ok";
      current: CurrentWarAccountability | null;
      record: WarRecordSummary;
      asOf: Date | null;
    };

/** Latest snapshot of each distinct war (grouped by warKey), newest war first. */
async function getData(): Promise<Data> {
  const clanTag = normalizeTag(process.env.COC_CLAN_TAG ?? "");
  if (!process.env.DATABASE_URL || clanTag.length < 2) return { kind: "unconfigured" };

  try {
    const rows = await prisma.warSnapshot.findMany({
      where: { clanTag },
      orderBy: { capturedAt: "desc" },
      select: { warKey: true, capturedAt: true, payload: true },
    });

    const latestPerWar = new Map<string, CocCurrentWar>();
    let asOf: Date | null = null;
    for (const row of rows) {
      if (asOf === null) asOf = row.capturedAt;
      if (!row.warKey || row.payload == null) continue;
      if (!latestPerWar.has(row.warKey)) {
        latestPerWar.set(row.warKey, row.payload as unknown as CocCurrentWar);
      }
    }

    const wars = [...latestPerWar.values()];
    const current = wars.length ? buildCurrentWarAccountability(wars[0]) : null;
    return { kind: "ok", current, record: buildWarRecord(wars), asOf };
  } catch {
    return { kind: "error" };
  }
}

function asOfLabel(d: Date): string {
  return `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export default async function AccountabilityPage() {
  const data = await getData();

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-4xl text-foreground">Accountability</h1>
      <p className="mt-2 text-muted">Who&apos;s pulling their weight — this war, and over time.</p>

      {data.kind === "unconfigured" && (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          Set <code className="text-gold">DATABASE_URL</code> and{" "}
          <code className="text-gold">COC_CLAN_TAG</code>, then run the poller to bank war history.
        </p>
      )}

      {data.kind === "error" && (
        <p className="mt-6 rounded-xl border border-border bg-surface/40 px-6 py-8 text-center text-muted">
          Couldn&apos;t load war history right now.
        </p>
      )}

      {data.kind === "ok" && (
        <>
          {data.asOf && (
            <p className="mt-1 text-xs text-muted">As of last poll · {asOfLabel(data.asOf)}</p>
          )}
          {data.current ? <CurrentWar acc={data.current} /> : <NoCurrent />}
          <Record record={data.record} />
        </>
      )}
    </main>
  );
}

function NoCurrent() {
  return (
    <section className="mt-8">
      <p className="rounded-xl border border-border bg-surface/40 px-6 py-8 text-center text-muted">
        No war banked yet — the poller will capture the next one.
      </p>
    </section>
  );
}

function CurrentWar({ acc }: { acc: CurrentWarAccountability }) {
  const countdown = warCountdown(acc);
  return (
    <section className="mt-8">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-surface/60 px-6 py-5">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-gold">
            {acc.stateLabel}
          </div>
          <div className="mt-1 text-sm text-muted">
            {acc.clanName} · {acc.teamSize}v{acc.teamSize}
          </div>
        </div>
        <div className="text-right">
          {acc.live ? (
            <>
              <div className="font-display text-3xl text-foreground">{acc.participationPct}%</div>
              <div className="text-xs text-muted">
                {acc.attacksUsed}/{acc.attacksAvailable} attacks used
              </div>
            </>
          ) : (
            <div className="text-sm text-muted">
              {countdown
                ? `Lineup locked — battle day in ${countdown.value}`
                : "Lineup locked — battle day pending"}
            </div>
          )}
          {acc.result && (
            <div
              className={`mt-1 font-display text-lg ${
                acc.result === "win"
                  ? "text-gold"
                  : acc.result === "lose"
                    ? "text-loss"
                    : "text-muted"
              }`}
            >
              {acc.result === "win" ? "Victory" : acc.result === "lose" ? "Defeat" : "Draw"} ·{" "}
              {acc.clanStars}–{acc.opponentStars}★
            </div>
          )}
        </div>
      </div>

      {acc.live && acc.slackers.length > 0 && (
        <p className="mt-3 text-sm text-loss">
          {acc.slackers.length} member{acc.slackers.length > 1 ? "s" : ""} still sitting on unused
          attacks: {acc.slackers.map((s) => s.name).join(", ")}.
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface/50 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">Player</th>
              <th className="px-3 py-2 text-center">TH</th>
              <th className="px-3 py-2 text-center">Attacks</th>
              <th className="px-3 py-2 text-center">★</th>
            </tr>
          </thead>
          <tbody>
            {acc.members.map((m) => (
              <tr key={m.tag} className={`border-t border-border ${m.missed ? "bg-loss/5" : ""}`}>
                <td className="px-3 py-2 text-muted">{m.mapPosition}</td>
                <td className="px-3 py-2 text-foreground">{m.name}</td>
                <td className="px-3 py-2 text-center text-muted">{m.townhallLevel}</td>
                <td
                  className={`px-3 py-2 text-center ${m.missed ? "text-loss" : "text-foreground"}`}
                >
                  {m.attacksUsed}/{m.attacksAllowed}
                </td>
                <td className="px-3 py-2 text-center text-gold">{acc.live ? m.stars : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Record({ record }: { record: WarRecordSummary }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl text-foreground">War Record</h2>

      {record.warsCounted === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          {record.warsTracked > 0
            ? "A war is being tracked, but no battle day has banked yet. This leaderboard fills in the moment attacks open."
            : "No wars banked yet. Once the poller captures a battle day, per-member reliability shows up here."}
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">
            Across {record.warsCounted} battle day{record.warsCounted > 1 ? "s" : ""} — most
            reliable first.
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface/50 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2 text-left">Player</th>
                  <th className="px-3 py-2 text-center">Wars</th>
                  <th className="px-3 py-2 text-center">Used</th>
                  <th className="px-3 py-2 text-center">Missed</th>
                  <th className="px-3 py-2 text-center">Avg ★</th>
                  <th className="px-3 py-2 text-center">Reliability</th>
                </tr>
              </thead>
              <tbody>
                {record.members.map((m) => (
                  <tr key={m.tag} className="border-t border-border">
                    <td className="px-3 py-2 text-foreground">{m.name}</td>
                    <td className="px-3 py-2 text-center text-muted">{m.warsCounted}</td>
                    <td className="px-3 py-2 text-center text-foreground">
                      {m.attacksUsed}/{m.attacksAvailable}
                    </td>
                    <td
                      className={`px-3 py-2 text-center ${
                        m.missedAttacks > 0 ? "text-loss" : "text-muted"
                      }`}
                    >
                      {m.missedAttacks}
                    </td>
                    <td className="px-3 py-2 text-center text-gold">{m.avgStars.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">
                      <span
                        className={
                          m.participationPct >= 80
                            ? "text-gold"
                            : m.participationPct >= 50
                              ? "text-foreground"
                              : "text-loss"
                        }
                      >
                        {m.participationPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
