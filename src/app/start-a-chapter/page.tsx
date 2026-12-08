import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Start a chapter | MH Launchpad",
  description: "How a school or community group can run MH Launchpad in its own town.",
};

const STEPS = [
  { title: "Find an advisor", text: "A teacher or club advisor who can confirm student service hours and be the contact for local businesses." },
  { title: "Recruit ambassadors", text: "Students pass a short AI-graded skill check and set up a public profile with the languages they speak." },
  { title: "Invite a few owners first", text: "Ask home-based owners one at a time. Nothing is published, named or shown without the owner's clear yes." },
  { title: "Interview, review, publish", text: "The ambassador interviews the owner, generates a private draft, and the owner approves it before it goes live." },
  { title: "Set the community name", text: "Each site's service area decides its community. Use the same name every time, such as the town name, and the community page appears by itself." },
];

export default function StartAChapter() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-extrabold">Start a chapter in your town</h1>
      <p className="mt-3 text-lg text-muted">
        MH Launchpad began at Mountain House High School, and the same steps work in any community. Communities are built from the places owners serve, so there is nothing to configure.
      </p>
      <ol className="mt-8 space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="card p-6">
            <h2 className="text-xl font-bold">{i + 1}. {s.title}</h2>
            <p className="mt-1 text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8">
        See who is already here on the <Link href="/c" className="font-semibold text-brand underline">communities page</Link>, or read the{" "}
        <a href="https://github.com/rutvikdeshpande09/mh-launchpad" className="font-semibold text-brand underline">code and setup guide</a>.
      </p>
    </div>
  );
}
