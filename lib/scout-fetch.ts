import { CocApiError, createCocClient } from "./coc/client";
import type { ScoutInput } from "./scout";

export type ScoutFetchResult =
  | { ok: true; input: ScoutInput }
  | { ok: false; error: "not_found" | "failed" };

/** Live one-shot fetch of a public clan, assembled into scoring input. */
export async function fetchScoutInput(tag: string): Promise<ScoutFetchResult> {
  try {
    const client = createCocClient();
    const [clan, members, warLog, currentWar] = await Promise.all([
      client.getClan(tag),
      client.getMembers(tag),
      client.getWarLog(tag), // null when private
      client.getCurrentWar(tag), // { state: "private" } when private
    ]);
    return { ok: true, input: { clan, members, warLog, currentWar } };
  } catch (e) {
    if (e instanceof CocApiError && e.status === 404) return { ok: false, error: "not_found" };
    return { ok: false, error: "failed" };
  }
}
