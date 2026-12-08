"use client";

import type { Stats } from "@/lib/extras-types";

/** Owner-facing numbers for the last 30 days, plus a 14-day bar chart. Plain text first, chart second. */
export default function OwnerInsights({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.daily.map((d) => d.views));
  const tiles: [number, string][] = [
    [stats.views, "page views"],
    [stats.messages, "messages received"],
    [stats.shareKit, "share kit opens"],
    [stats.copies, "share messages copied"],
  ];
  return (
    <section className="card mt-8 p-6" aria-labelledby="insights-h">
      <h2 id="insights-h" className="text-lg font-bold">How your page is doing</h2>
      <p className="mt-1 text-sm text-muted">The last 30 days. Counts only: no names or devices are recorded.</p>
      {!stats.available ? (
        <p className="mt-3 text-sm text-muted">Page views will appear here once the site organizers finish the database setup.</p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {tiles.map(([n, label]) => (
              <div key={label}>
                <dd className="text-3xl font-black tabular-nums">{n}</dd>
                <dt className="text-sm text-muted">{label}</dt>
              </div>
            ))}
          </dl>
          <figure className="mt-5">
            <div className="flex h-24 items-end gap-1" role="img" aria-label={`Page views per day for the last 14 days: ${stats.daily.map((d) => d.views).join(", ")}`}>
              {stats.daily.map((d) => (
                <div key={d.day} className="flex-1 rounded-t bg-ink/80" style={{ height: `${Math.max(4, (d.views / max) * 100)}%` }} title={`${d.day}: ${d.views}`} />
              ))}
            </div>
            <figcaption className="mt-1 text-xs text-muted">Views per day, last 14 days</figcaption>
          </figure>
        </>
      )}
    </section>
  );
}
