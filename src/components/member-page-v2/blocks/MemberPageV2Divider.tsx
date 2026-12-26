import type { DividerBlock } from "@/lib/members/v2/document";

import styles from "./blocks.module.css";

/** A drawn pause between two parts of a page. */
export function MemberPageV2Divider({
  block,
}: Readonly<{ block: DividerBlock }>) {
  return (
    <div
      role="separator"
      className={styles.divider}
      data-divider-variant={block.variant}
    >
      <DividerDrawing variant={block.variant} />
    </div>
  );
}

function DividerDrawing({
  variant,
}: Readonly<{ variant: DividerBlock["variant"] }>) {
  switch (variant) {
    case "squiggle":
      return <span className={styles.squiggleLine} />;
    case "cut":
      return (
        <>
          <Scissors />
          <span className={styles.cutLine} />
        </>
      );
    case "stars":
      return (
        <>
          <Star />
          <Star />
          <Star />
        </>
      );
    case "rule":
      return <span className={styles.ruleLine} />;
  }
}

function Scissors() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={styles.scissors}
    >
      <path d="M6.3 3.2C3.9 3.2 2.2 4.8 2.2 6.8S3.9 10.5 6.3 10.5 10.3 8.9 10.3 6.9 8.7 3.2 6.3 3.2ZM6.3 13.5C3.9 13.5 2.2 15.2 2.2 17.2S3.9 20.8 6.3 20.8 10.3 19.2 10.3 17.1 8.7 13.5 6.3 13.5Z" />
      <path d="M9.7 8.8 29.5 19.5M9.7 15.2 29.5 4.5" />
    </svg>
  );
}

function Star() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={styles.dividerStar}
    >
      <path d="M12.2 1.5C13 5.5 14.3 8 16.3 9.2 18 10.2 20.3 10.8 22.8 11.3 19 12.4 16.7 13.4 15.3 15 13.8 16.7 12.9 19.3 12.2 22.6 11.3 18.9 10.3 16.5 8.7 15 7 13.5 4.6 12.7 1.2 12.1 5 11.3 7.4 10.2 9 8.6 10.5 7 11.5 4.7 12.2 1.5Z" />
    </svg>
  );
}
