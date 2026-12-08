import type { Metadata } from "next";
import Link from "next/link";
import { communitySlug, countBy, communityOfContent } from "@/lib/communities";
import { listBusinesses } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Communities | MH Launchpad", description: "Every community with local businesses on MH Launchpad." };

export default async function Communities() {
  const places = countBy((await listBusinesses()).map((b) => communityOfContent(b.content)));
  return (
    <div className="mx-auto max-w-4xl px-4 py-14">
      <h1 className="text-4xl font-extrabold">Communities</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Each community has its own page of local businesses. Want your town here? <Link href="/start-a-chapter" className="font-semibold text-brand underline">Start a chapter</Link>.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {places.map((p) => (
          <li key={p.label}>
            <Link href={`/c/${communitySlug(p.label)}`} className="card block p-6 transition hover:-translate-y-1">
              <p className="text-2xl font-bold">{p.label}</p>
              <p className="mt-1 text-sm text-muted">{p.count} {p.count === 1 ? "business" : "businesses"}</p>
            </Link>
          </li>
        ))}
      </ul>
      {places.length === 0 && <p className="card mt-8 p-8 text-center font-semibold">No communities yet. The first sites are on their way.</p>}
    </div>
  );
}
