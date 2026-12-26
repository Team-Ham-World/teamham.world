import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { Squiggle } from "@/components/squiggle";

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

interface LegalDocumentProps {
  title: string;
  summary: string;
  lastUpdated: string;
  lastUpdatedIso: string;
  sections: LegalSection[];
}

/**
 * Shared long-form treatment for HAM's legal pages.
 *
 * A long document needs calm more than character: big title, plain summary, a
 * contents list that stays in reach on a wide screen, and one comfortable
 * column of text. The numbers are how people refer to a clause.
 */
export function LegalDocument({
  title,
  summary,
  lastUpdated,
  lastUpdatedIso,
  sections,
}: LegalDocumentProps) {
  return (
    <>
      <main id="main" className="page-shell flex-1 pt-12 sm:pt-20">
        <header className="grid items-end gap-x-16 gap-y-10 border-b-2 border-ink pb-12 sm:pb-16 lg:grid-cols-12">
          <h1 className="font-display relative w-fit max-w-[9ch] text-hero lg:col-span-7">
            {title}
            <Squiggle draw="once" />
          </h1>
          <div className="lg:col-span-5">
            <p className="max-w-[46ch] text-lead text-muted">{summary}</p>
            <p className="mt-5 text-muted">
              Last updated{" "}
              <time dateTime={lastUpdatedIso} className="font-bold text-ink">
                {lastUpdated}
              </time>
            </p>
          </div>
        </header>

        <div className="mt-12 grid items-start gap-x-16 gap-y-14 sm:mt-16 lg:grid-cols-12">
          <nav
            aria-label={`${title} contents`}
            className="lg:sticky lg:top-8 lg:col-span-4 lg:max-h-[calc(100svh-4rem)] lg:overflow-y-auto"
          >
            <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-1">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-11 items-baseline gap-3 py-2 font-bold decoration-2 underline-offset-[0.3em] hover:text-interactive-blue hover:underline"
                  >
                    <span
                      aria-hidden="true"
                      className="w-6 shrink-0 text-muted tabular-nums"
                    >
                      {index + 1}
                    </span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="max-w-[68ch] lg:col-span-8">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="scroll-mt-8 pb-14 last:pb-0 sm:pb-20"
              >
                <h2
                  id={`${section.id}-heading`}
                  className="font-display flex gap-4 text-heading"
                >
                  <span aria-hidden="true" className="text-decorative-red">
                    {index + 1}
                  </span>
                  {section.title}
                </h2>
                <div className="legal-copy mt-5 text-[1.0625rem] leading-relaxed text-muted">
                  {section.content}
                </div>
              </section>
            ))}
          </article>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
