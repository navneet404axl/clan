import { createCocClient } from "@/lib/coc/client";
import { normalizeTag } from "@/lib/env";
import type { CocMember } from "@/lib/coc/types";

export const revalidate = 300;

type MembersResult =
  | { kind: "unconfigured" }
  | { kind: "error" }
  | { kind: "ok"; members: CocMember[] };

const roleLabels: Record<string, string> = {
  leader: "Leader",
  coLeader: "Co-leader",
  admin: "Elder",
  member: "Member",
};

async function getMembers(): Promise<MembersResult> {
  const tag = normalizeTag(process.env.COC_CLAN_TAG ?? "");
  if (!process.env.COC_API_TOKEN || tag.length < 2) return { kind: "unconfigured" };
  try {
    const members = await createCocClient().getMembers(tag);
    return { kind: "ok", members };
  } catch {
    return { kind: "error" };
  }
}

export default async function MembersPage() {
  const result = await getMembers();

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-4xl text-foreground">Members</h1>

      {result.kind === "unconfigured" && (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface/40 px-6 py-8 text-center text-sm text-muted">
          Set <code className="text-gold">COC_API_TOKEN</code> and{" "}
          <code className="text-gold">COC_CLAN_TAG</code> to see the roster.
        </p>
      )}

      {result.kind === "error" && (
        <p className="mt-6 rounded-xl border border-border bg-surface/40 px-6 py-8 text-center text-muted">
          Couldn&apos;t reach the Clash API right now.
        </p>
      )}

      {result.kind === "ok" && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Player</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-right">Trophies</th>
                <th className="px-4 py-3 text-right">Donated</th>
                <th className="px-4 py-3 text-right">Received</th>
              </tr>
            </thead>
            <tbody>
              {result.members
                .slice()
                .sort((a, b) => a.clanRank - b.clanRank)
                .map((m) => (
                  <tr key={m.tag} className="border-t border-border">
                    <td className="px-4 py-3 text-muted">{m.clanRank}</td>
                    <td className="px-4 py-3 text-foreground">
                      {m.name} <span className="text-xs text-muted">· lvl {m.expLevel}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{roleLabels[m.role] ?? m.role}</td>
                    <td className="px-4 py-3 text-right text-foreground">
                      {m.trophies.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-win">{m.donations.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-muted">
                      {m.donationsReceived.toLocaleString()}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
