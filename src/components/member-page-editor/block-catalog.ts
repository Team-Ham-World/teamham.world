import { findProject, PROJECTS } from "@/data/projects";
import type {
  AdditionalLinksBlock,
  CalloutQuoteBlock,
  EmbedBlock,
  FactsBlock,
  FeaturedProjectBlock,
  MemberBlock,
  MemberImageRef,
  MemberProjectRef,
  MemberProjectStatus,
  ProjectListBlock,
  RichTextBlock,
  RichTextDoc,
} from "@/lib/members/v2/document";
import {
  calloutTakesAttribution,
  MEMBER_PROJECT_STATUSES,
} from "@/lib/members/v2/document";
import { playerForPage } from "@/lib/members/v2/embed-address";
import {
  MAX_CALLOUT_CHARS,
  MAX_CAPTION_CHARS,
  MAX_COLLECTION_ITEMS,
  MAX_IMAGE_ALT_CHARS,
  MAX_EMBED_TITLE_CHARS,
  MAX_FACT_LABEL_CHARS,
  MAX_FACT_VALUE_CHARS,
  MAX_LINK_DESCRIPTION_CHARS,
  MAX_LINK_LABEL_CHARS,
  MAX_PROJECT_DESCRIPTION_CHARS,
  MAX_PROJECT_NAME_CHARS,
  MAX_PROJECT_TYPE_CHARS,
  MAX_PUFF_TEXT_CHARS,
  MAX_URL_CHARS,
} from "@/lib/members/v2/limits";

import type { MemberEditorIdGenerator } from "./ids";

/** What the Add block menu offers, the everyday things first. */
export interface EditorBlockKind {
  type: MemberBlock["type"];
  label: string;
  description: string;
  /** False when a block is complete the moment it is added. */
  requiresContent: boolean;
}

export const EDITOR_BLOCK_KINDS: readonly EditorBlockKind[] = [
  {
    type: "richText",
    label: "Rich text",
    description: "Headings, paragraphs and lists in your own words.",
    requiresContent: true,
  },
  {
    type: "image",
    label: "Image",
    description: "One picture with a caption.",
    requiresContent: true,
  },
  {
    type: "gallery",
    label: "Gallery",
    description: "Two or more pictures: a wall, a collage or instant photos.",
    requiresContent: true,
  },
  {
    type: "featuredProject",
    label: "Featured project",
    description: "One project, larger than everything else.",
    requiresContent: true,
  },
  {
    type: "projectList",
    label: "Project list",
    description: "Several projects as cards, a grid or a short list.",
    requiresContent: true,
  },
  {
    type: "facts",
    label: "Facts",
    description: "Favorites, stats or a top list.",
    requiresContent: true,
  },
  {
    type: "calloutQuote",
    label: "Callout or quote",
    description: "A note, a sticky, a banner, or something someone said.",
    requiresContent: true,
  },
  {
    type: "additionalLinks",
    label: "Additional links",
    description: "Links to other places. Your site and socials stay up top.",
    requiresContent: true,
  },
  {
    type: "embed",
    label: "Embed",
    description: "A YouTube, Vimeo or Spotify link, or any embed code.",
    requiresContent: true,
  },
  {
    type: "puff",
    label: "Puff",
    description: "The HAM mascot, with something to say if you like.",
    requiresContent: false,
  },
  {
    type: "divider",
    label: "Divider",
    description: "A drawn line between two parts of your page.",
    requiresContent: false,
  },
];

/** Field limits surfaced to inspector inputs. Server stays authoritative. */
export const EDITOR_FIELD_LIMITS = {
  projectName: MAX_PROJECT_NAME_CHARS,
  projectType: MAX_PROJECT_TYPE_CHARS,
  projectDescription: MAX_PROJECT_DESCRIPTION_CHARS,
  linkLabel: MAX_LINK_LABEL_CHARS,
  linkDescription: MAX_LINK_DESCRIPTION_CHARS,
  callout: MAX_CALLOUT_CHARS,
  caption: MAX_CAPTION_CHARS,
  imageAlt: MAX_IMAGE_ALT_CHARS,
  embedTitle: MAX_EMBED_TITLE_CHARS,
  embedInput: 8_192,
  factLabel: MAX_FACT_LABEL_CHARS,
  factValue: MAX_FACT_VALUE_CHARS,
  puffText: MAX_PUFF_TEXT_CHARS,
  url: MAX_URL_CHARS,
  collectionItems: MAX_COLLECTION_ITEMS,
} as const;

