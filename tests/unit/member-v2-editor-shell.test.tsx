import { readFile } from "node:fs/promises";
import path from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { AddBlockPanel } from "@/components/member-page-editor/add-block-panel";
import {
  EditorInspectorEmptyState,
  MemberPageEditor,
} from "@/components/member-page-editor/editor-shell";
import { DESKTOP_EDITOR_MEDIA_QUERY } from "@/components/member-page-editor/use-editor-layout";
import type { MemberEditorActions } from "@/components/member-page-editor/use-member-page-editor";
import type { MemberPageDocumentV2 } from "@/lib/members/v2/document";
import { MAX_BLOCKS } from "@/lib/members/v2/limits";
import { resolveEnabledThemeAccent } from "@/lib/members/v2/themes";

import {
  canonicalMemberPageDocument,
  minimalMemberPageDocument,
} from "../fixtures/member-v2/documents";

const resolved = resolveEnabledThemeAccent("paper", "default");
if (!resolved) throw new Error("paper/default must be enabled for this test");
const THEME = resolved;

const ACTIONS: MemberEditorActions = {
  autosave: vi.fn(async () => ({
    status: "saved",
    message: "Saved.",
    fieldErrors: {},
    draftRev: 2,
    draftUpdatedAt: "2026-08-25T00:00:00.000Z",
  }) as const),
  publish: vi.fn(async () => ({
    status: "published",
    message: "Published.",
    fieldErrors: {},
    slug: "hamfriend",
    draftRev: 2,
    publishedAt: "2026-08-25T00:00:00.000Z",
  }) as const),
  unpublish: vi.fn(async () => ({
    status: "unpublished",
    message: "Unpublished.",
    fieldErrors: {},
    slug: "hamfriend",
    unpublishedAt: "2026-08-25T00:00:00.000Z",
  }) as const),
  reset: vi.fn(async () => ({
    status: "reset",
    message: "Draft reset.",
    fieldErrors: {},
    document: minimalMemberPageDocument(),
    draftRev: 2,
    draftUpdatedAt: "2026-08-25T00:00:00.000Z",
  }) as const),
};

function renderEditor(
  document: MemberPageDocumentV2,
  overrides: {
    isPublished?: boolean;
    moderationHold?: boolean;
    hasPublishedSnapshot?: boolean;
  } = {},
) {
  return renderToStaticMarkup(
    <MemberPageEditor
      slug="hamfriend"
      initialDocument={document}
      initialDraftRev={1}
      initialIsPublished={overrides.isPublished ?? false}
      initialModerationHold={overrides.moderationHold ?? false}
      initialHasPublishedSnapshot={overrides.hasPublishedSnapshot ?? false}
      theme={THEME}
      assetMetadata={new Map()}
      actions={ACTIONS}
    />,
  );
}

