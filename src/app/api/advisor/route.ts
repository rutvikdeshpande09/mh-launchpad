import { z } from "zod";
import { authorizeOrganizer, signedInEmail } from "@/lib/owner";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { confirmCertificate, isAdvisorEmail, listCertificates } from "@/lib/store";

const bad = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Advisors (advisors table) and website organizers may confirm service hours. */
async function gate(req: Request): Promise<{ email: string } | Response> {
  const email = await signedInEmail(req);
  if (!email) return bad("Please sign in as an advisor.", 401);
  if ((await isAdvisorEmail(email)) || (await authorizeOrganizer(req))) return { email };
  return bad("This account isn't set up as an advisor.", 403);
}

export async function GET(req: Request) {
  const who = await gate(req);
  if (who instanceof Response) return who;
  const [pending, confirmed] = await Promise.all([listCertificates("pending"), listCertificates("confirmed")]);
  return Response.json({ pending, confirmed: confirmed.slice(0, 30) });
}

const Body = z.object({ id: z.string().min(1).max(64), hours: z.number().min(0.5).max(40) });

export async function POST(req: Request) {
  const who = await gate(req);
  if (who instanceof Response) return who;
  if (!rateLimit(`adv:${clientIp(req)}`, 60, 10 * 60_000)) return bad("Too many changes. Please wait a few minutes.", 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad("Enter hours between 0.5 and 40.");
  const ok = await confirmCertificate(parsed.data.id, who.email, Math.round(parsed.data.hours * 2) / 2);
  return ok ? Response.json({ ok: true }) : bad("Could not save. The database update for advisor sign-off may not have been run yet.", 500);
}
