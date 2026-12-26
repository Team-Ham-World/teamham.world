import {
  BODY,
  EAR,
  EYE,
  FLOOR,
  FOOT,
  MARKER_LINE,
  MARKER_WIDTH,
  PUFF_COLORS,
  add,
  clamp,
  dot,
  scale,
  smoothstep,
  unit,
  type Coat,
  type Lock,
  type Vec3,
} from "@/lib/puff/model";

/**
 * Draws Puff.
 *
 * Every part is a filled shape, laid down from back to front: a lock of hair is
 * a pointed shape in ink with a slightly smaller one in fur over it, which
 * leaves a line that starts from nothing at the root and swells towards the
 * tip, like one made by a brush.
 *
 * It only needs the handful of path commands in `PuffPen`. A canvas has them,
 * and so does the small SVG writer in `svg.ts`, so the live mascot, the still
 * pictures and the game sprites are all the same drawing.
 */

export type PuffPen = Pick<
  CanvasRenderingContext2D,
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "quadraticCurveTo"
  | "bezierCurveTo"
  | "closePath"
  | "fill"
> & { fillStyle: string | CanvasGradient | CanvasPattern };

/** How shut eyes are drawn: resting, delighted, or squeezed tight. */
export type PuffLids = "rest" | "smile" | "squeeze";

export interface PuffPose {
  /** Height off the ground, in body radii. */
  bob: number;
  /** 0 at rest, 1 pressed flat. Below 0 she stretches. */
  squash: number;
  /** 1 with the eyes open, 0 with them shut. */
  blink: number;
  lids?: PuffLids;
  /** Where the eyes are looking, as an offset across the face. */
  gazeX?: number;
  gazeY?: number;
  /** How far moving air, or her own movement, carries the ends of her hair. */
  hairX?: number;
  hairY?: number;
  /** The same for the top of the marker loop, which swings more freely. */
  loopX?: number;
  loopY?: number;
  /** How much bigger than herself she is, as a share. Her feet stay the same. */
  swell?: number;
  /** 0 with her coat lying down, 1 with every hair on end. */
  bristle?: number;
}

/** What she is made of, for the moments when she is not all in one place. */
export type PuffPart = "feet" | "body" | "left eye" | "right eye" | "loop";

export const ALL_OF_HER: ReadonlySet<PuffPart> = new Set<PuffPart>([
  "feet",
  "body",
  "left eye",
  "right eye",
  "loop",
]);

export interface PuffView {
  /** Positive turns her to the right of the picture. */
  yaw: number;
  /** Positive makes her look down. */
  pitch: number;
  /** Tips the whole of her sideways, on her feet. Positive is clockwise. */
  tilt?: number;
}

/**
 * Hair that has been pushed out of place: x and y for every tuft, in body
 * radii. The live mascot keeps one and lets it spring back.
 */
export type CombedHair = Float32Array;

export interface PuffPlacement {
  /** The middle of her body on the paper. */
  x: number;
  y: number;
  /** Her body radius on the paper. */
  radius: number;
}

/**
 * The square frame that holds all of her, loop and feet included, in body
 * radii. `placePuff` fits her into one.
 */
export const PUFF_FRAME = 3.05;
const FRAME_MIDDLE = 0.588;

export function placePuff(size: number, x = 0, y = 0): PuffPlacement {
  return {
    x: x + size / 2,
    y: y + size * FRAME_MIDDLE,
    radius: size / PUFF_FRAME,
  };
}

/** From over her right shoulder, which puts both catchlights top left. */
const LIGHT = unit([-0.6, 0.72, 0.62]);
/** Ink weight of a window-sized Puff, in body radii. */
const PEN = 1 / 190;
/** Locks laid down together; neighbours in the order lie far apart on her. */
const LAYER = 26;
/** Hair in front of this angle closes over the foot of the marker. */
const MARKER_ROOT = 1.36;

/** How heavy the pen is that draws a coat at this size. */
export function penWeight(coat: Coat, radius: number): number {
  return radius * PEN * coat.line;
}

/** Turns a point on her the way she is facing. */
export function turnPuff(view: PuffView): (point: Vec3) => Vec3 {
  const cosYaw = Math.cos(view.yaw);
  const sinYaw = Math.sin(view.yaw);
  const cosPitch = Math.cos(view.pitch);
  const sinPitch = Math.sin(view.pitch);
  return ([x, y, z]) => {
    const deep = z * cosYaw - x * sinYaw;
    return [
      x * cosYaw + z * sinYaw,
      y * cosPitch - deep * sinPitch,
      deep * cosPitch + y * sinPitch,
    ];
  };
}

