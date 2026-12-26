import type { CSSProperties } from "react";

import type { ImageBlock, MemberImageRef } from "@/lib/members/v2/document";
import {
  memberAssetPath,
  memberAssetSrcSet,
} from "@/lib/members/assets/widths";
import type { AssetMetadata } from "../MemberPageV2View";

import { MemberPageV2Section, type MemberPageV2Measure } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

interface MemberPageV2ImgProps {
  imageRef: MemberImageRef;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  sizes: string;
  className?: string;
  /** For the pictures a page opens with; everything else can wait. */
  priority?: boolean;
}

/**
 * One member picture, and nothing around it.
 *
 * `src` is the untouched original; `srcSet` lets the browser take a smaller
 * copy that suits the screen. Neither goes through a shared image cache, so a
 * picture its owner removes is gone.
 */
export function MemberPageV2Img({
  imageRef,
  assetMetadata,
  sizes,
  className = styles.image,
  priority = false,
}: MemberPageV2ImgProps) {
  const metadata = assetMetadata.get(imageRef.assetId);

  // Degraded asset (missing, claimed, or invalid metadata): omit this image
  // and keep the rest of the page intact. The public metadata reader only
  // returns entries it could resolve safely, so absence here means the safe
  // fallback — never a broken <img>.
  if (!metadata) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={memberAssetPath(imageRef.assetId)}
      srcSet={memberAssetSrcSet(imageRef.assetId, metadata.width)}
      sizes={sizes}
      alt={imageRef.decorative ? "" : (imageRef.alt ?? "")}
      width={metadata.width}
      height={metadata.height}
      loading={priority ? undefined : "lazy"}
      decoding="async"
      className={className}
    />
  );
}

/** A picture mounted the way the page mounts its cards. */
export function MemberPageV2Picture(props: MemberPageV2ImgProps) {
  if (!props.assetMetadata.has(props.imageRef.assetId)) return null;
  return (
    <div className={styles.picture}>
      <MemberPageV2Img {...props} />
    </div>
  );
}

/** An instant photo: the caption belongs on its white edge. */
export function MemberPageV2Polaroid({
  caption,
  ...image
}: MemberPageV2ImgProps & { caption: string | null }) {
  if (!image.assetMetadata.has(image.imageRef.assetId)) return null;
  return (
    <figure className={styles.polaroid}>
      <MemberPageV2Img {...image} />
      <figcaption
        className={styles.polaroidCaption}
        aria-hidden={caption ? undefined : true}
      >
        {caption}
      </figcaption>
    </figure>
  );
}

const IMAGE_MEASURES: Record<
  ImageBlock["variant"],
  MemberPageV2Measure | undefined
> = {
  framed: "medium",
  wide: undefined,
  polaroid: "small",
  small: "small",
};

export function MemberPageV2Image({
  block,
  assetMetadata,
  sizes,
}: Readonly<{
  block: ImageBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  sizes: string;
}>) {
  const metadata = assetMetadata.get(block.image.assetId);
  if (!metadata) return null;

  return (
    <MemberPageV2Section
      block={block}
      measure={IMAGE_MEASURES[block.variant]}
      data-image-variant={block.variant}
    >
      {block.variant === "polaroid" ? (
        <MemberPageV2Polaroid
          imageRef={block.image}
          assetMetadata={assetMetadata}
          sizes={sizes}
          caption={block.caption}
        />
      ) : (
        <figure
          className={styles.figure}
          style={
            {
              "--shape": (metadata.width / metadata.height).toFixed(3),
              "--tallest": "50rem",
            } as CSSProperties
          }
        >
          <MemberPageV2Picture
            imageRef={block.image}
            assetMetadata={assetMetadata}
            sizes={sizes}
          />
          {block.caption ? (
            <figcaption className={styles.caption}>{block.caption}</figcaption>
          ) : null}
        </figure>
      )}
    </MemberPageV2Section>
  );
}
