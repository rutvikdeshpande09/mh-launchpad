// Shared (client + server). Groups businesses by the community they serve, so the Explore filter
// works in any town without code changes: the places come from the data, not from a fixed list.
import type { Business } from "./schemas";

/** "Mountain House, CA" -> "Mountain House". Falls back to "Other" when the owner gave no area. */
export function communityOf(serviceArea: string | undefined): string {
  const first = (serviceArea ?? "").split(",")[0].trim().replace(/\s+/g, " ");
  return first || "Other";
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
  community: string;
  emoji: string;
  primary: string;
  accent: string;
  isDemo: boolean;
  altLabel: string | null; // e.g. "Hindi"; null when the site is English only
  searchText: string;
}

export function toDirectoryItem(b: Business): DirectoryItem {
  const c = b.content;
  const services = c.services.map((s) => s.name.en).join(" ");
  return {
    slug: b.slug,
    name: c.businessName,
    tagline: c.tagline.en,
    category: categoryOf(c.category),
    community: communityOf(c.serviceArea),
    emoji: c.theme.emoji,
    primary: c.theme.primary,
    accent: c.theme.accent,
    isDemo: b.isDemo,
    altLabel: b.altLang.code !== "en" ? b.altLang.label : null,
    searchText: `${c.businessName} ${c.tagline.en} ${c.category} ${services} ${c.serviceArea}`.toLowerCase(),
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
