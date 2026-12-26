import { PROJECTS } from "@/data/projects";
import type {
  MemberPageDocumentV2,
  MemberProjectRef,
  MemberProjectStatus,
  RichTextDoc,
} from "@/lib/members/v2/document";

export const ALL_PROJECT_STATUSES: readonly MemberProjectStatus[] = [
  "planning",
  "in-development",
  "playable",
  "released",
  "paused",
  "retired",
];

export function externalProject(
  status: MemberProjectStatus = "released",
  suffix: string = status,
): Extract<MemberProjectRef, { kind: "external" }> {
  return {
    kind: "external",
    name: `Project ${suffix}`,
    shortDescription: `Description for ${suffix}.`,
    type: "game",
    status,
    url: `https://example.com/${suffix}`,
    repository: `https://github.com/teamham/${suffix}`,
  };
}

export function richTextFixture(): RichTextDoc {
  return {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "About" }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Bold", marks: [{ type: "bold" }] },
          { type: "text", text: " and " },
          { type: "text", text: "italic", marks: [{ type: "italic" }] },
          {
            type: "text",
            text: " link",
            marks: [{ type: "link", attrs: { href: "https://example.com/about" } }],
          },
        ],
      },
      {
        type: "heading",
        attrs: { level: 3 },
        content: [{ type: "text", text: "Lists" }],
      },
      {
        type: "bulletList",
        content: [{
          type: "listItem",
          content: [{
            type: "paragraph",
            content: [{ type: "text", text: "Bullet" }],
          }],
        }],
      },
      {
        type: "orderedList",
        content: [{
          type: "listItem",
          content: [{
            type: "paragraph",
            content: [{ type: "text", text: "Numbered" }],
          }],
        }],
      },
      {
        type: "blockquote",
        content: [{
          type: "paragraph",
          content: [{ type: "text", text: "Quoted" }],
        }],
      },
    ],
  };
}

export function minimalMemberPageDocument(): MemberPageDocumentV2 {
  return {
    schemaVersion: 2,
    frame: {
      displayName: "HAM Friend",
      summary: null,
      websiteUrl: null,
      socialLinks: {},
      portrait: null,
      theme: { id: "paper", accentId: "default" },
    },
    blocks: [],
  };
}

/**
 * A page as they were stored before looks, titles and the newer blocks
 * existed. It has to keep parsing to exactly itself.
 */
export function canonicalMemberPageDocument(): MemberPageDocumentV2 {
  return {
    schemaVersion: 2,
    frame: {
      displayName: "HAM Friend",
      summary: "Makes tiny games and useful tools.",
      websiteUrl: "https://hamfriend.example",
      socialLinks: {
        github: "https://github.com/hamfriend",
        bluesky: "https://bsky.app/profile/hamfriend.example",
        mastodon: "https://social.example/@hamfriend",
        instagram: "https://instagram.com/hamfriend",
        youtube: "https://youtube.com/@hamfriend",
        twitch: "https://twitch.tv/hamfriend",
        x: "https://x.com/hamfriend",
      },
      portrait: {
        assetId: "asset-portrait",
        alt: "HAM Friend smiling",
        decorative: false,
      },
      theme: { id: "paper", accentId: "default" },
    },
    blocks: [
      { id: "block-rich", type: "richText", content: richTextFixture() },
      {
        id: "block-featured",
        type: "featuredProject",
        variant: "card",
        project: {
          ...externalProject("released", "featured"),
          artwork: {
            assetId: "asset-featured",
            alt: "Featured project artwork",
            decorative: false,
          },
        },
      },
      {
        id: "block-projects-stacked",
        type: "projectList",
        variant: "stacked",
        projects: [
          {
            id: "project-ham",
            project: { kind: "ham", projectSlug: PROJECTS[0].slug },
          },
          ...ALL_PROJECT_STATUSES.map((status, index) => ({
            id: `project-${index}`,
            project: externalProject(status, `status-${index}`),
          })),
        ],
      },
      {
        id: "block-embed",
        type: "embed",
        variant: "standard",
        url: "https://open.spotify.com/embed/track/example",
        title: "Spotify track player",
        showFrame: true,
      },
      {
        id: "block-links-list",
        type: "additionalLinks",
        variant: "list",
        links: [{
          id: "link-list",
          label: "Newsletter",
          url: "https://example.com/newsletter",
          description: "Occasional project notes.",
        }],
      },
      {
        id: "block-links-buttons",
        type: "additionalLinks",
        variant: "buttons",
        links: [{
          id: "link-buttons",
          label: "Play",
          url: "https://example.com/play",
          description: null,
        }],
      },
      {
        id: "block-image-framed",
        type: "image",
        variant: "framed",
        image: { assetId: "asset-image-1", alt: "A game board", decorative: false },
        caption: "Prototype night.",
      },
      {
        id: "block-image-wide",
        type: "image",
        variant: "wide",
        image: { assetId: "asset-image-2", alt: null, decorative: true },
        caption: null,
      },
      {
        id: "block-gallery-grid",
        type: "gallery",
        variant: "grid",
        items: [
          {
            id: "gallery-grid-1",
            image: { assetId: "asset-gallery-1", alt: "Sketch one", decorative: false },
            caption: "First sketch.",
          },
          {
            id: "gallery-grid-2",
            image: { assetId: "asset-gallery-2", alt: null, decorative: true },
            caption: null,
          },
        ],
      },
      {
        id: "block-gallery-strip",
        type: "gallery",
        variant: "strip",
        items: [
          {
            id: "gallery-strip-1",
            image: { assetId: "asset-gallery-3", alt: "Sketch three", decorative: false },
            caption: null,
          },
          {
            id: "gallery-strip-2",
            image: { assetId: "asset-gallery-4", alt: "Sketch four", decorative: false },
            caption: "Fourth sketch.",
          },
        ],
      },
      {
        id: "block-note",
        type: "calloutQuote",
        variant: "note",
        text: "Currently experimenting with tiny multiplayer games.",
        attribution: null,
      },
      {
        id: "block-quote",
        type: "calloutQuote",
        variant: "quote",
        text: "Make the useful thing delightful.",
        attribution: "HAM Friend",
      },
    ],
  };
}

