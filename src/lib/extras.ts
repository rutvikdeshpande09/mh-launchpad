import "server-only";
import { randomUUID } from "node:crypto";
import { admin, getBusiness, listInquiries, usingSupabase } from "./store";

/**
 * Features backed by the tables in supabase/expansion.sql: owner stats, reports and the daily AI cap.
 * Every function fails quietly when the table is missing, so the app works before the SQL is run.
 */

// ---------- in-memory fallback (local, no database) ----------
interface MemEvent { slug: string; kind: EventKind; at: number }
interface MemReport { id: string; slug: string; reason: string; details: string; contact: string; status: ReportStatus; createdAt: string }
interface MemX { events: MemEvent[]; reports: MemReport[]; usage: Map<string, number> }
const g = globalThis as unknown as { __mhx?: MemX };
const fresh = (): MemX => ({ events: [], reports: [], usage: new Map() });
const mem: MemX = (g.__mhx ??= fresh());

// ---------- stats ----------
export type EventKind = "view" | "share_kit" | "copy_message";

export async function recordEvent(slug: string, kind: EventKind): Promise<void> {
  if (!usingSupabase) {
    mem.events.push({ slug, kind, at: Date.now() });
    if (mem.events.length > 5000) mem.events.splice(0, 1000);
    return;
  }
  const b = await getBusiness(slug);
  if (!b || !b.published) return;
  const { error } = await admin().from("site_events").insert({ business_id: b.id, kind });
  if (error) console.warn("recordEvent skipped:", error.message);
}

export type { Stats } from "./extras-types";
import type { Stats } from "./extras-types";

export async function getStats(slug: string): Promise<Stats> {
  const out: Stats = { available: true, views: 0, shareKit: 0, copies: 0, messages: 0, daily: [] };
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const perDay = new Map<string, number>(days.map((d) => [d, 0]));
  const add = (day: string, kind: string, n: number) => {
    if (kind === "view") {
      out.views += n;
      if (perDay.has(day)) perDay.set(day, (perDay.get(day) ?? 0) + n);
    } else if (kind === "share_kit") out.shareKit += n;
    else if (kind === "copy_message") out.copies += n;
  };

  if (!usingSupabase) {
    const since = Date.now() - 30 * 864e5;
    for (const e of mem.events) if (e.slug === slug && e.at > since) add(new Date(e.at).toISOString().slice(0, 10), e.kind, 1);
  } else {
    const b = await getBusiness(slug);
    if (!b) return { ...out, available: false };
    const { data, error } = await admin().rpc("site_stats_30d", { p_business_id: b.id });
    if (error) return { ...out, available: false }; // expansion.sql not run yet
    for (const r of (data ?? []) as { day: string; kind: string; n: number | string }[]) add(String(r.day).slice(0, 10), r.kind, Number(r.n));
  }
  const since = Date.now() - 30 * 864e5;
  out.messages = (await listInquiries(slug)).filter((i) => new Date(i.createdAt).getTime() > since).length;
  out.daily = days.map((day) => ({ day, views: perDay.get(day) ?? 0 }));
  return out;
}

// ---------- reports ----------
export type ReportStatus = "open" | "resolved" | "dismissed";
export interface Report {
  id: string;
  slug: string;
  businessName: string;
  reason: string;
  details: string;
  contact: string;
  status: ReportStatus;
  createdAt: string;
}

export async function createReport(slug: string, r: { reason: string; details: string; contact: string }): Promise<boolean> {
  if (!usingSupabase) {
    mem.reports.unshift({ id: randomUUID(), slug, ...r, status: "open", createdAt: new Date().toISOString() });
    return true;
  }
  const b = await getBusiness(slug);
  if (!b) return false;
  const { error } = await admin().from("reports").insert({ business_id: b.id, reason: r.reason, details: r.details, contact: r.contact });
  if (error) console.warn("createReport failed:", error.message);
  return !error;
}

export async function listReports(status: ReportStatus): Promise<Report[]> {
  if (!usingSupabase) {
    const out: Report[] = [];
    for (const r of mem.reports.filter((x) => x.status === status)) {
      out.push({ ...r, businessName: (await getBusiness(r.slug))?.content.businessName ?? r.slug });
    }
    return out;
  }
  const { data, error } = await admin()
    .from("reports")
    .select("id,reason,details,contact,status,created_at,businesses(slug,content)")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !data) return [];
  return data.map((r) => {
    const biz = (Array.isArray(r.businesses) ? r.businesses[0] : r.businesses) as { slug: string; content: { businessName: string } } | null;
    return {
      id: r.id as string,
      slug: biz?.slug ?? "",
      businessName: biz?.content?.businessName ?? "(deleted site)",
      reason: r.reason as string,
      details: (r.details as string) ?? "",
      contact: (r.contact as string) ?? "",
      status: r.status as ReportStatus,
      createdAt: r.created_at as string,
    };
  });
}

export async function resolveReport(id: string, status: Exclude<ReportStatus, "open">, by: string): Promise<boolean> {
  if (!usingSupabase) {
    const r = mem.reports.find((x) => x.id === id);
    if (r) r.status = status;
    return Boolean(r);
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const { error } = await admin().from("reports").update({ status, resolved_at: new Date().toISOString(), resolved_by: by }).eq("id", id);
  return !error;
}

export async function countOpenReports(): Promise<number> {
  if (!usingSupabase) return mem.reports.filter((r) => r.status === "open").length;
  const { count, error } = await admin().from("reports").select("id", { count: "exact", head: true }).eq("status", "open");
  return error ? 0 : (count ?? 0);
}

// ---------- daily AI cap ----------
/** Counts one AI call for today. False once the daily cap is passed. Fails open if the database function is missing. */
export async function withinDailyCap(kind: string, cap = Number(process.env.AI_DAILY_CAP ?? 300)): Promise<boolean> {
  if (!usingSupabase) {
    const key = `${new Date().toISOString().slice(0, 10)}:${kind}`;
    const n = (mem.usage.get(key) ?? 0) + 1;
    mem.usage.set(key, n);
    return n <= cap;
  }
  const { data, error } = await admin().rpc("bump_usage", { p_kind: kind, p_cap: cap });
  if (error) return true; // expansion.sql not run yet: do not block people
  return data !== false;
}

export const DAILY_CAP_MESSAGE = "The free AI quota for today has been used up. Please try again tomorrow.";
