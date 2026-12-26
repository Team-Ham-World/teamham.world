import type { FeaturedProjectBlock } from "@/lib/members/v2/document";
import type { AssetMetadata } from "../MemberPageV2View";

import {
  MemberPageV2ProjectCard,
  resolveMemberPageProject,
} from "./MemberPageV2Project";
import { MemberPageV2Section } from "./MemberPageV2Section";

interface MemberPageV2FeaturedProjectProps {
  block: FeaturedProjectBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  layout?: "standard" | "showcase";
}

export function MemberPageV2FeaturedProject({
  block,
  assetMetadata,
  layout = "standard",
}: MemberPageV2FeaturedProjectProps) {
  const resolved = resolveMemberPageProject(block.project, assetMetadata);
  if (!resolved) return null;

  const showcaseLayout = layout === "showcase";
  const spread = block.variant === "spread" && !showcaseLayout;

  return (
    <MemberPageV2Section
      block={block}
      // Beside the profile the block is the page's opening picture, and says so.
      defaultHeading={showcaseLayout ? "Showcase" : undefined}
      measure={spread ? undefined : "medium"}
      data-featured-project-layout={layout}
    >
      <MemberPageV2ProjectCard
        project={resolved}
        assetMetadata={assetMetadata}
        presentation={spread ? "spread" : "card"}
        artworkPlacement={
          showcaseLayout || block.variant !== "card" ? "before" : "after"
        }
        artworkSizes={
          spread
            ? "(min-width: 90rem) 44rem, (min-width: 52rem) 48vw, 88vw"
            : "(min-width: 64rem) 52rem, 88vw"
        }
      />
    </MemberPageV2Section>
  );
}
