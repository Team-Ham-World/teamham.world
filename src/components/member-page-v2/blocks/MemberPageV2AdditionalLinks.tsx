import { ArrowUpRightIcon } from "@/components/icons";
import type { AdditionalLinksBlock } from "@/lib/members/v2/document";
import { displayHostname } from "@/lib/site";

import { MemberPageV2Section } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

export function MemberPageV2AdditionalLinks({
  block,
}: Readonly<{ block: AdditionalLinksBlock }>) {
  return (
    <MemberPageV2Section
      block={block}
      measure={block.variant === "cards" ? undefined : "reading"}
      data-links-variant={block.variant}
    >
      {block.variant === "buttons" ? (
        <ButtonLinks links={block.links} />
      ) : (
        <WholeRowLinks links={block.links} cards={block.variant === "cards"} />
      )}
    </MemberPageV2Section>
  );
}

type Links = AdditionalLinksBlock["links"];

function ButtonLinks({ links }: Readonly<{ links: Links }>) {
  return (
    <ul className={styles.linkButtons}>
      {links.map((link) => (
        <li key={link.id}>
          <a
            href={link.url}
            rel="noopener noreferrer"
            aria-describedby={
              link.description ? `link-desc-${link.id}` : undefined
            }
            className="btn max-w-full wrap-anywhere"
          >
            {link.label}
            <ArrowUpRightIcon />
          </a>
          {link.description ? (
            <p id={`link-desc-${link.id}`}>{link.description}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * The whole row or card is the link, so it is easy to hit; only the label
 * names it, and the rest describes it.
 */
function WholeRowLinks({
  links,
  cards,
}: Readonly<{ links: Links; cards: boolean }>) {
  return (
    <ul className={cards ? styles.linkCards : styles.linkList}>
      {links.map((link) => {
        const hostname = displayHostname(link.url);
        return (
          <li key={link.id}>
            <a
              href={link.url}
              rel="noopener noreferrer"
              aria-labelledby={`link-${link.id}`}
              aria-describedby={`link-desc-${link.id}`}
              className={
                cards ? `${styles.card} ${styles.linkCard}` : styles.linkRow
              }
            >
              <span id={`link-${link.id}`} className={styles.linkLabel}>
                {link.label}
              </span>
              <ArrowUpRightIcon className={styles.linkArrow} />
              {cards || link.description ? (
                <span
                  id={link.description ? `link-desc-${link.id}` : undefined}
                  className={styles.linkWords}
                >
                  {link.description}
                </span>
              ) : null}
              {hostname && (cards || !link.description) ? (
                <span
                  id={link.description ? undefined : `link-desc-${link.id}`}
                  className={styles.linkHost}
                >
                  {hostname}
                </span>
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
