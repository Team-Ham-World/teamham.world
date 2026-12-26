import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { WrittenMark, WrittenMarkCopy } from "@/components/ham-writing";

/*
 * What a browser makes of the writing is looked at in `home-cover.e2e.ts`. Here
 * it is only about the hand: one stroke after the other, and done in time.
 */

const html = renderToStaticMarkup(WrittenMark({}));
const strokes = [...html.matchAll(/--at:(\d+)ms;--takes:(\d+)ms/g)].map(
  ([, at, takes]) => ({ from: Number(at), to: Number(at) + Number(takes) }),
);

describe("The wordmark, written", () => {
  it("takes three strokes for the H, three for the A and five for the M", () => {
    expect(strokes).toHaveLength(11);
    /* The live Puff watches the first of the pens that run along each. */
    expect(html.match(/data-pen-stroke/g)).toHaveLength(11);
  });

  it("only ever has one pen on the paper", () => {
    for (const [index, { from }] of strokes.entries()) {
      if (index > 0) expect(from).toBeGreaterThanOrEqual(strokes[index - 1]!.to);
    }
  });

  it("lifts the pen between the letters, and not within the M", () => {
    const lifts = strokes.slice(1).map(({ from }, index) => from - strokes[index]!.to);
    expect(lifts.slice(6)).toEqual([0, 0, 0, 0]);
    for (const lift of lifts.slice(0, 6)) expect(lift).toBeGreaterThan(50);
  });

  it("is done before anyone has to wait for it", () => {
    expect(strokes.at(-1)!.to).toBeLessThan(3000);
  });

  it("is the same writing on both grounds", () => {
    const copy = renderToStaticMarkup(WrittenMarkCopy({}));
    const [, ...uses] = /href="#([^"]+)" mask="url\(#([^)]+)\)"/.exec(copy)!;
    for (const id of uses) expect(html).toContain(`id="${id}"`);
  });
});
