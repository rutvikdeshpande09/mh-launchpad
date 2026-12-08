import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ExploreDirectory from "@/components/ExploreDirectory";
import { communityOfContent, communitySlug, toDirectoryItem } from "@/lib/communities";
import { geocodeCommunities } from "@/lib/geocode";
import { withKinds } from "@/lib/kinds";
import { listBusinesses } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ community: string }> };

async function load(slug: string) {
  const all = await listBusinesses();
  const mine = all.filter((b) => communitySlug(communityOfContent(b.content)) === slug);
  return { mine, name: mine.length ? communityOfContent(mine[0].content) : null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await load((await params).community);
  return name
    ? { title: `Local businesses in ${name} | MH Launchpad`, description: `Home-based businesses in ${name}, launched by student ambassadors.` }
    : { title: "MH Launchpad" };
}

export default async function CommunityPage({ params }: Props) {
  const { mine, name } = await load((await params).community);
  if (!name) notFound();
  const centers = await geocodeCommunities([name]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <Link href="/c" className="text-sm font-semibold text-brand underline">All communities</Link>
      <h1 className="mt-2 text-4xl font-extrabold">Local businesses in {name}</h1>
      <p className="mt-2 max-w-2xl text-muted">Home-based businesses launched by student ambassadors and approved by their owners.</p>
      <ExploreDirectory items={await withKinds(mine.map(toDirectoryItem))} fixedPlace={name} centers={centers} />
    </div>
  );
}