describe("editor shell layout", () => {
  it("is there on every device, before a script has measured the window", () => {
    const html = renderEditor(minimalMemberPageDocument());

    // Editing used to need 64rem and a mouse. A finger on a narrow screen gets
    // the same editor now, so nothing turns anybody away.
    expect(html).toContain('data-editor-workspace="app-shell"');
    expect(html).toContain('id="member-page-publish"');
    expect(html).not.toContain("data-editor-unavailable");
    expect(html).not.toMatch(/not supported|at least \d+ pixels|mouse or trackpad/u);

    // The server cannot know the width, so it draws the side regions and the
    // small-screen tool bar, and the style sheet shows the one that fits.
    const rail = html.match(/<aside[^>]*data-editor-rail-region="true"[^>]*>/u)?.[0];
    const inspector = html.match(/<aside[^>]*data-editor-inspector="true"[^>]*>/u)?.[0];
    const toolBar = html.match(/<div[^>]*data-editor-tool-bar="true"[^>]*>/u)?.[0];
    for (const region of [rail, inspector]) {
      expect(region).toMatch(/class="hidden [^"]*\bxl:flex\b/u);
    }
    expect(toolBar).toMatch(/class="flex [^"]*\bxl:hidden\b/u);
  });

  it("saves nothing while it is only being drawn", () => {
    renderEditor(minimalMemberPageDocument());
    for (const action of Object.values(ACTIONS)) {
      expect(action).not.toHaveBeenCalled();
    }
  });

  it("shows the page as it will look, with the frame and body fields beside it", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    // The canvas renders the real page content, not a form-only stand-in.
    expect(html).toContain("HAM Friend");
    expect(html).toContain("Makes tiny games and useful tools.");
    // The frame inspector is the default panel.
    expect(html).toContain("Display name");
    expect(html).toContain("Short introduction");
  });

  it("derives the live canvas palette from the current private draft IDs", () => {
    const document = minimalMemberPageDocument();
    document.frame.theme = { id: "riso", accentId: "soy-red" };

    // renderEditor deliberately receives the Paper prop constant. The canvas
    // must still resolve the mutable draft IDs after a theme edit.
    const html = renderEditor(document);

    expect(html).toContain('data-member-theme-surface="true"');
    expect(html).toContain('data-theme-id="riso"');
    expect(html).toContain('data-accent-id="soy-red"');
    expect(html).toContain("--member-paper:#f6eedf");
  });

  it("dresses the whole sheet in the theme and leaves the workbench alone", () => {
    const document = minimalMemberPageDocument();
    document.frame.theme = { id: "blueprint", accentId: "technical-blue" };

    const html = renderEditor(document);
    const sheet = html.match(/<div[^>]*data-editor-sheet="true"[^>]*>/u)?.[0];

    // The sheet is the member's page, so the sheet is what wears the theme:
    // stock, texture, rule and shadow to its own edge. Painting it further in
    // left a coloured rectangle floating on HAM paper with a bare margin.
    expect(sheet).toBeDefined();
    expect(sheet).toContain('data-theme-scope="panel"');
    expect(sheet).toContain('data-theme-id="blueprint"');
    expect(sheet).toContain("--member-paper:#edf5f3");
    // The sheet's own stock comes from the panel scope, so no utility is left
    // painting HAM paper over it.
    expect(sheet).not.toMatch(/\bbg-paper\b/u);

    // Page scope is what hands the palette to the body. A workbench that
    // claimed it would repaint its own rail, bar and inspector too.
    expect(html).not.toContain('data-theme-scope="page"');
  });

  it("offers Edit, Design and Preview at every width", () => {
    const html = renderEditor(minimalMemberPageDocument());
    const modeButtons = html.match(
      /<button id="member-page-mode-(?:edit|design|preview)"[^>]*>/g,
    );

    for (const mode of ["Edit", "Design", "Preview"]) {
      expect(html).toContain(`</svg>${mode}</button>`);
    }
    // All are real buttons in one group, so the state is announced.
    expect(html).toContain('role="group"');
    expect(modeButtons).toHaveLength(3);
    expect(
      modeButtons?.filter((button) => button.includes('aria-pressed="true"')),
    ).toEqual([expect.stringContaining('id="member-page-mode-edit"')]);
    // Preview used to exist only under the mobile mode bar, which left wide
    // screens with no way to see the page without editor chrome over it.
    expect(html).not.toContain('aria-label="Editor mode" class="xl:hidden"');
    for (const button of modeButtons ?? []) {
      // State-driven variants avoid utility ordering turning the selected mode
      // into light text on a light surface, hovered or not.
      expect(button).toContain("aria-pressed:bg-ink");
      expect(button).toContain("aria-pressed:text-paper");
      expect(button).toContain("aria-pressed:hover:bg-ink");
      expect(button).toContain("focus-visible:outline-interactive-blue");
    }
  });

  it("lays the editor out as a three-region workbench, not a page section", () => {
    const html = renderEditor(minimalMemberPageDocument());

    // A bar, a tool rail, the canvas, and the inspector. The window never
    // scrolls as a whole, at any width: every region is its own pane, so
    // nothing that matters leaves with a page that runs to dozens of screens.
    expect(DESKTOP_EDITOR_MEDIA_QUERY).toBe("(min-width: 80rem)");
    const shell = html.match(
      /<section[^>]*data-editor-workspace="app-shell"[^>]*>/u,
    )?.[0];
    expect(shell).toContain("h-[calc(100dvh-var(--nav-height))]");
    expect(shell).toContain("overflow-hidden");
    const canvas = html.match(/<div[^>]*data-editor-canvas="true"[^>]*>/u)?.[0];
    expect(canvas).toContain("overflow-y-auto");
    expect(canvas).toContain("overscroll-contain");
    expect(html).toContain('data-editor-rail="true"');
    expect(html).toContain('data-editor-canvas="true"');
    expect(html).toContain('data-editor-inspector="true"');

    // Reading order matches the visual order: tools, page, then fields.
    expect(html.indexOf('data-editor-rail="true"')).toBeLessThan(
      html.indexOf('data-editor-canvas="true"'),
    );
    expect(html.indexOf('data-editor-canvas="true"')).toBeLessThan(
      html.indexOf('data-editor-inspector="true"'),
    );

    // The old layout broke out of the reading column with a viewport-width
    // translate, which is what forced the defensive clipping around it.
    expect(html).not.toContain("xl:w-[calc(100vw-4rem)]");
    expect(html).not.toContain("xl:-translate-x-1/2");
  });

  it("keeps the page's structure and its images one keystroke apart", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    // Both rail panels are tabs of one region. Images used to sit a full
    // page-length below the canvas until 1536px, where nobody would find them.
    expect(html).toContain('role="tablist"');
    expect(html).toContain('id="member-page-rail-tab-outline"');
    expect(html).toContain('id="member-page-rail-tab-images"');
    expect(html).toMatch(/role="tabpanel"/);
    expect(html).toContain('data-editor-outline="true"');

    // The outline names every block in document order.
    expect(html).toContain("Profile header");
    expect(html).toContain("Rich text");
    expect(html).toContain("Featured project");
    expect(html).toContain("Add a block");
  });

  it("takes the viewport back from the site header while editing", async () => {
    const css = await readFile(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    const html = renderEditor(minimalMemberPageDocument());

    // The editor's own bar already carries the page identity and the way out,
    // so the site header above it is a second, redundant row. Both halves key
    // off the same attribute: where `:has()` is unavailable neither applies,
    // and the header and the height reserved for it stay in agreement.
    expect(html).toContain('data-editor-workspace="app-shell"');
    expect(css).toContain(
      'body:has([data-editor-workspace="app-shell"]) > header',
    );
    expect(css).toMatch(
      /body:has\(\[data-editor-workspace="app-shell"\]\) \{\s*\n\s*--nav-height: 0px;/,
    );
    // The way back out lives in the editor bar instead.
    expect(html).toContain("Done editing");
  });

  it("shows an explicit empty inspector instead of profile fields with no selection", () => {
    const html = renderToStaticMarkup(
      <EditorInspectorEmptyState onSelectFrame={() => undefined} />,
    );

    expect(html).toContain("Pick a block on your page to change it");
    expect(html).toContain("Edit profile header");
    expect(html).not.toContain("Display name");
    expect(html).not.toContain("Short introduction");
  });
});

