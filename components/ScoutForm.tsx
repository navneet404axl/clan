"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ScoutForm() {
  const router = useRouter();
  const [tag, setTag] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const clean = tag.trim().replace(/^#/, "");
        if (clean) router.push(`/scout/${encodeURIComponent(clean)}`);
      }}
      className="mt-6 flex gap-2"
    >
      <input
        value={tag}
        onChange={(e) => setTag(e.target.value)}
        placeholder="Clan tag, e.g. 209QGGUUG"
        aria-label="Clan tag"
        className="flex-1 rounded-xl border border-border bg-surface/40 px-4 py-3 text-foreground placeholder:text-muted focus:border-gold focus:outline-none"
      />
      <button
        type="submit"
        className="rounded-xl bg-gold px-6 py-3 font-semibold text-background transition hover:opacity-90"
      >
        Scout
      </button>
    </form>
  );
}
