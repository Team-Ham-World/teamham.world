import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { PuffPrint } from "@/components/puff-print";
import { SiteFooter } from "@/components/site-footer";
import type { PuffStillId } from "@/lib/puff/poses";

/**
 * The page for an address with nothing behind it.
 *
 * States only what is true and offers one useful way on. Puff looks for the
 * missing page too.
 */
export function LostPage({
  title,
  href,
  linkLabel,
  pose = "left",
  children,
}: Readonly<{
  title: string;
  href: string;
  linkLabel: string;
  pose?: PuffStillId;
  children: ReactNode;
}>) {
  return (
    <>
      <main
        id="main"
        className="page-shell grid flex-1 content-center items-center gap-x-16 gap-y-10 py-14 md:grid-cols-[minmax(0,1.3fr)_auto]"
      >
        <div>
          <h1 className="font-display max-w-[14ch] text-hero">{title}</h1>
          <p className="mt-7 max-w-[46ch] text-lead text-muted">{children}</p>
          <Link href={href} className="btn btn-solid btn-lg mt-9">
            {linkLabel}
            <ArrowRightIcon />
          </Link>
        </div>
        {/* No priority, although she is in view: Next sends this screen along
            with every page, and each of them would fetch her. */}
        <PuffPrint
          pose={pose}
          className="w-[clamp(12rem,30vw,27rem)] max-md:order-first max-md:-ml-3"
        />
      </main>
      <SiteFooter />
    </>
  );
}