const QUARTER = 0.5523;

export function ellipse(
  pen: PuffPen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  turn = 0,
) {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const at = (u: number, v: number) =>
    [x + u * rx * cos - v * ry * sin, y + u * rx * sin + v * ry * cos] as const;
  pen.moveTo(...at(1, 0));
  pen.bezierCurveTo(...at(1, QUARTER), ...at(QUARTER, 1), ...at(0, 1));
  pen.bezierCurveTo(...at(-QUARTER, 1), ...at(-1, QUARTER), ...at(-1, 0));
  pen.bezierCurveTo(...at(-1, -QUARTER), ...at(-QUARTER, -1), ...at(0, -1));
  pen.bezierCurveTo(...at(QUARTER, -1), ...at(1, -QUARTER), ...at(1, 0));
  pen.closePath();
}

/** A pen stroke that is thickest in its middle and lifts off at both ends. */
export function flick(
  pen: PuffPen,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bend: number,
  weight: number,
) {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / long;
  const ny = (x1 - x0) / long;
  const mx = (x0 + x1) / 2 + nx * bend * long;
  const my = (y0 + y1) / 2 + ny * bend * long;
  pen.moveTo(x0, y0);
  pen.quadraticCurveTo(mx - nx * weight, my - ny * weight, x1, y1);
  pen.quadraticCurveTo(mx + nx * weight, my + ny * weight, x0, y0);
  pen.closePath();
}

/** Evenly spaced points along a smooth line through `points`. */
function smoothLine(
  points: readonly (readonly [number, number])[],
  steps: number,
): [number, number][] {
  const point = (index: number) =>
    points[clamp(index, 0, points.length - 1)] ?? points[0]!;
  const blend = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t);
  const line: [number, number][] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((by) => point(index + by));
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      line.push([
        blend(a![0], b![0], c![0], d![0], t),
        blend(a![1], b![1], c![1], d![1], t),
      ]);
    }
  }
  const last = point(points.length - 1);
  line.push([last[0], last[1]]);
  return line;
}

const MARKER = smoothLine(MARKER_LINE, 4);
/** Where along it the loop comes back over its own stem. */
const MARKER_CROSSING = (() => {
  let nearest = { stem: 0, loop: 0, apart: Infinity };
  for (let stem = 4; stem < 16; stem++) {
    for (let loop = 30; loop < 44; loop++) {
      const [ax, ay] = MARKER[stem]!;
      const [bx, by] = MARKER[loop]!;
      const apart = Math.hypot(ax - bx, ay - by);
      if (apart < nearest.apart) nearest = { stem, loop, apart };
    }
  }
  return nearest;
})();

/** How far a tip moves with every hair on end. */
const BRISTLE_REACH = 0.2;

/**
 * One pointed lock of hair, `half` as wide to either side. With a `weight` it
 * is the ink around the lock, without one the fur on top of it.
 */
export function lockOutline(
  pen: PuffPen,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  half: number,
  bend: number,
  weight: number,
  line: number,
) {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / long;
  const uy = (y1 - y0) / long;
  /* Fur is a hair wider than ink at the root, so no line starts there. */
  const base = weight > 0 ? half : half + line * 0.6;
  const belly = half * 1.12 + weight;
  const lean = bend * long * 0.32;
  const point = weight * 1.7;
  const bx = x0 - ux * long * 0.05;
  const by = y0 - uy * long * 0.05;
  const cx = x0 + ux * long * 0.52;
  const cy = y0 + uy * long * 0.52;
  const tx = x1 + ux * point - uy * lean;
  const ty = y1 + uy * point + ux * lean;
  pen.moveTo(bx + uy * base, by - ux * base);
  pen.quadraticCurveTo(cx + uy * belly, cy - ux * belly, tx, ty);
  pen.quadraticCurveTo(cx - uy * belly, cy + ux * belly, bx - uy * base, by + ux * base);
  pen.closePath();
}

