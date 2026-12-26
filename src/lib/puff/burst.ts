import {
  ALL_OF_HER,
  drawLoop,
  drawPuff,
  penWeight,
  turnPuff,
  type PuffPart,
  type PuffPen,
  type PuffPlacement,
} from "@/lib/puff/draw";
import { BODY, EYE, FLOOR, clamp, smoothstep, type Coat } from "@/lib/puff/model";
import {
  Spring,
  inSmallSteps,
  towards,
  type PuffMotion,
} from "@/lib/puff/motion";
import {
  EYEBALL,
  WISPS,
  drawFlash,
  drawFluff,
  drawLooseEye,
  drawSmoke,
  type Bit,
  type Cloud,
  type LooseEye,
  type Spot,
} from "@/lib/puff/pieces";

/**
 * Puff goes to pieces.
 *
 * One poke too many: she holds her breath, bursts, and is all over the place.
 * Nothing of her is lost. Her feet stay where they stood, her eyes come down
 * beside them, and once the fluff has had its fun she pulls herself together.
 *
 * The pieces are really hers: every bit of fluff is one of her tufts and sets
 * out from where it grew. This file says where they all are, `pieces.ts` draws
 * them. As in `motion.ts`, nothing here knows about the page. Lengths are body
 * radii from the middle of her body, `y` upwards; times are seconds.
 */

/** The space around her that the pieces can fly in. */
export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Something in the room that fluff comes to lie on. */
export interface Ledge {
  left: number;
  right: number;
  y: number;
}

export interface PuffBurst {
  /** Since the bang. Below 0 she is still holding her breath. */
  readonly age: number;
  /** She is herself again. */
  readonly over: boolean;
  /** A hand at x, y that moves by dx, dy and takes the fluff along. */
  stir(x: number, y: number, dx: number, dy: number): void;
  /** Where her eyes should look, or null to look around. */
  look(target: { x: number; y: number } | null): void;
  step(seconds: number): void;
  draw(pen: PuffPen, place: PuffPlacement): void;
}

/** How long she holds her breath, and how big she gets. */
const BREATH = 0.6;
const FULL = 0.44;

/** After the bang: a flash, smoke, and time for the fluff to come down. */
const FLASH = 0.2;
const DRIFTS_FOR = 2.5;
/** As long as someone plays with it, it stays up; but she wants to come back. */
const PLAY_LASTS = 0.8;
const DRIFTS_AT_MOST = 9;

/** After she starts to pull herself together. */
const FLUFF_LEAVES_WITHIN = 0.55;
const FLUFF_FLIES = 0.5;
const EYES_JUMP = [0.98, 1.14] as const;
const JUMP_TAKES = 0.32;
const SEES_AGAIN = 1.5;
const BLINK_TAKES = 0.13;
const LOOP_FALLS = 1.9;
const LOOP_TAKES = 0.44;
const WHOLE_AGAIN = 3.1;

/** Bits of fluff for each square body radius of room. */
const FLUFF_PER_ROOM = 6.2;
/** How hard the air holds fluff back, and how far a hand reaches into it. */
const AIR = 4.2;
const HAND_SIZE = 0.8;
const GRAVITY = 25;

interface Fluff extends Bit {
  spin: number;
  /** Its size, before it shrinks into her coat on the way back. */
  readonly full: number;
  /** How fast it sinks and how quickly it rocks on the way. */
  readonly sinks: number;
  readonly rocks: number;
  /** Where the floor is for this one, and whether it lies there. */
  readonly floor: number;
  lying: boolean;
  /** The place on her that it came from. */
  readonly home: { readonly x: number; readonly y: number };
  /** Set on the way back: when it left, and from where. */
  left?: { at: number; x: number; y: number };
}

interface Eyeball extends LooseEye {
  /** Where it comes to rest, with all of it in the picture. */
  readonly rests: number;
  /** Where it jumped off on its way home. */
  from?: { x: number; y: number };
  home: boolean;
}

/** A cloud that comes up, drifts from one place to another, and is gone. */
interface Smoke extends Cloud {
  readonly from: number;
  readonly lasts: number;
  readonly toX: number;
  readonly toY: number;
}

