import { createCocClient } from "@/lib/coc/client";
import { normalizeTag } from "@/lib/env";
import { buildWarView, warCountdown, type WarRosterEntry, type WarView } from "@/lib/war";

export const revalidate = 60;

type WarResult =
  | { kind: "unconfigured" }
  | { kind: "none"; label: string }
  | { kind: "war"; view: WarView };

async function getWar(): Promise<WarResult> {
  const tag = normalizeTag(process.env.COC_CLAN_TAG ?? "");
  if (!process.env.COC_API_TOKEN || tag.length < 2) return { kind: "unconfigured" };
  try {
    const war = await createCocClient().getCurrentWar(tag);
    const view = buildWarView(war);
    if (!view) {
      return {
        kind: "none",
        label:
          war.state === "private"
            ? "This clan's war log is private."
            : "Not currently in a war.",
      };
    }
    return { kind: "war", view };
  } catch {
    return { kind: "none", label: "Couldn't reach the Clash API right now." };
  }
}

export default async function WarPage() {
  const result = await getWar();

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-4xl text-foreground">War Room</h1>

      {result.kind === "unconfigured" && (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          Set <code className="text-gold">COC_API_TOKEN</code> and{" "}
          <code className="text-gold">COC_CLAN_TAG</code> to see live war data.
        </p>
      )}

      {result.kind === "none" && (
        <p className="mt-6 rounded-xl border border-border bg-surface/40 px-6 py-8 text-center text-muted">
          {result.label}
        </p>
      )}

      {result.kind === "war" && <WarRoom view={result.view} />}
    </main>
  );
}

function WarRoom({ view }: { view: WarView }) {
  const countdown = warCountdown(view);
  const inWar = view.state === "inWar";

  return (
    <>
      <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-surface/60 px-6 py-5">
        <div className="text-left">
          <div className="text-sm text-muted">{view.clanName}</div>
          <div className="font-display text-3xl text-gold">{view.clanStars}★</div>
          <div className="text-xs text-muted">{view.clanDestruction.toFixed(1)}%</div>
        </div>
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-widest text-gold">
            {view.stateLabel}
          </div>
          {countdown && (
            <div className="mt-1 text-sm text-foreground">
              {countdown.value} {countdown.label}
            </div>
          )}
          <div className="mt-1 text-xs text-muted">
            {view.teamSize} v {view.teamSize}
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-muted">{view.opponentName}</div>
          <div className="font-display text-3xl text-foreground">{view.opponentStars}★</div>
          <div className="text-xs text-muted">{view.opponentDestruction.toFixed(1)}%</div>
        </div>
      </div>

      {inWar && view.notAttacked.length > 0 && (
        <p className="mt-4 text-sm text-loss">
          {view.notAttacked.length} member{view.notAttacked.length > 1 ? "s" : ""} still have attacks left.
        </p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <RosterTable title={view.clanName} roster={view.roster} highlightPending={inWar} />
        <RosterTable title={view.opponentName} roster={view.opponentRoster} highlightPending={false} />
      </div>

      <p className="mt-3 text-xs text-muted">
        Each line under a player shows the base they hit → <span className="text-foreground">#position Name</span>, with stars and % destruction.
      </p>
    </>
  );
}

function RosterTable({
  title,
  roster,
  highlightPending,
}: {
  title: string;
  roster: WarRosterEntry[];
  highlightPending: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="bg-surface px-4 py-2 text-sm font-semibold text-foreground">{title}</div>
      <table className="w-full text-sm">
        <thead className="bg-surface/50 text-xs uppercase tracking-wider text-muted">
          <tr>
            <th className="px-3 py-2 text-left">#</th>
            <th className="px-3 py-2 text-left">Player / attacks</th>
            <th className="px-3 py-2 text-center">TH</th>
            <th className="px-3 py-2 text-center">Atk</th>
            <th className="px-3 py-2 text-center">★</th>
          </tr>
        </thead>
        <tbody>
          {roster.map((r) => {
            const pending = highlightPending && r.attacksRemaining > 0;
            return (
              <tr key={r.tag} className={`border-t border-border align-top ${pending ? "bg-loss/5" : ""}`}>
                <td className="px-3 py-2 text-muted">{r.mapPosition}</td>
                <td className="px-3 py-2">
                  <div className="text-foreground">{r.name}</div>
                  {r.attacks.length > 0 && (
                    <div className="mt-0.5 space-y-0.5">
                      {r.attacks.map((a, i) => (
                        <div key={i} className="text-xs text-muted">
                          → #{a.targetPosition} {a.targetName}
                          <span className="text-gold"> {a.stars}★</span>{" "}
                          {Math.round(a.destructionPercentage)}%
                        </div>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 text-center text-muted">{r.townhallLevel}</td>
                <td className={`px-3 py-2 text-center ${pending ? "text-loss" : "text-foreground"}`}>
                  {r.attacksUsed}/{r.attacksAllowed}
                </td>
                <td className="px-3 py-2 text-center text-gold">{r.starsEarned}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
