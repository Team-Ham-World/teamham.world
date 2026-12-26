import {
  openEditor,
  ownerContext,
  test,
  expect,
} from "./support/fixture";
import { skipUnlessAppUp, skipWithoutDatabase } from "./support/skip";

/**
 * Scenario 4 (runbook): reorder with the keyboard and with a pointer, plus the
 * two shapes of the editor. Only existing, stable selectors are used: the drag
 * handle's aria-label, the canvas `[data-block-id]` order, and the regions of
 * the workbench.
 *
 * From 80rem the page stands between two rails; below that the same tools come
 * up as bottom sheets, down to the smallest phone. How a sheet behaves — field
 * identity, focus trap, Escape, scroll locking — is covered in
 * member-v2-responsive-inspector.e2e.ts.
 */

const NOTE_BLOCK_ID = "e2e-block-note";
const LINKS_BLOCK_ID = "e2e-block-links";

async function canvasBlockOrder(page: import("@playwright/test").Page): Promise<string[]> {
  return page.$$eval("[data-block-id]", (elements) =>
    elements.map((element) => element.getAttribute("data-block-id") ?? ""),
  );
}

test.describe("member page V2 editor: reorder and layout", () => {
  skipWithoutDatabase();

  test("keyboard reorder moves a block and autosaves the new order", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);

      expect(await canvasBlockOrder(page)).toEqual([
        NOTE_BLOCK_ID,
        LINKS_BLOCK_ID,
      ]);

      const handle = page.getByRole("button", {
        name: /Drag .*current position 1 of 2/,
      });
      await handle.focus();
      // dnd-kit keyboard flow, per the editor's own instructions: Space
      // lifts, arrows move, Space drops. Small gaps let dnd-kit measure and
      // register each step; zero-gap presses drop before the move registers.
      await page.keyboard.press("Space");
      await page.waitForTimeout(250);
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(250);
      await page.keyboard.press("Space");
      await page.waitForTimeout(400);

      await expect(page.locator("[data-autosave-state]")).toHaveAttribute(
        "data-autosave-state",
        "saved",
      );
      expect(await canvasBlockOrder(page)).toEqual([
        LINKS_BLOCK_ID,
        NOTE_BLOCK_ID,
      ]);
    } finally {
      await owner.close();
    }
  });

  test("pointer drag reorder moves a block back and autosaves", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);

      // Self-contained: read the current order, drag the first block's
      // handle onto the second block, and expect the two blocks swapped.
      const before = await canvasBlockOrder(page);
      // The drag handle lives in the block's toolbar strip, which is
      // transparent and inert until its region is hovered, focused, or
      // selected (editor-canvas.module.css). Hovering the region first is
      // the same gesture a person makes before grabbing the handle.
      const firstRegion = page.locator(
        `[data-canvas-region="block"][data-block-id="${before[0]}"]`,
      );
      await firstRegion.hover();
      const handle = page.getByRole("button", {
        name: /Drag .*current position 1 of 2/,
      });
      await handle.hover();
      await page.mouse.down();
      // Move past dnd-kit's pointer activation distance in several steps so
      // the sortable registration sees a real drag gesture.
      const target = page.locator(`[data-block-id="${before[1]}"]`);
      const box = await target.boundingBox();
      if (!box) throw new Error("Target block is not visible.");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
        steps: 12,
      });
      await page.waitForTimeout(250);
      await page.mouse.up();
      await page.waitForTimeout(400);

      await expect(page.locator("[data-autosave-state]")).toHaveAttribute(
        "data-autosave-state",
        "saved",
      );
      expect(await canvasBlockOrder(page)).toEqual([
        before[1],
        before[0],
      ]);
    } finally {
      await owner.close();
    }
  });

  test("the editor opens at every width, with sheets on small windows and rails on wide ones", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      const rail = page.locator("[data-editor-rail-region]");
      const toolBar = page.locator("[data-editor-tool-bar]");
      const sideways = () =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );

      for (const viewport of [
        { width: 320, height: 640 },
        { width: 844, height: 390 },
        { width: 900, height: 1180 },
        { width: 1152, height: 800 },
      ]) {
        await page.setViewportSize(viewport);
        if (viewport.width === 320) await openEditor(page);
        await expect(toolBar).toBeVisible();
        await expect(
          toolBar.getByRole("button", { name: "Outline" }),
        ).toBeVisible();
        await expect(rail).toHaveCount(0);
        await expect(page.locator("#member-page-publish")).toBeInViewport();
        expect(await sideways()).toBe(0);
      }

      // From 80rem the full three-column workbench takes over, in the same
      // tab and without losing the page being edited.
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(rail).toBeVisible();
      await expect(toolBar).toBeHidden();
      await expect(page.locator("#frame-display-name")).toHaveCount(1);
      expect(await canvasBlockOrder(page)).toHaveLength(2);
      expect(await sideways()).toBe(0);
    } finally {
      await owner.close();
    }
  });
});

