import {
  turnPuff,
  type CombedHair,
  type PuffPose,
  type PuffView,
} from "@/lib/puff/draw";
import { BODY, clamp, smoothstep, type Coat, type Vec3 } from "@/lib/puff/model";

/**
 * How Puff moves.
 *
 * Nothing here knows about the page. The scene says what is happening to her
 * (something to look at, a stroke, a poke) and asks for the next moment; out
 * come the pose and the view to draw. Lengths are body radii, times seconds.
 */

/** A slight turn towards the headline, without hiding the far eye. */
export const REST_VIEW: PuffView = { yaw: -0.12, pitch: 0 };
export const REST_POSE: PuffPose = { bob: 0, squash: 0, blink: 1 };

const LOOK_YAW = 0.44;
const LOOK_PITCH = 0.22;
/** The eyes lead quickly and the heavier body turns after them. */
const EYES_FOLLOW = 22;
const BODY_FOLLOWS = 7;
/** How far the eyes run ahead of the body, and what that is on her face. */
const EYE_LEAD = { yaw: 0.16, pitch: 0.1 };
const EYE_SHIFT = { x: 0.065, y: 0.045 };

const LONGEST_STEP = 1 / 60;
const HAIR_REACH = 0.17;
const HAND_SIZE = 0.44;
const SLEEPY_AFTER = 45;
/** How hard a poke is, and how long she keeps her eyes shut over it. */
const POKE = 13;
const WINCE = 0.3;
/**
 * Every poke leaves her a little more puffed up. Left alone she forgives them
 * one by one, so what she looks like is always how many there were.
 */
export const POKES_TO_BURST = 10;
const FORGIVES_AFTER = 2.5;
const FORGIVES_EVERY = 0.5;
/** How big she gets over them, and how far she shakes. */
export const PUFFED_UP = 0.16;
const TREMBLE = 0.014;
/**
 * What a stroke is worth to her, by its length, and how fast that is forgotten.
 * Gentle strokes add up; a pointer that only passes over her is not enough.
 * Once she enjoys it, she goes on for a moment rather than blinking in and out.
 */
const STROKE_WORTH = 0.17;
const STROKE_FADES = 0.6;
const ENJOYS_ABOVE = 0.4;
const ENJOYS_UNTIL = 0.28;

export interface PuffMotion {
  readonly pose: PuffPose;
  readonly view: PuffView;
  readonly combed: CombedHair;
  /** Where to look, from -1 to 1 across the window; null to look around. */
  look(target: { x: number; y: number } | null): void;
  /** She has just come to stand somewhere, with a small bounce. */
  land(): void;
  /** A push down on the head. True if that was one too many. */
  poke(): boolean;
  /** Whatever happened to her is forgotten. */
  calm(): void;
  /** Something nice happened: she shuts her eyes over it for a moment. */
  cheer(): void;
  /** A hand at x, y on her that moves by dx, dy. */
  stroke(x: number, y: number, dx: number, dy: number): void;
  /** Air moving past, such as when the page scrolls under her. */
  gust(x: number, y: number): void;
  step(seconds: number): void;
  /**
   * How far anything on her has gone since the last drawing, and never less
   * than that. Between two glances she only breathes, and most moments look
   * exactly like the one before.
   */
  moved(): number;
  /** This moment has been drawn. */
  drawn(): void;
}

/** A value on a spring: `pull` is how hard it returns, `drag` how it calms. */
export class Spring {
  value = 0;
  speed = 0;

  constructor(
    private readonly pull: number,
    private readonly drag: number,
  ) {}

  step(target: number, seconds: number) {
    this.speed +=
      ((target - this.value) * this.pull - this.speed * this.drag) * seconds;
    this.value += this.speed * seconds;
  }
}

/** Moves a share of the way there, the same at any frame rate. */
export function towards(from: number, to: number, rate: number, seconds: number) {
  return from + (to - from) * (1 - Math.exp(-rate * seconds));
}

/** Springs misbehave in big steps, such as after the tab was hidden. */
export function inSmallSteps(seconds: number, moment: (part: number) => void) {
  let left = Math.min(seconds, 0.1);
  while (left > 1e-6) {
    const part = Math.min(left, LONGEST_STEP);
    moment(part);
    left -= part;
  }
}

