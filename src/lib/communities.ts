// Shared (client + server). Groups businesses by the community they serve, so the Explore filter
// works in any town without code changes: the places come from the data, not from a fixed list.
import type { Business, Schedule, SiteContent } from "./schemas";

/** "Mountain House, CA" -> "Mountain House". Falls back to "Other" when the owner gave no area. */
export function communityOf(serviceArea: string | undefined): string {
  const first = (serviceArea ?? "").split(",")[0].trim().replace(/\s+/g, " ");
  return first || "Other";
}

/** URL-safe key for a community page: "Mountain House" -> "mountain-house". */
export function communitySlug(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "other";
}

/** A business's community: the one chosen from the list, else the first part of its service area. */
export function communityOfContent(c: Pick<SiteContent, "community" | "serviceArea">): string {
  return communityOf(c.community?.trim() || c.serviceArea);
}

export function categoryOf(category: string | undefined): string {
  const c = (category ?? "").trim().replace(/\s+/g, " ");
  return c || "Other";
}

/** The small, serializable slice of a business that the directory needs. */
export interface DirectoryItem {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  /** Group of similar categories (set by AI in kinds.ts); falls back to the category. */
  kind?: string;
  community: string;
  emoji: string;
  primary: string;
  accent: string;
  isDemo: boolean;
  altLabel: string | null; // e.g. "Hindi"; null when the site is English only
  schedule: Schedule | null; // when it is open, if the owner said
  searchText: string;
}

export function toDirectoryItem(b: Business): DirectoryItem {
  const c = b.content;
  // Search both languages, so a customer can type in either one.
  const services = c.services.map((s) => `${s.name.en} ${s.name.alt} ${s.description.en}`).join(" ");
  return {
    slug: b.slug,
    name: c.businessName,
    tagline: c.tagline.en,
    category: categoryOf(c.category),
    community: communityOfContent(c),
    emoji: c.theme.emoji,
    primary: c.theme.primary,
    accent: c.theme.accent,
    isDemo: b.isDemo,
    altLabel: b.altLang.code !== "en" ? b.altLang.label : null,
    schedule: c.schedule ?? null,
    searchText: `${c.businessName} ${c.tagline.en} ${c.tagline.alt} ${c.category} ${services} ${c.serviceArea}`.toLowerCase(),
  };
}

/** Case-insensitive grouping that keeps the first spelling seen, sorted by count then name. */
export function countBy(values: string[]): { label: string; count: number }[] {
  const map = new Map<string, { label: string; count: number }>();
  for (const v of values) {
    const k = v.toLowerCase();
    const hit = map.get(k);
    if (hit) hit.count += 1;
    else map.set(k, { label: v, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Mon–Fri 9:00–17:00"-style summary for a schedule. */
export function describeSchedule(s: Schedule): string {
  const days = s.days.length === 7 ? "Every day" : s.days.map((d) => DAY_NAMES[d]).join(", ");
  return `${days}, ${s.open} to ${s.close}`;
}

/** Is the business open right now, in ITS time zone (not the visitor's)? Overnight hours are supported. */
export function isOpenNow(s: Schedule | null, now = new Date()): boolean {
  if (!s) return false;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: s.tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = DAY_NAMES.indexOf(get("weekday"));
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const open = toMin(s.open);
  const close = toMin(s.close);
  if (close > open) return s.days.includes(day) && mins >= open && mins < close;
  // overnight, e.g. 18:00 to 02:00: the late part belongs to the day that opened
  return (s.days.includes(day) && mins >= open) || (s.days.includes((day + 6) % 7) && mins < close);
}

/** Great-circle distance in miles. */
export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