/** One eye, `rx` by `ry` when it is wide open. `side` is -1 for the left one. */
export function drawEye(
  pen: PuffPen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  side: number,
  open: number,
  lids: PuffLids | undefined,
  line: number,
) {
  const { ink, coat: tones, eyeGlow } = PUFF_COLORS;
  if (open > 0.22) {
    pen.beginPath();
    ellipse(pen, x, y, rx * 0.95, ry * 1.06 * open);
    pen.fillStyle = ink;
    pen.fill();
    pen.beginPath();
    ellipse(pen, x, y + ry * 0.12 * open, rx * 0.74, ry * 0.8 * open);
    pen.fillStyle = eyeGlow;
    pen.fill();
    pen.beginPath();
    ellipse(pen, x, y + ry * 0.03 * open, rx * 0.78, ry * 0.83 * open);
    pen.fillStyle = ink;
    pen.fill();
    pen.beginPath();
    ellipse(pen, x - rx * 0.3, y - ry * 0.42 * open, rx * 0.3, ry * 0.34 * open, -0.35);
    ellipse(pen, x + rx * 0.34, y + ry * 0.4 * open, rx * 0.11, ry * 0.11 * open);
    pen.fillStyle = tones[0];
    pen.fill();
    return;
  }
  const weight = Math.max(line * 3.8, ry * 0.17);
  pen.beginPath();
  if (lids === "squeeze") {
    const point = x - side * rx * 0.62;
    const back = x + side * rx * 0.72;
    flick(pen, back, y - ry * 0.62, point, y + ry * 0.04, 0.06 * side, weight);
    flick(pen, back, y + ry * 0.62, point, y - ry * 0.04, -0.06 * side, weight);
  } else {
    const smile = lids === "smile";
    flick(
      pen,
      x - rx * 1.02,
      y + ry * (smile ? 0.34 : -0.06),
      x + rx * 1.02,
      y + ry * (smile ? 0.34 : -0.06),
      smile ? -0.36 : 0.34,
      weight,
    );
  }
  pen.fillStyle = ink;
  pen.fill();
}

/**
 * The marker loop. `toPaper` says where a point of the line lies: the same
 * drawing serves the loop on her head and the one that has flown off it.
 */
export function drawLoop(
  pen: PuffPen,
  radius: number,
  toPaper: (x: number, y: number, along: number) => [number, number],
) {
  const last = MARKER.length - 1;
  const middleOf = MARKER.map(([x, y], index) => toPaper(x, y, index / last));
  const halfWidth = (index: number) => {
    const t = index / last;
    return (
      MARKER_WIDTH * 0.5 * radius *
      (0.92 + 0.14 * Math.sin(t * 7 + 0.6)) *
      (1 - 0.12 * smoothstep(0.8, 1, t))
    );
  };
  const edge = (index: number, side: number): [number, number] => {
    const before = middleOf[Math.max(0, index - 1)]!;
    const after = middleOf[Math.min(last, index + 1)]!;
    const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const by = (halfWidth(index) * side) / long;
    const [x, y] = middleOf[index]!;
    return [x - (after[1] - before[1]) * by, y + (after[0] - before[0]) * by];
  };
  const outline: [number, number][] = [];
  for (let index = 0; index <= last; index++) outline.push(edge(index, 1));
  for (let index = last; index >= 0; index--) outline.push(edge(index, -1));
  pen.beginPath();
  outline.forEach(([x, y], index) => {
    const next = outline[(index + 1) % outline.length]!;
    const between = [(x + next[0]) / 2, (y + next[1]) / 2] as const;
    if (index === 0) pen.moveTo(between[0], between[1]);
    else pen.quadraticCurveTo(x, y, between[0], between[1]);
  });
  pen.closePath();
  pen.fillStyle = PUFF_COLORS.marker;
  pen.fill();
  pen.beginPath();
  for (const end of [0, last]) {
    const [x, y] = middleOf[end]!;
    const round = halfWidth(end) * (end === 0 ? 0.6 : 0.99);
    ellipse(pen, x, y, round, round);
  }
  pen.fill();

  const direction = (index: number) => {
    const [x0, y0] = middleOf[index - 1]!;
    const [x1, y1] = middleOf[index + 1]!;
    const long = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [(x1 - x0) / long, (y1 - y0) / long] as const;
  };
  const { stem, loop } = MARKER_CROSSING;
  const [ax, ay] = direction(stem);
  const [bx, by] = direction(loop);
  const across = Math.abs(ax * by - ay * bx);
  /* Seen from the side the two run into each other and nothing crosses. */
  if (across < 0.35) return;
  const [x, y] = [0, 1].map(
    (axis) => (middleOf[stem]![axis]! + middleOf[loop]![axis]!) / 2,
  ) as [number, number];
  const alongStem = halfWidth(loop) / across;
  const alongLoop = halfWidth(stem) / across;
  pen.beginPath();
  pen.moveTo(x + ax * alongStem + bx * alongLoop, y + ay * alongStem + by * alongLoop);
  pen.lineTo(x + ax * alongStem - bx * alongLoop, y + ay * alongStem - by * alongLoop);
  pen.lineTo(x - ax * alongStem - bx * alongLoop, y - ay * alongStem - by * alongLoop);
  pen.lineTo(x - ax * alongStem + bx * alongLoop, y - ay * alongStem + by * alongLoop);
  pen.closePath();
  pen.fillStyle = PUFF_COLORS.markerCrossing;
  pen.fill();
}

