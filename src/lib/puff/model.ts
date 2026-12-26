/**
 * Puff's anatomy.
 *
 * She is a small model rather than a picture, so she can turn her head, look
 * at things and be drawn at any size without ever going off-character. This
 * file says what she is made of; `draw.ts` puts her on paper.
 *
 * Everything is measured in body radii, around the middle of her body: `+x` is
 * right, `+y` is up and `+z` comes towards whoever is looking.
 *
 * Her defining traits live in the brand document (organization-docs,
 * brand/puff.md): a round body wider than it is tall, two ear tufts, two short
 * feet, two low-set eyes lit from one side, and the red marker loop.
 */

export type Vec3 = readonly [x: number, y: number, z: number];

/** She is only ever these colours, on any paper. */
export const PUFF_COLORS = {
  ink: "#1c1a17",
  /** Lit fur first, then the folds that turn away from the light. */
  coat: ["#fffdf6", "#f6f1e6", "#ebe5d8", "#dcd4c4", "#cac1af"],
  marker: "#d93625",
  /** Where the marker crosses its own line, the ink lies twice as thick. */
  markerCrossing: "#c12c1d",
  /** The dim reflection along the lower edge of an eye. */
  eyeGlow: "#4c463c",
} as const;

export const BODY: Vec3 = [1.03, 0.88, 0.92];
export const EAR = {
  center: [0.62, 0.74, -0.06],
  radii: [0.24, 0.25, 0.17],
} as const satisfies { center: Vec3; radii: Vec3 };
export const EYE = { x: 0.385, y: -0.13, radius: 0.195 } as const;
export const FOOT = { x: 0.42, y: -0.95, z: 0.36, width: 0.265, height: 0.15 };
/** The ground she stands on. Squashing her keeps her feet here. */
export const FLOOR = -1.1;

/**
 * The marker loop: one gesture that rises from the crown, goes around once and
 * crosses its own line. Points along the middle of the stroke.
 */
export const MARKER_LINE: readonly (readonly [x: number, y: number])[] = [
  [0, 0.72],
  [0.06, 0.9],
  [0.18, 1.06],
  [0.36, 1.2],
  [0.53, 1.34],
  [0.56, 1.5],
  [0.42, 1.6],
  [0.25, 1.54],
  [0.18, 1.38],
  [0.25, 1.21],
  [0.42, 1.1],
  [0.6, 1.1],
];
export const MARKER_WIDTH = 0.092;

/** Short pen ticks on the bare part of the coat: x, y and how many hairs. */
const TICKS: readonly (readonly [x: number, y: number, hairs: number])[] = [
  [-0.64, 0.18, 2],
  [-0.4, 0.55, 3],
  [0.1, 0.66, 3],
  [0.5, 0.45, 2],
  [0.76, 0.12, 2],
  [-0.72, -0.26, 2],
  [-0.4, -0.54, 3],
  [0.12, -0.62, 2],
];

/** One pointed lock of hair. */
export interface Lock {
  /** Index of the tuft it belongs to; a tuft moves as one. */
  readonly tuft: number;
  readonly root: Vec3;
  readonly tip: Vec3;
  /** The way the coat faces here, which decides the light on it. */
  readonly normal: Vec3;
  /** Angle from the middle of her face; hair nearer the face lies on top. */
  readonly fromFace: number;
  readonly width: number;
  readonly bend: number;
  /** Two fixed random numbers, so no two locks are inked alike. */
  readonly seed: number;
  readonly grain: number;
  /** The middle lock of its tuft, the only one drawn behind the body. */
  readonly middle: boolean;
  /** 0 beside an eye, 1 where the pen may draw freely. */
  readonly clear: number;
}

export interface Tick {
  readonly root: Vec3;
  readonly along: Vec3;
  readonly across: Vec3;
  readonly normal: Vec3;
  readonly hairs: number;
}

