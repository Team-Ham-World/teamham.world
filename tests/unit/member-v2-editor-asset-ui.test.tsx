import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AddBlockPanel } from "@/components/member-page-editor/add-block-panel";
import { AssetLibrary } from "@/components/member-page-editor/asset-library";
import type { EditorAsset } from "@/components/member-page-editor/asset-api";
import { BlockInspector } from "@/components/member-page-editor/block-inspector";
import { CanvasBlock } from "@/components/member-page-editor/canvas-block";
import { FrameInspector } from "@/components/member-page-editor/frame-inspector";
import {
  emptyImageUseDraft,
  ImageDraftFields,
} from "@/components/member-page-editor/image-fields";
import type {
  FeaturedProjectBlock,
  GalleryBlock,
  ImageBlock,
  MemberProjectRef,
  ProjectListBlock,
} from "@/lib/members/v2/document";
import { MAX_BLOCKS } from "@/lib/members/v2/limits";

const READY_ID = "550e8400-e29b-41d4-a716-446655440020";
const READY_ID_2 = "550e8400-e29b-41d4-a716-446655440021";
const PENDING_ID = "550e8400-e29b-41d4-a716-446655440022";

const assets: EditorAsset[] = [
  {
    assetId: READY_ID,
    status: "ready",
    mimeType: "image/png",
    width: 1200,
    height: 800,
    createdAt: "2026-08-25T11:00:00.000Z",
    readyAt: "2026-08-25T11:01:00.000Z",
    verifiedAt: "2026-08-25T11:01:00.000Z",
    pendingExpiresAt: "2026-08-25T11:05:00.000Z",
  },
  {
    assetId: READY_ID_2,
    status: "ready",
    mimeType: "image/webp",
    width: 800,
    height: 800,
    createdAt: "2026-08-25T10:00:00.000Z",
    readyAt: "2026-08-25T10:01:00.000Z",
    verifiedAt: "2026-08-25T10:01:00.000Z",
    pendingExpiresAt: "2026-08-25T10:05:00.000Z",
  },
  {
    assetId: PENDING_ID,
    status: "pending",
    mimeType: null,
    width: null,
    height: null,
    createdAt: "2026-08-25T12:00:00.000Z",
    readyAt: null,
    verifiedAt: null,
    pendingExpiresAt: "2026-08-25T12:05:00.000Z",
  },
];

function nextId() {
  return "next-editor-id";
}

describe("asset library UI", () => {
  it("shows pending/ready states, verified metadata, quota, retry, refresh, and delete", () => {
    const html = renderToStaticMarkup(
      <AssetLibrary
        slug="hamfriend"
        assets={assets}
        referencedAssetIds={new Set([READY_ID])}
        onAssetsChange={() => undefined}
        confirmDelete={() => true}
      />,
    );

    expect(html).toContain("2 of 20, 1 pending");
    expect(html).toContain("1200 × 800");
    expect(html).toContain("Not checked yet");
    expect(html).toContain("Retry check");
    expect(html).toContain(">Refresh</button>");
    // Three bins in a row have to be told apart by name.
    for (const number of [1, 2, 3]) {
      expect(html).toContain(`aria-label="Delete stored image ${number}"`);
    }
    expect(html.match(/On your page/gu)).toHaveLength(1);
  });

  it("draws small copies, as many to a row as the panel has room for", () => {
    const html = renderToStaticMarkup(
      <AssetLibrary
        slug="hamfriend"
        assets={assets}
        referencedAssetIds={new Set()}
        onAssetsChange={() => undefined}
        confirmDelete={() => true}
      />,
    );

    expect(html).toContain(`/member-assets/${READY_ID}?w=320`);
    // The same list stands in a 17rem rail and in a sheet as wide as a phone.
    expect(html).toContain("repeat(auto-fill,minmax(7rem,1fr))");
  });
});

