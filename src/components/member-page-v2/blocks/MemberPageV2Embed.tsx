import { ArrowUpRightIcon } from "@/components/icons";
import type { EmbedBlock } from "@/lib/members/v2/document";
import { pageForPlayer } from "@/lib/members/v2/embed-address";
import { displayHostname } from "@/lib/site";

import { MemberPageV2Section } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

export function MemberPageV2Embed({ block }: { block: EmbedBlock }) {
  // A player has a page of its own to go to; anything else opens as it is.
  const page = pageForPlayer(block.url);
  const iframe = (
    <iframe
      src={block.url}
      title={block.title}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share"
      allowFullScreen
      className={styles.frame}
      data-embed-variant={block.variant}
    />
  );

  return (
    <MemberPageV2Section
      block={block}
      label={block.title}
      measure={block.variant === "widescreen" ? "medium" : "reading"}
      data-embed-variant={block.variant}
      data-embed-frame={block.showFrame ? "visible" : "hidden"}
    >
      {block.showFrame ? (
        <div className={`${styles.card} ${styles.embed}`}>
          <div className={styles.embedBar}>
            <p className={styles.embedHost}>
              {page?.service ?? displayHostname(block.url) ?? "Embedded content"}
            </p>
            <a
              href={page?.url ?? block.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${block.title} in a new tab`}
              className={`ink-link ${styles.embedOpen}`}
            >
              Open <ArrowUpRightIcon />
            </a>
          </div>
          {iframe}
        </div>
      ) : (
        iframe
      )}
    </MemberPageV2Section>
  );
}
