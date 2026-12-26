import {
  anonymousContext,
  openEditor,
  ownerContext,
  publicPath,
  test,
  expect,
} from "./support/fixture";
import { skipUnlessAppUp, skipWithoutDatabase } from "./support/skip";

/**
 * Scenario 5: the Design mode, from the first try to the published page.
 *
 * Every choice is a plain radio button with a picture on it, so these flows
 * use roles and names only. What a look consists of is checked in the unit
 * tests; here it is that a choice reaches the page, the stored draft and a
 * visitor, and that it can be taken back.
 */
test.describe("member page V2 editor: design", () => {
  skipWithoutDatabase();

  test("a look is tried, taken back, published and seen by a visitor", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);
      await page.locator("#member-page-mode-design").click();

      const surface = page.locator("[data-editor-sheet]");
      const autosave = page.locator("[data-autosave-state]");
      const undo = page.getByRole("button", {
        name: "Undo the last design change",
      });
      const choose = (group: string, option: string | RegExp) =>
        page
          .getByRole("group", { name: group, exact: true })
          .getByRole("radio", { name: option })
          .check();
      const openTab = (name: string) =>
        page.getByRole("tab", { name, exact: true }).click();

      // Paper brings its own pattern; a pattern of one's own stays on top.
      await expect(undo).toBeDisabled();
      await choose("Paper", "Blueprint");
      await expect(surface).toHaveAttribute("data-theme-id", "blueprint");
      await expect(surface).toHaveAttribute("data-pattern", "grid");
      await choose("Pattern", "Confetti");
      await expect(surface).toHaveAttribute("data-pattern", "confetti");

      await openTab("Layout");
      await choose("Header", /^Poster/);
      await openTab("Name");
      await choose("Lettering", /^Cut out/);
      await openTab("Cards");
      await choose("Every card on the page", "Stitched");

      const name = surface.getByRole("heading", { level: 1 });
      await expect(name).toHaveAttribute("data-name", "cutout");
      // Cut into scraps for the eye, one name for everybody else.
      await expect(name).toHaveAccessibleName("E2E Playwright Member");
      await expect(surface.locator('[data-header="poster"]').first()).toBeVisible();

      // Shuffling is a single step to take back, whatever it changed.
      await page.getByRole("button", { name: "Shuffle the look" }).click();
      await undo.click();
      await expect(surface).toHaveAttribute("data-theme-id", "blueprint");
      await expect(name).toHaveAttribute("data-name", "cutout");
      await expect(surface.locator('[data-cards="stitched"]')).toHaveCount(1);
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");

      // The look is part of the draft, not of this tab.
      await page.reload();
      await expect(autosave).toHaveAttribute("data-autosave-state", "saved");
      await expect(surface).toHaveAttribute("data-theme-id", "blueprint");

      await page.locator("#member-page-publish").click();
      await expect(
        page.getByText("Published. Your page is live."),
      ).toBeVisible();

      const anonymous = await anonymousContext(browser);
      const visitor = await anonymous.newPage();
      await visitor.goto(publicPath());
      const published = visitor.locator('[data-theme-scope="page"]');
      await expect(published).toHaveAttribute("data-theme-id", "blueprint");
      await expect(published).toHaveAttribute("data-pattern", "confetti");
      await expect(
        visitor.getByRole("heading", { level: 1, name: "E2E Playwright Member" }),
      ).toHaveAttribute("data-name", "cutout");
      await expect(visitor.locator('[data-cards="stitched"]')).toHaveCount(1);
      await anonymous.close();
    } finally {
      await owner.close();
    }
  });

  test("the keyboard moves through the tabs and the choices", async ({
    browser,
    member,
  }) => {
    skipUnlessAppUp();

    const owner = await ownerContext(browser, member.sessionToken);
    try {
      const page = await owner.newPage();
      await openEditor(page);
      await page.locator("#member-page-mode-design").focus();
      await page.keyboard.press("Enter");

      const tab = (name: string) => page.getByRole("tab", { name, exact: true });
      await tab("Paper").focus();
      await page.keyboard.press("ArrowRight");
      await expect(tab("Layout")).toBeFocused();
      await expect(tab("Layout")).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("End");
      await expect(tab("Stickers")).toBeFocused();
      await page.keyboard.press("Home");
      await expect(tab("Paper")).toBeFocused();

      // One stop per group of choices, then the arrows, like any radio group.
      await page.keyboard.press("Tab");
      const paper = page.getByRole("group", { name: "Paper", exact: true });
      await expect(paper.getByRole("radio", { checked: true })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(paper.getByRole("radio", { name: "Newsprint" })).toBeChecked();
      await expect(page.locator("[data-editor-sheet]")).toHaveAttribute(
        "data-theme-id",
        "newsprint",
      );
    } finally {
      await owner.close();
    }
  });
});
