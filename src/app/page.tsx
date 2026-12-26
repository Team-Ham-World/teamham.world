import { HomeCover } from "@/components/home-cover";
import { MemberDirectory } from "@/components/member-directory";
import { ProjectShelf } from "@/components/project-shelf";
import { PuffPrint } from "@/components/puff-print";
import { SiteFooter } from "@/components/site-footer";
import { Squiggle } from "@/components/squiggle";

/*
 * Single-page hub. Simple, one-use static sections stay inline here rather than
 * being fragmented into components that would each have exactly one caller. The
 * cover is the exception: its composition is a stylesheet of its own.
 */
export default function Home() {
  return (
    <>
      <main id="main" className="flex-1">
        <HomeCover />

        <div className="page-shell">
        <section
          id="things"
          aria-labelledby="things-heading"
          className="scroll-mt-10 pt-16 sm:pt-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <h2
              id="things-heading"
              className="font-display relative w-fit text-title"
            >
              Things
              <Squiggle />
            </h2>
            <p className="text-lead text-muted">
              Here&#8217;s what we&#8217;re working on.
            </p>
          </div>

          <div className="mt-14 sm:mt-20">
            <ProjectShelf />
          </div>
        </section>

        {/*
         * Renders its own `Who` heading, or nothing at all while the member
         * catalog is empty — the one section here that can legitimately have
         * nothing to show.
         */}
        <MemberDirectory />

        <section
          id="whats-this"
          aria-labelledby="whats-this-heading"
          className="mt-28 grid gap-x-10 gap-y-8 sm:mt-40 lg:grid-cols-12 lg:gap-x-16"
        >
          <h2
            id="whats-this-heading"
            className="font-display text-title lg:col-span-5"
          >
            What&#8217;s this?
          </h2>
          <p className="max-w-[60ch] text-lead text-muted lg:col-span-7">
            HAM is a private group of friends. We hang out in our own Discord
            and build things when someone has an idea and other people show up.
            This page is our public shelf, but the things on it are for HAM
            members. Joining happens privately through the group, not through
            this website, and there&#8217;s nothing to buy.
          </p>
        </section>
        </div>
      </main>

      <SiteFooter>
        {/* Puff looks over the cut edge, so the page ends on a face. */}
        <div
          aria-hidden="true"
          className="page-shell pointer-events-none absolute inset-x-0 bottom-full -mb-3 flex justify-end sm:-mb-4"
        >
          <div className="h-32 overflow-hidden sm:h-[10.5rem]">
            <PuffPrint pose="peek" className="w-44 sm:w-56" />
          </div>
        </div>
      </SiteFooter>
    </>
  );
}
