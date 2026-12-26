import type { ReactElement } from "react";

import type { ImageBlock, MemberBlock } from "@/lib/members/v2/document";
import type {
  MemberPageV2Placement,
} from "../page-composition";
import type { AssetMetadata } from "../MemberPageV2View";

import { MemberPageV2RichText } from "./MemberPageV2RichText";
import { MemberPageV2FeaturedProject } from "./MemberPageV2FeaturedProject";
import { MemberPageV2ProjectList } from "./MemberPageV2ProjectList";
import { MemberPageV2AdditionalLinks } from "./MemberPageV2AdditionalLinks";
import { MemberPageV2Image } from "./MemberPageV2Image";
import { MemberPageV2Gallery } from "./MemberPageV2Gallery";
import { MemberPageV2CalloutQuote } from "./MemberPageV2CalloutQuote";
import { MemberPageV2Embed } from "./MemberPageV2Embed";
import { MemberPageV2Facts } from "./MemberPageV2Facts";
import { MemberPageV2Divider } from "./MemberPageV2Divider";
import { MemberPageV2Puff } from "./MemberPageV2Puff";

/**
 * Image `sizes` hints for one containing viewport, keyed by image-block
 * variant. Hints legitimately differ between the public page and the editor
 * workbench; which component an image block renders as never does.
 */
export type MemberPageV2ImageSizes = Readonly<
  Record<ImageBlock["variant"], string>
>;

/**
 * How wide each kind of picture gets on the public page: the sheet's own width
 * for `wide`, and the column the block keeps to for the others.
 */
export const MEMBER_PAGE_PUBLIC_IMAGE_SIZES: MemberPageV2ImageSizes = {
  framed: "(min-width: 64rem) 56rem, 92vw",
  wide: "(min-width: 90rem) 82rem, 92vw",
  polaroid: "(min-width: 27rem) 24rem, 88vw",
  small: "(min-width: 27rem) 24rem, 92vw",
};

/** How wide each share of a two-block row gets, once the row is a row. */
export type MemberPageV2RowColumnSizes = Readonly<
  Record<Exclude<MemberPageV2Placement, "full">, string>
>;

/** The public row breakpoints and columns, as `sizes` conditions. */
export const MEMBER_PAGE_PUBLIC_ROW_COLUMN_SIZES: MemberPageV2RowColumnSizes = {
  half: "(min-width: 90rem) 39rem, (min-width: 46rem) 45vw",
  third: "(min-width: 90rem) 26rem, (min-width: 55rem) 30vw",
  "two-thirds": "(min-width: 90rem) 52rem, (min-width: 55rem) 60vw",
};

/**
 * Image `sizes` for one placement. `full` hands back the surface's own hints
 * unchanged; a row placement puts the assigned column in front of them, and
 * they take over again below the width where rows stack. Pictures that stay
 * small wherever they are keep their own hint.
 */
export function memberPageV2ImageSizesForPlacement(
  full: MemberPageV2ImageSizes,
  columns: MemberPageV2RowColumnSizes,
  placement: MemberPageV2Placement,
): MemberPageV2ImageSizes {
  if (placement === "full") return full;
  const column = columns[placement];
  return {
    ...full,
    framed: `${column}, 92vw`,
    wide: `${column}, 92vw`,
  };
}

/**
 * What the two render paths may legitimately differ on. Nothing here changes
 * which component a block renders as, only what that component needs to know
 * about its surroundings.
 */
export interface MemberPageV2LeafContext {
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  /** Viewport hints handed to block images, keyed by variant. */
  imageSizes: MemberPageV2ImageSizes;
  /** Where a featured project sits: inline in the body or beside the frame. */
  featuredProjectLayout?: "standard" | "showcase";
}

/**
 * The one dispatch from a `MemberBlock` to its public leaf component.
 *
 * Both the public body and the editor canvas render leaves through this
 * function, so a block or variant decision can only ever reach one path and
 * not the other. Adding a member to the `MemberBlock` union fails to compile
 * here until it is given a case, and an unknown type reaching this switch is
 * a renderer bug that fails loudly instead of quietly dropping content.
 */
export function renderMemberPageV2LeafBlock(
  block: MemberBlock,
  context: MemberPageV2LeafContext,
): ReactElement | null {
  switch (block.type) {
    case "richText":
      return <MemberPageV2RichText block={block} />;
    case "featuredProject":
      return (
        <MemberPageV2FeaturedProject
          block={block}
          assetMetadata={context.assetMetadata}
          layout={context.featuredProjectLayout}
        />
      );
    case "projectList":
      return (
        <MemberPageV2ProjectList
          block={block}
          assetMetadata={context.assetMetadata}
        />
      );
    case "additionalLinks":
      return <MemberPageV2AdditionalLinks block={block} />;
    case "image":
      return (
        <MemberPageV2Image
          block={block}
          assetMetadata={context.assetMetadata}
          sizes={context.imageSizes[block.variant]}
        />
      );
    case "gallery":
      return (
        <MemberPageV2Gallery
          block={block}
          assetMetadata={context.assetMetadata}
        />
      );
    case "calloutQuote":
      return <MemberPageV2CalloutQuote block={block} />;
    case "embed":
      return <MemberPageV2Embed block={block} />;
    case "facts":
      return <MemberPageV2Facts block={block} />;
    case "divider":
      return <MemberPageV2Divider block={block} />;
    case "puff":
      return <MemberPageV2Puff block={block} />;
    default:
      return assertNeverMemberBlock(block);
  }
}

function assertNeverMemberBlock(block: never): never {
  throw new Error(
    `Unhandled member block type: ${JSON.stringify(block)}. ` +
      "Add a case to renderMemberPageV2LeafBlock for every MemberBlock member.",
  );
}