export function drawPuff(
  pen: PuffPen,
  coat: Coat,
  pose: PuffPose,
  view: PuffView,
  place: PuffPlacement,
  combed?: CombedHair,
  parts: ReadonlySet<PuffPart> = ALL_OF_HER,
): void {
  const { radius } = place;
  const { ink, coat: tones } = PUFF_COLORS;
  const { hairX = 0, hairY = 0, loopX = 0, loopY = 0 } = pose;
  const { swell = 0, bristle = 0 } = pose;
  const grown = 1 + swell;
  const pressedWide = 1 + pose.squash * 0.16;
  const pressedTall = 1 - pose.squash * 0.2;
  const wide = grown * pressedWide;
  const tall = grown * pressedTall;
  /* Small, she is drawn with a finer pen; big, with the one there is. */
  const line = penWeight(coat, radius) * Math.min(1, grown);

  const cosYaw = Math.cos(view.yaw);
  const sinYaw = Math.sin(view.yaw);
  const cosPitch = Math.cos(view.pitch);
  const sinPitch = Math.sin(view.pitch);
  const cosTilt = Math.cos(view.tilt ?? 0);
  const sinTilt = Math.sin(view.tilt ?? 0);

  const turned = turnPuff(view);
  /* The same turn backwards, for the two directions that never move: towards
     the light and towards whoever is looking. */
  const unturned = ([x, y, z]: Vec3): Vec3 => {
    const deep = z * cosPitch - y * sinPitch;
    return [
      x * cosYaw - deep * sinYaw,
      y * cosPitch + z * sinPitch,
      deep * cosYaw + x * sinYaw,
    ];
  };
  const light = unturned(LIGHT);
  const eye = unturned([0, 0, 1]);

  const paperX = (x: number, y: number) =>
    place.x + (x * wide * cosTilt + ((y - FLOOR) * tall + pose.bob) * sinTilt) * radius;
  const paperY = (x: number, y: number) =>
    place.y -
    (((y - FLOOR) * tall + pose.bob) * cosTilt - x * wide * sinTilt + FLOOR) *
      radius;
  const onPaper = (point: Vec3): [number, number] => {
    const [x, y] = turned(point);
    return [paperX(x, y), paperY(x, y)];
  };

  /** 0 in full light, 1 in the deepest fold. */
  const shadeOf = (normal: Vec3) => 0.5 - 0.6 * dot(normal, light);

  const lockShape = (lock: Lock, weight: number) => {
    const root = turned(lock.root);
    const tip = turned(
      bristle > 0
        ? add(lock.tip, scale(lock.normal, bristle * BRISTLE_REACH))
        : lock.tip,
    );
    const pushedX = combed && lock.tuft >= 0 ? combed[lock.tuft * 2]! : 0;
    const pushedY = combed && lock.tuft >= 0 ? combed[lock.tuft * 2 + 1]! : 0;
    const tipX = tip[0] + hairX + pushedX;
    const tipY = tip[1] + hairY + pushedY;
    const x0 = paperX(root[0], root[1]);
    const y0 = paperY(root[0], root[1]);
    const x1 = paperX(tipX, tipY);
    const y1 = paperY(tipX, tipY);
    /* A lock that points straight at the viewer has no shape. */
    if (Math.hypot(x1 - x0, y1 - y0) < radius * grown * 0.035) return;
    const half = (lock.width * radius * grown) / 2;
    lockOutline(pen, x0, y0, x1, y1, half, lock.bend, weight, line);
  };

  /** Lays down one layer of hair: its ink, then the fur over it by tone. */
  const layer: { lock: Lock; weight: number; tone: number }[] = [];
  const flush = () => {
    if (layer.length === 0) return;
    if (layer.some(({ weight }) => weight > 0)) {
      pen.beginPath();
      for (const { lock, weight } of layer) if (weight > 0) lockShape(lock, weight);
      pen.fillStyle = ink;
      pen.fill();
    }
    for (let tone = 0; tone < tones.length; tone++) {
      if (!layer.some((item) => item.tone === tone)) continue;
      pen.beginPath();
      for (const item of layer) if (item.tone === tone) lockShape(item.lock, 0);
      pen.fillStyle = tones[tone]!;
      pen.fill();
    }
    layer.length = 0;
  };
  const lay = (lock: Lock, weight: number, shade: number) => {
    const tone = clamp(Math.floor((shade - 0.44) / 0.115), 0, tones.length - 1);
    layer.push({ lock, weight: weight * line, tone });
    if (layer.length >= LAYER) flush();
  };

  // ---- Feet, half under the coat.
  for (const side of parts.has("feet") ? [-1, 1] : []) {
    /* They stay flat on the ground when the rest of her leans, and as big as
       they are when the rest of her swells. */
    const [across, up] = turned([side * FOOT.x, FOOT.y, FOOT.z]);
    const x = place.x + across * pressedWide * radius;
    const y = place.y - ((up - FLOOR) * pressedTall + pose.bob + FLOOR) * radius;
    const foot = (grow: number) => {
      const w = FOOT.width * radius * pressedWide + grow;
      const h = FOOT.height * radius * pressedTall + grow;
      pen.beginPath();
      pen.moveTo(x - w, y);
      pen.bezierCurveTo(x - w * 1.05, y - h * 1.6, x + w * 1.05, y - h * 1.6, x + w, y);
      pen.bezierCurveTo(x + w, y + h * 1.02, x + w * 0.55, y + h * 1.1, x, y + h * 1.08);
      pen.bezierCurveTo(x - w * 0.55, y + h * 1.1, x - w, y + h * 1.02, x - w, y);
      pen.closePath();
      return { w, h };
    };
    foot(line * 1.8);
    pen.fillStyle = ink;
    pen.fill();
    const { w, h } = foot(line * -1.4);
    pen.fillStyle = tones[side > 0 ? 2 : 0]!;
    pen.fill();
    pen.beginPath();
    for (const toe of [-0.3, 0.3]) {
      flick(pen, x + toe * w, y + h * 1.12, x + toe * w * 0.9, y + h * 0.32, 0.06 * Math.sign(toe), line * 2.4);
    }
    pen.fillStyle = ink;
    pen.fill();
  }

  if (parts.has("body")) drawBody();
  else if (parts.has("loop")) drawMarker();

  // ---- Eyes, lying on the curve of her face.
  for (const side of [-1, 1]) {
    if (!parts.has(side < 0 ? "left eye" : "right eye")) continue;
    const ex = side * EYE.x + (pose.gazeX ?? 0);
    const ey = EYE.y + (pose.gazeY ?? 0);
    const ez =
      Math.sqrt(Math.max(0, 1 - (ex / BODY[0]) ** 2 - (ey / BODY[1]) ** 2)) *
      BODY[2];
    const normal = turned(
      unit([ex / BODY[0] ** 2, ey / BODY[1] ** 2, ez / BODY[2] ** 2]),
    );
    if (normal[2] < 0.1) continue;
    const [x, y] = onPaper([ex * 1.05, ey * 1.05, ez * 1.05]);
    const rx = EYE.radius * radius * wide * Math.sqrt(1 - normal[0] ** 2);
    const ry =
      EYE.radius * radius * tall * (0.4 + 0.6 * Math.sqrt(1 - normal[1] ** 2));
    drawEye(pen, x, y, rx, ry, side, pose.blink, pose.lids, line);
  }

  function drawMarker() {
    drawLoop(pen, radius, (x, y, along) => {
      const up = (y - MARKER_LINE[0]![1]) ** 1.5;
      const [tx, ty] = turned([x, y, 0.12 + 0.12 * Math.sin(along * 6)]);
      return [
        paperX(tx + loopX * up, ty + loopY * up),
        paperY(tx + loopX * up, ty + loopY * up),
      ];
    });
  }

  function drawBody() {
    // ---- Hair that shows from behind her.
    for (const lock of coat.locks) {
      if (!lock.middle) continue;
      const facing = dot(lock.normal, eye);
      if (facing < 0.05 && facing > -0.5) {
        lay(lock, 2.6, shadeOf(lock.normal) + 0.1);
      }
    }
    flush();

    // ---- Ears.
    for (const { side, locks } of coat.ears) {
      const inner = (lock: Lock, facing: number) =>
        shadeOf(lock.normal) * 0.9 + 0.06 + smoothstep(0.5, 0.9, facing) * 0.2;
      for (const lock of locks) {
        const facing = dot(lock.normal, eye);
        if (facing < 0.1) lay(lock, 2.6, inner(lock, facing));
      }
      flush();
      const [x, y] = onPaper([side * EAR.center[0], EAR.center[1], EAR.center[2]]);
      pen.beginPath();
      ellipse(
        pen,
        x,
        y,
        EAR.radii[0] * radius * wide * 0.9 * Math.max(0.55, Math.abs(cosYaw)),
        EAR.radii[1] * radius * tall * 0.9,
      );
      pen.fillStyle = tones[0];
      pen.fill();
      for (const lock of locks) {
        const facing = dot(lock.normal, eye);
        if (facing >= 0.1) {
          lay(lock, 2.2 * smoothstep(0.75, 0.35, facing), inner(lock, facing));
        }
      }
      flush();
    }

    // ---- Body, and the coat from its edge to the middle of her face.
    const middle = onPaper([0, 0, 0]);
    pen.beginPath();
    ellipse(
      pen,
      middle[0],
      middle[1],
      Math.hypot(BODY[0] * cosYaw, BODY[2] * sinYaw) * radius * wide * 0.985,
      BODY[1] * radius * tall * 0.985,
      view.tilt ?? 0,
    );
    pen.fillStyle = tones[0];
    pen.fill();

    let markerDrawn = false;
    for (const lock of coat.locks) {
      if (!markerDrawn && lock.fromFace < MARKER_ROOT) {
        flush();
        if (parts.has("loop")) drawMarker();
        markerDrawn = true;
      }
      const facing = dot(lock.normal, eye);
      if (facing < 0.02) continue;
      const shade = shadeOf(lock.normal) + lock.grain * 0.16;
      /* Bare fur on bare fur: nothing to see, and a sixth of the work. */
      if (facing > 0.86 && shade < 0.38) continue;
      const edge = smoothstep(0.6, 0.14, facing);
      /* Most of the ink goes to her outline and the side away from the light.
         It fades in, because she moves and lines must not pop. */
      const wanted = Math.max(edge * 0.85, smoothstep(0.5, 0.88, shade));
      const inked = smoothstep(0, 0.4, wanted * 1.6 - 0.06 - lock.seed);
      const weight = inked * (1.2 + 1.9 * wanted) * lock.clear;
      lay(lock, weight > 0.35 ? weight : 0, shade);
    }
    flush();

    // ---- A few loose ticks where the coat is bare.
    pen.beginPath();
    for (const tick of coat.ticks) {
      const shown =
        smoothstep(0.34, 0.6, dot(tick.normal, eye)) *
        smoothstep(0.62, 0.5, shadeOf(tick.normal));
      if (shown === 0) continue;
      for (let hair = 0; hair < tick.hairs; hair++) {
        const from = hair - (tick.hairs - 1) / 2;
        const long = 0.105 + 0.03 * ((hair + 1) % 2);
        const [rx, ry, rz] = tick.root;
        const start = onPaper([
          rx + tick.across[0] * from * 0.062,
          ry + tick.across[1] * from * 0.062,
          rz + tick.across[2] * from * 0.062,
        ]);
        const end = onPaper([
          rx + tick.across[0] * from * 0.09 + tick.along[0] * long,
          ry + tick.across[1] * from * 0.09 + tick.along[1] * long,
          rz + tick.across[2] * from * 0.09 + tick.along[2] * long,
        ]);
        flick(pen, start[0], start[1], end[0], end[1], 0.1, line * 2.1 * shown);
      }
    }
    pen.fillStyle = ink;
    pen.fill();
  }
}
