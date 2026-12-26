import { PuffPrint } from "@/components/puff-print";
import type { PuffBlock } from "@/lib/members/v2/document";
import { PUFF_STILLS } from "@/lib/puff/poses";

import styles from "./blocks.module.css";

/**
 * Puff, printed on the page, with the member's words in a speech bubble.
 * Without words she is a picture, and a picture needs describing.
 */
export function MemberPageV2Puff({ block }: Readonly<{ block: PuffBlock }>) {
  const Shell = block.text ? "section" : "div";
  const doing = PUFF_STILLS[block.variant].label.toLowerCase();

  return (
    <Shell
      className={styles.section}
      aria-label={block.text ? "Puff says" : undefined}
      data-puff-pose={block.variant}
    >
      <div className={styles.puff}>
        <PuffPrint
          pose={block.variant}
          label={block.text ? undefined : `Puff, ${doing}`}
          className={styles.puffPrint}
        />
        {block.text ? (
          <p className={styles.speech}>
            {block.text}
            <svg aria-hidden="true" viewBox="0 0 24 18">
              <path
                d="M1.5 0C3 7 7 12.5 13.5 16.5 13 11 15.5 5 22.5 0"
                fill="var(--color-surface)"
              />
              <path
                d="M1.5 1C3 7.5 7 12.7 13.5 16.5 13 11 15.5 5 22.5 1"
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </p>
        ) : null}
      </div>
    </Shell>
  );
}
