import type { CalloutQuoteBlock } from "@/lib/members/v2/document";

import { MemberPageV2Section, type MemberPageV2Measure } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

const CALLOUT_MEASURES: Record<
  CalloutQuoteBlock["variant"],
  MemberPageV2Measure | undefined
> = {
  note: "reading",
  quote: "reading",
  sticky: "small",
  banner: undefined,
  pull: undefined,
};

export function MemberPageV2CalloutQuote({
  block,
}: Readonly<{ block: CalloutQuoteBlock }>) {
  const quoted = block.variant === "quote" || block.variant === "pull";

  return (
    <MemberPageV2Section
      block={block}
      label={quoted ? "Quote" : "Note"}
      measure={CALLOUT_MEASURES[block.variant]}
      data-callout-variant={block.variant}
    >
      <CalloutBody block={block} />
    </MemberPageV2Section>
  );
}

function CalloutBody({ block }: Readonly<{ block: CalloutQuoteBlock }>) {
  switch (block.variant) {
    case "note":
      return (
        <div className={styles.card}>
          <p className={styles.words}>{block.text}</p>
        </div>
      );
    case "quote":
      return (
        <figure className={styles.card}>
          <QuoteMark />
          <blockquote className={styles.quoteWords}>{block.text}</blockquote>
          <Attribution name={block.attribution} />
        </figure>
      );
    case "sticky":
      return (
        <div className={styles.sticky}>
          <p className={styles.words}>{block.text}</p>
        </div>
      );
    case "banner":
      return (
        <div className={styles.banner}>
          <p className={`font-display ${styles.bannerWords}`}>{block.text}</p>
        </div>
      );
    case "pull":
      return (
        <figure className={styles.pull}>
          <QuoteMark />
          <blockquote className={`font-display ${styles.pullWords}`}>
            {block.text}
          </blockquote>
          <Attribution name={block.attribution} />
        </figure>
      );
  }
}

function Attribution({ name }: Readonly<{ name: string | null }>) {
  if (!name) return null;
  return <figcaption className={styles.attribution}>{name}</figcaption>;
}

/**
 * The quotation marks are drawn, not typed: a member who already put quotes
 * around their quote does not get a second pair of them.
 */
function QuoteMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 34" className={styles.quoteMark}>
      <path
        d="M20.5 1.6C9.4 4.5 2 12.6 1.7 22.6c-.2 6 3.8 10 9.3 9.9 5-.1 8.7-3.7 8.7-8.5 0-4.5-3.1-7.8-7.5-8.1 1.3-4.3 4.6-7.4 9.5-9.4ZM46.3 1.6C35.2 4.5 27.8 12.6 27.5 22.6c-.2 6 3.8 10 9.3 9.9 5-.1 8.7-3.7 8.7-8.5 0-4.5-3.1-7.8-7.5-8.1 1.3-4.3 4.6-7.4 9.5-9.4Z"
        fill="currentColor"
      />
    </svg>
  );
}