/** Fast at first, then slower and slower. */
const easeOut = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
/** The nearest way around from one direction to another. */
const turnTo = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createPuffBurst({
  coat,
  motion,
  room,
  ledges = [],
  effort = 1,
  onBang,
  random = Math.random,
}: {
  coat: Coat;
  motion: PuffMotion;
  room: Room;
  ledges?: readonly Ledge[];
  /** Below 1 for a machine that has trouble: she comes apart into less. */
  effort?: number;
  onBang?: () => void;
  random?: () => number;
}): PuffBurst {
  let age = -BREATH;
  let fluff: Fluff[] = [];
  let pieces = 0;
  let eyes: Eyeball[] = [];
  let smoke: Smoke[] = [];
  let stirredAt = 0;
  let target: { x: number; y: number } | null = null;
  /** Since she started to pull herself together, or null before that. */
  let gathering: number | null = null;
  let loopLanded = false;
  /** How much of her size is back, and how far her eyes are open. */
  const grown = new Spring(150, 13);
  let open = 1;

  const between = (low: number, high: number) => low + random() * (high - low);

  // ---- The bang.
  function explode() {
    fluff = comeOff();
    pieces = fluff.length;
    eyes = popOut();
    smoke = [...ringOfSmoke(), ...lastClouds()];
    motion.calm();
    onBang?.();
  }

  /** The tufts of her coat, each on its way from where it grew. */
  function comeOff(): Fluff[] {
    const turned = turnPuff(motion.view);
    const full = 1 + FULL;
    /** How far it is to the end of the room in this direction. */
    const reach = (x: number, y: number) =>
      Math.min(
        6.5,
        x === 0 ? Infinity : (x > 0 ? room.right : room.left) / x,
        y === 0 ? Infinity : (y > 0 ? room.top : room.bottom) / y,
      );
    const area = (room.right - room.left) * (room.top - room.bottom);
    const wanted = Math.round(clamp(area * FLUFF_PER_ROOM, 90, 240) * effort);
    const tufts = coat.locks.filter((lock) => lock.middle);

    const bits: Fluff[] = [];
    for (let index = 0; bits.length < wanted; index++) {
      const lock = tufts[Math.floor(random() * tufts.length)]!;
      const [x, y, z] = turned([
        lock.root[0] * full,
        (lock.root[1] - FLOOR) * full + FLOOR,
        lock.root[2] * full,
      ]);
      /* From the middle of her face it could go anywhere. */
      const out = Math.hypot(x, y) > 0.35 ? Math.atan2(y, x) : between(-Math.PI, Math.PI);
      const far = reach(Math.cos(out), Math.sin(out));
      /* More of it goes where there is more room to fill. */
      if (index < wanted * 9 && random() > (far / 4) ** 0.95) continue;
      /* The air stops it after `speed / AIR`, so this is where it gets to. */
      const speed = far * AIR * mix(0.18, 1.06, random() ** 0.75);
      const near = clamp(z + 0.4 * random(), -0.6, 1.2);
      const big = 0.8 + 0.3 * near + 0.5 * random() ** 3;
      const ball = bits.length % 2 === 0;
      const shade = 0.5 - 0.42 * (y / full) + 0.22 * (x / full) + between(-0.18, 0.18);
      const vx = Math.cos(out) * speed;
      const vy = Math.sin(out) * speed + between(0, 3);
      const turn = out + between(-0.5, 0.5);
      const spin = between(-1, 1) * 7;
      const hairs = ball ? null : WISPS[Math.floor(random() * WISPS.length)]!;
      const size = (ball ? between(0.075, 0.15) : between(0.26, 0.38)) * big;
      bits.push({
        x,
        y,
        vx,
        vy,
        turn,
        spin,
        tail: out + Math.PI,
        hairs,
        size,
        full: size,
        bend: between(0.06, 0.2) * (random() < 0.5 ? -1 : 1),
        tone: clamp(Math.floor((shade - 0.36) / 0.15), 0, 4),
        sinks: between(0.32, 0.62) * big,
        rocks: between(1.6, 3.2),
        floor: mix(FLOOR + 0.04, room.bottom + 0.07, clamp(near, 0, 1)),
        lying: false,
        home: { x: x / full, y: (y - FLOOR) / full + FLOOR },
      });
    }
    return bits;
  }

  function popOut(): Eyeball[] {
    const turned = turnPuff(motion.view);
    const full = 1 + FULL;
    return ([-1, 1] as const).map((side) => {
      const [x, y] = turned([side * EYE.x * full, EYE.y * full, BODY[2]]);
      const rests = side * Math.min(1.12, (side < 0 ? -room.left : room.right) - 0.42);
      return {
        side,
        rests,
        x,
        y,
        /* The first flight and two bounces take about a second. */
        vx: (rests - x) / 1.12,
        vy: side < 0 ? 10.6 : 9.4,
        turn: 0,
        tail: -Math.PI / 2,
        lookX: 0,
        lookY: 0,
        open: 1.12,
        fur: 1,
        home: false,
      };
    });
  }

  const roundShapes = () => [
    { x: 0, y: 0, size: 1 },
    ...Array.from({ length: 3 }, (_, index) => {
      const angle = ((index + between(0.1, 0.9)) / 3) * Math.PI * 2;
      const off = between(0.65, 0.95);
      return {
        x: Math.cos(angle) * off,
        y: Math.sin(angle) * off * 0.8,
        size: between(0.5, 0.8),
      };
    }),
  ];

  function ringOfSmoke(): Smoke[] {
    const many = 11;
    return Array.from({ length: many }, (_, index) => {
      const angle = ((index + between(-0.3, 0.3)) / many) * Math.PI * 2;
      const far = between(1.2, 1.85);
      return {
        from: between(0, 0.05),
        lasts: between(0.7, 1),
        x: Math.cos(angle) * 0.45,
        y: Math.sin(angle) * 0.4,
        toX: Math.cos(angle) * far,
        toY: Math.sin(angle) * far * 0.85 + 0.25,
        size: between(0.3, 0.46),
        rounds: roundShapes(),
      };
    });
  }

  /** Small ones that still come up from her feet when the rest is gone. */
  function lastClouds(): Smoke[] {
    return Array.from({ length: 6 }, (_, index) => {
      const x = (index % 2 ? 0.38 : -0.42) + between(-0.05, 0.05);
      return {
        from: 0.8 + index * 0.27,
        lasts: 1.2,
        x,
        y: FLOOR + 0.3,
        toX: x + between(-0.16, 0.16),
        toY: FLOOR + between(1.1, 1.5),
        size: between(0.07, 0.11),
        rounds: roundShapes(),
      };
    });
  }

  // ---- Fluff in the air, on the floor, and on its way home.
  function drift(bit: Fluff, seconds: number) {
    if (bit.lying) {
      /* It settles down flat, whichever way that is nearer. */
      const flat = Math.cos(bit.turn) < 0 ? Math.PI : 0;
      bit.turn += turnTo(bit.turn, flat + bit.bend) * (1 - Math.exp(-9 * seconds));
      return;
    }
    const slow = Math.exp(-AIR * seconds);
    const rock = Math.sin(age * bit.rocks + bit.bend * 9);
    bit.vx = bit.vx * slow + rock * 0.42 * (1 - slow);
    bit.vy = (bit.vy + bit.sinks) * slow - bit.sinks;
    const before = bit.y;
    bit.x += bit.vx * seconds;
    bit.y += bit.vy * seconds;
    bit.spin *= Math.exp(-1.7 * seconds);
    bit.turn += (bit.spin + rock * 0.55) * seconds;
    trail(bit, seconds);
    if (bit.vy > 0) return;
    const under = ledges.find(
      (ledge) =>
        before >= ledge.y && bit.y < ledge.y && bit.x > ledge.left && bit.x < ledge.right,
    );
    const floor = under ? under.y : bit.floor;
    if (bit.y >= floor) return;
    bit.y = floor;
    bit.vx = bit.vy = 0;
    bit.lying = true;
  }

  /** The air combs a ball of fur: its hair streams away from where it goes. */
  function trail(bit: { vx: number; vy: number; tail: number }, seconds: number) {
    const speed = Math.hypot(bit.vx, bit.vy);
    const against = Math.atan2(-bit.vy, -bit.vx);
    bit.tail += turnTo(bit.tail, against) * (1 - Math.exp(-speed * 4 * seconds));
  }

  /** Back to where it grew, on a body that is not all there yet. */
  function returnHome(bit: Fluff, since: number, seconds: number): boolean {
    bit.left ??= { at: since, x: bit.x, y: bit.y };
    const t = clamp((since - bit.left.at) / FLUFF_FLIES, 0, 1);
    const pull = t ** 2.3;
    const herSize = clamp(grown.value, 0.35, 1);
    const dx = bit.home.x * herSize - bit.left.x;
    const dy = (bit.home.y - FLOOR) * herSize + FLOOR - bit.left.y;
    /* All of it curves the same way, like water into a drain. */
    const curve = Math.sin(Math.PI * t ** 1.4) * 0.26;
    const x = bit.left.x + dx * pull - dy * curve;
    const y = bit.left.y + dy * pull + dx * curve;
    bit.vx = (x - bit.x) / seconds;
    bit.vy = (y - bit.y) / seconds;
    bit.x = x;
    bit.y = y;
    bit.size = bit.full * (1 - t ** 3 * 0.35);
    bit.turn += turnTo(bit.turn, Math.atan2(bit.vy, bit.vx)) * pull;
    trail(bit, seconds);
    return t === 1;
  }

  // ---- Eyes that roll about on their own.
  function roll(eye: Eyeball, seconds: number) {
    if (eye.home) return;
    const jumps = EYES_JUMP[eye.side < 0 ? 0 : 1];
    if (gathering !== null && gathering > jumps) {
      jumpHome(eye, clamp((gathering - jumps) / JUMP_TAKES, 0, 1));
      return;
    }

    /* A little nearer than her feet, if there is paper in front of them. */
    const ground = (room.bottom < FLOOR - 0.2 ? FLOOR - 0.06 : FLOOR) + EYEBALL;
    eye.vy -= GRAVITY * seconds;
    eye.x += eye.vx * seconds;
    eye.y += eye.vy * seconds;
    if (eye.y < ground) {
      eye.y = ground;
      eye.vy = eye.vy < -1.6 ? eye.vy * -0.46 : 0;
      if (eye.vy > 0) eye.vx *= 0.62;
      else eye.vx = towards(eye.vx, (eye.rests - eye.x) * 6, 14, seconds);
    }
    eye.turn -= (eye.vx * seconds) / EYEBALL;
    trail(eye, seconds);
    lookAbout(eye, seconds);
  }

  function jumpHome(eye: Eyeball, t: number) {
    eye.from ??= { x: eye.x, y: eye.y };
    const [x, y] = turnPuff(motion.view)([eye.side * EYE.x, EYE.y, BODY[2]]);
    eye.x = mix(eye.from.x, x, t);
    eye.y = mix(eye.from.y, y, t) + 4 * t * (1 - t) * 0.75;
    eye.turn = turnTo(0, eye.turn) * (1 - t);
    /* The rest of its fur is hers again. */
    eye.fur = 1 - t * 0.3;
    if (t < 1) return;
    eye.home = true;
    motion.land();
  }

  /** Once it has landed it sees where the other one is, then who did this. */
  function lookAbout(eye: Eyeball, seconds: number) {
    const landed = age > 1.35;
    let goal = { x: 0, y: 0.1 };
    if (gathering !== null) goal = { x: 0, y: 0.8 };
    else if (landed && age < 2.05) goal = { x: -eye.side * 0.9, y: 0.15 };
    else if (target) goal = { x: (target.x - eye.x) / 2, y: (target.y - eye.y) / 2 };
    const far = Math.max(1, Math.hypot(goal.x, goal.y));
    eye.lookX = towards(eye.lookX, goal.x / far, 16, seconds);
    eye.lookY = towards(eye.lookY, goal.y / far, 16, seconds);
    const blinks = [1.2, 1.72 + eye.side * 0.06, 2.34, 2.5, 4.4, 6.6];
    const shut = blinks.some((at) => age > at && age < at + 0.11);
    eye.open = towards(eye.open, shut ? 0 : landed ? 1 : 1.12, 45, seconds);
  }

  // ---- Time.
  function moment(seconds: number) {
    const before = age;
    age += seconds;
    if (age < 0) return;
    if (before < 0) explode();

    if (gathering !== null) {
      gathering += seconds;
      gather(gathering, seconds);
    } else {
      const waited = age > DRIFTS_FOR && age > stirredAt + PLAY_LASTS;
      if (waited || age > DRIFTS_AT_MOST) gathering = 0;
      for (const bit of fluff) drift(bit, seconds);
    }
    for (const eye of eyes) roll(eye, seconds);
  }

  function gather(since: number, seconds: number) {
    fluff = fluff.filter((bit, index) => {
      const leaves = ((index * 0.618) % 1) * FLUFF_LEAVES_WITHIN;
      if (since > leaves) return !returnHome(bit, since, seconds);
      drift(bit, seconds);
      return true;
    });
    const back = 1 - fluff.length / pieces;
    grown.step(back === 0 ? 0 : 0.36 + 0.64 * back, seconds);

    /* She tries out her eyes, looks up for the last piece, and is glad to have
       it. */
    const blinks = since > SEES_AGAIN && since < SEES_AGAIN + BLINK_TAKES;
    open = towards(open, blinks ? 0 : 1.1, 45, seconds);
    if (loopLanded || since < SEES_AGAIN) return;
    motion.look({ x: 0.2, y: -1.9 });
    if (since < LOOP_FALLS + LOOP_TAKES) return;
    loopLanded = true;
    motion.land();
    motion.cheer();
    motion.look(target && { x: clamp(target.x / 3, -1, 1), y: clamp(-target.y / 3, -1, 1) });
  }

  // ---- Drawing.
  function draw(pen: PuffPen, place: PuffPlacement) {
    if (age < 0) {
      drawBreath(pen, place);
      return;
    }
    const spot = { ...place, line: penWeight(coat, place.radius) };
    /* Half of the fluff is behind what is left of her. */
    const half = fluff.length >> 1;
    drawFluff(pen, spot, fluff.slice(0, half));
    drawWhatIsThere(pen, place);
    drawSmoke(pen, spot, clouds());
    for (const eye of eyes) if (!eye.home) drawLooseEye(pen, spot, eye);
    drawFluff(pen, spot, fluff.slice(half));
    if (!loopLanded) drawFlyingLoop(pen, spot);
    if (age < FLASH) drawFlash(pen, spot, age / FLASH);
  }

  function drawBreath(pen: PuffPen, place: PuffPlacement) {
    const held = clamp(1 + age / BREATH, 0, 1);
    /* Three gulps of air, each bigger than the one before. */
    const gulp = Math.sin(held * Math.PI * 6) * 0.035 * (1 - held * 0.4);
    const shake = held ** 2 * 0.022;
    drawPuff(
      pen,
      coat,
      {
        ...motion.pose,
        swell: mix(motion.pose.swell ?? 0, FULL, held ** 1.6) + gulp,
        bristle: 1,
        blink: held < 0.34 ? motion.pose.blink : 1.16,
        gazeX: 0,
        gazeY: 0.01,
      },
      { ...motion.view, tilt: (motion.view.tilt ?? 0) + Math.sin(age * 83) * shake },
      { ...place, x: place.x + Math.sin(age * 107) * shake * place.radius },
    );
  }

  /** Her feet at first, and in the end all of her. */
  function drawWhatIsThere(pen: PuffPen, place: PuffPlacement) {
    const parts = new Set<PuffPart>(["feet"]);
    if (grown.value > 0.04) parts.add("body");
    for (const { side, home } of eyes) if (home) parts.add(side < 0 ? "left eye" : "right eye");
    if (loopLanded) parts.add("loop");
    drawPuff(
      pen,
      coat,
      {
        ...motion.pose,
        swell: parts.has("body") ? grown.value - 1 : 0,
        blink: loopLanded ? motion.pose.blink : open,
      },
      motion.view,
      place,
      motion.combed,
      parts.size === ALL_OF_HER.size ? ALL_OF_HER : parts,
    );
  }

  /** What there is of the smoke right now. */
  function clouds(): Cloud[] {
    return smoke.flatMap(({ from, lasts, x, y, toX, toY, size, rounds }) => {
      const t = (age - from) / lasts;
      if (t <= 0 || t >= 1) return [];
      const out = easeOut(t * 1.15);
      return {
        x: mix(x, toX, out),
        y: mix(y, toY, out),
        size: size * smoothstep(0, 0.2, t) * (1 - smoothstep(0.35, 1, t)),
        rounds,
      };
    });
  }

  /** Straight up and out of the picture; much later, straight down. */
  function drawFlyingLoop(pen: PuffPen, spot: Spot) {
    const falling = gathering === null ? -1 : (gathering - LOOP_FALLS) / LOOP_TAKES;
    const up = room.top + 1.5;
    const high = falling < 0 ? age * 11 : up * (1 - falling ** 2);
    if (falling < 0 && (age > 1 || high > up)) return;
    const spin = falling < 0 ? age * 15 : (1 - falling) * 5;
    const [middleX, middleY] = [0.36, 1.2];
    const cos = Math.cos(spin);
    const sin = Math.sin(spin);
    const turned = turnPuff(motion.view);
    drawLoop(pen, spot.radius, (x, y, along) => {
      const u = x - middleX;
      const v = y - middleY;
      const [px, py] = turned([
        middleX + u * cos - v * sin,
        middleY + u * sin + v * cos,
        0.12 + 0.12 * Math.sin(along * 6),
      ]);
      return [spot.x + px * spot.radius, spot.y - (py + high) * spot.radius];
    });
  }

  return {
    get age() {
      return age;
    },
    get over() {
      return gathering !== null && gathering > WHOLE_AGAIN;
    },

    stir(x, y, dx, dy) {
      const moved = Math.hypot(dx, dy);
      if (moved === 0 || age < 0.25 || gathering !== null) return;
      for (const bit of fluff) {
        const near = 1 - ((bit.x - x) ** 2 + (bit.y - y) ** 2) / HAND_SIZE ** 2;
        if (near <= 0) continue;
        bit.lying = false;
        bit.vx += dx * near * 15;
        bit.vy += dy * near * 15 + moved * near * 3;
        bit.spin += (dx - dy) * near * 14;
        stirredAt = age;
      }
    },

    look(next) {
      target = next;
    },

    step(seconds) {
      inSmallSteps(seconds, moment);
    },

    draw,
  };
}