describe("editor accessibility", () => {
  it("announces changes politely rather than interrupting", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    const politeRegions = html.match(/aria-live="polite"/g) ?? [];
    expect(politeRegions.length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain('aria-live="assertive"');
  });

  it("gives every control a comfortable touch target", async () => {
    const html = renderEditor(canonicalMemberPageDocument());

    // Every button is at least 44px tall, whichever of the shared shapes it
    // has. `.btn` states its height in the site's own style sheet.
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button, button).toMatch(
        /class="(?:[^"]* )?(?:min-h-1[1-9]|h-1[1-9]|size-1[1-9]|btn)(?: [^"]*)?"/u,
      );
    }
    const css = await readFile(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    expect(css).toMatch(/\n {2}\.btn \{[^}]*min-height: 2\.75rem;/u);
  });

  it("labels each block's controls with the block it acts on", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    expect(html).toMatch(/aria-label="[^"]*Move [^"]*up[^"]*"/i);
    expect(html).toMatch(/aria-label="[^"]*Move [^"]*down[^"]*"/i);
    expect(html).toMatch(/aria-label="[^"]*Duplicate[^"]*"/i);
    expect(html).toMatch(/aria-label="[^"]*Delete[^"]*"/i);
  });

  it("marks the selected block with more than a colour", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    // Selection state is exposed to assistive tech, not implied by a tint.
    expect(html).toMatch(/aria-(current|pressed)="/);
  });
});

