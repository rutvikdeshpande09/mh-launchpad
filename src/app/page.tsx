import Image from "next/image";
import Link from "next/link";
import { PILOT } from "@/lib/pilot";
import ExploreDirectory from "@/components/ExploreDirectory";
import { toDirectoryItem } from "@/lib/communities";
import { geocodeCommunities } from "@/lib/geocode";
import { withKinds } from "@/lib/kinds";
import { listAllBusinesses, listBusinesses } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  { title: "A student earns the Ambassador badge", text: "High schoolers pass a 60-second skill check, graded by AI, before they can interview anyone." },
  { title: "They interview the owner", text: "Five questions, spoken or typed, in the owner's own language. We support 16, including Hindi, Tamil, Telugu, Bengali, Punjabi, Gujarati, Spanish and Mandarin." },
  { title: "Gemini drafts the site", text: "The answers become a bilingual website and a digital business card. The draft stays private." },
  { title: "The owner approves it", text: "Nothing is public until the owner says so. The student gets a certificate for their service hours." },
];

export default async function Home() {
  const businesses = await listBusinesses();
  const items = await withKinds(businesses.map(toDirectoryItem));
  const centers = await geocodeCommunities(items.map((i) => i.community));
  const all = (await listAllBusinesses()).filter((b) => !b.isDemo);
  const builtReal = all.length; // includes private drafts
  const liveReal = all.filter((b) => b.published).length; // owner-approved, including ones kept off the homepage
  return (
    <>
      {/* Hero: one headline, one sentence, one button, one picture. */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-28">
        <div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl">A website for every home business in Mountain House.</h1>
          <p className="measure mt-6 text-lg text-muted">
            Student ambassadors interview home bakers, tutors, tailors and notaries in their own language. We turn the interview into a free website and
            digital business card, and the owner approves it before anyone sees it.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href="#explore" className="btn btn-primary">Browse local businesses</Link>
            <Link href="/owner" className="link text-sm font-semibold">I own a business</Link>
            <Link href="/ambassador" className="link text-sm font-semibold">I&apos;m a student</Link>
          </div>
        </div>
        <figure>
          <div className="overflow-hidden rounded-md border border-line bg-surface">
            <div className="flex items-center gap-1.5 border-b border-line px-3 py-2" aria-hidden>
              <span className="size-2 rounded-full bg-line" />
              <span className="size-2 rounded-full bg-line" />
              <span className="size-2 rounded-full bg-line" />
            </div>
            <Image src="/hero-site.png" alt="A finished business website built with MH Launchpad: a tamale seller's page with the business name, tagline and menu." width={1440} height={900} priority className="h-auto w-full" />
          </div>
          <figcaption className="mt-3 text-sm text-muted">A demo site. Each owner&apos;s site has their own name, colours, photos and menu.</figcaption>
        </figure>
      </section>

      {/* How it works: a numbered list, not four identical cards. */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">From a conversation to a live website</h2>
          </div>
          <ol className="divide-y divide-line border-y border-line">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[3rem_1fr] gap-4 py-7">
                <span className="font-[family-name:var(--font-display)] text-3xl text-muted tabular-nums">{i + 1}</span>
                <div>
                  <h3 className="text-xl">{s.title}</h3>
                  <p className="measure mt-2 text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pilot numbers: plain figures, no box. */}
      <section aria-label="Pilot results" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <p className="eyebrow">Our pilot in Mountain House, as of {PILOT.asOf}</p>
          <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
            {[
              [PILOT.businessesCalled, "businesses called"],
              [PILOT.agreed, "said yes"],
              [builtReal, "sites built"],
              [liveReal, "live, approved by the owner"],
            ].map(([n, label]) => (
              <div key={label}>
                <dd className="font-[family-name:var(--font-display)] text-6xl leading-none tracking-tight tabular-nums">{n}</dd>
                <dt className="mt-3 text-sm text-muted">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="explore" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <h2 className="text-3xl sm:text-4xl">Local businesses on MH Launchpad</h2>
          <p className="measure mt-3 text-muted">Each one was launched by a student ambassador and approved by its owner. Filter by community or kind of business to find who is near you.</p>
          <ExploreDirectory items={items} centers={centers} />
        </div>
      </section>

      {/* Two audiences, side by side, in plain columns. */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-px bg-line px-0 lg:grid-cols-2">
          <div className="bg-background px-4 py-20 lg:pr-16">
            <h2 className="text-3xl">If you run a business from home</h2>
            <p className="measure mt-4 text-muted">
              Tell us what to call it and choose the student who will interview you. You see the draft first, you can edit every word, and you can hide the
              site at any time. It costs nothing.
            </p>
            <Link href="/owner" className="link mt-6 inline-block font-semibold">Get a website for your business</Link>
          </div>
          <div className="bg-background px-4 py-20 lg:pl-16">
            <h2 className="text-3xl">If you are a Mountain House High School student</h2>
            <p className="measure mt-4 text-muted">
              Pass the skill check, set up a public profile, and local owners can ask you to interview them. Every site you launch counts toward a
              certificate for your service hours.
            </p>
            <Link href="/ambassador" className="link mt-6 inline-block font-semibold">Become a Tech Ambassador</Link>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <div className="max-w-3xl">
            <h2 className="text-3xl">Judges: a 3-minute tour</h2>
            <ol className="mt-6 list-decimal space-y-3 pl-5 text-muted marker:text-ink">
              <li>Open a site under <a href="#explore" className="link">Explore</a>. Try the language toggle, the 3D cards and the flip-able business card.</li>
              <li>
                On <Link href="/ambassador" className="link">Ambassadors</Link>, choose <strong className="text-ink">Judge demo access</strong> and save a
                public profile (languages and a short bio).
              </li>
              <li>
                Open <Link href="/owner" className="link">For businesses</Link> in a private window, choose <strong className="text-ink">Demo owner access</strong>,
                enter a business name, pick your ambassador and send the request.
              </li>
              <li>
                Back as the ambassador, <strong className="text-ink">accept</strong> the request and press <strong className="text-ink">Start the interview</strong>.
                Type short answers (or record your voice), add an optional custom request, and generate a private <em>draft</em>.
              </li>
              <li>
                Press <strong className="text-ink">Approve &amp; publish</strong>, then open <Link href="/creations" className="link">My creations</Link> to{" "}
                <strong className="text-ink">Edit</strong> the text, change colours, or tell the AI &ldquo;Sold out of X, add Y for $5.&rdquo;
              </li>
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
