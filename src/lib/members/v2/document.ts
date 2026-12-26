import type { MemberPageLook } from "@/lib/members/v2/look";
import type { PuffStillId } from "@/lib/puff/poses";

export const MEMBER_PAGE_DOCUMENT_SCHEMA_VERSION = 2 as const;

export const MEMBER_THEME_IDS = [
  "paper",
  "newsprint",
  "blueprint",
  "riso",
  "gallery",
  "postcard",
  "sunday",
  "ledger",
  "airmail",
  "kraft",
  "carbon",
  "chalkboard",
  "cyanotype",
  "midnight",
] as const;

export type MemberThemeId = (typeof MEMBER_THEME_IDS)[number];

export const MEMBER_SOCIAL_PLATFORM_IDS = [
  "github",
  "bluesky",
  "mastodon",
  "instagram",
  "youtube",
  "twitch",
  "x",
] as const;

export type SocialPlatformId = (typeof MEMBER_SOCIAL_PLATFORM_IDS)[number];

export const MEMBER_PROJECT_STATUSES = [
  "planning",
  "in-development",
  "playable",
  "released",
  "paused",
  "retired",
] as const;

export type MemberProjectStatus = (typeof MEMBER_PROJECT_STATUSES)[number];
export type ProjectStatus = MemberProjectStatus;

export interface MemberImageRef {
  assetId: string;
  alt: string | null;
  decorative: boolean;
}

export type MemberProjectRef =
  | {
      kind: "ham";
      projectSlug: string;
    }
  | {
      kind: "external";
      name: string;
      shortDescription: string;
      type: string;
      status: MemberProjectStatus;
      url?: string;
      repository?: string;
      artwork?: MemberImageRef;
    };

export type RichTextMark =
  | { type: "bold" }
  | { type: "italic" }
  | {
      type: "link";
      attrs: {
        href: string;
      };
    };

export interface RichTextText {
  type: "text";
  text: string;
  marks?: RichTextMark[];
}

export const RICH_TEXT_ALIGNMENTS = ["left", "center", "right"] as const;

export type RichTextAlignment = (typeof RICH_TEXT_ALIGNMENTS)[number];

/** The alignments stored on a node: left is the default and is never stored. */
export type RichTextStoredAlignment = Exclude<RichTextAlignment, "left">;

export interface RichTextParagraph {
  type: "paragraph";
  attrs?: { textAlign: RichTextStoredAlignment };
  content: RichTextText[];
}

export interface RichTextHeading {
  type: "heading";
  attrs: { level: 2 | 3; textAlign?: RichTextStoredAlignment };
  content: RichTextText[];
}

export interface RichTextBulletList {
  type: "bulletList";
  content: RichTextListItem[];
}

export interface RichTextOrderedList {
  type: "orderedList";
  content: RichTextListItem[];
}

export interface RichTextListItem {
  type: "listItem";
  content: RichTextBlockNode[];
}

export interface RichTextBlockquote {
  type: "blockquote";
  content: RichTextBlockNode[];
}

export type RichTextBlockNode =
  | RichTextParagraph
  | RichTextHeading
  | RichTextBulletList
  | RichTextOrderedList
  | RichTextBlockquote;

export interface RichTextDoc {
  type: "doc";
  content: RichTextBlockNode[];
}

/**
 * What every block may carry besides its own content.
 *
 * `heading` is the title above the block. Leaving it out keeps the block's own
 * default ("Gallery", "Links"…, or nothing for blocks that never had one).
 * `null` removes a default title, so it is only valid on blocks that have one.
 */
export interface MemberBlockBase {
  id: string;
  heading?: string | null;
}

export const RICH_TEXT_VARIANTS = [
  "plain",
  "card",
  "columns",
  "notebook",
] as const;
export type RichTextVariant = (typeof RICH_TEXT_VARIANTS)[number];

export interface RichTextBlock extends MemberBlockBase {
  type: "richText";
  /** Plain text on the page is the default and is never stored. */
  variant?: Exclude<RichTextVariant, "plain">;
  content: RichTextDoc;
}

export const FEATURED_PROJECT_VARIANTS = [
  "card",
  "artwork-first",
  "spread",
] as const;

export interface FeaturedProjectBlock extends MemberBlockBase {
  type: "featuredProject";
  variant: (typeof FEATURED_PROJECT_VARIANTS)[number];
  project: MemberProjectRef;
}

export const PROJECT_LIST_VARIANTS = ["stacked", "compact", "grid"] as const;

export interface ProjectListBlock extends MemberBlockBase {
  type: "projectList";
  variant: (typeof PROJECT_LIST_VARIANTS)[number];
  projects: Array<{
    id: string;
    project: MemberProjectRef;
  }>;
}

export const ADDITIONAL_LINKS_VARIANTS = ["list", "buttons", "cards"] as const;

export interface AdditionalLinksBlock extends MemberBlockBase {
  type: "additionalLinks";
  variant: (typeof ADDITIONAL_LINKS_VARIANTS)[number];
  links: Array<{
    id: string;
    label: string;
    url: string;
    description: string | null;
  }>;
}

export const IMAGE_VARIANTS = ["framed", "wide", "polaroid", "small"] as const;

