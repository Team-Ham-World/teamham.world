import type { MemberBlock, MemberPageEntry } from "@/lib/members/v2/document";
import {
  MEMBER_PAGE_ENTRIES_CLASS,
  MEMBER_PAGE_ENTRY_CLASS,
} from "../MemberPageV2Sheet";
import type { AssetMetadata } from "../MemberPageV2View";
import {
  planMemberPageV2Entry,
  memberPageV2LeafRenderable,
  type MemberPageV2EntryPlan,
  type MemberPageV2Placement,
} from "../page-composition";

import { MemberPageV2EntryFrame } from "./MemberPageV2EntryFrame";
import {
  MEMBER_PAGE_PUBLIC_IMAGE_SIZES,
  MEMBER_PAGE_PUBLIC_ROW_COLUMN_SIZES,
  memberPageV2ImageSizesForPlacement,
  renderMemberPageV2LeafBlock,
} from "./MemberPageV2LeafBlock";

interface MemberPageV2BodyProps {
  entries: readonly MemberPageEntry[];
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  /** The first entry stands beside the profile. */
  headerSlot?: boolean;
}

export function MemberPageV2Body({
  entries,
  assetMetadata,
  headerSlot = false,
}: MemberPageV2BodyProps) {
  return (
    <div className={MEMBER_PAGE_ENTRIES_CLASS}>
      {entries.map((entry, index) => {
        const inHeaderSlot = headerSlot && index === 0;
        const plan = planMemberPageV2Entry(entry, assetMetadata);
        // Something that would render nothing gets no place in the list
        // either, or it would leave a double gap behind.
        if (plan.kind === "omitted") return null;
        if (
          plan.kind === "leaf" &&
          !inHeaderSlot &&
          !memberPageV2LeafRenderable(plan.block, assetMetadata)
        ) {
          return null;
        }
        return (
          <div
            key={plan.key}
            className={MEMBER_PAGE_ENTRY_CLASS}
            data-header-slot={inHeaderSlot ? "true" : undefined}
          >
            <PlannedEntry
              plan={plan}
              assetMetadata={assetMetadata}
              inHeaderSlot={inHeaderSlot}
            />
          </div>
        );
      })}
    </div>
  );
}

function PlannedEntry({
  plan,
  assetMetadata,
  inHeaderSlot,
}: {
  plan: Exclude<MemberPageV2EntryPlan, { kind: "omitted" }>;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  inHeaderSlot: boolean;
}) {
  if (plan.kind === "row") {
    return (
      <MemberPageV2EntryFrame
        ratio={plan.ratio}
        left={
          <PlacedLeaf
            block={plan.left.block}
            placement={plan.left.placement}
            assetMetadata={assetMetadata}
          />
        }
        right={
          <PlacedLeaf
            block={plan.right.block}
            placement={plan.right.placement}
            assetMetadata={assetMetadata}
          />
        }
      />
    );
  }
  return (
    <PlacedLeaf
      block={plan.block}
      placement="full"
      assetMetadata={assetMetadata}
      showcase={inHeaderSlot}
    />
  );
}

function PlacedLeaf({
  block,
  placement,
  assetMetadata,
  showcase = false,
}: {
  block: MemberBlock;
  placement: MemberPageV2Placement;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  showcase?: boolean;
}) {
  return renderMemberPageV2LeafBlock(block, {
    assetMetadata,
    imageSizes: memberPageV2ImageSizesForPlacement(
      MEMBER_PAGE_PUBLIC_IMAGE_SIZES,
      MEMBER_PAGE_PUBLIC_ROW_COLUMN_SIZES,
      placement,
    ),
    featuredProjectLayout:
      showcase && block.type === "featuredProject" ? "showcase" : undefined,
  });
}
