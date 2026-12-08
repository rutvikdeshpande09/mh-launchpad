import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import QRCode from "qrcode";
import CopyText from "@/components/CopyText";
import PrintButton from "@/components/PrintButton";
import { recordEvent } from "@/lib/extras";
import { getBusiness } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Share kit | MH Launchpad" };

export default async function SharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await getBusiness(slug);
  // Only live sites can be shared: drafts and hidden sites stay private.
  if (!b || !b.published) notFound();

  after(() => recordEvent(slug, "share_kit"));

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/sites/${b.slug}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 600 });
  const c = b.content;

  const message = `Hi! ${c.businessName} now has a website. ${c.tagline.en} See what we offer and send a message here: ${url}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="no-print">
        <Link href={`/sites/${b.slug}`} className="text-sm font-semibold text-brand underline">Back to {c.businessName}</Link>
        <h1 className="mt-3 text-3xl font-extrabold">Share {c.businessName}</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Print the flyer for a window or a market table, or copy the message into a text, WhatsApp chat or email. Everyone who scans or taps goes to the same page.
        </p>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_20rem]">
        <section aria-label="Printable flyer" className="card p-8 text-center" style={{ borderColor: c.theme.primary, borderWidth: 4 }}>
          <p className="text-6xl" aria-hidden>{c.theme.emoji}</p>
          <h2 className="mt-3 text-4xl font-black" style={{ color: c.theme.primary }}>{c.businessName}</h2>
          <p className="mx-auto mt-2 max-w-md text-lg">{c.tagline.en}</p>
          {b.altLang.code !== "en" && <p className="mx-auto mt-1 max-w-md text-lg text-muted">{c.tagline.alt}</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`QR code that opens the ${c.businessName} website`} className="mx-auto mt-6 size-56" />
          <p className="mt-3 font-bold">Scan to see our menu and send a message</p>
          <p className="mt-1 break-all font-mono text-xs text-muted">{url}</p>
          <p className="mt-4 text-sm text-muted">{c.serviceArea}</p>
        </section>

        <div className="no-print space-y-6">
          <PrintButton />
          <div>
            <h2 className="mb-2 text-lg font-bold">Message to send</h2>
            <CopyText text={message} slug={b.slug} />
          </div>
        </div>
      </div>
    </div>
  );
}
