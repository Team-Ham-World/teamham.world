import Link from "next/link";

import { HamWordmark } from "@/components/ham-wordmark";

const FOOTER_LINK =
  "inline-flex min-h-11 items-center font-bold text-paper decoration-2 underline-offset-[0.35em] hover:underline";

/**
 * The back cover.
 *
 * The page is one sheet of paper cut off by hand, and the ink under the cut is
 * whatever it lies on. Member pages carry the identical footer in their own two
 * colours: a member page is still teamham.world.
 *
 * Focus rings are blue everywhere else, which vanishes on ink, so inside the
 * footer the interactive colour is paper.
 */
export function SiteFooter({
  children,
}: Readonly<{
  /** Something sitting on the cut edge. Decoration only. */
  children?: React.ReactNode;
}>) {
  return (
    <footer className="relative mt-24 [--color-interactive-blue:var(--color-paper)] sm:mt-32">
      {children}

      <svg
        aria-hidden="true"
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        className="relative -mb-px block h-4 w-full text-ink sm:h-6"
      >
        <path
          fill="currentColor"
          d="M0 13L92 8L214 16L336 6L471 12L634 4L762 13L905 7L1043 16L1200 9V24H0Z"
        />
      </svg>

      <div className="relative bg-ink text-paper">
        <div className="page-shell flex flex-col gap-x-16 gap-y-10 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pt-14 md:flex-row md:items-end md:justify-between">
          <div>
            <HamWordmark className="h-24 w-auto sm:h-32" />
            <p className="mt-6 text-paper/80">
              teamham.world &#183; made by HAM
            </p>
          </div>

          <div className="flex flex-wrap gap-x-10 md:justify-end">
            <nav aria-label="Site">
              <ul className="flex flex-wrap gap-x-7">
                <li>
                  <Link href="/#things" className={FOOTER_LINK}>
                    Things
                  </Link>
                </li>
                <li>
                  <Link href="/members" className={FOOTER_LINK}>
                    Members
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label="Legal">
              <ul className="flex flex-wrap gap-x-7">
                <li>
                  <Link href="/privacy" className={FOOTER_LINK}>
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className={FOOTER_LINK}>
                    Terms
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