describe("portrait, image, and gallery controls", () => {
  it("offers a transient portrait add flow from the frame inspector", () => {
    const html = renderToStaticMarkup(
      <FrameInspector
        frame={{
          displayName: "HAM Friend",
          summary: null,
          websiteUrl: null,
          socialLinks: {},
          portrait: null,
          theme: { id: "paper", accentId: "default" },
        }}
        assets={assets}
        onChange={() => undefined}
      />,
    );
    expect(html).toContain("Portrait");
    expect(html).toContain("Add portrait");
  });

  it("says how the page looks is chosen elsewhere, and leads there", () => {
    const html = renderToStaticMarkup(
      <FrameInspector
        frame={{
          displayName: "HAM Friend",
          summary: null,
          websiteUrl: null,
          socialLinks: {},
          portrait: null,
          theme: { id: "paper", accentId: "default" },
        }}
        assets={assets}
        onChange={() => undefined}
        onOpenDesign={() => undefined}
      />,
    );
    expect(html).toContain("Open Design");
    expect(html).not.toContain('name="frame-theme"');
  });

  it("renders ready-only image and gallery inspectors with optional captions", () => {
    const image: ImageBlock = {
      id: "image-block",
      type: "image",
      variant: "framed",
      image: { assetId: READY_ID, alt: "Prototype board", decorative: false },
      caption: null,
    };
    const gallery: GalleryBlock = {
      id: "gallery-block",
      type: "gallery",
      variant: "grid",
      items: [
        {
          id: "gallery-one",
          image: { assetId: READY_ID, alt: "Prototype board", decorative: false },
          caption: null,
        },
        {
          id: "gallery-two",
          image: { assetId: READY_ID_2, alt: null, decorative: true },
          caption: "Second view",
        },
      ],
    };

    const imageHtml = renderToStaticMarkup(
      <BlockInspector
        block={image}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );
    const galleryHtml = renderToStaticMarkup(
      <BlockInspector
        block={gallery}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );

    expect(imageHtml).toContain("Describe the picture");
    expect(imageHtml).toContain("Caption");
    expect(imageHtml).not.toContain(PENDING_ID);
    expect(galleryHtml).toContain(">gallery image 1</p>");
    expect(galleryHtml).toContain(">gallery image 2</p>");
    expect(galleryHtml).toContain("Move gallery image 1 down");
    expect(galleryHtml).toContain("Add gallery image");
    expect(galleryHtml).toMatch(/<button[^>]*disabled[^>]*aria-label="Remove gallery image 1"/);
  });

  it("shows the whole library, by picture, only where one is being chosen", () => {
    const html = renderToStaticMarkup(
      <ImageDraftFields
        idPrefix="new-frame-portrait"
        draft={emptyImageUseDraft()}
        assets={assets}
        onChange={() => undefined}
      />,
    );

    expect(html).toContain(`id="new-frame-portrait-asset-${READY_ID}"`);
    expect(html).toContain('aria-label="Image 1, 1200 × 800"');
    expect(html).toContain(`/member-assets/${READY_ID_2}?w=320`);
    expect(html).not.toContain(PENDING_ID);
  });

  it("makes image and gallery available in the add-block menu", () => {
    const html = renderToStaticMarkup(
      <AddBlockPanel
        canAddBlock
        canAddFeaturedProject
        blockCount={0}
        maxBlocks={MAX_BLOCKS}
        nextId={nextId}
        assets={assets}
        onAdd={() => undefined}
      />,
    );
    expect(html).toContain("Add Image");
    expect(html).toContain("Add Gallery");
  });
});

describe("external project artwork controls", () => {
  const externalProject: Extract<MemberProjectRef, { kind: "external" }> = {
    kind: "external",
    name: "Outside project",
    shortDescription: "An external project.",
    type: "game",
    status: "released",
  };
  const externalWithoutArtwork: FeaturedProjectBlock = {
    id: "featured-no-artwork",
    type: "featuredProject",
    variant: "card",
    project: externalProject,
  };
  const externalWithArtwork: FeaturedProjectBlock = {
    ...externalWithoutArtwork,
    id: "featured-with-artwork",
    project: {
      ...externalProject,
      artwork: {
        assetId: READY_ID,
        alt: "Project title screen",
        decorative: false,
      },
    },
  };

  it("offers optional add, edit, and remove controls for featured external refs", () => {
    const addHtml = renderToStaticMarkup(
      <BlockInspector
        block={externalWithoutArtwork}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );
    const editHtml = renderToStaticMarkup(
      <BlockInspector
        block={externalWithArtwork}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );

    expect(addHtml).toContain("Project artwork");
    expect(addHtml).toContain("Add project artwork");
    expect(editHtml).toContain(`/member-assets/${READY_ID}?w=320`);
    expect(editHtml).toContain("Change picture");
    expect(editHtml).toContain("Describe the picture");
    expect(editHtml).toContain("Remove project artwork");
    expect(editHtml).not.toContain(PENDING_ID);
    expect(editHtml).not.toMatch(/project artwork (url|object key|data url)/iu);

    for (const button of editHtml.match(/<button[^>]*>/gu) ?? []) {
      expect(button).toContain("min-h-11");
    }
    for (const select of editHtml.match(/<select[^>]*>/gu) ?? []) {
      expect(select).toContain("min-h-11");
    }
  });

  it("supports the same ready-only artwork editor on external project-list entries", () => {
    const list: ProjectListBlock = {
      id: "project-list",
      type: "projectList",
      variant: "stacked",
      projects: [
        {
          id: "external-entry",
          project: externalWithArtwork.project,
        },
      ],
    };
    const html = renderToStaticMarkup(
      <BlockInspector
        block={list}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );

    expect(html).toContain("Project artwork");
    expect(html).toContain("Remove project artwork");
    expect(html).not.toContain(PENDING_ID);
  });

  it("keeps HAM project facts and registry artwork outside member controls", () => {
    const ham: FeaturedProjectBlock = {
      id: "ham-featured",
      type: "featuredProject",
      variant: "artwork-first",
      project: { kind: "ham", projectSlug: "untitled-quiz-show" },
    };
    const html = renderToStaticMarkup(
      <BlockInspector
        block={ham}
        assets={assets}
        nextId={nextId}
        onChange={() => undefined}
      />,
    );

    expect(html).toContain("HAM&#x27;s project catalog keeps these up to date");
    expect(html).not.toContain("Project artwork");
    expect(html).not.toContain("Change picture");
  });

  it("updates the live canvas through the existing public project renderer", () => {
    const metadata = new Map([
      [READY_ID, { width: 1200, height: 800, mimeType: "image/png" }],
    ]);
    const withArtwork = renderToStaticMarkup(
      <CanvasBlock block={externalWithArtwork} assetMetadata={metadata} />,
    );
    const withoutArtwork = renderToStaticMarkup(
      <CanvasBlock block={externalWithoutArtwork} assetMetadata={metadata} />,
    );

    expect(withArtwork).toContain(`/member-assets/${READY_ID}`);
    expect(withArtwork).toContain('alt="Project title screen"');
    expect(withoutArtwork).not.toContain(`/member-assets/${READY_ID}`);
  });
});
