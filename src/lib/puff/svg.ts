import { drawPuff, placePuff, type PuffPen, type PuffPose, type PuffView } from "@/lib/puff/draw";
import { growCoat } from "@/lib/puff/model";

/** Units across the drawing. Whole numbers are fine enough at this size. */
const BOX = 1000;

/**
 * A pen that writes down what it draws. Coordinates are kept as steps from the
 * point before, in whole units, which is most of what keeps the files small.
 */
class SvgPen implements PuffPen {
  fillStyle: PuffPen["fillStyle"] = "#000";

  private path = "";
  private x = 0;
  private y = 0;
  private startX = 0;
  private startY = 0;
  private readonly fills: { color: string; path: string }[] = [];

  beginPath() {
    this.path = "";
    this.x = this.y = 0;
  }

  private step(letter: string, points: readonly number[]) {
    const rounded = points.map(Math.round);
    const steps = rounded.map((value, index) =>
      index % 2 === 0 ? value - this.x : value - this.y,
    );
    this.path +=
      letter +
      steps
        .map((value, index) => (index === 0 || value < 0 ? "" : " ") + value)
        .join("");
    this.x = rounded.at(-2)!;
    this.y = rounded.at(-1)!;
  }

  moveTo(x: number, y: number) {
    this.step("m", [x, y]);
    this.startX = this.x;
    this.startY = this.y;
  }

  lineTo(x: number, y: number) {
    this.step("l", [x, y]);
  }

  quadraticCurveTo(...points: [number, number, number, number]) {
    this.step("q", points);
  }

  bezierCurveTo(
    ...points: [number, number, number, number, number, number]
  ) {
    this.step("c", points);
  }

  closePath() {
    this.path += "z";
    this.x = this.startX;
    this.y = this.startY;
  }

  fill() {
    if (this.path) {
      this.fills.push({ color: String(this.fillStyle), path: this.path });
    }
  }

  toString() {
    return this.fills
      .map(({ color, path }) => `<path fill="${color}" d="${path}"/>`)
      .join("");
  }
}

/** One still picture of Puff, as the text of an SVG file. */
export function puffSvg(pose: PuffPose, view: PuffView, size: number): string {
  const pen = new SvgPen();
  drawPuff(pen, growCoat(size), pose, view, placePuff(BOX));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}">${pen}</svg>`;
}
