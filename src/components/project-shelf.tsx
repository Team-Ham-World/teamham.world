import type { CSSProperties } from "react";

import { ArrowUpRightIcon } from "@/components/icons";
import { ProjectArtwork, StatusStamp } from "@/components/project-visuals";
import { PROJECTS, type Project } from "@/data/projects";
import { displayHostname } from "@/lib/site";

/** "Play" when there is something to play; "Visit" for everything else. */
function visitLabel(project: Project): string {
  return project.type === "game" &&
    (project.status === "playable" || project.status === "released")
    ? "Play"
    : "Visit";
}

/**
 * One thing on the shelf, laid out as a spread: a big pasted-down picture and
 * the words beside it. Spreads swap sides down the page, and on a phone the
 * picture simply sits on top.
 */
function ProjectSpread({
  project,
  flipped,
}: Readonly<{ project: Project; flipped: boolean }>) {
  const { slug, name, shortDescription, longDescription, makers, type } =
    project;
  const publicUrl = project.links?.publicUrl;
  const repository = project.links?.repository;
  const hostname = publicUrl ? displayHostname(publicUrl) : null;
  const typeLabel = type.charAt(0).toLocaleUpperCase() + type.slice(1);

  return (
    <article
      id={slug}
      className="print-host grid scroll-mt-10 items-center gap-x-10 gap-y-9 md:grid-cols-12 lg:gap-x-16"
    >
      <div
        className={`md:col-span-7 ${flipped ? "md:order-2 md:col-start-6" : ""}`}
      >
        <div
          className="print"
          style={
            {
              "--tilt": flipped ? "0.8deg" : "-0.8deg",
              "--lift": "clamp(0.5rem, 0.9vw, 0.85rem)",
            } as CSSProperties
          }
        >
          <ProjectArtwork
            artwork={project.artwork}
            sizes="(min-width: 1440px) 750px, (min-width: 768px) 55vw, 92vw"
          />
          <span
            aria-hidden="true"
            className={`tape -top-3 ${flipped ? "right-[12%] rotate-3" : "left-[10%] -rotate-3"}`}
          />
          <span
            className={`absolute -bottom-4 ${flipped ? "left-5" : "right-5"}`}
          >
            <StatusStamp status={project.status} />
          </span>
        </div>
      </div>

      <div className={`min-w-0 md:col-span-5 ${flipped ? "md:row-start-1" : ""}`}>
        <h3 className="font-display text-title wrap-anywhere">{name}</h3>
        <p className="mt-5 max-w-[42ch] text-lead text-muted">
          {shortDescription}
        </p>
        {longDescription ? (
          <p className="mt-4 max-w-[60ch] leading-relaxed text-muted">
            {longDescription}
          </p>
        ) : null}
        {makers.length > 0 ? (
          <p className="mt-4 text-muted">
            <span className="font-bold text-ink">Made by</span>{" "}
            {makers.join(", ")}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
          {publicUrl ? (
            <a
              href={publicUrl}
              aria-label={`${visitLabel(project)} ${name}`}
              className="btn btn-solid btn-lg"
            >
              {visitLabel(project)}
              <ArrowUpRightIcon />
            </a>
          ) : null}
          <p className="text-muted">
            {typeLabel}
            {hostname ? ` at ${hostname}` : null}
          </p>
          {repository ? (
            <a href={repository} className="ink-link">
              Source
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProjectShelf() {
  return (
    <div className="flex flex-col gap-20 md:gap-24 lg:gap-32">
      {PROJECTS.map((project, index) => (
        <ProjectSpread
          key={project.slug}
          project={project}
          flipped={index % 2 === 1}
        />
      ))}
    </div>
  );
}
