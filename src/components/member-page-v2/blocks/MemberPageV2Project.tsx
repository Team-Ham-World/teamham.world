import type {
  MemberImageRef,
  MemberProjectRef,
  ProjectStatus,
} from "@/lib/members/v2/document";
import type { AssetMetadata } from "../MemberPageV2View";

import { ArrowUpRightIcon } from "@/components/icons";
import { findProject } from "@/data/projects";
import { ProjectArtwork, StatusStamp } from "@/components/project-visuals";
import { MemberPageV2Img } from "./MemberPageV2Image";
import styles from "./blocks.module.css";

export interface ResolvedMemberPageProject {
  name: string;
  shortDescription: string;
  type: string;
  status: ProjectStatus;
  publicUrl?: string;
  repository?: string;
  artwork?:
    | {
        kind: "catalog";
        source: { src: string; alt: string };
      }
    | {
        kind: "member";
        imageRef: MemberImageRef;
      };
}

export function resolveMemberPageProject(
  ref: MemberProjectRef,
  assetMetadata: ReadonlyMap<string, AssetMetadata>,
): ResolvedMemberPageProject | null {
  if (ref.kind === "ham") {
    const project = findProject(ref.projectSlug);
    if (!project) return null;

    return {
      name: project.name,
      shortDescription: project.shortDescription,
      type: project.type,
      status: project.status,
      publicUrl: project.links?.publicUrl,
      repository: project.links?.repository,
      // Registry artwork is reviewed static catalog data. It never becomes a
      // member asset ID and never depends on member-asset metadata.
      artwork: project.artwork
        ? { kind: "catalog", source: project.artwork }
        : undefined,
    };
  }

  return {
    name: ref.name,
    shortDescription: ref.shortDescription,
    type: ref.type,
    status: ref.status,
    publicUrl: ref.url,
    repository: ref.repository,
    // Missing metadata means the upload cannot be trusted for public output.
    // The shared art-pending tile is rendered instead.
    artwork:
      ref.artwork && assetMetadata.has(ref.artwork.assetId)
        ? { kind: "member", imageRef: ref.artwork }
        : undefined,
  };
}

/**
 * How one project is laid out. `spread` and `stacked` put the picture beside
 * the words as soon as there is room; `card` always stacks them.
 */
export type MemberPageV2ProjectPresentation = "card" | "spread" | "stacked";

export function MemberPageV2ProjectCard({
  project,
  assetMetadata,
  presentation,
  artworkPlacement = "before",
  artworkSizes,
}: Readonly<{
  project: ResolvedMemberPageProject;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  presentation: MemberPageV2ProjectPresentation;
  artworkPlacement?: "before" | "after";
  artworkSizes: string;
}>) {
  const artwork = (
    <div className={styles.projectArt}>
      <ProjectVisual
        project={project}
        assetMetadata={assetMetadata}
        sizes={artworkSizes}
      />
    </div>
  );

  return (
    <article
      className={`${styles.card} ${styles.project}`}
      data-project-presentation={presentation}
    >
      {artworkPlacement === "before" ? artwork : null}
      <div className="min-w-0">
        <ProjectFacts project={project} />
        <ProjectLinks project={project} />
      </div>
      {artworkPlacement === "after" ? artwork : null}
    </article>
  );
}

/** One line of a list: no picture, no card. */
export function MemberPageV2ProjectRow({
  project,
}: Readonly<{ project: ResolvedMemberPageProject }>) {
  return (
    <article
      className={styles.compactProject}
      data-project-presentation="compact"
    >
      <div className="min-w-0">
        <ProjectFacts project={project} />
      </div>
      <ProjectLinks project={project} />
    </article>
  );
}

function ProjectVisual({
  project,
  assetMetadata,
  sizes,
}: {
  project: ResolvedMemberPageProject;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  sizes: string;
}) {
  if (project.artwork?.kind === "member") {
    return (
      <div
        data-project-artwork-source="member"
        className={styles.artwork}
      >
        <MemberPageV2Img
          imageRef={project.artwork.imageRef}
          assetMetadata={assetMetadata}
          sizes={sizes}
        />
      </div>
    );
  }

  return (
    <div
      data-project-artwork-source={
        project.artwork?.kind === "catalog" ? "catalog" : "pending"
      }
    >
      <ProjectArtwork
        artwork={
          project.artwork?.kind === "catalog"
            ? project.artwork.source
            : undefined
        }
        sizes={sizes}
      />
    </div>
  );
}

function ProjectFacts({ project }: { project: ResolvedMemberPageProject }) {
  return (
    <>
      <div className={styles.projectHead}>
        <h3 className={`font-display ${styles.projectName}`}>{project.name}</h3>
        <StatusStamp status={project.status} />
      </div>
      <p className={styles.projectType}>{project.type}</p>
      <p className={styles.projectWords}>{project.shortDescription}</p>
    </>
  );
}

function ProjectLinks({ project }: { project: ResolvedMemberPageProject }) {
  if (!project.publicUrl && !project.repository) return null;

  return (
    <ul className={styles.projectLinks}>
      {project.publicUrl ? (
        <li>
          <a
            href={project.publicUrl}
            rel="noopener noreferrer"
            aria-label={`Visit ${project.name}`}
            className="btn"
          >
            Visit <ArrowUpRightIcon />
          </a>
        </li>
      ) : null}
      {project.repository ? (
        <li>
          <a
            href={project.repository}
            rel="noopener noreferrer"
            aria-label={`Source of ${project.name}`}
            className={`ink-link ${styles.sourceLink}`}
          >
            Source
          </a>
        </li>
      ) : null}
    </ul>
  );
}
