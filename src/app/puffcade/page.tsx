import type { Metadata } from "next";

import { PuffcadeGamePicker } from "@/components/puffcade-game-picker";
import { SiteFooter } from "@/components/site-footer";
import { Squiggle } from "@/components/squiggle";

export const metadata: Metadata = {
  title: "Puffcade",
  description: "Puffcade is where HAM's Puff-related games live.",
  alternates: { canonical: "/puffcade" },
  robots: { index: false, follow: false },
};

export default function PuffcadePage() {
  return (
    <>
      <main id="main" className="page-shell flex-1 pt-12 sm:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
          <h1 className="font-display relative w-fit text-hero">
            Puffcade
            <Squiggle draw="once" />
          </h1>
          <p className="text-lead text-muted">Puff-related games live here.</p>
        </div>

        <PuffcadeGamePicker />
      </main>

      <SiteFooter />
    </>
  );
}
