import {
  drawEye,
  ellipse,
  flick,
  lockOutline,
  type PuffPen,
  type PuffPlacement,
} from "@/lib/puff/draw";
import { EYE, PUFF_COLORS } from "@/lib/puff/model";

/**
 * What comes off Puff when she bursts, drawn the way she is: ink first, then
 * the fur on top of it.
 *
 * Each function takes a whole heap and lays down one colour at a time, so what
 * touches runs together. It is also what makes a cover full of fluff cheap
 * enough to move. Lengths are body radii from the middle of her body, `y`
 * upwards; `burst.ts` decides where everything is.
 */

/** Where she stands on the paper, and how heavy the pen is. */
export interface Spot extends PuffPlacement {
  readonly line: number;
}

/** Loose hairs that came away together: how far each leans, and its length. */
export const WISPS: readonly (readonly (readonly [lean: number, long: number])[])[] = [
  [[0, 1]],
  [[0, 1]],
  [[-0.14, 0.8], [0.1, 1]],
  [[-0.24, 0.68], [0.2, 0.84], [-0.03, 1]],
];

/** A ball of fur, or a wisp of a few loose hairs. */
export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The way a wisp points. The hair of a ball streams away from `tail`. */
  turn: number;
  tail: number;
  /** The hairs of a wisp, or null for a ball. */
  readonly hairs: (typeof WISPS)[number] | null;
  /** The length of a wisp, or the reach of a ball from its middle. */
  size: number;
  readonly bend: number;
  /** Which of her greys a wisp has. */
  readonly tone: number;
}

/** An eye on its own, with a ring of fur to roll on. */
export interface LooseEye {
  readonly side: -1 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  tail: number;
  /** 0 with the iris in the middle, up to 1 towards where it looks. */
  lookX: number;
  lookY: number;
  open: number;
  /** How much of its ring of fur it has. */
  fur: number;
}

/** A small cloud, made of a few round shapes that run into each other. */
export interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** As shares of its size. */
  readonly rounds: readonly { x: number; y: number; size: number }[];
}

/** How big a loose eye is, from its middle to the ground. */
export const EYEBALL = 0.27;

/** Bits laid down together. More would be quicker, but hide one another less. */
const HANDFUL = 12;

const speedOf = ({ vx, vy }: { vx: number; vy: number }) => Math.hypot(vx, vy);

export function drawFluff(pen: PuffPen, spot: Spot, bits: readonly Bit[]) {
  for (let from = 0; from < bits.length; from += HANDFUL) {
    const some = bits.slice(from, from + HANDFUL);
    const wisps = some.filter((bit) => bit.hairs);
    pen.beginPath();
    for (const wisp of wisps) wispShape(pen, spot, wisp, spot.line * 1.6);
    pen.fillStyle = PUFF_COLORS.ink;
    pen.fill();
    PUFF_COLORS.coat.forEach((color, tone) => {
      const same = wisps.filter((wisp) => wisp.tone === tone);
      if (same.length === 0) return;
      pen.beginPath();
      for (const wisp of same) wispShape(pen, spot, wisp, 0);
      pen.fillStyle = color;
      pen.fill();
    });
    drawBalls(
      pen,
      spot,
      some
        .filter((bit) => !bit.hairs)
        .map((bit) => ({ ...bit, sweep: 0.3 + speedOf(bit) * 0.13 })),
    );
  }
}

/** Pointed at both ends. With a `weight` it is the ink, without one the fur. */
function wispShape(pen: PuffPen, { x, y, radius }: Spot, wisp: Bit, weight: number) {
  /* At full speed it is drawn out along the way it goes. */
  const fast = Math.min(0.9, speedOf(wisp) * 0.035);
  const { size, turn } = wisp;
  const fromX = wisp.x - Math.cos(turn) * size * 0.45;
  const fromY = wisp.y - Math.sin(turn) * size * 0.45;
  for (const [lean, share] of wisp.hairs ?? []) {
    const angle = turn + lean;
    const long = size * share * (1 + fast) * radius + weight * 3;
    const x0 = x + fromX * radius - Math.cos(angle) * weight * 1.5;
    const y0 = y - fromY * radius + Math.sin(angle) * weight * 1.5;
    flick(
      pen,
      x0,
      y0,
      x0 + Math.cos(angle) * long,
      y0 - Math.sin(angle) * long,
      wisp.bend * (1 - fast * 0.6),
      size * 0.11 * radius + weight * 2,
    );
  }
}

interface Ball {
  x: number;
  y: number;
  size: number;
  turn: number;
  tail: number;
  /** 0 with its hair sticking out all round, 1 with all of it blown back. */
  sweep: number;
}

/** Rings of hair around a patch of fur, combed over to one side. */
function drawBalls(pen: PuffPen, spot: Spot, balls: readonly Ball[]) {
  if (balls.length === 0) return;
  const { ink, coat: tones } = PUFF_COLORS;
  const { line, radius } = spot;
  for (const inner of [false, true]) {
    /* The small ones do with one ring. */
    const these = inner ? balls.filter(({ size }) => size > 0.1) : balls;
    for (const weight of [line * 1.8, 0]) {
      pen.beginPath();
      for (const ball of these) ringShape(pen, spot, ball, inner, weight);
      pen.fillStyle = weight ? ink : tones[inner ? 0 : 1];
      pen.fill();
    }
  }
  pen.beginPath();
  for (const { x, y, size } of balls) {
    const patch = size * 0.52 * radius;
    ellipse(pen, spot.x + x * radius, spot.y - y * radius, patch, patch);
  }
  pen.fillStyle = tones[0];
  pen.fill();
}