describe("publication controls", () => {
  it("starts out saved and private", () => {
    const html = renderEditor(minimalMemberPageDocument());

    expect(html).toContain('data-autosave-state="saved"');
    expect(html).toContain("This page is private to you.");
    expect(html).toContain(">Publish<");
  });

  it("offers Unpublish once the page is live", () => {
    const html = renderEditor(minimalMemberPageDocument(), {
      isPublished: true,
      hasPublishedSnapshot: true,
    });

    expect(html).toContain("This page is live.");
    expect(html).toContain(">Unpublish<");
    expect(html).toContain(">Reset to live<");
  });

  it("explains a hold in plain words and still allows a reset", () => {
    const html = renderEditor(minimalMemberPageDocument(), {
      moderationHold: true,
      hasPublishedSnapshot: true,
    });

    expect(html).toContain("An administrator placed this page on hold");
    expect(html).toContain(">Reset to live<");
    // Publish is present but not usable.
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Publish<\/button>/);
  });
});

describe("typed editor controls", () => {
  it("still draws existing rich text in the canvas", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    // The saved prose stays visible before its lazy editor is selected.
    expect(html).toContain("About");
  });

  it("offers portrait controls without inserting an incomplete reference", () => {
    const html = renderEditor(canonicalMemberPageDocument());

    expect(html).toContain("Portrait");
    expect(html).toContain("Remove portrait from page");
    // The portrait's picture is not in this library, and the form says so
    // instead of quietly keeping a reference to it.
    expect(html).toContain("This picture is no longer in your library.");
  });

  it("offers every type of block there is", () => {
    // The add flow now opens in the inspector rather than sitting open at the
    // bottom of the canvas, so the menu is rendered on its own here.
    const html = renderToStaticMarkup(
      <AddBlockPanel
        canAddBlock
        canAddFeaturedProject
        blockCount={0}
        maxBlocks={MAX_BLOCKS}
        nextId={() => "id"}
        assets={[]}
        onAdd={() => undefined}
      />,
    );

    for (const name of [
      "Rich text",
      "Featured project",
      "Project list",
      "Additional links",
      "Image",
      "Gallery",
      "Callout or quote",
      "Embed",
      "Facts",
      "Divider",
      "Puff",
    ]) {
      expect(html).toContain(`aria-label="Add ${name}"`);
    }
    expect(html.match(/aria-label="Add [^"]+"/gu)).toHaveLength(11 + 1);
  });

  it("shows the ready-only asset library and its quota", () => {
    const html = renderEditor(minimalMemberPageDocument());

    expect(html).toContain("Your pictures");
    expect(html).toContain("0 of 20");
    expect(html).toContain("Upload an image");
    expect(html).toContain(">Refresh</button>");
    // Pictures say where they were taken unless somebody takes that out.
    expect(html).toContain("is removed before they leave this device");
  });
});
