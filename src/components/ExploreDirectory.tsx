"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { countBy, type DirectoryItem } from "@/lib/communities";

const ALL = "";

/** Reads ?place=&type=&q= so a filtered view can be shared as a link. */
function readParams() {
  const p = new URLSearchParams(window.location.search);
  return { place: p.get("place") ?? ALL, type: p.get("type") ?? ALL, q: p.get("q") ?? "" };
}

export default function ExploreDirectory({ items }: { items: DirectoryItem[] }) {
  const [f, setF] = useState({ place: ALL, type: ALL, q: "" });
  const { place, type, q } = f;
  const setPlace = (v: string) => setF((o) => ({ ...o, place: v }));
  const setType = (v: string) => setF((o) => ({ ...o, type: v }));
  const setQ = (v: string) => setF((o) => ({ ...o, q: v }));
  const [ready, setReady] = useState(false);

  // Restore filters from the address bar after hydration (keeps server and client HTML identical).
  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (!live) return;
      setF(readParams());
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  // Keep the address bar in step with the filters, without adding history entries.
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (place) p.set("place", place);
    if (type) p.set("type", type);
    if (q.trim()) p.set("q", q.trim());
    const qs = p.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [place, type, q, ready]);

  const places = useMemo(() => countBy(items.map((i) => i.community)), [items]);
  const types = useMemo(() => countBy(items.map((i) => i.category)), [items]);

  const needle = q.trim().toLowerCase();
  const shown = items.filter(
    (i) =>
      (!place || i.community.toLowerCase() === place.toLowerCase()) &&
      (!type || i.category.toLowerCase() === type.toLowerCase()) &&
      (!needle || i.searchText.includes(needle)),
  );
  const filtering = Boolean(place || type || needle);
  const clear = () => setF({ place: ALL, type: ALL, q: "" });

  if (items.length === 0) {
    return (
      <div className="card mt-8 p-8 text-center">
        <p className="text-4xl">🌱</p>
        <p className="mt-2 font-bold">The first sites are on their way</p>
        <p className="mt-1 text-sm text-muted">Owners approve their page before it appears here.</p>
      </div>
    );
  }

  return (
    <>
      <div className="mt-8 rounded-2xl border-[1.5px] border-ink bg-surface/95 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
          <div>
            <label htmlFor="explore-search" className="text-sm font-bold">Search</label>
            <input
              id="explore-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="A name, a dish, a subject…"
              className="field mt-1"
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="explore-type" className="text-sm font-bold">Kind of business</label>
            <select id="explore-type" value={type} onChange={(e) => setType(e.target.value)} className="field mt-1">
              <option value={ALL}>All kinds ({items.length})</option>
              {types.map((t) => (
                <option key={t.label} value={t.label}>{t.label} ({t.count})</option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-bold">Community</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[{ label: "All communities", value: ALL, count: items.length }, ...places.map((p) => ({ label: p.label, value: p.label, count: p.count }))].map((p) => {
              const on = place.toLowerCase() === p.value.toLowerCase();
              return (
                <button
                  key={p.value || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPlace(p.value)}
                  className={`rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    on ? "bg-ink text-background" : "bg-surface text-ink hover:bg-cta"
                  }`}
                >
                  {p.label} <span className={on ? "opacity-80" : "text-muted"}>{p.count}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm" aria-live="polite">
        <p className="font-semibold">
          {filtering ? `${shown.length} of ${items.length} businesses` : `${items.length} ${items.length === 1 ? "business" : "businesses"}`}
          {place && <> in {place}</>}
        </p>
        {filtering && (
          <button type="button" onClick={clear} className="font-semibold text-brand underline underline-offset-2">Clear filters</button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="card mt-4 p-8 text-center">
          <p className="font-bold">No businesses match these filters</p>
          <p className="mt-1 text-sm text-muted">Try another community or kind of business, or clear the filters to see everyone.</p>
          <button type="button" onClick={clear} className="btn btn-primary mt-4">Clear filters</button>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <Link key={b.slug} href={`/sites/${b.slug}`} className="card group overflow-hidden transition hover:-translate-y-1">
              <div
                className="grid h-32 place-items-center text-6xl"
                style={{ background: `linear-gradient(135deg, ${b.primary}, ${b.accent})` }}
              >
                {b.emoji}
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold group-hover:underline">{b.name}</h3>
                  {b.isDemo && <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold">Demo</span>}
                </div>
                <p className="mt-1 text-sm text-muted">{b.tagline}</p>
                <p className="mt-3 text-xs font-semibold text-ink">
                  {b.category} · {b.community}
                  {b.altLabel && <> · English + {b.altLabel}</>}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
