import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { normalizeTag } from "@/lib/env";
import { scoreClan, type ScoutReport } from "@/lib/scout";
import { buildVerdict } from "@/lib/scout-verdict";
import { fetchScoutInput } from "@/lib/scout-fetch";

// Dynamic Open Graph card for /scout/[tag]. Next wires this to <meta og:image>
// automatically, so pasting a scout link anywhere unfurls into this image.

export const runtime = "nodejs";
export const alt = "Clan report card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#f4b324";
const FG = "#f4f4f5";
const MUTED = "#8a8a99";

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Fetch the Lilita One display font at render time; null (→ fallback) on failure. */
async function loadDisplayFont(): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch("https://fonts.googleapis.com/css2?family=Lilita+One", {
      headers: { "User-Agent": "Mozilla/5.0" },
    }).then((r) => r.text());
    const url = css.match(/src: url\((https:\/\/[^)]+)\) format/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "72px",
        background: "linear-gradient(135deg, #0a0a0f 0%, #16161f 100%)",
        fontFamily: "sans-serif",
      }}
    >
      {children}
    </div>
  );
}

function Card({ report, hype }: { report: ScoutReport; hype: string }) {
  return (
    <Shell>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "760px" }}>
          <div style={{ display: "flex", color: GOLD, fontSize: "26px", letterSpacing: "4px" }}>
            CLAN REPORT CARD
          </div>
          <div
            style={{
              display: "flex",
              color: FG,
              fontFamily: "Display, sans-serif",
              fontSize: "82px",
              lineHeight: 1.05,
              marginTop: "8px",
            }}
          >
            {truncate(report.clanName, 22)}
          </div>
          <div style={{ display: "flex", color: MUTED, fontSize: "30px", marginTop: "14px" }}>
            {`${report.clanTag} · Level ${report.clanLevel} · ${report.memberCount} members`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              color: GOLD,
              fontFamily: "Display, sans-serif",
              fontSize: "168px",
              lineHeight: 1,
            }}
          >
            {report.overallGrade}
          </div>
          <div style={{ display: "flex", color: MUTED, fontSize: "30px", marginTop: "4px" }}>
            {`${report.overallScore}/100`}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          color: "#d4d4d8",
          fontSize: "34px",
          lineHeight: 1.35,
          marginTop: "46px",
          maxWidth: "1020px",
        }}
      >
        {truncate(hype, 150)}
      </div>

      <div style={{ display: "flex", color: "#55555f", fontSize: "26px", marginTop: "40px" }}>
        Get your clan&apos;s grade → /scout
      </div>
    </Shell>
  );
}

export default async function Image({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const clanTag = normalizeTag(decodeURIComponent(tag));
  const [result, fontData] = await Promise.all([fetchScoutInput(clanTag), loadDisplayFont()]);

  const fonts = fontData
    ? [{ name: "Display", data: fontData, weight: 400 as const, style: "normal" as const }]
    : [];

  if (!result.ok) {
    return new ImageResponse(
      (
        <Shell>
          <div style={{ display: "flex", color: MUTED, fontSize: "40px" }}>No clan found for</div>
          <div
            style={{
              display: "flex",
              color: FG,
              fontFamily: "Display, sans-serif",
              fontSize: "90px",
              marginTop: "10px",
            }}
          >
            {clanTag}
          </div>
        </Shell>
      ),
      { ...size, fonts },
    );
  }

  const report = scoreClan(result.input);
  const { hype } = buildVerdict(report);
  return new ImageResponse(<Card report={report} hype={hype} />, { ...size, fonts });
}
