import { communityOfContent, countBy } from "@/lib/communities";
import { listBusinesses } from "@/lib/store";

// Names of communities that already have live sites, so an ambassador can pick one instead of typing it.
export async function GET() {
  const places = countBy((await listBusinesses()).map((b) => communityOfContent(b.content)).filter((c) => c !== "Other"));
  return Response.json({ communities: places.map((p) => p.label) });
}
