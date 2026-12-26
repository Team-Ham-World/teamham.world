import { describe, expect, it } from "vitest";

import {
  galleryRows,
  type GalleryRowGoal,
} from "@/components/member-page-v2/blocks/gallery-rows";

const WIDE: GalleryRowGoal = { sum: 3.3, limit: 4.8, most: 6 };
const PHONE: GalleryRowGoal = { sum: 2, limit: 2.9, most: 3 };

/** How many pictures each row holds, from top to bottom. */
function rowsOf(shapes: number[], goal: GalleryRowGoal): number[] {
  const places = galleryRows(shapes, goal);
  const rows: number[] = [];
  for (let index = 0; index < places.length; index += places[index].gaps + 1) {
    rows.push(places[index].gaps + 1);
  }
  return rows;
}

describe("galleryRows", () => {
  it("places every picture, and fills every row exactly", () => {
    const shapes = [1.5, 1, 0.75, 1.778, 0.5625, 1.5, 1, 2.35, 0.75];
    for (const goal of [WIDE, PHONE]) {
      const places = galleryRows(shapes, goal);
      expect(places).toHaveLength(shapes.length);

      let index = 0;
      for (const count of rowsOf(shapes, goal)) {
        const row = places.slice(index, index + count);
        expect(row.every((place) => place.gaps === count - 1)).toBe(true);
        expect(row.reduce((sum, place) => sum + place.part, 0)).toBeCloseTo(1, 10);
        // The same height throughout: width divided by shape does not change.
        const heights = row.map((place, at) => place.part / shapes[index + at]);
        for (const height of heights) expect(height).toBeCloseTo(heights[0], 10);
        index += count;
      }
      expect(index).toBe(shapes.length);
    }
  });

  it("keeps three pictures together, and opens with a large one on a phone", () => {
    expect(rowsOf([1.5, 1, 0.75], WIDE)).toEqual([3]);
    expect(rowsOf([1.5, 1, 0.75], PHONE)).toEqual([1, 2]);
    expect(rowsOf([1, 1, 1], PHONE)).toEqual([1, 2]);
  });

  it("does not leave one picture behind in the last row", () => {
    const landscape = (count: number) => Array<number>(count).fill(1.5);
    expect(rowsOf(landscape(4), WIDE)).toEqual([2, 2]);
    expect(rowsOf(landscape(5), WIDE)).toEqual([2, 3]);
    expect(rowsOf(landscape(7), WIDE)).toEqual([2, 2, 3]);
    expect(rowsOf([1, 1, 1, 1], WIDE)).toEqual([4]);
  });

  it("gives a panorama a row of its own where it would flatten the others", () => {
    expect(rowsOf([3.6, 1.5, 0.75], WIDE)).toEqual([1, 2]);
    expect(rowsOf([0.75, 2.4, 1], WIDE)).toEqual([3]);
    expect(rowsOf([0.75, 2.4, 1], PHONE)).toEqual([1, 1, 1]);
    // Alone it may be as wide as it likes.
    expect(rowsOf([6], PHONE)).toEqual([1]);
  });

  it("never squeezes many tall pictures into one row", () => {
    const screenshots = Array<number>(5).fill(0.46);
    expect(rowsOf(screenshots, PHONE)).toEqual([2, 3]);
    expect(rowsOf(Array<number>(12).fill(0.3), WIDE).every((n) => n <= 6)).toBe(true);
  });

  it("has nothing to do for an empty gallery", () => {
    expect(galleryRows([], WIDE)).toEqual([]);
  });
});
