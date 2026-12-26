import type { Metadata } from "next";

import { LostPage } from "@/components/lost-page";

export const metadata: Metadata = {
  title: "Page not found — HAM",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <LostPage
      title="Nothing is pinned here."
      href="/"
      linkLabel="Back to the shelf"
    >
      This address doesn&#8217;t lead anywhere on teamham.world. It may have been
      mistyped, or the page may have come down.
    </LostPage>
  );
}
