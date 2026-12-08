import type { Metadata } from "next";
import AdvisorClient from "@/components/AdvisorClient";

export const metadata: Metadata = { title: "Advisor sign-off | MH Launchpad", robots: { index: false } };

export default function AdvisorPage() {
  return <AdvisorClient />;
}
