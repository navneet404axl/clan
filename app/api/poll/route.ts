import { NextResponse } from "next/server";
import { runPollOnce } from "@/lib/run-poll";

// Runs ONE poll cycle (fetch clan + members + war, snapshot, persist) when hit
// with the right secret. Point an external cron (e.g. cron-job.org) at it every
// ~15 min:
//   GET /api/poll?key=YOUR_SECRET
// or send header  Authorization: Bearer YOUR_SECRET
//
// Fails closed: if CRON_SECRET isn't set, nothing runs.
export const dynamic = "force-dynamic"; // never cache this route
export const runtime = "nodejs"; // Prisma needs the Node runtime, not edge
export const maxDuration = 60; // Hobby ceiling; a poll takes a few seconds

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET isn't configured." },
      { status: 500 },
    );
  }

  const header = req.headers.get("authorization");
  const key = new URL(req.url).searchParams.get("key");
  if (header !== `Bearer ${secret}` && key !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const delayMs = await runPollOnce();
    return NextResponse.json({
      ok: true,
      polledAt: new Date().toISOString(),
      nextPollMinutes: Math.round(delayMs / 60000),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[api/poll] failed:", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
