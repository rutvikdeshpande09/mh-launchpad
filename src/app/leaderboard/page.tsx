import type { Metadata } from "next";
import Link from "next/link";
import { listLeaderboard } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Ambassador leaderboard | MH Launchpad",
  description: "Student Tech Ambassadors who chose to be listed, ranked by advisor-confirmed service hours.",
};

export default async function Leaderboard() {
  const rows = await listLeaderboard();
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-extrabold">Ambassador leaderboard</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Only students who chose to be listed appear here, and only hours that an advisor has confirmed count. Names are shown as first name and last initial.
      </p>
      {rows.length === 0 ? (
        <div className="card mt-8 p-8 text-center">
          <p className="font-bold">No one is listed yet</p>
          <p className="mt-1 text-sm text-muted">
            Students can opt in on the <Link href="/ambassador" className="font-semibold text-brand underline">Ambassadors</Link> page. Hours count once an advisor confirms them.
          </p>
        </div>
      ) : (
        <ol className="mt-8 space-y-3">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`} className="card flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <span className="grid size-9 place-items-center rounded-full border-2 border-ink bg-surface font-bold">{i + 1}</span>
                <span className="text-lg font-bold">{r.name}</span>
              </div>
              <p className="text-right text-sm">
                <strong className="text-2xl font-black tabular-nums">{r.hours}</strong> hours
                <span className="block text-muted">{r.sites} {r.sites === 1 ? "site" : "sites"} built</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
