import { z } from "zod";
import { createReport } from "@/lib/extras";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { getBusiness } from "@/lib/store";

export const REPORT_REASONS = ["Wrong or outdated information", "Offensive or unsafe content", "Not a real business", "Shows private details", "Something else"] as const;

const Body = z.object({
  slug: z.string().min(1).max(80),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(600).optional(),
  contact: z.string().trim().max(120).optional(),
  website: z.string().optional(), // honeypot
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please choose what is wrong with this page." }, { status: 400 });
  const b = parsed.data;
  if (b.website) return Response.json({ ok: true }); // bots
  if (!rateLimit(`rep:${clientIp(req)}`, 4, 30 * 60_000)) return Response.json({ error: "Too many reports. Please try again later." }, { status: 429 });
  const site = await getBusiness(b.slug);
  if (!site || !site.published) return Response.json({ error: "Page not found." }, { status: 404 });
  const ok = await createReport(b.slug, { reason: b.reason, details: b.details ?? "", contact: b.contact ?? "" });
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Could not send the report. Please try again later." }, { status: 500 });
}