function picture(name: string) {
  return { assetId: `asset-${name}`, alt: `Picture ${name}`, decorative: false } as const;
}

/** Every look, title and block that came after `canonicalMemberPageDocument`. */
export function dressedMemberPageDocument(): MemberPageDocumentV2 {
  const words: RichTextDoc = {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Hello." }] }],
  };
  const page = canonicalMemberPageDocument();
  return {
    ...page,
    frame: {
      ...page.frame,
      theme: { id: "midnight", accentId: "flamingo" },
      tag: "Certified gremlin",
      cover: picture("cover"),
      look: {
        header: "banner",
        name: "cutout",
        portrait: "polaroid",
        cards: "stitched",
        pattern: "confetti",
        stickers: { portrait: "moon", name: "star", end: "ghost" },
      },
    },
    blocks: [
      { id: "text-card", type: "richText", heading: "Now", variant: "card", content: words },
      { id: "text-columns", type: "richText", variant: "columns", content: words },
      { id: "text-notebook", type: "richText", variant: "notebook", content: words },
      {
        id: "featured-spread",
        type: "featuredProject",
        heading: "What I am making",
        variant: "spread",
        project: { ...externalProject("released", "spread"), artwork: picture("project") },
      },
      {
        id: "projects-grid",
        type: "projectList",
        heading: null,
        variant: "grid",
        projects: [
          { id: "grid-1", project: externalProject("planning", "grid-1") },
          { id: "grid-2", project: externalProject("paused", "grid-2") },
        ],
      },
      {
        id: "links-cards",
        type: "additionalLinks",
        heading: "Elsewhere",
        variant: "cards",
        links: [
          { id: "card-1", label: "Shop", url: "https://shop.example", description: "Prints." },
          { id: "card-2", label: "Devlog", url: "https://devlog.example", description: null },
        ],
      },
      { id: "image-polaroid", type: "image", variant: "polaroid", image: picture("one"), caption: "Us." },
      { id: "image-small", type: "image", variant: "small", image: picture("two"), caption: null },
      ...(["collage", "polaroids"] as const).map((variant) => ({
        id: `gallery-${variant}`,
        type: "gallery" as const,
        variant,
        items: [1, 2, 3].map((index) => ({
          id: `${variant}-${index}`,
          image: picture(`${variant}-${index}`),
          caption: index === 1 ? "The first one." : null,
        })),
      })),
      { id: "callout-sticky", type: "calloutQuote", variant: "sticky", text: "Buy milk.", attribution: null },
      { id: "callout-banner", type: "calloutQuote", variant: "banner", text: "Open for commissions.", attribution: null },
      { id: "callout-pull", type: "calloutQuote", variant: "pull", text: "Small is good.", attribution: "Somebody" },
      ...(["list", "tickets", "ranked"] as const).map((variant) => ({
        id: `facts-${variant}`,
        type: "facts" as const,
        heading: `Facts as ${variant}`,
        variant,
        items: [
          { id: `${variant}-1`, label: "Snack", value: "Salted plums" },
          { id: `${variant}-2`, label: "Seat by the window", value: null },
        ],
      })),
      ...(["squiggle", "cut", "stars", "rule"] as const).map((variant) => ({
        id: `divider-${variant}`,
        type: "divider" as const,
        variant,
      })),
      { id: "puff-hello", type: "puff", variant: "hello", text: "Welcome in!" },
      { id: "puff-asleep", type: "puff", variant: "asleep", text: null },
    ],
  };
}
