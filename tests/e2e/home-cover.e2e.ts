import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import { skipUnlessAppUp } from "./support/skip";

const PUFF = "#home-puff-anchor";
const MARK = "[data-puff-launcher]";
const IN_PIECES = '[data-puff-mode="burst"]';

/** Opens the front page and says where to poke Puff. */
async function openCover(page: Page) {
  await page.goto("/");
  await expect(page.locator(`${PUFF}[data-puff-live]`)).toBeVisible();
  const puff = (await page.locator(PUFF).boundingBox())!;
  return { x: puff.x + puff.width / 2, y: puff.y + puff.height * 0.6 };
}

/** The brightness of every point in a picture of one element. */
async function pictureOf(page: Page, selector: string) {
  const png = await page.locator(selector).screenshot();
  return sharp(png).greyscale().raw().toBuffer();
}

/** The most that any one point differs between two pictures, out of 255. */
function difference(one: Buffer, other: Buffer) {
  expect(one.length).toBe(other.length);
  return one.reduce((most, value, at) => Math.max(most, Math.abs(value - other[at]!)), 0);
}

/** One of each window shape the cover has to work in. */
const WINDOWS = [
  { name: "a small phone", width: 320, height: 568 },
  { name: "a phone", width: 390, height: 664 },
  { name: "a phone on its side", width: 844, height: 390 },
  { name: "a tablet", width: 768, height: 1024 },
  { name: "a laptop", width: 1280, height: 720 },
  { name: "a wide screen", width: 2560, height: 1200 },
] as const;

