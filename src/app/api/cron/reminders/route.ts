import { listDueForReminder, markReminderSent } from "@/lib/store";

// Runs monthly (see vercel.json). Emails owners whose site has not been reviewed for a year.
// Needs RESEND_API_KEY and REMINDER_FROM (an address on a domain verified in Resend). Without them it only reports who is due.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized." }, { status: 401 });

  const due = await listDueForReminder();
  const key = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM;
  if (!key || !from) return Response.json({ due: due.length, sent: 0, note: "Email is not configured: set RESEND_API_KEY and REMINDER_FROM." });

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mh-launchpad.vercel.app";
  let sent = 0;
  for (const d of due) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from,
        to: d.email,
        subject: `Are your hours and prices on ${d.name}'s page still right?`,
        text: `Hello!\n\nIt has been a year since ${d.name}'s MH Launchpad page was last checked. Please take a minute to make sure your hours, prices and announcement are still correct.\n\nSign in and confirm: ${origin}/owner\n\nThank you,\nMH Launchpad`,
      }),
    }).catch(() => null);
    if (res?.ok) {
      await markReminderSent(d.slug);
      sent += 1;
    }
  }
  return Response.json({ due: due.length, sent });
}