export interface ImageBlock extends MemberBlockBase {
  type: "image";
  variant: (typeof IMAGE_VARIANTS)[number];
  image: MemberImageRef;
  caption: string | null;
}

export const GALLERY_VARIANTS = [
  "grid",
  "strip",
  "collage",
  "polaroids",
] as const;

export interface GalleryBlock extends MemberBlockBase {
  type: "gallery";
  variant: (typeof GALLERY_VARIANTS)[number];
  items: Array<{
    id: string;
    image: MemberImageRef;
    caption: string | null;
  }>;
}

export const CALLOUT_QUOTE_VARIANTS = [
  "note",
  "quote",
  "sticky",
  "banner",
  "pull",
] as const;
export type CalloutQuoteVariant = (typeof CALLOUT_QUOTE_VARIANTS)[number];

/** The looks that quote somebody, and so may say who. */
export const ATTRIBUTABLE_CALLOUT_VARIANTS = [
  "quote",
  "pull",
] as const satisfies readonly CalloutQuoteVariant[];

export function calloutTakesAttribution(variant: CalloutQuoteVariant): boolean {
  return (ATTRIBUTABLE_CALLOUT_VARIANTS as readonly string[]).includes(variant);
}

export interface CalloutQuoteBlock extends MemberBlockBase {
  type: "calloutQuote";
  variant: CalloutQuoteVariant;
  text: string;
  attribution: string | null;
}

export const EMBED_VARIANTS = ["compact", "standard", "widescreen"] as const;

export interface EmbedBlock extends MemberBlockBase {
  type: "embed";
  variant: (typeof EMBED_VARIANTS)[number];
  url: string;
  title: string;
  showFrame: boolean;
}

export const FACTS_VARIANTS = ["list", "tickets", "ranked"] as const;

/** Short pairs: a label, and usually something to say about it. */
export interface FactsBlock extends MemberBlockBase {
  type: "facts";
  variant: (typeof FACTS_VARIANTS)[number];
  items: Array<{
    id: string;
    label: string;
    value: string | null;
  }>;
}

export const DIVIDER_VARIANTS = ["squiggle", "cut", "stars", "rule"] as const;

/** A pause between two parts of a page. It never carries a title. */
export interface DividerBlock {
  id: string;
  type: "divider";
  variant: (typeof DIVIDER_VARIANTS)[number];
}

/** Puff, standing on the page, with something to say if the member likes. */
export interface PuffBlock {
  id: string;
  type: "puff";
  variant: PuffStillId;
  text: string | null;
}

export type MemberBlock =
  | RichTextBlock
  | FeaturedProjectBlock
  | ProjectListBlock
  | AdditionalLinksBlock
  | ImageBlock
  | GalleryBlock
  | CalloutQuoteBlock
  | EmbedBlock
  | FactsBlock
  | DividerBlock
  | PuffBlock;

export type MemberBlockType = MemberBlock["type"];

/** Blocks that may carry a title of their own. */
export type HeadedMemberBlock = Exclude<MemberBlock, DividerBlock | PuffBlock>;

export function memberBlockTakesHeading(
  block: MemberBlock,
): block is HeadedMemberBlock {
  return block.type !== "divider" && block.type !== "puff";
}

/**
 * The title a block shows when the member has not written one. Blocks missing
 * from this map show no title until they are given one.
 */
export const MEMBER_BLOCK_DEFAULT_HEADINGS = {
  featuredProject: "Featured project",
  projectList: "Projects",
  additionalLinks: "Links",
  gallery: "Gallery",
} as const satisfies Partial<Record<MemberBlockType, string>>;

export function memberBlockDefaultHeading(type: MemberBlockType): string | null {
  return Object.hasOwn(MEMBER_BLOCK_DEFAULT_HEADINGS, type)
    ? MEMBER_BLOCK_DEFAULT_HEADINGS[
        type as keyof typeof MEMBER_BLOCK_DEFAULT_HEADINGS
      ]
    : null;
}

export const MEMBER_BLOCK_ROW_RATIOS = ["1:1", "1:2", "2:1"] as const;

export type MemberBlockRowRatio = (typeof MEMBER_BLOCK_ROW_RATIOS)[number];

export interface MemberBlockRow {
  type: "row";
  ratio: MemberBlockRowRatio;
  blocks: [left: MemberBlock, right: MemberBlock];
}

export type MemberPageEntry = MemberBlock | MemberBlockRow;

export interface MemberPageFrameV2 {
  displayName: string;
  summary: string | null;
  websiteUrl: string | null;
  socialLinks: Partial<Record<SocialPlatformId, string>>;
  portrait: MemberImageRef | null;
  theme: {
    id: MemberThemeId;
    accentId: string;
  };
  /** The words on the little stamp above the name. Absent: "HAM member". */
  tag?: string;
  /** The wide picture of the `banner` header; invalid with any other header. */
  cover?: MemberImageRef;
  /** Absent when every choice is the default. */
  look?: MemberPageLook;
}

export const MEMBER_DEFAULT_TAG = "HAM member";

export interface MemberPageDocumentV2 {
  schemaVersion: typeof MEMBER_PAGE_DOCUMENT_SCHEMA_VERSION;
  frame: MemberPageFrameV2;
  blocks: MemberPageEntry[];
}
