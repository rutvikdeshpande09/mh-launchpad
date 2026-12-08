import { unstable_cache } from "next/cache";
import { z } from "zod";
import { generateJson, hasGeminiKey, SAFETY_RULES } from "./gemini";
import type { DirectoryItem } from "./communities";

const GroupsSchema = z.object({
  groups: z
    .array(
      z.object({
        kind: z.string().describe("Short, plain name for the group, e.g. \"Notary services\""),
        categories: z.array(z.string()).describe("The exact input categories that belong in this group"),
      }),
    )
    .describe("Every input category must appear in exactly one group"),
});

const SYSTEM = `You tidy the "Kind of business" filter of a local business directory.
You get a list of free-text category labels written by different people. Merge labels that mean the same kind of business
(different wording, singular/plural, spelling, "service" vs "services", mobile vs office versions of the same trade) into one group,
and give each group a short, plain name (2-4 words, Title case first word only, e.g. "Notary services").
Rules:
- Copy each input label exactly as written into "categories". Every label appears in exactly one group; never invent or drop labels.
- Only merge labels that are really the same kind of business. Keep different trades apart (a tutor is not a baker). Prefer fewer, clear groups, but never lump unrelated things together.
- A label with no close match is its own group, and its name can be the label itself.
${SAFETY_RULES}`;

/** category (lower-case) -> group name. Cached per distinct category list, so the AI runs only when the set changes. */
async function mapFor(categories: string[]): Promise<Record<string, string>> {
  const key = categories.map((c) => c.toLowerCase()).sort().join("|");
  const run = unstable_cache(
    async () => {
      const out = await generateJson({
        system: SYSTEM,
        parts: [{ text: `Category labels:\n${categories.map((c) => `- ${c}`).join("\n")}` }],
        schema: GroupsSchema,
        temperature: 0.1,
      });
      const map: Record<string, string> = {};
      for (const g of out.groups) {
        const kind = g.kind.trim().slice(0, 40);
        if (!kind) continue;
        for (const c of g.categories) map[c.trim().toLowerCase()] ??= kind;
      }
      return map;
    },
    ["kind-groups", key],
    { revalidate: 60 * 60 * 24 },
  );
  return run();
}

/** Sets `kind` on each item. If the AI is unavailable, kind stays the raw category, so the filter still works. */
export async function withKinds(items: DirectoryItem[]): Promise<DirectoryItem[]> {
  const distinct = [...new Map(items.map((i) => [i.category.toLowerCase(), i.category])).values()];
  if (distinct.length < 2 || !hasGeminiKey()) return items;
  try {
    const map = await mapFor(distinct);
    return items.map((i) => ({ ...i, kind: map[i.category.toLowerCase()] ?? i.category }));
  } catch (e) {
    console.warn("Could not group kinds of business:", e instanceof Error ? e.message : e);
    return items;
  }
}
