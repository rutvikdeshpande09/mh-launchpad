import { z } from "zod";
import { recordEvent } from "@/lib/extras";
import { clientIp, rateLimit } from "@/lib/ratelimit";

// Anonymous counter for "someone copied the share message". No identity is stored.
const Body = z.object({ slug: z.string().min(1).max(80), kind: z.literal("copy_message") });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  if (!rateLimit(`evt:${clientIp(req)}`, 30, 10 * 60_000)) return Response.json({ ok: true }); // quietly ignore floods
  await recordEvent(parsed.data.slug, parsed.data.kind);
  return Response.json({ ok: true });
}
