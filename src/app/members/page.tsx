import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { HamWordmark } from "@/components/ham-wordmark";
import { MembersExplorer } from "@/components/members-explorer";
import { SiteFooter } from "@/components/site-footer";
import { listPublishedMembers } from "@/lib/members/dal";

export const metadata: Metadata = {
  title: "Meet HAM",
  description: "Explore the people of HAM and their personalized pages.",
  alternates: { canonical: "/members" },
};

export default async function MembersPage() {
  await connection();
  const members = await listPublishedMembers();
  if (members.length === 0) notFound();

  return (
    <>
      <main id="main" className="page-shell flex-1 pt-12 sm:pt-20">
        <MembersExplorer members={members}>
          <h1 className="font-display text-hero">
            Meet{" "}
            <HamWordmark className="-mb-[0.06em] inline-block h-[0.92em] w-auto align-baseline" />
          </h1>
          <p className="mt-6 max-w-[44ch] text-lead text-muted">
            Pick a card and wander in. Every page is shaped by the member who
            lives there.
          </p>
        </MembersExplorer>
      </main>
      <SiteFooter />
    </>
  );
}
