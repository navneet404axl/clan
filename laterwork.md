# Later Work

Deferred infra and follow-ups to pick up when the time's right.
(Product/feature ideas live in `BACKLOG.md`; this file is for ops/infra.)

## Always-on poller deploy — background worker + managed Postgres, 24/7

Bank history 24/7 without the laptop. **Active approach:** a scheduled
**GitHub Action** (`.github/workflows/poll.yml`) runs `pnpm poll:ci` every
15 min on GitHub's runners — free for this public repo, nothing to babysit.
It routes through the RoyaleAPI proxy (`COC_BASE_URL`), so the runner's dynamic
IP is a non-issue. Secrets live in repo settings: `COC_API_TOKEN`,
`COC_CLAN_TAG`, `DATABASE_URL`.

**Why always-on matters**
- Reliable continuous history — no gaps when the laptop sleeps, so trends get
  dense, real data.
- Kills the manual start/stop-the-poller chore.
- Portfolio value: a real 24/7 data pipeline against managed Postgres.

### Later — upgrade paths (for learning / resume)

Graduate from the cron job to a long-running worker. Both keep the **adaptive
cadence** (`poll:watch` speeds up during wars) that a fixed GitHub schedule
can't:

**1. Managed worker (Railway / Render / Fly.io)**
- Deploy `scripts/poll-watch.ts` as a long-running service (a Dockerfile or the
  platform's Node buildpack; start command `pnpm poll:watch`).
- Env/secrets on the service: `COC_API_TOKEN`, `COC_CLAN_TAG`, `COC_BASE_URL`,
  `DATABASE_URL`. DB stays on Neon.
- Resume line: "containerized background worker, 24/7, against managed Postgres."
  Check current free-tier terms before picking a platform.

**2. Self-managed VPS (Fly machine / tiny EC2 / Oracle free tier)**
- Small Linux box running `poll:watch` under a process manager (pm2 or a systemd
  unit) so it survives crashes and reboots.
- Most ops learning: Linux, process supervision, logs, a deploy script. Strongest
  "I ran my own infra" story.
- Whitelist the box's stable IP on the CoC key, or keep the RoyaleAPI proxy.

## History retention / rollup

Snapshots are append-only, so storage grows over time. Long before it nears
Neon's free 1 GB/project, add a rollup: keep fine-grained recent snapshots,
aggregate older ones into daily summaries, prune the raw rows. Not urgent
(a year-plus of runway at current cadence) — just noted so it isn't forgotten.
