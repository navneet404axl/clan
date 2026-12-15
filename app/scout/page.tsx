import { ScoutForm } from "@/components/ScoutForm";

export default function ScoutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-display text-4xl text-foreground">Scout a clan</h1>
      <p className="mt-2 text-muted">
        Drop any clan&apos;s tag and get an instant report card — war consistency, donations,
        roster, and its standout player.
      </p>
      <ScoutForm />
      <p className="mt-3 text-xs text-muted">
        Public clans only. A private war log just leaves that one metric out.
      </p>
    </main>
  );
}
