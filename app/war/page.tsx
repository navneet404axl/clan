import { createCocClient } from "@/lib/coc/client";
import { normalizeTag } from "@/lib/env";
import { buildWarView, formatTimeLeft, type WarView } from "@/lib/war";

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
  const timeLeft = formatTimeLeft(view.endTime);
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
          {timeLeft && <div className="mt-1 text-sm text-foreground">{timeLeft} left</div>}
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

      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 text-left">#</th>
              <th className="px-4 py-3 text-left">Player</th>
              <th className="px-4 py-3 text-center">TH</th>
              <th className="px-4 py-3 text-center">Attacks</th>
              <th className="px-4 py-3 text-center">Stars</th>
            </tr>
          </thead>
          <tbody>
            {view.roster.map((r) => {
              const pending = inWar && r.attacksRemaining > 0;
              return (
                <tr key={r.tag} className={`border-t border-border ${pending ? "bg-loss/5" : ""}`}>
                  <td className="px-4 py-3 text-muted">{r.mapPosition}</td>
                  <td className="px-4 py-3 text-foreground">{r.name}</td>
                  <td className="px-4 py-3 text-center text-muted">{r.townhallLevel}</td>
                  <td className={`px-4 py-3 text-center ${pending ? "text-loss" : "text-foreground"}`}>
                    {r.attacksUsed}/{r.attacksAllowed}
                  </td>
                  <td className="px-4 py-3 text-center text-gold">{r.starsEarned}★</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
