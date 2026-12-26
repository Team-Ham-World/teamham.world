"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The two places a visitor can go from anywhere.
 *
 * A client component only because the shared layout cannot know which page it is
 * wrapping; everything else about the header stays on the server.
 */
export function SiteNavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main">
      <ul className="flex items-center gap-1 sm:gap-3">
        <li className="max-[25rem]:hidden">
          <Link
            href="/#things"
            className="inline-flex min-h-11 items-center px-2 font-bold decoration-decorative-red decoration-[3px] underline-offset-[0.4em] hover:underline"
          >
            Things
          </Link>
        </li>
        <li>
          <Link
            href="/members"
            aria-current={pathname === "/members" ? "page" : undefined}
            className="inline-flex min-h-11 items-center px-2 font-bold decoration-decorative-red decoration-[3px] underline-offset-[0.4em] hover:underline aria-[current=page]:underline"
          >
            Members
          </Link>
        </li>
      </ul>
    </nav>
  );
}
