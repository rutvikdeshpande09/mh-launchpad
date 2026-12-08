"use client";

import { Check, Loader2, LogOut } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { postJson } from "@/lib/client";
import { fmtWait, requestMagicLink, useLinkCooldown } from "@/lib/magiclink";
import type { Certificate } from "@/lib/schemas";
import { hasSupabase, useOwnerSession } from "@/lib/useOwnerSession";

export default function AdvisorClient() {
  const { auth, ready, headers, supabase, signOut } = useOwnerSession();
  const token = auth?.kind === "supabase" ? auth.token : "";
  const who = auth?.kind === "supabase" ? auth.email : "";
  const [pending, setPending] = useState<Certificate[] | null>(null);
  const [confirmed, setConfirmed] = useState<Certificate[]>([]);
  const [hours, setHours] = useState<Record<string, string>>({});
  const [denied, setDenied] = useState("");
  const [email, setEmail] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const cooldown = useLinkCooldown();

  const load = useCallback(async () => {
    const res = await fetch("/api/advisor", { headers: headers() });
    const data = (await res.json().catch(() => ({}))) as { pending?: Certificate[]; confirmed?: Certificate[]; error?: string };
    if (res.status === 401 || res.status === 403) return setDenied(data.error ?? "Not allowed.");
    if (!res.ok || !data.pending) return setMessage({ kind: "err", text: data.error ?? "Could not load certificates." });
    setDenied("");
    setPending(data.pending);
    setConfirmed(data.confirmed ?? []);
    setHours(Object.fromEntries(data.pending.map((c) => [c.id, String(c.hours)])));
  }, [headers]);

  useEffect(() => {
    if (!token) return;
    let live = true;
    fetch("/api/advisor", { headers: { authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!live) return;
        const data = (await res.json().catch(() => ({}))) as { pending?: Certificate[]; confirmed?: Certificate[]; error?: string };
        if (res.status === 401 || res.status === 403) setDenied(data.error ?? "Not allowed.");
        else if (res.ok && data.pending) {
          setDenied("");
          setPending(data.pending);
          setConfirmed(data.confirmed ?? []);
          setHours(Object.fromEntries(data.pending.map((c) => [c.id, String(c.hours)])));
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [token]);

  async function sendLink() {
    if (!supabase || cooldown.left > 0) return;
    setBusy(true);
    setMessage(null);
    const r = await requestMagicLink(supabase, email, `${window.location.origin}/advisor`);
    setBusy(false);
    if (r.cooldown) cooldown.start(r.cooldown);
    if (r.ok) setLinkSent(true);
    else setMessage({ kind: "err", text: r.error });
  }

  async function confirm(c: Certificate) {
    const h = Number(hours[c.id]);
    if (!(h >= 0.5 && h <= 40)) return setMessage({ kind: "err", text: "Enter hours between 0.5 and 40." });
    setBusy(true);
    setMessage(null);
    try {
      await postJson("/api/advisor", { id: c.id, hours: h }, headers());
      setMessage({ kind: "ok", text: `Confirmed ${h} hours for ${c.studentName}.` });
      await load();
    } catch (e) {
      setMessage({ kind: "err", text: e instanceof Error ? e.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <h1 className="text-3xl font-extrabold">Advisor sign-off</h1>
        <p className="mt-2 text-muted">For the teacher or advisor who confirms student service hours.</p>
        <div className="card mt-6 space-y-4 p-6">
          {!hasSupabase ? (
            <p className="text-sm text-muted">Sign-in isn&apos;t configured on this server.</p>
          ) : linkSent ? (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">📬 Check your email and click the link to continue.</p>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); sendLink(); }}>
              <label className="block text-sm font-semibold">
                Advisor email
                <input type="email" required className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <button type="submit" className="btn btn-primary w-full" disabled={busy || cooldown.left > 0}>
                {busy && <Loader2 className="animate-spin" size={16} />} {cooldown.left > 0 ? `Please wait ${fmtWait(cooldown.left)}` : "Email me a sign-in link"}
              </button>
              <p className="text-xs text-muted">Only emails on the advisors list can use this page.</p>
            </form>
          )}
          {message && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{message.text}</p>}
        </div>
      </div>
    );
  }

  if (denied) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-3xl font-extrabold">Not an advisor</h1>
        <p className="mt-2 text-muted">{denied}</p>
        <p className="mt-2 text-sm text-muted">Signed in as {who}. Ask a website organizer to add this email to the advisors list.</p>
        <button type="button" className="btn btn-ghost mt-6" onClick={signOut}><LogOut size={16} /> Sign out</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Advisor sign-off</h1>
          <p className="text-sm text-muted">Signed in as {who}</p>
        </div>
        <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={signOut}><LogOut size={16} /> Sign out</button>
      </div>
      {message && (
        <p role="status" className={`mt-4 rounded-lg p-3 text-sm ${message.kind === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{message.text}</p>
      )}
      {!pending && !message && <Loader2 className="mt-8 animate-spin" />}

      {pending && (
        <>
          <section className="card mt-8 p-6">
            <h2 className="text-lg font-bold">Waiting for confirmation ({pending.length})</h2>
            <p className="mt-1 text-sm text-muted">Each row is a student&apos;s claim. The hours are an estimate: change them if they are wrong, then confirm.</p>
            {pending.length === 0 ? (
              <p className="mt-4 text-sm text-muted">Nothing waiting. New certificates appear here when a student builds a site.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {pending.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold">{c.studentName} · {c.businessName}</p>
                      <p className="text-xs text-muted">
                        {new Date(c.issuedAt).toLocaleDateString()} ·{" "}
                        <Link href={`/certificate/${c.id}`} className="underline">View certificate</Link>
                        {" · "}
                        <Link href={`/sites/${c.businessSlug}`} className="underline">View site</Link>
                      </p>
                    </div>
                    <div className="flex items-end gap-2">
                      <label className="text-xs font-semibold">
                        Hours
                        <input
                          type="number" min={0.5} max={40} step={0.5} className="field mt-1 !w-24"
                          value={hours[c.id] ?? ""} onChange={(e) => setHours((h) => ({ ...h, [c.id]: e.target.value }))}
                        />
                      </label>
                      <button type="button" className="btn btn-primary !py-2" disabled={busy} onClick={() => confirm(c)}>
                        <Check size={16} /> Confirm
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card mt-6 p-6">
            <h2 className="text-lg font-bold">Recently confirmed</h2>
            {confirmed.length === 0 ? (
              <p className="mt-2 text-sm text-muted">None yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line text-sm">
                {confirmed.map((c) => (
                  <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>{c.studentName} · {c.businessName}</span>
                    <span className="font-semibold">{c.confirmedHours ?? c.hours} h · {c.confirmedAt ? new Date(c.confirmedAt).toLocaleDateString() : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