export const EDITOR_PROJECT_STATUSES: readonly MemberProjectStatus[] =
  MEMBER_PROJECT_STATUSES;

export const HAM_PROJECT_CHOICES = PROJECTS.map((project) => ({
  slug: project.slug,
  name: project.name,
  type: project.type,
  status: project.status,
  shortDescription: project.shortDescription,
}));

export function hamProjectFacts(projectSlug: string) {
  const slug = findProject(projectSlug)?.slug;
  return HAM_PROJECT_CHOICES.find((project) => project.slug === slug) ?? null;
}

/**
 * Advisory HTTPS check.
 *
 * Mirrors the server rule closely enough to guide the owner while typing; the
 * server validator remains the authority on every save.
 */
export function isLikelyHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > MAX_URL_CHARS) return false;
  try {
    const url = new URL(trimmed);
    return (
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.hostname !== ""
    );
  } catch {
    return false;
  }
}

/** Commit point: whitespace is tidied here, not while typing. */
export function buildFeaturedProjectBlock(
  project: MemberProjectRef,
  nextId: MemberEditorIdGenerator,
): FeaturedProjectBlock {
  return {
    id: nextId(),
    type: "featuredProject",
    variant: "card",
    project: normalizeExternalProjectRef(project),
  };
}

/** Commit point: whitespace is tidied here, not while typing. */
export function buildProjectListBlock(
  project: MemberProjectRef,
  nextId: MemberEditorIdGenerator,
): ProjectListBlock {
  return {
    id: nextId(),
    type: "projectList",
    variant: "stacked",
    projects: [{ id: nextId(), project: normalizeExternalProjectRef(project) }],
  };
}

export function buildAdditionalLinksBlock(
  link: { label: string; url: string; description: string | null },
  nextId: MemberEditorIdGenerator,
): AdditionalLinksBlock {
  return {
    id: nextId(),
    type: "additionalLinks",
    variant: "list",
    links: [{ id: nextId(), ...link }],
  };
}

export function buildCalloutQuoteBlock(
  input: Pick<CalloutQuoteBlock, "variant" | "text" | "attribution">,
  nextId: MemberEditorIdGenerator,
): CalloutQuoteBlock {
  return {
    id: nextId(),
    type: "calloutQuote",
    variant: input.variant,
    text: input.text,
    attribution: calloutTakesAttribution(input.variant)
      ? input.attribution
      : null,
  };
}

export function buildFactsBlock(
  input: {
    variant: FactsBlock["variant"];
    items: ReadonlyArray<{ label: string; value: string | null }>;
  },
  nextId: MemberEditorIdGenerator,
): FactsBlock {
  return {
    id: nextId(),
    type: "facts",
    variant: input.variant,
    items: input.items.map((item) => ({ id: nextId(), ...item })),
  };
}

export function buildRichTextBlock(
  content: RichTextDoc,
  nextId: MemberEditorIdGenerator,
): RichTextBlock {
  return {
    id: nextId(),
    type: "richText",
    content,
  };
}

export function buildEmbedBlock(
  input: Pick<EmbedBlock, "url" | "title" | "variant" | "showFrame">,
  nextId: MemberEditorIdGenerator,
): EmbedBlock {
  return {
    id: nextId(),
    type: "embed",
    variant: input.variant,
    url: input.url.trim(),
    title: input.title.trim(),
    showFrame: input.showFrame,
  };
}

export type ParsedEmbedInput = Pick<EmbedBlock, "url" | "variant"> & {
  title: string | null;
};

/**
 * Accepts a provider's iframe snippet, its direct HTTPS embed address, or an
 * ordinary link to something on YouTube, Vimeo or Spotify.
 *
 * The document never stores raw HTML. Attribute parsing is intentionally
 * narrow: only src, title, width, and height can influence the typed block;
 * scripts, styles, event handlers, and provider-supplied permissions are
 * discarded before the value reaches autosave.
 */
