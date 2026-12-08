"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { postJson } from "@/lib/client";

const REASONS = ["Wrong or outdated information", "Offensive or unsafe content", "Not a real business", "Shows private details", "Something else"];

/** Lets any visitor flag a page. Goes to the organizers' review list, never to the owner. */
export default function ReportForm({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    try {
      await postJson("/api/report", {
        slug,
        reason: f.get("reason"),
        details: f.get("details"),
        contact: f.get("contact"),
        website: f.get("website"), // honeypot
      });
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report.");
      setState("idle");
    }
  }

  if (state === "sent") return <p role="status" className="mt-4 text-sm font-semibold">Thank you. The MH Launchpad team will review this page.</p>;

  if (!open) {
    return (
      <button type="button" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline" onClick={() => setOpen(true)}>
        <Flag size={14} /> Report this page
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-4 max-w-md space-y-3 rounded-xl border border-black/10 bg-white p-4 text-left text-[#3b4252]">
      <label className="block text-sm font-semibold">
        What is wrong?
        <select name="reason" required className="field mt-1" defaultValue="">
          <option value="" disabled>Choose one</option>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Details (optional)
        <textarea name="details" rows={3} maxLength={600} className="field mt-1" />
      </label>
      <label className="block text-sm font-semibold">
        Your email, if you want a reply (optional)
        <input name="contact" maxLength={120} className="field mt-1" />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send report"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
