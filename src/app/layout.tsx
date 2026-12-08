import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Headlines: an editorial serif, paired with Geist for body text.
const display = Newsreader({ variable: "--font-display", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://mh-launchpad.vercel.app"),
  title: "MH Launchpad — local businesses, launched by local students",
  description:
    "Mountain House High School Tech Ambassadors turn a short multilingual interview into a free 3D website and digital business card for home-based local businesses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-background">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
              <Image src="/logo-icon.png" alt="" width={32} height={32} priority className="size-8 rounded-md" />
              MH Launchpad
            </Link>
            <div className="flex items-center gap-1 text-sm font-medium sm:gap-3">
              <Link href="/#explore" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">Explore</Link>
              <Link href="/c" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">Communities</Link>
              <Link href="/creations" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">My creations</Link>
              <Link href="/owner" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">For businesses</Link>
              <Link href="/ambassador" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">Ambassadors</Link>
              <Link href="/about" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">About</Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line px-4 py-10 text-center text-sm text-muted">
          <p>
            MH Launchpad is an independent project by Mountain House High School students.
          </p>
          <p className="mt-2">
            <Link href="/leaderboard" className="underline underline-offset-4 hover:text-ink">Leaderboard</Link>
            {" · "}
            <Link href="/start-a-chapter" className="underline underline-offset-4 hover:text-ink">Start a chapter</Link>
            {" · "}
            <Link href="/advisor" className="underline underline-offset-4 hover:text-ink">Advisor sign-in</Link>
            {" · "}
            <Link href="/organizer" className="underline underline-offset-4 hover:text-ink">Organizer sign-in</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
