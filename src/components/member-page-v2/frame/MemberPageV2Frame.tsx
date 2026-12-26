import type { CSSProperties } from "react";

import { ArrowUpRightIcon } from "@/components/icons";
import { MemberSocialLinks } from "@/components/social-links";
import { Squiggle } from "@/components/squiggle";
import { memberAssetPath } from "@/lib/members/assets/widths";
import type { MemberPageFrameV2 } from "@/lib/members/v2/document";
import { MEMBER_DEFAULT_TAG } from "@/lib/members/v2/document";
import type {
  MemberNameStyle,
  MemberPortraitStyle,
  MemberStickerId,
  ResolvedMemberLook,
} from "@/lib/members/v2/look";
import { displayHostname } from "@/lib/site";

import { MemberSticker } from "../MemberSticker";
import type { AssetMetadata } from "../MemberPageV2View";
import { MemberPageV2Img } from "../blocks/MemberPageV2Image";
import { cutNameIntoScraps, measureName } from "./name-measure";
import styles from "./frame.module.css";

interface MemberPageV2FrameProps {
  frame: MemberPageFrameV2;
  look: ResolvedMemberLook;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
}

/**
 * The profile at the top of a member page.
 *
 * One markup for every header layout: the parts always come in the same order,
 * so a screen reader hears the same page whichever look is chosen, and
 * `frame.module.css` arranges them.
 */
export function MemberPageV2Frame({
  frame,
  look,
  assetMetadata,
}: MemberPageV2FrameProps) {
  const portrait =
    frame.portrait && assetMetadata.has(frame.portrait.assetId)
      ? frame.portrait
      : null;
  const hasSocialLinks = Object.keys(frame.socialLinks).length > 0;
  const measure = measureName(frame.displayName, look.name);
  // A sticker stands in line after the last word and needs its own room.
  const stickerRoom = look.stickers.name ? 1 : 0;

  return (
    <div className={styles.container}>
      <div
        className={styles.frame}
        data-header={look.header}
        data-portrait={portrait ? "true" : undefined}
        style={
          {
            "--name-word": measure.word + stickerRoom,
            "--name-lines": measure.lines + stickerRoom,
          } as CSSProperties
        }
      >
        {look.header === "banner" ? (
          <div className={styles.cover} data-member-cover="true">
            <div className={styles.coverPaper} aria-hidden="true" />
            {frame.cover ? (
              <MemberPageV2Img
                imageRef={frame.cover}
                assetMetadata={assetMetadata}
                sizes="(min-width: 90rem) 82rem, 92vw"
                className={styles.photo}
                priority
              />
            ) : null}
          </div>
        ) : null}

        {portrait ? (
          <div className={styles.portrait}>
            <div
              className={styles.mount}
              data-portrait-style={look.portrait}
            >
              {look.portrait === "taped" ? (
                <>
                  <span aria-hidden="true" className={styles.tape} />
                  <span aria-hidden="true" className={styles.tape} />
                </>
              ) : null}
              <MemberPageV2Img
                imageRef={portrait}
                assetMetadata={assetMetadata}
                sizes="(min-width: 64rem) 24rem, 16rem"
                className={styles.photo}
                priority
              />
            </div>
            {look.stickers.portrait ? (
              <MemberSticker
                id={look.stickers.portrait}
                className={styles.portraitSticker}
              />
            ) : null}
          </div>
        ) : null}

        <div className={styles.identity}>
          <p className={styles.tag}>{frame.tag ?? MEMBER_DEFAULT_TAG}</p>
          <MemberName
            name={frame.displayName}
            lettering={look.name}
            sticker={look.stickers.name}
          />
        </div>

        {frame.summary || frame.websiteUrl || hasSocialLinks ? (
          <div className={styles.about}>
            {frame.summary ? (
              <p className={styles.summary}>{frame.summary}</p>
            ) : null}
            {frame.websiteUrl || hasSocialLinks ? (
              <div className={styles.actions}>
                {frame.websiteUrl ? (
                  <WebsiteCallToAction website={frame.websiteUrl} />
                ) : null}
                {hasSocialLinks ? (
                  <MemberSocialLinks
                    displayName={frame.displayName}
                    links={frame.socialLinks}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function MemberName({
  name,
  lettering,
  sticker,
  as: Tag = "h1",
}: Readonly<{
  name: string;
  lettering: MemberNameStyle;
  sticker?: MemberStickerId;
  as?: "h1" | "span";
}>) {
  return (
    <Tag className={`font-display ${styles.name}`} data-name={lettering}>
      {lettering === "cutout" ? (
        <>
          <span className="sr-only">{name}</span>
          <span aria-hidden="true" className={styles.scraps}>
            {cutNameIntoScraps(name).map((scraps, wordIndex) => (
              <span key={wordIndex} className={styles.word}>
                {scraps.map((scrap, index) => (
                  <span key={index} className={styles.scrap}>
                    {scrap}
                  </span>
                ))}
              </span>
            ))}
            {sticker ? (
              <MemberSticker id={sticker} className={styles.nameSticker} />
            ) : null}
          </span>
        </>
      ) : (
        <>
          <span className={styles.lettering}>{name}</span>
          {sticker ? (
            <MemberSticker id={sticker} className={styles.nameSticker} />
          ) : null}
          {lettering === "underline" ? (
            <Squiggle
              draw="once"
              className="absolute -bottom-[0.16em] left-0 h-[0.14em] w-full"
            />
          ) : null}
        </>
      )}
    </Tag>
  );
}

/** One word in one of the letterings, as large as its box allows. */
export function MemberNameSample({
  name,
  lettering,
}: Readonly<{ name: string; lettering: MemberNameStyle }>) {
  return (
    <span
      className={styles.nameSample}
      style={
        { "--name-ems": measureName(name, lettering).word } as CSSProperties
      }
    >
      <MemberName as="span" name={name} lettering={lettering} />
    </span>
  );
}

/** A portrait in one of the mounts, shrunk to a thumbnail. */
export function MemberPortraitSample({
  assetId,
  mount,
}: Readonly<{ assetId: string | null; mount: MemberPortraitStyle }>) {
  return (
    <span className={styles.portraitSample}>
      <span className={`block ${styles.mount}`} data-portrait-style={mount}>
        {mount === "taped" ? (
          <>
            <span className={styles.tape} />
            <span className={styles.tape} />
          </>
        ) : null}
        {assetId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={memberAssetPath(assetId, 320)}
            alt=""
            className={styles.photo}
          />
        ) : (
          <svg viewBox="0 0 100 100" className={styles.photo}>
            <path fill="var(--color-surface)" d="M0 0h100v100H0Z" />
            <path
              fill="var(--color-muted)"
              d="M50 22c11 0 18 8 18 19s-7 20-18 20-18-9-18-20 7-19 18-19ZM14 100c1-20 15-32 36-32s35 12 36 32Z"
            />
          </svg>
        )}
      </span>
    </span>
  );
}

function WebsiteCallToAction({ website }: { website: string }) {
  const hostname = displayHostname(website);
  return (
    <a
      href={website}
      rel="noopener noreferrer"
      aria-label={hostname ? `Visit site: ${hostname}` : undefined}
      className={`btn btn-solid ${styles.website}`}
    >
      <span>{hostname ?? "Visit site"}</span>
      <ArrowUpRightIcon />
    </a>
  );
}
