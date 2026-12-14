# Backlog

Ideas captured during the build. Not scheduled — triage between phases.

## Go multi-clan (multi-tenant) — the big one
Let anyone sign in, add their clan tag, and use the whole tool for their own clan (the way we use it for ours). Turns this from one clan's site into a real product — the standout for showing employers.
- Auth / accounts (Auth.js or Clerk).
- Clan tag moves out of env into the DB, per user. Add User + Clan models.
- Clan-scoped routes/dashboards (per logged-in clan, or public `/[clanTag]`).
- Poller fetches every registered clan, not just ours.
- Already half-ready: every snapshot row is keyed by `clanTag`, and one server token reads any public clan — so the data layer is multi-clan already.

## Scout any clan (public tool)
Let anyone drop *their own* clan tag and get something useful back — turns the site from one clan's page into a tool anyone can use (great for showing off).
- Report card: war consistency, donation health, activity, roster strength.
- "Hype / Roast" toggle for a subtle meme verdict (keep it tasteful).
- Shareable clan card (dynamic OG image) → people share it, clanmates click through.
- MVP pick: a scoring model that crowns the clan's best player + a one-line why.
- Auto-drafted invite / recruitment blurb (good spot for an LLM later).
- Clan vs clan head-to-head.

## Clan comms (chat isn't in the CoC API)
The official API exposes no chat/messaging, so in-game clan chat can't be read. Build a comms surface ourselves instead:
- **On-site board / shoutbox / live chat** — announcements or a message wall backed by Neon (polling) or a websocket service (Pusher/Ably) for real-time. Real-time chat is a strong portfolio piece.
- **Discord integration** — most clans already chat in Discord; embed a widget or pull messages via Discord's API. Less to build and maintain.

## Portfolio standouts
- **War-outcome predictor** — train on the banked history → live win-% for the current war. Full data pipeline → ML → live feature.
- **Insights engine** — snapshots → plain-English insights ("donations down 20% this week; 3 members idle 10+ days").
- **Public API** — expose computed stats as a clean, documented endpoint.
- Real data-viz dashboard (trends, heatmaps).

## Smaller
- Member roster: enrich with Town Hall level (needs a per-player fetch — not in the clan members endpoint).
- Member gating / auth for the clan tool.
