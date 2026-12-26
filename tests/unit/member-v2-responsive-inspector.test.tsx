import { readFile } from "node:fs/promises";
import path from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { MemberPageEditor } from "@/components/member-page-editor/editor-shell";
import { DESKTOP_EDITOR_MEDIA_QUERY } from "@/components/member-page-editor/use-editor-layout";
import type { MemberEditorActions } from "@/components/member-page-editor/use-member-page-editor";
import { resolveEnabledThemeAccent } from "@/lib/members/v2/themes";

import { minimalMemberPageDocument } from "../fixtures/member-v2/documents";

/**
 * Who gets which editor.
 *
 * There is one editor for every device. The only question it asks is whether
 * there is room for the tools and the forms beside the page: from 80rem they
 * stand there, below it they come up from the bottom edge. It never asks what
 * somebody points with, because a finger can do everything a mouse can.
 */

const resolved = resolveEnabledThemeAccent("paper", "default");
if (!resolved) throw new Error("paper/default must be enabled for this test");

const ACTIONS: MemberEditorActions = {
  autosave: vi.fn(async () => ({
    status: "saved",
    message: "Saved.",
    fieldErrors: {},
    draftRev: 2,
    draftUpdatedAt: "2026-08-27T00:00:00.000Z",
  }) as const),
  publish: vi.fn(async () => ({
    status: "published",
    message: "Published.",
    fieldErrors: {},
    slug: "hamfriend",
    draftRev: 2,
    publishedAt: "2026-08-27T00:00:00.000Z",
  }) as const),
  unpublish: vi.fn(async () => ({
    status: "unpublished",
    message: "Unpublished.",
    fieldErrors: {},
    slug: "hamfriend",
    unpublishedAt: "2026-08-27T00:00:00.000Z",
  }) as const),
  reset: vi.fn(async () => ({
    status: "reset",
    message: "Draft reset.",
    fieldErrors: {},
    document: minimalMemberPageDocument(),
    draftRev: 2,
    draftUpdatedAt: "2026-08-27T00:00:00.000Z",
  }) as const),
};

const EDITOR_PROPS = {
  slug: "hamfriend",
  initialDocument: minimalMemberPageDocument(),
  initialDraftRev: 1,
  initialIsPublished: false,
  initialModerationHold: false,
  initialHasPublishedSnapshot: false,
  theme: resolved,
  assetMetadata: new Map(),
  actions: ACTIONS,
};

describe("responsive inspector breakpoint model", () => {
  it("asks about room only, never about the kind of pointer", () => {
    expect(DESKTOP_EDITOR_MEDIA_QUERY).toBe("(min-width: 80rem)");
  });

  it("measures the same edge in the style sheets as in the script", async () => {
    const editor = path.join(process.cwd(), "src/components/member-page-editor");
    const [shell, canvas] = await Promise.all([
      readFile(path.join(editor, "editor-shell.module.css"), "utf8"),
      readFile(path.join(editor, "editor-canvas.module.css"), "utf8"),
    ]);

    // Tailwind's `xl` is the same 80rem, so markup, script and style sheet
    // switch together. A rem apart, a window would show both or neither.
    expect(shell).toContain("@media (min-width: 80rem)");
    expect(canvas).toContain("@media (min-width: 80rem) and (hover: hover)");
    const css = await readFile(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    expect(css).not.toContain("--breakpoint-xl");
  });

  it("hides a block's controls only from those who can hover", async () => {
    const css = await readFile(
      path.join(
        process.cwd(),
        "src/components/member-page-editor/editor-canvas.module.css",
      ),
      "utf8",
    );

    // On a big tablet there is room for the workbench and nothing to hover
    // with, so a hidden strip would be a strip nobody can find.
    const hidden = css.slice(0, css.search(/\.toolbar \{\s*opacity: 0;/u));
    expect(hidden.lastIndexOf("@media")).toBe(
      hidden.lastIndexOf("@media (min-width: 80rem) and (hover: hover)"),
    );
  });

  it("keeps the drag handle off phones, where Move up and down do its work", async () => {
    const source = await readFile(
      path.join(
        process.cwd(),
        "src/components/member-page-editor/sortable-editor-canvas.tsx",
      ),
      "utf8",
    );
    expect(source.match(/touch-none[^`"]*max-sm:hidden/gu)).toHaveLength(2);
  });
});

describe("inspector field identity", () => {
  it("renders exactly one copy of every id", () => {
    const html = renderToStaticMarkup(<MemberPageEditor {...EDITOR_PROPS} />);

    // Duplicate inspector field ids would silently break label targets and
    // focus scheduling. The sheet branch and the pinned inspector must never
    // both render the same fields.
    expect(html.match(/id="frame-display-name"/gu)).toHaveLength(1);
    const ids = [...html.matchAll(/\sid="([^"]+)"/gu)].map(([, id]) => id);
    expect(ids.length).toBeGreaterThan(10);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });
});
