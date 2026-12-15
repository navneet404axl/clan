import Link from "next/link";
import { normalizeTag } from "@/lib/env";
import { scoreClan, type ScoutMetric, type ScoutReport } from "@/lib/scout";
import { fetchScoutInput } from "@/lib/scout-fetch";
import { buildVerdict } from "@/lib/scout-verdict";
import { VerdictToggle } from "@/components/VerdictToggle";

export const dynamic = "force-dynamic";

export default async function ScoutResultPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const clanTag = normalizeTag(decodeURIComponent(tag));
  const result = await fetchScoutInput(clanTag);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <BackLink />
      {result.ok ? (
        <ReportCard report={scoreClan(result.input)} />
      ) : (
        <p className="mt-8 rounded-xl border border-border bg-surface/40 px-6 py-10 text-center text-muted">
          {result.error === "not_found"
            ? `No clan found for ${clanTag} — double-check the tag.`
            : "Couldn't scout that clan right now."}
        </p>
      )}
    </main>
  );
}

function BackLink() {
  return (
    <Link href="/scout" className="text-sm text-muted transition hover:text-foreground">
      ← Scout another clan
    </Link>
  );
}

function ReportCard({ report }: { report: ScoutReport }) {
  const verdict = buildVerdict(report);
  return (
    <>
      <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-surface/60 px-6 py-6">
        <div>
          <div className="font-display text-3xl text-foreground">{report.clanName}</div>
          <div className="mt-1 text-sm text-muted">
            {report.clanTag} · Level {report.clanLevel} · {report.memberCount} members
          </div>
        </div>
        <div className="text-center">
          <div className="font-display text-5xl text-gold">{report.overallGrade}</div>
          <div className="text-xs text-muted">{report.overallScore}/100</div>
        </div>
      </div>

      <VerdictToggle hype={verdict.hype} roast={verdict.roast} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {report.metrics.map((m) => (
          <MetricCard key={m.key} m={m} />
        ))}
      </div>

      {report.bestPlayer && (
        <div className="mt-4 rounded-2xl border border-border bg-surface/40 px-6 py-5">
          <div className="text-xs uppercase tracking-widest text-gold">Standout player</div>
          <div className="mt-1 font-display text-xl text-foreground">{report.bestPlayer.name}</div>
          <div className="text-sm text-muted">{report.bestPlayer.why}</div>
        </div>
      )}
    </>
  );
}

function MetricCard({ m }: { m: ScoutMetric }) {
  return (
    <div
      className={`rounded-2xl border border-border px-5 py-4 ${
        m.available ? "bg-surface/40" : "bg-surface/20 opacity-60"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-foreground">{m.label}</span>
        <span className={`font-display text-lg ${m.available ? "text-gold" : "text-muted"}`}>
          {m.grade}
        </span>
      </div>
      {m.available && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-gold" style={{ width: `${m.score}%` }} />
        </div>
      )}
      <div className="mt-2 text-xs text-muted">{m.detail}</div>
    </div>
  );
}
