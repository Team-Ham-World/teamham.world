import type { FactsBlock } from "@/lib/members/v2/document";

import { MemberPageV2Section } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

const FACTS_CLASSES: Record<FactsBlock["variant"], string> = {
  list: styles.factRows,
  tickets: styles.tickets,
  ranked: styles.ranked,
};

export function MemberPageV2Facts({ block }: Readonly<{ block: FactsBlock }>) {
  // Only a ranking has an order worth announcing.
  const List = block.variant === "ranked" ? "ol" : "ul";

  return (
    <MemberPageV2Section
      block={block}
      label="Facts"
      measure="reading"
      data-facts-variant={block.variant}
    >
      <List className={FACTS_CLASSES[block.variant]}>
        {block.items.map((item) => (
          <li
            key={item.id}
            className={block.variant === "tickets" ? styles.ticket : undefined}
          >
            <span className={styles.factLabel}>{item.label}</span>
            {item.value ? (
              <span className={styles.factValue}>{item.value}</span>
            ) : null}
          </li>
        ))}
      </List>
    </MemberPageV2Section>
  );
}