export function createPuffMotion(
  coat: Coat,
  random: () => number = Math.random,
): PuffMotion {
  const pose: PuffPose = { ...REST_POSE };
  const view: PuffView = { ...REST_VIEW, tilt: 0 };
  const combed: CombedHair = new Float32Array(coat.tufts * 2);
  const hairSpeed = new Float32Array(coat.tufts * 2);
  const roots: Vec3[] = [];
  for (const lock of coat.locks) if (lock.middle) roots[lock.tuft] = lock.normal;

  const squash = new Spring(210, 11);
  const tilt = new Spring(60, 10);
  const hairX = new Spring(90, 12);
  const hairY = new Spring(90, 12);
  const loopX = new Spring(120, 5);
  const loopY = new Spring(150, 7);
  const upset = new Spring(120, 11);

  let time = 0;
  let target: { x: number; y: number } | null = null;
  let glance = { x: -0.2, y: 0 };
  let nextGlance = 1.5;
  let nextBlink = 2.2;
  let blinkFor = 0;
  let winceFor = 0;
  let eyesOpen = 1;
  let eyeYaw = 0;
  let eyePitch = 0;
  let undisturbed = 0;
  let pokes = 0;
  let forgives = 0;
  /** Rises while she is stroked; past a point she shuts her eyes and enjoys. */
  let content = 0;
  let enjoying = false;
  let lean = 0;

  /** All that a drawing depends on, each as a length on her. */
  const posture = () => [
    view.yaw,
    view.pitch,
    tilt.value * 2,
    pose.squash * 0.4,
    pose.bob,
    pose.blink * 0.2,
    pose.gazeX ?? 0,
    pose.gazeY ?? 0,
    pose.hairX ?? 0,
    pose.hairY ?? 0,
    pose.loopX ?? 0,
    pose.loopY ?? 0,
    pose.swell ?? 0,
    (pose.bristle ?? 0) * 0.2,
  ];
  let lastDrawn = posture();
  let combedSince = 0;

  function attend() {
    undisturbed = 0;
  }

  function moment(seconds: number) {
    time += seconds;
    undisturbed += seconds;
    const asleep = undisturbed > SLEEPY_AFTER;

    // ---- Something to look at, or a look around the room.
    if (!target && time > nextGlance) {
      nextGlance = time + 1.6 + random() * 3.2;
      /* Every other glance comes back to whoever is reading. */
      glance =
        glance.x === 0
          ? { x: random() * 1.5 - 0.9, y: random() * 0.9 - 0.35 }
          : { x: 0, y: 0 };
    }
    const goal = asleep ? { x: 0.1, y: 0.5 } : (target ?? glance);
    const resting = target ? 0 : REST_VIEW.yaw * (1 - Math.abs(goal.x));
    const yawTo = goal.x * LOOK_YAW + resting;
    const pitchTo = goal.y * LOOK_PITCH;
    const yawLeft = yawTo - view.yaw;
    const pitchLeft = pitchTo - view.pitch;
    eyeYaw = towards(
      eyeYaw,
      clamp(yawLeft, -EYE_LEAD.yaw, EYE_LEAD.yaw),
      EYES_FOLLOW,
      seconds,
    );
    eyePitch = towards(
      eyePitch,
      clamp(pitchLeft, -EYE_LEAD.pitch, EYE_LEAD.pitch),
      EYES_FOLLOW,
      seconds,
    );
    const follow = target ? BODY_FOLLOWS : BODY_FOLLOWS * 0.5;
    const yawBefore = view.yaw;
    const pitchBefore = view.pitch;
    view.yaw = towards(view.yaw, yawTo, follow, seconds);
    view.pitch = towards(view.pitch, pitchTo, follow, seconds);

    // ---- Breathing, and what a poke leaves behind.
    squash.step(0, seconds);
    const breath = asleep
      ? 0.16 + Math.sin(time * 1.3) * 0.06
      : Math.sin(time * 1.9) * 0.028;
    pose.squash = clamp(squash.value + breath, -0.3, 1);
    /* Springing back takes her feet off the ground for a moment. */
    pose.bob = Math.max(0, -squash.value) * 0.42;

    // ---- Puffed up over the pokes she has not forgiven yet.
    if (pokes > 0 && time > forgives) {
      pokes -= 1;
      forgives = time + FORGIVES_EVERY;
    }
    upset.step(pokes / POKES_TO_BURST, seconds);
    const temper = clamp(upset.value, 0, 1);
    pose.swell = upset.value * PUFFED_UP;
    pose.bristle = temper ** 1.5;
    const tremble = Math.sin(time * 71) * TREMBLE * smoothstep(0.35, 1, temper);

    lean = towards(lean, 0, 3, seconds);
    tilt.step(lean + view.yaw * 0.1 + Math.sin(time * 0.6) * 0.012, seconds);
    view.tilt = tilt.value + tremble;

    // ---- Hair and loop lag behind every move.
    const turning = (view.yaw - yawBefore) / seconds;
    const nodding = (view.pitch - pitchBefore) / seconds;
    hairX.step(-turning * 0.045, seconds);
    hairY.step(nodding * 0.04 + squash.speed * 0.014, seconds);
    loopX.step(-turning * 0.16 - tilt.speed * 0.1 + Math.sin(time * 1.1) * 0.018, seconds);
    loopY.step(squash.speed * 0.022, seconds);
    pose.hairX = clamp(hairX.value, -0.12, 0.12);
    pose.hairY = clamp(hairY.value, -0.12, 0.12);
    pose.loopX = clamp(loopX.value, -0.4, 0.4);
    pose.loopY = clamp(loopY.value, -0.3, 0.3);

    let fastest = 0;
    for (let index = 0; index < combed.length; index++) {
      hairSpeed[index]! += (-combed[index]! * 26 - hairSpeed[index]! * 7) * seconds;
      combed[index]! += hairSpeed[index]! * seconds;
      fastest = Math.max(fastest, Math.abs(hairSpeed[index]!));
    }
    combedSince += fastest * seconds;

    // ---- Eyelids.
    content = towards(content, 0, STROKE_FADES, seconds);
    enjoying = content > (enjoying ? ENJOYS_UNTIL : ENJOYS_ABOVE);
    if (time > nextBlink) {
      blinkFor = 0.13;
      /* Now and then she blinks twice. */
      nextBlink = time + (random() < 0.2 ? 0.28 : 2.2 + random() * 3.6);
    }
    blinkFor = Math.max(0, blinkFor - seconds);
    winceFor = Math.max(0, winceFor - seconds);
    const startled = winceFor > 0;
    pose.lids = startled ? "squeeze" : enjoying ? "smile" : "rest";
    const shut = startled || enjoying || asleep || blinkFor > 0;
    eyesOpen = towards(eyesOpen, shut ? 0 : 1, shut ? 40 : 24, seconds);
    /* The more upset she is, the wider she opens them. */
    pose.blink = eyesOpen > 0.97 ? 1 + temper * 0.14 : eyesOpen;

    pose.gazeX = (eyeYaw / EYE_LEAD.yaw) * EYE_SHIFT.x;
    pose.gazeY = (-eyePitch / EYE_LEAD.pitch) * EYE_SHIFT.y;
  }

  return {
    pose,
    view,
    combed,

    look(next) {
      target = next;
      attend();
    },

    land() {
      squash.speed = POKE / 2;
    },

    poke() {
      attend();
      /* Always downwards: a quick second poke would otherwise only cancel out
         how she springs back from the first. */
      squash.speed = Math.max(0, squash.speed) + POKE;
      winceFor = WINCE;
      content = 0;
      pokes += 1;
      forgives = time + FORGIVES_AFTER;
      return pokes >= POKES_TO_BURST;
    },

    calm() {
      attend();
      pokes = 0;
      winceFor = 0;
      content = 0;
      for (const spring of [upset, squash, hairX, hairY, loopX, loopY]) {
        spring.value = spring.speed = 0;
      }
    },

    cheer() {
      attend();
      content = 1;
    },

    stroke(x, y, dx, dy) {
      attend();
      const moved = Math.hypot(dx, dy);
      content = Math.min(1, content + moved * STROKE_WORTH);
      lean = clamp(lean + x * moved * 0.03, -0.09, 0.09);
      const turned = turnPuff(view);
      roots.forEach((root, tuft) => {
        const [rx, ry, rz] = turned([
          root[0] * BODY[0],
          root[1] * BODY[1],
          root[2] * BODY[2],
        ]);
        if (rz < -0.1) return;
        const near = 1 - ((rx - x) ** 2 + (ry - y) ** 2) / HAND_SIZE ** 2;
        if (near <= 0) return;
        for (const [axis, by] of [dx, dy].entries()) {
          const index = tuft * 2 + axis;
          combed[index] = clamp(
            combed[index]! + by * near * 0.55,
            -HAIR_REACH,
            HAIR_REACH,
          );
          hairSpeed[index]! += by * near * 1.2;
        }
      });
    },

    gust(x, y) {
      hairX.speed += clamp(x, -1.5, 1.5);
      hairY.speed += clamp(y, -1.5, 1.5);
      loopX.speed += clamp(x, -1.5, 1.5) * 2;
      loopY.speed += clamp(y, -1.5, 1.5) * 2;
    },

    step(seconds) {
      inSmallSteps(seconds, moment);
    },

    moved() {
      return posture().reduce(
        (sum, length, index) => sum + Math.abs(length - lastDrawn[index]!),
        combedSince,
      );
    },

    drawn() {
      lastDrawn = posture();
      combedSince = 0;
    },
  };
}
