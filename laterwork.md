# Later Work

Deferred infra and follow-ups to pick up when the time's right.
(Product/feature ideas live in `BACKLOG.md`; this file is for ops/infra.)

## Always-on poller deploy — background worker + managed Postgres, 24/7

Today the history poller (`pnpm poll:watch`) runs locally on the Mac and only
collects while that machine is awake. Move it to an always-on host so history
banks 24/7 without the laptop.

**Why it's worth doing**
- Reliable continuous history — no gaps when the laptop sleeps, so Phase 4
  trends get dense, real data.
- Fixes the CoC API IP-whitelist pain for good: a server has one stable IP to
  whitelist (or point `COC_BASE_URL` at the RoyaleAPI proxy and whitelist theirs).
- Kills the manual start/stop-the-poller chore entirely.
- Portfolio value: "a background worker + managed Postgres running 24/7" is a
  real, hireable piece of systems work.

**Rough options (decide later)**
- Managed worker: Railway / Render / Fly.io running `pnpm poll:watch`.
- Or a scheduled GitHub Action running `pnpm poll` on a cron — simplest, no
  server, but coarser cadence.
- Or a tiny always-on VPS running the watch loop under a process manager.
- DB stays on Neon (already set up). The worker just needs `DATABASE_URL` + the
  CoC token as secrets, and its host IP whitelisted.

## History retention / rollup

Snapshots are append-only, so storage grows over time. Long before it nears
Neon's free 1 GB/project, add a rollup: keep fine-grained recent snapshots,
aggregate older ones into daily summaries, prune the raw rows. Not urgent
(a year-plus of runway at current cadence) — just noted so it isn't forgotten.
