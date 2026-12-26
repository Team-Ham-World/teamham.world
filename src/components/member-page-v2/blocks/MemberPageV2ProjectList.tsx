import type { ProjectListBlock } from "@/lib/members/v2/document";
import type { AssetMetadata } from "../MemberPageV2View";

import {
  MemberPageV2ProjectCard,
  MemberPageV2ProjectRow,
  resolveMemberPageProject,
  type ResolvedMemberPageProject,
} from "./MemberPageV2Project";
import { MemberPageV2Section } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

interface MemberPageV2ProjectListProps {
  block: ProjectListBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
}

export function MemberPageV2ProjectList({
  block,
  assetMetadata,
}: MemberPageV2ProjectListProps) {
  const resolved = block.projects
    .map((entry) => ({
      id: entry.id,
      project: resolveMemberPageProject(entry.project, assetMetadata),
    }))
    .filter(
      (entry): entry is { id: string; project: ResolvedMemberPageProject } =>
        entry.project !== null,
    );

  if (resolved.length === 0) return null;

  return (
    <MemberPageV2Section
      block={block}
      measure={block.variant === "compact" ? "medium" : undefined}
    >
      <div className={styles.projects} data-project-list={block.variant}>
        {resolved.map((entry) =>
          block.variant === "compact" ? (
            <MemberPageV2ProjectRow key={entry.id} project={entry.project} />
          ) : (
            <MemberPageV2ProjectCard
              key={entry.id}
              project={entry.project}
              assetMetadata={assetMetadata}
              presentation={block.variant === "grid" ? "card" : "stacked"}
              artworkSizes={
                block.variant === "grid"
                  ? "(min-width: 90rem) 26rem, (min-width: 44rem) 42vw, 88vw"
                  : "(min-width: 90rem) 38rem, (min-width: 52rem) 42vw, 88vw"
              }
            />
          ),
        )}
      </div>
    </MemberPageV2Section>
  );
}
