"use client";

import { useEffect, useId, useState } from "react";

/** Pick an existing community from the list, or type a new town. Keeps names consistent so one community is not split in two. */
export default function CommunityInput({
  value,
  onChange,
  label = "Community",
  hint = "The town or neighborhood this business serves. Pick from the list so the same name is used everywhere.",
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  hint?: string;
}) {
  const listId = useId();
  const [options, setOptions] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/communities")
      .then((r) => r.json())
      .then((d: { communities?: string[] }) => live && setOptions(d.communities ?? []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input className="field mt-1" list={listId} value={value} maxLength={60} onChange={(e) => onChange(e.target.value)} placeholder="Start typing a town…" autoComplete="off" />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>
    </label>
  );
}