test.describe("The front cover", () => {
  test.beforeEach(async () => {
    await skipUnlessAppUp();
  });

  test("shows the mark, the sentence and Puff in every window", async ({
    page,
  }) => {
    for (const { name, width, height } of WINDOWS) {
      await test.step(name, async () => {
        await page.setViewportSize({ width, height });
        await page.goto("/");
        await expect(page.locator(`${PUFF}[data-puff-live]`)).toBeVisible();
        await expect(
          page.getByRole("heading", { level: 1 }),
        ).toHaveAccessibleName(
          "HAM is a group of friends who make things on the internet.",
        );

        const puff = (await page.locator(PUFF).boundingBox())!;
        expect(puff.width).toBeCloseTo(puff.height, 0);
        expect(puff.width).toBeGreaterThan(200);
        expect(puff.x).toBeGreaterThanOrEqual(0);
        expect(puff.x + puff.width).toBeLessThanOrEqual(width + 1);
        // Her eyes sit a little below the middle of her picture.
        expect(puff.y + puff.height * 0.66).toBeLessThan(height);

        for (const label of ["See the shelf", "Meet everyone"]) {
          const button = (await page
            .getByRole("link", { name: label })
            .first()
            .boundingBox())!;
          expect(button.y + button.height).toBeLessThanOrEqual(height);
          expect(button.x + button.width).toBeLessThanOrEqual(width);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
      });
    }
  });

  test("writes the mark, all of it, and nothing before the pen is there", async ({
    page,
  }) => {
    /* Upright, where nothing of Puff is behind the letters. */
    await page.setViewportSize({ width: 768, height: 1024 });
    await openCover(page);
    const holdAt = (time: number) =>
      page.evaluate((now) => {
        const pens = document
          .getAnimations()
          .filter(({ effect }) => (effect as KeyframeEffect).target?.closest("mask"));
        for (const pen of pens) {
          pen.pause();
          pen.currentTime = now;
        }
        return pens.length;
      }, time);
    const cut = (mask: "none" | "") =>
      page.evaluate((to) => {
        for (const use of document.querySelectorAll<SVGUseElement>("use[mask]")) {
          use.style.mask = to;
        }
      }, mask);

    expect(await holdAt(10_000)).toBeGreaterThan(0);
    const written = await pictureOf(page, MARK);
    await cut("none");
    const drawn = await pictureOf(page, MARK);
    expect(difference(written, drawn)).toBeLessThan(16);

    await cut("");
    await holdAt(0);
    const blank = await pictureOf(page, MARK);
    expect(blank.reduce((least, value) => Math.min(least, value))).toBeGreaterThan(200);
    await holdAt(1300);
    const begun = await pictureOf(page, MARK);
    expect(difference(begun, blank)).toBeGreaterThan(150);
    expect(difference(begun, drawn)).toBeGreaterThan(150);
  });

  test("bursts at ten quick pokes and pulls herself together, every time", async ({
    page,
  }) => {
    const poke = await openCover(page);
    const pieces = page.locator(IN_PIECES);
    for (let time = 0; time < 2; time += 1) {
      for (let count = 0; count < 9; count += 1) {
        await page.mouse.click(poke.x, poke.y);
      }
      await expect(pieces).toHaveCount(0);
      await page.mouse.click(poke.x, poke.y);
      await expect(pieces).toHaveCount(1);
      await expect(page.locator("[data-puff-bang]")).toHaveCount(1);
      /* What is left of her takes no pokes. */
      await page.mouse.click(poke.x, poke.y);
      await expect(pieces).toHaveCount(0, { timeout: 40_000 });
      await expect(page.locator("[data-puff-bang]")).toHaveCount(0);
    }
    /* Quick clicks select text where nobody takes care of it. */
    expect(await page.evaluate(() => String(getSelection()))).toBe("");
  });

  test("forgives nine pokes", async ({ page }) => {
    const poke = await openCover(page);
    for (let count = 0; count < 9; count += 1) {
      await page.mouse.click(poke.x, poke.y);
    }
    await page.waitForTimeout(6000);
    await page.mouse.click(poke.x, poke.y);
    await expect(page.locator(IN_PIECES)).toHaveCount(0);
  });

  test("stays in shape when the window changes around the pieces", async ({
    page,
  }) => {
    const poke = await openCover(page);
    for (let count = 0; count < 10; count += 1) {
      await page.mouse.click(poke.x, poke.y);
    }
    await expect(page.locator("[data-puff-bang]")).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(IN_PIECES)).toHaveCount(0, { timeout: 40_000 });
    const [hers, room] = await page.evaluate((anchor) => {
      const canvas = [...document.querySelectorAll("canvas")].find(({ hidden }) => !hidden)!;
      return [canvas, document.querySelector(anchor)!].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x: x + width / 2, y: y + height / 2, width };
      });
    }, PUFF);
    expect(hers!.x).toBeCloseTo(room!.x, 0);
    expect(hers!.y).toBeCloseTo(room!.y, 0);
    expect(hers!.width).toBeGreaterThan(room!.width);
  });

  test.describe("on a phone", () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

    test("takes a tap for a poke, and a swipe for a swipe", async ({ page }) => {
      const poke = await openCover(page);
      for (let count = 0; count < 9; count += 1) {
        await page.touchscreen.tap(poke.x, poke.y);
      }

      const browser = await page.context().newCDPSession(page);
      const finger = (type: "touchStart" | "touchMove" | "touchEnd", y = 0) =>
        browser.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: poke.x, y }],
        });
      await finger("touchStart", poke.y);
      for (let up = 20; up <= 200; up += 20) await finger("touchMove", poke.y - up);
      await finger("touchEnd");
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(50);
      await expect(page.locator(IN_PIECES)).toHaveCount(0);

      await page.evaluate(() => window.scrollTo(0, 0));
      for (let count = 0; count < 10; count += 1) {
        await page.touchscreen.tap(poke.x, poke.y);
      }
      await expect(page.locator(IN_PIECES)).toHaveCount(1);
    });
  });

  test("keeps still when asked to", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const poke = await openCover(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

    const picture = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("canvas")]
          .find((canvas) => !canvas.hidden)!
          .toDataURL(),
      );
    const first = await picture();
    await page.mouse.move(200, 200);
    await page.waitForTimeout(400);
    expect(await picture()).toBe(first);

    /* One picture of the bang, and then her again. */
    for (let count = 0; count < 10; count += 1) {
      await page.mouse.click(poke.x, poke.y);
    }
    await expect(page.locator(IN_PIECES)).toHaveCount(1);
    const still = await picture();
    expect(still).not.toBe(first);
    await page.mouse.move(200, 200, { steps: 4 });
    await page.waitForTimeout(400);
    expect(await picture()).toBe(still);
    await expect(page.locator("[data-puff-bang]")).toHaveCount(0);
    await expect(page.locator(IN_PIECES)).toHaveCount(0);
    expect(await picture()).toBe(first);
  });

  test("serves Puff as a picture to pages that only want one", async ({
    request,
  }) => {
    const known = await request.get("/puff/hello.svg");
    expect(known.status()).toBe(200);
    expect(known.headers()["content-type"]).toContain("image/svg+xml");
    expect((await request.get("/puff/dancing.svg")).status()).toBe(404);
  });

  test("fetches ahead only the pictures a page opens with", async ({
    request,
  }) => {
    const ahead = async (path: string) => {
      const html = await (await request.get(path)).text();
      return [...html.matchAll(/<link[^>]*>/gu)]
        .map(([link]) => link)
        .filter((link) => link.includes('rel="preload"'))
        .flatMap((link) => link.match(/\/puff\/[a-z]+\.svg/gu) ?? []);
    };
    expect(await ahead("/")).toEqual(["/puff/hello.svg"]);
    // The screen for a missing page travels with every other one, unseen.
    expect(await ahead("/members")).toEqual([]);
  });
});
