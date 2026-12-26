import Link from "next/link";

import { HamWordmark } from "@/components/ham-wordmark";
import { MemberBadge } from "@/components/member-badge";
import { SiteNavLinks } from "@/components/site-nav-links";

/**
 * Site header.
 *
 * The wordmark sits here rather than inside the hero so the mark — and a way
 * back home — travels with every page. The row takes its height from
 * `--nav-height`, the same value the hero subtracts from the viewport, so the
 * two can never disagree.
 *
 * The front page is the exception: its cover carries the mark as big as the page
 * takes it, so the header there drops its small one (`globals.css`).
 *
 * `MemberBadge` resolves the session in the browser, so putting it in the
 * shared layout does not make the pages under it dynamic.
 */
export function SiteNav() {
  return (
    <header className="page-shell">
      <div className="flex h-(--nav-height) items-center justify-between gap-3 border-b-2 border-ink">
        <Link
          href="/"
          data-site-logo
          aria-label="HAM &#8212; home"
          className="shrink-0 transition-transform hover:-translate-y-0.5"
        >
          <HamWordmark className="h-9 w-auto text-ink min-[22rem]:h-10 sm:h-[3.25rem]" />
        </Link>

        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <SiteNavLinks />
          <MemberBadge />
        </div>
      </div>
    </header>
  );
}