export function parseEmbedInput(value: string): ParsedEmbedInput | null {
  const trimmed = value.trim();
  if (isLikelyHttpsUrl(trimmed)) {
    return {
      url: trimmed,
      variant: "standard",
      ...playerForPage(trimmed),
      title: null,
    };
  }

  const openingTag = trimmed.match(/<iframe\b([^>]*)>/iu)?.[1];
  if (!openingTag) return null;

  const attributes = parseIframeAttributes(openingTag);
  const url = decodeHtmlAttribute(attributes.src ?? "").trim();
  if (!isLikelyHttpsUrl(url)) return null;

  const title = decodeHtmlAttribute(attributes.title ?? "").trim();
  const width = positiveDimension(attributes.width);
  const height = positiveDimension(attributes.height);

  return {
    url,
    title: title === "" ? null : title,
    variant: embedVariantForDimensions(width, height),
  };
}

function parseIframeAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const pattern =
    /\b(src|title|width|height)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/giu;
  for (const match of source.matchAll(pattern)) {
    const name = match[1]?.toLowerCase();
    const value = match[2] ?? match[3] ?? match[4];
    if (name && value !== undefined && attributes[name] === undefined) {
      attributes[name] = value;
    }
  }
  return attributes;
}

function decodeHtmlAttribute(value: string): string {
  return value
    .replaceAll(/&amp;/giu, "&")
    .replaceAll(/&quot;/giu, '"')
    .replaceAll(/&#39;|&apos;/giu, "'")
    .replaceAll(/&lt;/giu, "<")
    .replaceAll(/&gt;/giu, ">");
}

function positiveDimension(value: string | undefined): number | null {
  if (!value || !/^\d+(?:\.\d+)?$/u.test(value)) return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function embedVariantForDimensions(
  width: number | null,
  height: number | null,
): EmbedBlock["variant"] {
  if (width && height && width / height >= 1.45) return "widescreen";
  if (height && height <= 200) return "compact";
  return "standard";
}

export function buildHamProjectRef(projectSlug: string): MemberProjectRef {
  return { kind: "ham", projectSlug };
}

/**
 * Builds an external project reference from what is currently in the fields.
 *
 * Text is taken as typed. Trimming on every keystroke deletes the space the
 * moment it is typed, so "My Game" can never be written: the field collapses
 * to "My" and the next character lands against it. Tidying belongs at the
 * point of commit, which is what `normalizeExternalProjectRef` is for.
 *
 * Links are the exception. A trailing space in a pasted URL is never wanted
 * and would fail the https check for no reason the owner can see.
 */
export function buildExternalProjectRef(input: {
  name: string;
  shortDescription: string;
  type: string;
  status: MemberProjectStatus;
  url: string;
  repository: string;
  artwork?: MemberImageRef;
}): MemberProjectRef {
  const url = input.url.trim();
  const repository = input.repository.trim();
  return {
    kind: "external",
    name: input.name,
    shortDescription: input.shortDescription,
    type: input.type,
    status: input.status,
    ...(url ? { url } : {}),
    ...(repository ? { repository } : {}),
    ...(input.artwork ? { artwork: input.artwork } : {}),
  };
}

/** Adds, replaces, or removes only the member-owned artwork on an external ref. */
export function withExternalProjectArtwork(
  project: Extract<MemberProjectRef, { kind: "external" }>,
  artwork: MemberImageRef | null,
): Extract<MemberProjectRef, { kind: "external" }> {
  const next = { ...project };
  delete next.artwork;
  return artwork ? { ...next, artwork } : next;
}

/**
 * Tidies a project reference on its way into the document.
 *
 * Called when a transient add flow commits, never while the owner is typing or
 * leaving an inspector field.
 */
export function normalizeExternalProjectRef(
  project: MemberProjectRef,
): MemberProjectRef {
  if (project.kind !== "external") return project;

  const url = project.url?.trim() ?? "";
  const repository = project.repository?.trim() ?? "";
  return {
    kind: "external",
    name: project.name.trim(),
    shortDescription: project.shortDescription.trim(),
    type: project.type.trim(),
    status: project.status,
    ...(url ? { url } : {}),
    ...(repository ? { repository } : {}),
    ...(project.artwork ? { artwork: project.artwork } : {}),
  };
}
