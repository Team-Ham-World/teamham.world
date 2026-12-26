import type { CSSProperties } from "react";

import type { GalleryBlock } from "@/lib/members/v2/document";
import type { AssetMetadata } from "../MemberPageV2View";

import {
  MemberPageV2Picture,
  MemberPageV2Polaroid,
} from "./MemberPageV2Image";
import { MemberPageV2Section } from "./MemberPageV2Section";
import styles from "./blocks.module.css";
import {
  galleryRows,
  type GalleryPlace,
  type GalleryRowGoal,
} from "./gallery-rows";

interface MemberPageV2GalleryProps {
  block: GalleryBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
}

/** A good row in a wide wall, and in a narrow one such as on a phone. */
const WIDE_ROW: GalleryRowGoal = { sum: 3.3, limit: 4.8, most: 6 };
const NARROW_ROW: GalleryRowGoal = { sum: 2, limit: 2.9, most: 3 };

const GALLERY_SIZES: Record<
  Exclude<GalleryBlock["variant"], "grid">,
  string
> = {
  strip: "(min-width: 64rem) 56rem, 92vw",
  collage: "(min-width: 90rem) 34rem, (min-width: 52rem) 42vw, 62vw",
  polaroids: "(min-width: 44rem) 16rem, 44vw",
};

const GALLERY_CLASSES: Record<GalleryBlock["variant"], string> = {
  grid: styles.wall,
  strip: styles.stack,
  collage: styles.collage,
  polaroids: styles.polaroids,
};

/** A picture in the wall is only ever loaded as large as its place there. */
function wallSizes(wide: GalleryPlace, narrow: GalleryPlace): string {
  return [
    `(min-width: 90rem) ${Math.ceil(wide.part * 72)}rem`,
    `(min-width: 37rem) ${Math.ceil(wide.part * 92)}vw`,
    `${Math.ceil(narrow.part * 92)}vw`,
  ].join(", ");
}

/** Rounded down, so that the parts of a row never add up to more than it. */
function partOf({ part }: GalleryPlace): string {
  return (Math.floor(part * 10_000) / 10_000).toFixed(4);
}

export function MemberPageV2Gallery({
  block,
  assetMetadata,
}: MemberPageV2GalleryProps) {
  // A degraded asset must not leave a caption-only shell behind: omit the item
  // entirely, and omit the whole gallery when nothing renderable remains.
  const items = block.items.flatMap((item) => {
    const metadata = assetMetadata.get(item.image.assetId);
    return metadata ? [{ ...item, shape: metadata.width / metadata.height }] : [];
  });
  if (items.length === 0) return null;

  const shapes = items.map((item) => item.shape);
  const wide = galleryRows(shapes, WIDE_ROW);
  const narrow = galleryRows(shapes, NARROW_ROW);

  return (
    <MemberPageV2Section
      block={block}
      // Pictures shown without a title still say what they are.
      label="Gallery"
      measure={block.variant === "strip" ? "medium" : undefined}
    >
      <div
        className={GALLERY_CLASSES[block.variant]}
        data-gallery-variant={block.variant}
      >
        {items.map((item, index) => {
          const sizes =
            block.variant === "grid"
              ? wallSizes(wide[index], narrow[index])
              : GALLERY_SIZES[block.variant];

          return block.variant === "polaroids" ? (
            <MemberPageV2Polaroid
              key={item.id}
              imageRef={item.image}
              assetMetadata={assetMetadata}
              sizes={sizes}
              caption={item.caption}
            />
          ) : (
            <figure
              key={item.id}
              style={
                {
                  "--shape": item.shape.toFixed(3),
                  ...(block.variant === "grid" && {
                    "--wide-part": partOf(wide[index]),
                    "--wide-gaps": wide[index].gaps,
                    "--narrow-part": partOf(narrow[index]),
                    "--narrow-gaps": narrow[index].gaps,
                  }),
                } as CSSProperties
              }
            >
              <MemberPageV2Picture
                imageRef={item.image}
                assetMetadata={assetMetadata}
                sizes={sizes}
              />
              {item.caption ? (
                <figcaption className={styles.caption}>
                  {item.caption}
                </figcaption>
              ) : null}
            </figure>
          );
        })}
      </div>
    </MemberPageV2Section>
  );
}
