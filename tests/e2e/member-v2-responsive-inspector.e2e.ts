import { expect, type Page } from "@playwright/test";

import { SESSION_COOKIE_NAME } from "../../src/lib/auth/http";

import { openEditor, ownerContext, test } from "./support/fixture";
import { resolveBaseUrl } from "./support/environment";
import { skipUnlessAppUp, skipWithoutDatabase } from "./support/skip";

/**
 * The editor below 80rem, exercised live.
 *
 * There the side rail and the inspector are bottom sheets. These tests hold
 * them to the same standards as the desktop workbench: one copy of every field
 * id, a modal dialog that traps focus, Escape to dismiss, and body scroll
 * locking that releases. A phone gets the whole editor, not a smaller one.
 */

/** A small laptop window, just below the three-column workbench. */
const COMPACT_VIEWPORT = { width: 1152, height: 800 };
const PHONE_VIEWPORT = { width: 390, height: 844 };

function bodyOverflow(page: Page): Promise<string> {
  return page.evaluate(() => document.body.style.overflow);
}

test.describe("member page V2 editor: responsive inspector", () => {
  skipWithoutDatabase();

  test("a small window edits through bottom sheets with one copy of every field", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await page.setViewportSize(COMPACT_VIEWPORT);
      await openEditor(page);

      // No side columns here; the tools live in sheets.
      await expect(page.locator("[data-editor-rail-region]")).toHaveCount(0);
      await expect(page.locator("[data-editor-inspector]")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Outline" })).toBeVisible();

      // The rail sheet is a modal dialog and locks body scroll while open.
      await page.getByRole("button", { name: "Outline" }).click();
      const sheet = page.locator("[data-mobile-inspector-sheet]");
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveAttribute("role", "dialog");
      await expect(sheet).toHaveAttribute("aria-modal", "true");
      expect(await bodyOverflow(page)).toBe("hidden");

      // Escape dismisses the sheet and releases the scroll lock.
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
      expect(await bodyOverflow(page)).toBe("");

      // Selecting the profile header opens the inspector sheet with the
      // real fields — exactly one copy of each id, never doubled.
      await page.locator("#member-page-frame-select").click();
      await expect(sheet).toBeVisible();
      await expect(page.locator("#frame-display-name")).toHaveCount(1);
      await expect(page.locator("#frame-display-name")).toBeVisible();

      // Focus starts on the sheet's close control and stays trapped:
      // Shift+Tab from the first control wraps to the last, Tab forward
      // again, and neither lands outside the dialog.
      await expect(
        page.getByRole("button", { name: "Close Profile header" }),
      ).toBeFocused();
      const focusInsideSheet = () =>
        page.evaluate(
          () =>
            document.activeElement?.closest("[data-mobile-inspector-sheet]") !==
            null,
        );
      await page.keyboard.press("Shift+Tab");
      expect(await focusInsideSheet()).toBe(true);
      await page.keyboard.press("Tab");
      expect(await focusInsideSheet()).toBe(true);

      // Escape returns focus to the invoker on the canvas.
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
      expect(await page.evaluate(() => document.activeElement?.id)).toBe(
        "member-page-frame-select",
      );
      expect(await bodyOverflow(page)).toBe("");
    } finally {
      await owner.close();
    }
  });

  test("the full workbench keeps side regions and never mounts sheets", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      // The configured project viewport (1440×900) is desktop.
      const page = await owner.newPage();
      await openEditor(page);

      await expect(page.locator("[data-editor-rail-region]")).toBeVisible();
      await expect(page.locator("[data-editor-inspector]")).toBeVisible();
      await expect(page.locator("#frame-display-name")).toHaveCount(1);
      await expect(
        page.getByRole("button", { name: "Outline" }),
      ).toHaveCount(0);
      await expect(page.locator("[data-mobile-inspector-sheet]")).toHaveCount(0);
    } finally {
      await owner.close();
    }
  });

  test("a phone writes, designs and undoes by touch alone", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    // `hasTouch` flips Chromium's (pointer: coarse) and (hover: none) media,
    // so nothing here can lean on hovering or on a mouse.
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: PHONE_VIEWPORT,
    });
    await context.addCookies([
      {
        name: SESSION_COOKIE_NAME,
        value: member.sessionToken,
        url: resolveBaseUrl(),
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      },
    ]);
    try {
      const page = await context.newPage();
      await openEditor(page);
      const autosave = page.locator("[data-autosave-state]");
      const sheet = page.locator("[data-mobile-inspector-sheet]");
      const surface = page.locator("[data-editor-sheet]");

      // Writing: the controls of a block are there without hovering it.
      await page.locator("#member-page-block-e2e-block-note-select").tap();
      await expect(sheet).toBeVisible();
      await sheet
        .getByRole("textbox", { name: "Note", exact: true })
        .fill("Written with a thumb.");
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");
      await sheet.getByRole("button", { name: /^Close / }).tap();
      await expect(sheet).toHaveCount(0);
      await expect(surface).toContainText("Written with a thumb.");

      // Adding: the new block opens for editing straight away.
      await page.getByRole("button", { name: "Add", exact: true }).tap();
      await sheet.getByRole("button", { name: "Add Divider" }).tap();
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");
      await expect(surface.locator('[role="separator"]')).toHaveCount(1);
      await sheet.getByRole("button", { name: /^Close / }).tap();

      // Designing: the page stays in sight above the choices.
      await page.locator("#member-page-mode-design").tap();
      await page
        .getByRole("group", { name: "Paper", exact: true })
        .getByRole("radio", { name: "Midnight" })
        .tap();
      await expect(surface).toHaveAttribute("data-theme-id", "midnight");
      await expect(surface.getByRole("heading", { level: 1 })).toBeInViewport();
      await page
        .getByRole("button", { name: "Undo the last design change" })
        .tap();
      await expect(surface).toHaveAttribute("data-theme-id", "paper");

      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBe(0);
    } finally {
      await context.close();
    }
  });
});
