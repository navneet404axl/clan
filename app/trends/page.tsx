import { prisma } from "@/lib/db";
import { normalizeTag } from "@/lib/env";
import {
  buildTrends,
  type MemberSample,
  type MemberTrend,
  type TrendsSummary,
} from "@/lib/trends";

export const revalidate = 300;

type Data =
  | { kind: "unconfigured" }
  | { kind: "error" }
  | { kind: "ok"; trends: TrendsSummary; asOf: Date | null };

async function getData(): Promise<Data> {
  const clanTag = normalizeTag(process.env.COC_CLAN_TAG ?? "");
  if (!process.env.DATABASE_URL || clanTag.length < 2) return { kind: "unconfigured" };

  try {
    const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const rows = await prisma.memberSnapshot.findMany({
      where: { clanTag, capturedAt: { gte: cutoff } },
      orderBy: { capturedAt: "asc" },
      select: {
        playerTag: true,
        name: true,
        capturedAt: true,
        trophies: true,
        donations: true,
        donationsReceived: true,
      },
    });

    const samples: MemberSample[] = rows;
    const trends = buildTrends(samples);
    return { kind: "ok", trends, asOf: trends.windowEnd };
  } catch {
    return { kind: "error" };
  }
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

function asOfLabel(d: Date): string {
  return `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export default async function TrendsPage() {
  const data = await getData();

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-4xl text-foreground">Trends</h1>
      <p className="mt-2 text-muted">
        Donations and trophies over time — who&apos;s active, who&apos;s climbing.
      </p>

      {data.kind === "unconfigured" && (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          Set <code className="text-gold">DATABASE_URL</code> and{" "}
          <code className="text-gold">COC_CLAN_TAG</code>, then run the poller to bank history.
        </p>
      )}

      {data.kind === "error" && (
        <p className="mt-6 rounded-xl border border-border bg-surface/40 px-6 py-8 text-center text-muted">
          Couldn&apos;t load trend history right now.
        </p>
      )}

      {data.kind === "ok" && <TrendsBody trends={data.trends} asOf={data.asOf} />}
    </main>
  );
}

function TrendsBody({ trends, asOf }: { trends: TrendsSummary; asOf: Date | null }) {
  return (
    <>
      <p className="mt-1 text-xs text-muted">
        {trends.captureCount} snapshot{trends.captureCount === 1 ? "" : "s"}
        {asOf ? ` · latest ${asOfLabel(asOf)}` : ""}
      </p>

      {!trends.enoughData ? (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          Only one snapshot banked so far — trends need at least two points to compare. Leave the
          poller running and this fills in automatically.
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Leaderboard
              title="Top Donors"
              rows={trends.topDonors}
              metric={(m) => `${m.donationsGiven}`}
              unit="given"
            />
            <Leaderboard
              title="Biggest Climbers"
              rows={trends.topClimbers}
              metric={(m) => signed(m.trophyChange)}
              unit="trophies"
            />
          </div>

          <h2 className="mt-10 font-display text-2xl text-foreground">Every member</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface/50 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2 text-left">Player</th>
                  <th className="px-3 py-2 text-right">Trophies</th>
                  <th className="px-3 py-2 text-right">Δ</th>
                  <th className="px-3 py-2 text-center">Trend</th>
                  <th className="px-3 py-2 text-right">Donated</th>
                </tr>
              </thead>
              <tbody>
                {trends.members.map((m) => (
                  <tr key={m.tag} className="border-t border-border">
                    <td className="px-3 py-2 text-foreground">{m.name}</td>
                    <td className="px-3 py-2 text-right text-foreground">{m.trophiesNow}</td>
                    <td
                      className={`px-3 py-2 text-right ${
                        m.trophyChange > 0
                          ? "text-gold"
                          : m.trophyChange < 0
                            ? "text-loss"
                            : "text-muted"
                      }`}
                    >
                      {signed(m.trophyChange)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Sparkline points={m.trophySpark} />
                    </td>
                    <td className="px-3 py-2 text-right text-muted">{m.donationsGiven}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Leaderboard({
  title,
  rows,
  metric,
  unit,
}: {
  title: string;
  rows: MemberTrend[];
  metric: (m: MemberTrend) => string;
  unit: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="bg-surface px-4 py-2 text-sm font-semibold text-foreground">{title}</div>
      <ol className="divide-y divide-border">
        {rows.map((m, i) => (
          <li key={m.tag} className="flex items-center justify-between px-4 py-2">
            <span className="text-foreground">
              <span className="mr-2 text-muted">{i + 1}</span>
              {m.name}
            </span>
            <span className="text-sm">
              <span className="text-gold">{metric(m)}</span>{" "}
              <span className="text-muted">{unit}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return <span className="text-muted">–</span>;

  const w = 84;
  const h = 22;
  const pad = 2;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const step = (w - pad * 2) / (points.length - 1);
  const coords = points
    .map((p, i) => {
      const x = pad + i * step;
      const y = h - pad - ((p - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const up = points[points.length - 1] >= points[0];

  return (
    <svg width={w} height={h} className="inline-block align-middle" aria-hidden="true">
      <polyline
        points={coords}
        fill="none"
        stroke={up ? "var(--gold)" : "var(--loss)"}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
