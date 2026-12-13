// Real in-game clan badge (from the Clash API CDN) with a CoC-style level pill.
// Plain <img> on purpose — avoids next/image remote-domain config for one small asset.
export function ClanBadge({ url, level }: { url: string; level: number }) {
  return (
    <div className="relative grid place-items-center">
      <div className="absolute size-72 rounded-full border border-gold/10" />
      <div className="absolute size-64 animate-spin-slow rounded-full border border-gold/20" />
      <div className="animate-float-slow flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Clan badge"
          width={150}
          height={150}
          className="drop-shadow-[0_0_24px_rgba(244,179,36,0.25)]"
        />
        <div className="mt-3 rounded-full border border-gold/40 bg-surface px-4 py-1 font-display text-sm tracking-wide text-gold">
          Level {level}
        </div>
      </div>
    </div>
  );
}
