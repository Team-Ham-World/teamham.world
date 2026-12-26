import {
  drawPuff,
  placePuff,
  type PuffPose,
  type PuffView,
} from "@/lib/puff/draw";
import { growCoat } from "@/lib/puff/model";

/** Where the middle of her body lies in the square picture, from the top. */
export const SPRITE_MIDDLE = placePuff(1).y;

/** Body radii from edge to edge of the picture. */
export const SPRITE_RADII = 1 / placePuff(1).radius;

/**
 * One picture of Puff on a canvas of her own, for a game to stamp down every
 * frame. `size` is how big the game draws it; the canvas holds twice that, so
 * she stays sharp on a dense screen.
 */
export function puffSprite(
  size: number,
  pose: PuffPose,
  view: PuffView,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.ceil(size * 2);
  const context = canvas.getContext("2d");
  if (context) {
    drawPuff(context, growCoat(size), pose, view, placePuff(canvas.width));
  }
  return canvas;
}
