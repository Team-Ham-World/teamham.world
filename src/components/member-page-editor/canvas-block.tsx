"use client";

import type { AssetMetadata } from "@/components/member-page-v2";
import {
  memberPageV2ImageSizesForPlacement,
  renderMemberPageV2LeafBlock,
  type MemberPageV2ImageSizes,
  type MemberPageV2Placement,
  type MemberPageV2RowColumnSizes,
} from "@/components/member-page-v2";
import type { MemberBlock } from "@/lib/members/v2/document";

/**
 * Image `sizes` hints for the workbench: the canvas is the window less the
 * panels beside it, so it is asked for by the share of the window it gets.
 */
const EDITOR_CANVAS_IMAGE_SIZES: MemberPageV2ImageSizes = {
  framed: "(min-width: 80rem) 50vw, 92vw",
  wide: "(min-width: 80rem) 65vw, 92vw",
  polaroid: "(min-width: 27rem) 24rem, 88vw",
  small: "(min-width: 27rem) 24rem, 92vw",
};

const EDITOR_ROW_COLUMN_SIZES: MemberPageV2RowColumnSizes = {
  half: "(min-width: 46rem) 33vw",
  third: "(min-width: 55rem) 22vw",
  "two-thirds": "(min-width: 55rem) 44vw",
};

/**
 * Renders one block with the public component for its type.
 *
 * Block selection is shared with the public body through
 * `renderMemberPageV2LeafBlock`, so a canvas block is the same markup a
 * visitor gets. The public body keeps ownership of list spacing; the canvas
 * supplies its own, because each block sits inside editor chrome.
 */
export function CanvasBlock({
  block,
  assetMetadata,
  featuredProjectLayout = "standard",
  placement = "full",
}: {
  block: MemberBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  featuredProjectLayout?: "standard" | "showcase";
  placement?: MemberPageV2Placement;
}) {
  return renderMemberPageV2LeafBlock(block, {
    assetMetadata,
    imageSizes: memberPageV2ImageSizesForPlacement(
      EDITOR_CANVAS_IMAGE_SIZES,
      EDITOR_ROW_COLUMN_SIZES,
      placement,
    ),
    featuredProjectLayout,
  });
}
