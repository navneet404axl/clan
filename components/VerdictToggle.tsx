"use client";

import { useState } from "react";

export function VerdictToggle({ hype, roast }: { hype: string; roast: string }) {
  const [mode, setMode] = useState<"hype" | "roast">("hype");

  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface/40 px-6 py-5">
      <div className="flex gap-2">
        {(["hype", "roast"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition ${
              mode === m ? "bg-gold text-background" : "text-muted hover:text-foreground"
            }`}
          >
            {m}
          </button>
        ))}
      </div>
      <p className="mt-3 text-lg leading-relaxed text-foreground">
        {mode === "hype" ? hype : roast}
      </p>
    </div>
  );
}
