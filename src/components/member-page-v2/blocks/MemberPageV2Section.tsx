import type { ReactNode } from "react";

import {
  memberBlockDefaultHeading,
  type HeadedMemberBlock,
} from "@/lib/members/v2/document";

import styles from "./blocks.module.css";

/**
 * How wide a block may get on a big page. Text stops at a comfortable line;
 * left out, a block uses all the room it is given.
 */
export type MemberPageV2Measure = "small" | "reading" | "medium";

/**
 * The shell around every block that can carry a title.
 *
 * A block with a title is a section named by it. Without one it is only a
 * section when there is something else to call it (`label`); an unnamed
 * landmark helps nobody.
 */
export function MemberPageV2Section({
  block,
  measure,
  defaultHeading = memberBlockDefaultHeading(block.type),
  label,
  className,
  children,
  ...data
}: Readonly<{
  block: HeadedMemberBlock;
  measure?: MemberPageV2Measure;
  /** Overrides the type's own title where a block plays a different part. */
  defaultHeading?: string | null;
  label?: string;
  className?: string;
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}>) {
  const heading = block.heading === undefined ? defaultHeading : block.heading;
  const headingId = `block-${block.id}-title`;
  const Shell = heading || label ? "section" : "div";

  return (
    <Shell
      {...data}
      className={`${styles.section}${className ? ` ${className}` : ""}`}
      data-measure={measure}
      aria-labelledby={heading ? headingId : undefined}
      aria-label={heading ? undefined : label}
    >
      {heading ? (
        <h2 id={headingId} className={`font-display ${styles.title}`}>
          {heading}
        </h2>
      ) : null}
      <div className={styles.content}>{children}</div>
    </Shell>
  );
}
