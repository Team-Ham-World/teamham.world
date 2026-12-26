import type { PuffPose, PuffView } from "@/lib/puff/draw";

interface PuffStill {
  /** What she is doing, for a picker and for whoever cannot see the picture. */
  readonly label: string;
  readonly pose: PuffPose;
  readonly view: PuffView;
}

const REST: PuffPose = { bob: 0, squash: 0, blink: 1 };

/**
 * Puff holding still, for the places that show one picture of the mascot
 * instead of the live one. Every pose is only a different set of numbers for
 * the same drawing, so she cannot drift off-character.
 *
 * Member pages store these ids. Keep them.
 */
export const PUFF_STILLS = {
  hello: {
    label: "Saying hello",
    pose: { ...REST, gazeX: 0.01 },
    view: { yaw: -0.12, pitch: 0, tilt: 0.05 },
  },
  left: {
    label: "Looking left",
    pose: { ...REST, gazeX: -0.06, gazeY: 0.01, loopX: 0.06 },
    view: { yaw: -0.46, pitch: 0.02, tilt: -0.03 },
  },
  right: {
    label: "Looking right",
    pose: { ...REST, gazeX: 0.06, gazeY: 0.01, loopX: -0.06 },
    view: { yaw: 0.46, pitch: 0.02, tilt: 0.03 },
  },
  up: {
    label: "Looking up",
    pose: { ...REST, gazeX: 0.02, gazeY: 0.05 },
    view: { yaw: 0.14, pitch: -0.24, tilt: 0.04 },
  },
  asleep: {
    label: "Asleep",
    pose: { ...REST, blink: 0, squash: 0.34, loopX: 0.16, loopY: -0.1 },
    view: { yaw: 0.1, pitch: 0.12, tilt: 0.05 },
  },
  squished: {
    label: "Squished",
    pose: { ...REST, blink: 0, lids: "squeeze", squash: 0.9 },
    view: { yaw: -0.06, pitch: 0.04 },
  },
  /** Looking back up the page from behind an edge. */
  peek: {
    label: "Peeking",
    pose: { ...REST, gazeX: -0.05, gazeY: 0.05 },
    view: { yaw: -0.32, pitch: -0.12, tilt: -0.06 },
  },
} as const satisfies Record<string, PuffStill>;

export type PuffStillId = keyof typeof PUFF_STILLS;