test.describe("member page V2 editor: header slot and row round-trip", () => {
  skipWithoutDatabase();

  test("generic header slot yields to a paired row and returns when a child takes itself out", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);

      const surface = page
        .locator("[data-editor-sheet]")
        .locator("[data-member-theme-surface][data-member-layout]");
      await expect(surface).toHaveAttribute("data-member-layout", "showcase");
      await expect(surface.locator('[data-profile-showcase="true"]')).toHaveCount(1);
      await expect(
        surface.locator(
          `ol[data-editor-block-list] > li:first-child [data-block-id="${NOTE_BLOCK_ID}"]`,
        ),
      ).toBeVisible();
      await expect(
        surface.getByText("First seeded block for ordering checks."),
      ).toHaveCount(1);

      await page.locator(`#member-page-block-${NOTE_BLOCK_ID}-select`).focus();
      await page.keyboard.press("Enter");
      const pairWithNext = page.getByRole("button", { name: "Pair with next" });
      await expect(pairWithNext).toBeVisible();
      await pairWithNext.click();

      const rowRegion = page.locator('[data-canvas-region="row"]');
      await expect(rowRegion).toBeVisible();
      await expect(rowRegion.locator('[data-canvas-region="block"]')).toHaveCount(2);
      await expect(rowRegion.locator(`[data-block-id="${NOTE_BLOCK_ID}"]`)).toBeVisible();
      await expect(rowRegion.locator(`[data-block-id="${LINKS_BLOCK_ID}"]`)).toBeVisible();
      await expect(surface).toHaveAttribute("data-member-layout", "blocks");
      await expect(surface.locator('[data-profile-showcase="true"]')).toHaveCount(0);
      await expect(page.locator("[data-autosave-state]")).toHaveAttribute(
        "data-autosave-state",
        "saved",
      );

      const inspector = page.locator('[data-editor-inspector="true"]');
      await expect(
        page.getByRole("button", { name: "Pair with next" }),
      ).toHaveCount(0);
      await expect(inspector.getByRole("button", { name: "Split row" })).toBeVisible();
      await expect(
        inspector.getByRole("button", { name: "Take out", exact: true }),
      ).toHaveCount(0);

      const takeOutOfRow = page.getByRole("button", {
        name: "Take Callout or quote out of row",
        exact: true,
      });
      await expect(takeOutOfRow).toBeAttached();
      await takeOutOfRow.focus();
      await page.keyboard.press("Enter");

      await expect(page.locator('[data-canvas-region="row"]')).toHaveCount(0);
      await expect.poll(async () => canvasBlockOrder(page)).toEqual([
        NOTE_BLOCK_ID,
        LINKS_BLOCK_ID,
      ]);
      await expect(
        page.locator(`[data-canvas-region="block"][data-block-id="${NOTE_BLOCK_ID}"][data-selected="true"]`),
      ).toBeVisible();
      await expect(
        page.locator(`#member-page-block-${NOTE_BLOCK_ID}-select`),
      ).toBeFocused();
      await expect(surface).toHaveAttribute("data-member-layout", "showcase");
      await expect(surface.locator('[data-profile-showcase="true"]')).toHaveCount(1);
      await expect(page.locator("[data-autosave-state]")).toHaveAttribute(
        "data-autosave-state",
        "saved",
      );
    } finally {
      await owner.close();
    }
  });
});
test.describe("member page V2 editor: rich-text alignment", () => {
  skipWithoutDatabase();

  test("alignment applied from the keyboard survives autosave and reload", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);

      // The fixture seeds no rich-text block, so add one through the real
      // add flow and type into its editor.
      await page.getByRole("button", { name: "Add a block" }).click();
      await page.getByRole("button", { name: "Add Rich text" }).click();
      const draftEditor = page.getByRole("textbox", {
        name: "New rich text block",
      });
      await expect(draftEditor).toBeVisible();
      await draftEditor.click();
      await page.keyboard.type("Paragraph to align.");
      await page.getByRole("button", { name: "Add block", exact: true }).click();
      await expect(
        page.getByRole("button", { name: "Add block", exact: true }),
      ).toHaveCount(0);

      const toolbar = page.getByRole("toolbar", {
        name: "Rich text formatting",
      });
      const alignLeft = toolbar.getByRole("button", {
        name: "Align left",
        exact: true,
      });
      const alignCenter = toolbar.getByRole("button", {
        name: "Align center",
        exact: true,
      });
      const alignRight = toolbar.getByRole("button", {
        name: "Align right",
        exact: true,
      });
      await expect(alignLeft).toBeVisible();
      await expect(alignCenter).toBeVisible();
      await expect(alignRight).toBeVisible();
      await expect(toolbar.getByRole("button", { name: /justify/i })).toHaveCount(
        0,
      );

      await alignCenter.focus();
      await page.keyboard.press("Enter");
      await expect(alignCenter).toHaveAttribute("aria-pressed", "true");
      await expect(alignLeft).toHaveAttribute("aria-pressed", "false");
      await expect(
        page
          .locator("[data-editor-sheet] [data-text] p.text-center")
          .last(),
      ).toContainText("Paragraph to align.");

      // The sheet is drawn from the same change that marks the page unsaved, so
      // now that it shows the edit, "saved" can only mean this edit. The unsaved
      // moment itself is too short to wait for on a slow machine.
      const autosave = page.locator("[data-autosave-state]");
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");

      await page.reload();
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");
      await expect(
        page
          .locator("[data-editor-sheet] [data-text] p.text-center")
          .last(),
      ).toContainText("Paragraph to align.");

      // Nothing is selected after a reload; select the block from the outline
      // rail and confirm Center is pressed from the loaded document.
      await page
        .getByRole("button", { name: /Rich text/ })
        .filter({ hasText: "Paragraph to align." })
        .click();
      await expect(alignCenter).toHaveAttribute("aria-pressed", "true");

      await alignRight.focus();
      await page.keyboard.press("Enter");
      await expect(alignRight).toHaveAttribute("aria-pressed", "true");
      await expect(alignCenter).toHaveAttribute("aria-pressed", "false");

      await alignLeft.focus();
      await page.keyboard.press("Enter");
      await expect(alignLeft).toHaveAttribute("aria-pressed", "true");
      await expect(alignRight).toHaveAttribute("aria-pressed", "false");
      const text = page.locator("[data-editor-sheet] [data-text]").last();
      const aligned = page.locator(
        "[data-editor-sheet] [data-text] :is(p.text-center, p.text-right)",
      );
      await expect(aligned).toHaveCount(0);
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");

      await page.reload();
      await expect(text).toContainText("Paragraph to align.");
      await expect(aligned).toHaveCount(0);
    } finally {
      await owner.close();
    }
  });
});
