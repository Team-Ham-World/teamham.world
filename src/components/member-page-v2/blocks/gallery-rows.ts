/**
 * What a good row looks like. Its height is told by the shapes of its pictures
 * added up; see `galleryRows`.
 */
export interface GalleryRowGoal {
  /** The sum that looks best. */
  sum: number;
  /** From this sum on, a row of several pictures would be too low to see much. */
  limit: number;
  /** How many pictures it holds at most. */
  most: number;
}

/** Where a picture stands in its row. */
export interface GalleryPlace {
  /** Its part of the width that the pictures of the row share. */
  part: number;
  /** How many gaps the row has to leave room for. */
  gaps: number;
}

/**
 * Cuts a gallery into rows whose pictures all have the same height, without
 * cropping any of them.
 *
 * A shape is a picture's width over its height. The shapes in a row added up
 * decide how tall the row is once it fills the page: the larger the sum, the
 * lower the row. Every way to cut the list is compared as a whole, so the last
 * row never has to make do with whatever the rows before it left over.
 */
export function galleryRows(
  shapes: readonly number[],
  goal: GalleryRowGoal,
): GalleryPlace[] {
  // best[n] is the best way to place the first n pictures: how far it is from
  // ideal, and which picture its last row starts with.
  const best = [{ cost: 0, start: 0 }];
  for (let end = 1; end <= shapes.length; end += 1) {
    let found = { cost: Infinity, start: 0 };
    let sum = 0;
    for (let start = end - 1; start >= 0; start -= 1) {
      sum += shapes[start];
      const count = end - start;
      if (count > 1 && (count > goal.most || sum > goal.limit)) break;
      const cost = best[start].cost + misfit(sum / goal.sum);
      // Equally good: put more pictures in the later row, so that a large one
      // opens the wall instead of closing it.
      if (cost <= found.cost + 1e-9) found = { cost, start };
    }
    best.push(found);
  }

  const places: GalleryPlace[] = [];
  for (let end = shapes.length; end > 0; end = best[end].start) {
    const row = shapes.slice(best[end].start, end);
    const sum = row.reduce((total, shape) => total + shape, 0);
    places.unshift(
      ...row.map((shape) => ({ part: shape / sum, gaps: row.length - 1 })),
    );
  }
  return places;
}

/** A row that comes out too low shrinks its pictures, so that counts more. */
function misfit(ratio: number): number {
  const off = Math.log(ratio);
  return (ratio > 1 ? 4 : 1) * off * off;
}
