import type { MemberCardStyle } from "@/lib/members/v2/look";

import styles from "./blocks.module.css";

/** Finds a card on a page, to show somebody what a card style did to it. */
export const MEMBER_CARD_SELECTOR = `.${styles.card}`;

/** One of the page's cards with writing on it, shrunk to a thumbnail. */
export function MemberCardSample({
  cards,
}: Readonly<{ cards: MemberCardStyle }>) {
  return (
    <span className={styles.cardSample} data-cards={cards}>
      <span className={styles.card}>
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}
