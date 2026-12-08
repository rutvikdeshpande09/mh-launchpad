"use client";

import type { Schedule } from "@/lib/schemas";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ZONES = [
  ["America/Los_Angeles", "Pacific"],
  ["America/Denver", "Mountain"],
  ["America/Chicago", "Central"],
  ["America/New_York", "Eastern"],
  ["America/Phoenix", "Arizona"],
  ["America/Anchorage", "Alaska"],
  ["Pacific/Honolulu", "Hawaii"],
] as const;

export const DEFAULT_SCHEDULE: Schedule = { days: [1, 2, 3, 4, 5], open: "09:00", close: "17:00", tz: "America/Los_Angeles" };

/** Optional exact hours. Lets customers filter by "Open now". Separate from the free-text hours line. */
export default function ScheduleEditor({ value, onChange }: { value: Schedule | undefined; onChange: (v: Schedule | undefined) => void }) {
  if (!value) {
    return (
      <div>
        <p className="text-sm font-semibold">Exact opening hours (optional)</p>
        <p className="mt-1 text-xs text-muted">Add them and your business shows up when customers choose “Open now”.</p>
        <button type="button" className="btn btn-ghost mt-2" onClick={() => onChange(DEFAULT_SCHEDULE)}>Add opening hours</button>
      </div>
    );
  }
  const toggle = (d: number) => {
    const days = value.days.includes(d) ? value.days.filter((x) => x !== d) : [...value.days, d].sort();
    onChange({ ...value, days });
  };
  return (
    <fieldset>
      <legend className="text-sm font-semibold">Exact opening hours</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {DAYS.map((name, d) => (
          <button
            key={name}
            type="button"
            aria-pressed={value.days.includes(d)}
            onClick={() => toggle(d)}
            className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-semibold ${value.days.includes(d) ? "bg-ink text-background" : "bg-surface"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-semibold">
          Opens
          <input type="time" className="field mt-1" value={value.open} onChange={(e) => e.target.value && onChange({ ...value, open: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Closes
          <input type="time" className="field mt-1" value={value.close} onChange={(e) => e.target.value && onChange({ ...value, close: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Time zone
          <select className="field mt-1" value={value.tz} onChange={(e) => onChange({ ...value, tz: e.target.value })}>
            {ZONES.map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      {value.days.length === 0 && <p className="mt-2 text-sm text-red-700">Choose at least one day, or remove the hours.</p>}
      <button type="button" className="mt-3 text-sm font-semibold text-brand underline" onClick={() => onChange(undefined)}>Remove exact hours</button>
    </fieldset>
  );
}