/** Everything about a coat that does not change while she moves. */
export interface Coat {
  readonly tufts: number;
  readonly locks: readonly Lock[];
  readonly ears: readonly { side: -1 | 1; locks: readonly Lock[] }[];
  readonly ticks: readonly Tick[];
  /** Pen weight, as a multiple of the weight a window-sized Puff is drawn in. */
  readonly line: number;
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale(a: Vec3, by: number): Vec3 {
  return [a[0] * by, a[1] * by, a[2] * by];
}

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function unit(a: Vec3): Vec3 {
  return scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** 0 below `from`, 1 above `to`, and a soft step in between. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

/** The part of `direction` that lies along the surface facing `normal`. */
function alongSurface(direction: Vec3, normal: Vec3): Vec3 {
  return add(direction, scale(normal, -dot(direction, normal)));
}

/** The same numbers every time: her coat grows identically everywhere. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const FACE = unit([0, -0.16, 1]);
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** An even scatter of points over a ball, nudged so no rows show. */
function scatter(
  count: number,
  index: number,
  random: () => number,
  start = 0,
): Vec3 {
  const loose = 1 / Math.sqrt(count);
  const y = clamp(
    1 - (2 * (index + 0.5)) / count + (random() - 0.5) * 1.3 * loose,
    -0.995,
    0.995,
  );
  const ring = Math.sqrt(1 - y * y);
  const turn = start + index * GOLDEN_ANGLE + (random() - 0.5) * 1.5 * loose;
  return [ring * Math.cos(turn), y, ring * Math.sin(turn)];
}

/** Hair parts in the middle of her face and falls from there. */
function combed(normal: Vec3, fall: number): Vec3 {
  const outward = unit(alongSurface(scale(FACE, -1), normal));
  return unit(alongSurface(add(outward, [0, -fall, 0]), normal));
}

function eyeDistance(x: number, y: number): number {
  return Math.hypot(Math.abs(x) - EYE.x, y - EYE.y);
}

/**
 * Grows a coat for a Puff drawn about `size` CSS pixels across.
 *
 * A window-sized Puff has hundreds of fine tufts. The smaller she is drawn, the
 * fewer and broader they get and the heavier the pen, the way anyone would
 * draw her with the same pen on a smaller piece of paper.
 */
export function growCoat(size: number): Coat {
  const random = seededRandom(11);
  const tufts = Math.round(clamp(size * 1.19, 80, 760));
  const width = 3.04 / Math.sqrt(tufts);
  const length = 0.31 + 0.05 * smoothstep(300, 80, tufts);

  const locks: Lock[] = [];
  for (let tuft = 0; tuft < tufts; tuft++) {
    const normal = scatter(tufts, tuft, random);
    /* Slow swirls, so the coat does not look combed by a machine. */
    const swirl =
      Math.sin(normal[0] * 3.1 + 1.3) * 0.16 +
      Math.sin(normal[1] * 4.3 + normal[2] * 2.1) * 0.18 +
      (random() - 0.5) * 0.34;
    const straight = combed(normal, 0.62);
    const direction = unit(
      add(straight, scale(cross(normal, straight), swirl)),
    );
    const side = cross(normal, direction);
    const bend = (random() - 0.5) * 0.7 + swirl * 0.6;
    const seed = random();
    const reach = length * (0.72 + random() * 0.55);
    const grain = random() - 0.5;

    /* Two shorter locks, then the long one over them. */
    for (const [lean, share] of [
      [-1, 0.78],
      [1, 0.74],
      [0, 1],
    ] as const) {
      const at = unit(add(normal, scale(side, lean * 0.055)));
      const along = unit(add(direction, scale(side, lean * 0.42)));
      const root: Vec3 = [
        at[0] * BODY[0] * 0.9,
        at[1] * BODY[1] * 0.9,
        at[2] * BODY[2] * 0.9,
      ];
      const long = reach * share;
      const tip = add(root, scale(add(scale(at, 0.45), along), long));
      locks.push({
        tuft,
        root,
        tip: [tip[0], tip[1] - long * 0.1, tip[2]],
        normal: at,
        fromFace: Math.acos(clamp(dot(FACE, normal), -1, 1)),
        width,
        bend: bend + lean * 0.2,
        seed,
        grain,
        middle: lean === 0,
        clear:
          normal[2] > 0
            ? smoothstep(0.24, 0.36, eyeDistance(normal[0], normal[1]))
            : 1,
      });
    }
  }
  /* Sorting is stable, so a tuft keeps its long lock on top. */
  locks.sort((a, b) => b.fromFace - a.fromFace);

  const perEar = Math.round(clamp(tufts * 0.075, 14, 60));
  const ears = ([-1, 1] as const).map((side) => {
    const grown: Lock[] = [];
    for (let index = 0; index < perEar; index++) {
      const normal = scatter(perEar, index, random, side);
      const straight = unit(
        alongSurface(add(combed(normal, 0), [side * 0.12, 0.05, 0]), normal),
      );
      const along = unit(
        add(
          straight,
          scale(cross(normal, straight), (random() - 0.5) * 0.6),
        ),
      );
      const root: Vec3 = [
        side * EAR.center[0] + normal[0] * EAR.radii[0] * 0.8,
        EAR.center[1] + normal[1] * EAR.radii[1] * 0.8,
        EAR.center[2] + normal[2] * EAR.radii[2] * 0.8,
      ];
      const long = length * (0.42 + random() * 0.22);
      grown.push({
        tuft: -1,
        root,
        tip: add(root, scale(add(scale(normal, 0.55), along), long)),
        normal,
        fromFace: Math.acos(clamp(dot(FACE, normal), -1, 1)),
        width: width * 0.95,
        bend: (random() - 0.5) * 0.8,
        seed: random(),
        grain: random() - 0.5,
        middle: true,
        clear: 1,
      });
    }
    grown.sort((a, b) => b.fromFace - a.fromFace);
    return { side, locks: grown };
  });

  const ticks = TICKS.map(([x, y, hairs]): Tick => {
    const normal: Vec3 = [x, y, Math.sqrt(1 - x * x - y * y)];
    const along = combed(normal, 0.62);
    return {
      root: [
        normal[0] * BODY[0] * 1.02,
        normal[1] * BODY[1] * 1.02,
        normal[2] * BODY[2] * 1.02,
      ],
      along,
      across: cross(normal, along),
      normal,
      hairs,
    };
  });

  return { tufts, locks, ears, ticks, line: (640 / clamp(size, 28, 640)) ** 0.6 };
}