function ringShape(
  pen: PuffPen,
  { x, y, radius, line }: Spot,
  { size, turn, tail, ...ball }: Ball,
  inner: boolean,
  weight: number,
) {
  const sweep = Math.min(1, ball.sweep);
  const many = Math.round(9 + size * 42);
  const from = size * 0.4 * radius;
  const half = size * (0.14 - size * 0.12) * radius;
  for (let hair = 0; hair < many; hair++) {
    const uneven = Math.sin(hair * 2.4 + size * 90 + (inner ? 2 : 0));
    const angle = turn + ((hair + (inner ? 0.5 : 0) + uneven * 0.25) / many) * Math.PI * 2;
    const off = angle - tail;
    const combed =
      tail +
      Math.atan2(Math.sin(off) * (1 - sweep * 0.55), Math.cos(off) + sweep * 0.9);
    /* What is blown back is longer, and what faces the wind is short. */
    const behind = ((1 + Math.cos(off)) / 2) ** 2;
    const long =
      size * (inner ? 0.78 : 1) * (0.88 + uneven * 0.14) *
        (1 + sweep * (1.5 * behind - 0.35)) * radius -
      from * 0.6;
    const x0 = x + ball.x * radius + Math.cos(angle) * from;
    const y0 = y - ball.y * radius - Math.sin(angle) * from;
    lockOutline(
      pen,
      x0,
      y0,
      x0 + Math.cos(combed) * long,
      y0 - Math.sin(combed) * long,
      half,
      0.25 - 0.5 * Math.sin(off),
      weight,
      line,
    );
  }
}

export function drawLooseEye(pen: PuffPen, spot: Spot, eye: LooseEye) {
  const { radius } = spot;
  drawBalls(pen, spot, [
    { ...eye, size: EYEBALL * 1.36 * eye.fur, sweep: speedOf(eye) * 0.07 },
  ]);
  const across = EYE.radius * radius;
  drawEye(
    pen,
    spot.x + (eye.x + eye.lookX * EYEBALL * 0.2) * radius,
    spot.y - (eye.y + eye.lookY * EYEBALL * 0.2) * radius,
    across,
    across,
    eye.side,
    eye.open,
    "rest",
    spot.line,
  );
}

export function drawSmoke(pen: PuffPen, { x, y, radius, line }: Spot, clouds: readonly Cloud[]) {
  const rounds = clouds
    /* A cloud is gone before it is only a dot. */
    .filter((cloud) => cloud.size * radius >= 3)
    .flatMap((cloud) =>
      cloud.rounds.map((round) => ({
        x: x + (cloud.x + round.x * cloud.size) * radius,
        y: y - (cloud.y + round.y * cloud.size) * radius,
        size: round.size * cloud.size * radius,
      })),
    );
  if (rounds.length === 0) return;
  const lay = (color: string, grow: number, share: number, off: number) => {
    pen.beginPath();
    for (const round of rounds) {
      const size = round.size * share + grow;
      ellipse(pen, round.x - round.size * off, round.y - round.size * off, size, size);
    }
    pen.fillStyle = color;
    pen.fill();
  };
  lay(PUFF_COLORS.ink, line * 2.4, 1, 0);
  lay(PUFF_COLORS.coat[2], 0, 1, 0);
  lay(PUFF_COLORS.coat[0], 0, 0.86, 0.1);
}

/** How far each point of the star reaches: no two next to each other alike. */
const STAR = [1, 0.68, 0.9, 0.74, 1.04, 0.66, 0.86, 0.72, 0.98, 0.64, 0.92, 0.76, 0.84];
const STAR_REACH = 2.75;

/** The bang itself, from 0 to 1: a star that opens from its middle. */
export function drawFlash(pen: PuffPen, { x, y, radius, line }: Spot, t: number) {
  const size = STAR_REACH * (1 - Math.max(0, 0.55 - t) ** 3) * radius;
  const { ink, marker, coat } = PUFF_COLORS;
  if (t < 0.3) {
    star(pen, x, y, size + line * 4, 0.2, ink);
    star(pen, x, y, size, 0.2, marker);
    star(pen, x, y, size * 0.7, 0.32, coat[0]);
  } else {
    star(pen, x, y, size, 0.2, marker, size * (0.55 + (0.45 * (t - 0.3)) / 0.7));
  }
}

/**
 * A star cut out of paper with a few quick snips. `hole` is the size of the
 * same star missing from its middle.
 */
function star(
  pen: PuffPen,
  x: number,
  y: number,
  size: number,
  turn: number,
  color: string,
  hole = 0,
) {
  const corners = STAR.length * 2;
  const cut = (far: number, way: 1 | -1) => {
    for (let step = 0; step < corners; step++) {
      const corner = (step * way + corners) % corners;
      const inner = corner % 2 === 1;
      /* The snips lean a little, one this way, the next one that way. */
      const lean = inner ? 0.35 * Math.sin(corner * 1.7) : 0;
      const angle = turn + ((corner + lean) / corners) * Math.PI * 2;
      const out = far * (inner ? 0.47 + 0.05 * Math.sin(corner * 2.3) : STAR[corner >> 1]!);
      const at = [x + Math.cos(angle) * out, y + Math.sin(angle) * out] as const;
      if (step === 0) pen.moveTo(...at);
      else pen.lineTo(...at);
    }
    pen.closePath();
  };
  pen.beginPath();
  cut(size, 1);
  /* Cut the other way around, a shape inside another one is a hole. */
  if (hole > 0) cut(hole, -1);
  pen.fillStyle = color;
  pen.fill();
}
