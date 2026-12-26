import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GET, generateStaticParams } from "@/app/puff/[file]/route";
import { PuffPrint } from "@/components/puff-print";
import { lookAngle } from "@/components/puff-scene";
import { createPuffBurst, type Room } from "@/lib/puff/burst";
import {
  drawPuff,
  placePuff,
  type PuffPen,
  type PuffPose,
  type PuffView,
} from "@/lib/puff/draw";
import { FLOOR, PUFF_COLORS, growCoat } from "@/lib/puff/model";
import {
  POKES_TO_BURST,
  REST_POSE,
  REST_VIEW,
  createPuffMotion,
} from "@/lib/puff/motion";
import { PUFF_STILLS, type PuffStillId } from "@/lib/puff/poses";
import { puffSvg } from "@/lib/puff/svg";

/*
 * Puff is code all the way down: a model, a pose and a pen. A pen that only
 * takes notes is enough to check that she keeps the traits her brand document
 * asks for, from any side and at any size.
 */

type Point = readonly [x: number, y: number];

/** Points on one ellipse: where it starts, and three for each quarter. */
const ELLIPSE = 13;

interface Drawing {
  fills: { color: string; points: Point[] }[];
  place: ReturnType<typeof placePuff>;
}

function notes() {
  const fills: Drawing["fills"] = [];
  let points: Point[] = [];
  const note = (...values: number[]) => {
    for (let index = 0; index < values.length; index += 2) {
      points.push([values[index]!, values[index + 1]!]);
    }
  };
  const pen: PuffPen = {
    fillStyle: "",
    beginPath: () => {
      points = [];
    },
    moveTo: note,
    lineTo: note,
    quadraticCurveTo: note,
    bezierCurveTo: note,
    closePath: () => {},
    fill() {
      fills.push({ color: String(this.fillStyle), points: [...points] });
    },
  };
  return { fills, pen };
}

function sketch(
  pose: Partial<PuffPose> = {},
  view: Partial<PuffView> = {},
  size = 640,
): Drawing {
  const { fills, pen } = notes();
  const place = placePuff(size);
  drawPuff(
    pen,
    growCoat(size),
    { ...REST_POSE, ...pose },
    { yaw: 0, pitch: 0, ...view },
    place,
  );
  return { fills, place };
}

function box(points: readonly Point[]) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return { left, right, top, bottom, x: (left + right) / 2, y: (top + bottom) / 2 };
}

/** Each open eye with the two lights in it, found by the glow inside. */
function eyes({ fills }: Drawing) {
  return fills.flatMap(({ color }, index) => {
    if (color !== PUFF_COLORS.eyeGlow) return [];
    const lights = fills[index + 2]!;
    return [
      {
        eye: box(fills[index - 1]!.points),
        light: box(lights.points.slice(0, ELLIPSE)),
        lightColor: lights.color,
      },
    ];
  });
}

const SIDES: Partial<PuffView>[] = [
  { yaw: 0 },
  { yaw: -0.5, pitch: 0.2, tilt: 0.1 },
  { yaw: 0.5, pitch: -0.2, tilt: -0.1 },
];

describe("Puff, drawn", () => {
  it("grows the same coat every time", () => {
    expect(sketch().fills).toEqual(sketch().fills);
  });

  it("only ever uses her own colours", () => {
    const { ink, coat, marker, markerCrossing, eyeGlow } = PUFF_COLORS;
    const hers = new Set([ink, ...coat, marker, markerCrossing, eyeGlow]);
    for (const { color } of sketch({}, { yaw: 0.3 }).fills) {
      expect(hers).toContain(color);
    }
  });

  it("keeps the red to the loop, above her head", () => {
    for (const view of SIDES) {
      const { fills, place } = sketch({}, view);
      const red = fills.filter(({ color }) => color === PUFF_COLORS.marker);
      expect(red.length).toBeGreaterThan(0);
      for (const { points } of red) {
        expect(box(points).bottom).toBeLessThan(place.y - place.radius * 0.5);
      }
    }
  });

  it("is wider than she is tall", () => {
    const { fills, place } = sketch();
    /* The bare body is the one ellipse around her middle. */
    const body = fills.find(
      ({ points }) =>
        points.length === ELLIPSE &&
        Math.abs(box(points).y - place.y) < place.radius * 0.05 &&
        box(points).right - box(points).left > place.radius,
    )!;
    const { left, right, top, bottom } = box(body.points);
    expect(right - left).toBeGreaterThan((bottom - top) * 1.05);
  });

  it("lights both eyes from the same side, wherever she turns", () => {
    for (const view of SIDES) {
      const found = eyes(sketch({}, view));
      expect(found).toHaveLength(2);
      for (const { eye, light, lightColor } of found) {
        expect(lightColor).toBe(PUFF_COLORS.coat[0]);
        expect(light.x).toBeLessThan(eye.x);
        expect(light.y).toBeLessThan(eye.y);
      }
    }
  });

  it("moves her eyes without moving her face", () => {
    const [left, right] = eyes(sketch());
    const [leftAfter, rightAfter] = eyes(sketch({ gazeX: 0.06 }));
    expect(leftAfter!.eye.x).toBeGreaterThan(left!.eye.x + 5);
    expect(rightAfter!.eye.x).toBeGreaterThan(right!.eye.x + 5);
  });

  it("has no light in a shut eye", () => {
    for (const lids of ["rest", "smile", "squeeze"] as const) {
      expect(eyes(sketch({ blink: 0, lids }))).toEqual([]);
    }
  });

  it("stands on the same ground however hard she is pressed", () => {
    const ground = (squash: number) => {
      const { fills, place } = sketch({ squash });
      return (box(fills[0]!.points).bottom - place.y) / place.radius;
    };
    expect(ground(0.9)).toBeCloseTo(ground(0), 1);
    expect(ground(-0.3)).toBeCloseTo(ground(0), 1);
  });

  it("gets a simpler coat and a heavier pen the smaller she is drawn", () => {
    const small = growCoat(48);
    const large = growCoat(640);
    expect(small.tufts).toBeLessThan(large.tufts / 5);
    expect(small.line).toBeGreaterThan(large.line * 3);
  });
});

describe("Puff's still pictures", () => {
  const poses = Object.keys(PUFF_STILLS) as PuffStillId[];

  it.each(poses)("fits %s inside its frame", (pose) => {
    const { fills } = sketch(PUFF_STILLS[pose].pose, PUFF_STILLS[pose].view, 240);
    const drawn = box(fills.flatMap(({ points }) => points));
    expect(drawn.left).toBeGreaterThan(0);
    expect(drawn.top).toBeGreaterThan(0);
    expect(drawn.right).toBeLessThan(240);
    expect(drawn.bottom).toBeLessThan(240);
  });

  it("serves every pose as a small SVG file", async () => {
    expect(generateStaticParams()).toEqual(
      poses.map((pose) => ({ file: `${pose}.svg` })),
    );
    for (const params of generateStaticParams()) {
      const response = await GET(new Request("https://puff.test"), {
        params: Promise.resolve(params),
      });
      const svg = await response.text();
      expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
      expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
      expect(svg.length).toBeLessThan(45_000);
    }
  });

  it("draws the same shapes with the SVG pen as with a canvas", () => {
    const { pose, view } = PUFF_STILLS.hello;
    const colors = [...puffSvg(pose, view, 240).matchAll(/fill="([^"]+)"/g)];
    expect(colors.map(([, color]) => color)).toEqual(
      sketch(pose, view, 240).fills.map(({ color }) => color),
    );
  });

  it("is decoration until it is given something to say", () => {
    expect(renderToStaticMarkup(PuffPrint({ pose: "up" }))).toMatch(
      /src="\/puff\/up\.svg" alt=""/,
    );
    expect(
      renderToStaticMarkup(PuffPrint({ pose: "asleep", label: "Puff, asleep" })),
    ).toContain('alt="Puff, asleep"');
  });
});

describe("Puff, moving", () => {
  const start = () => {
    const motion = createPuffMotion(growCoat(120), () => 0.5);
    const wait = (seconds: number) => {
      for (let step = 0; step < seconds * 60; step++) motion.step(1 / 60);
    };
    return { motion, wait };
  };

  it("turns towards what she is shown", () => {
    const { motion, wait } = start();
    motion.look({ x: 1, y: 1 });
    wait(1.2);
    expect(motion.view.yaw).toBeGreaterThan(0.35);
    expect(motion.view.pitch).toBeGreaterThan(0.15);
    motion.look({ x: -1, y: -1 });
    wait(1.2);
    expect(motion.view.yaw).toBeLessThan(-0.35);
    expect(motion.view.pitch).toBeLessThan(-0.15);
  });

  it("is pressed down by a poke, screws up her eyes, and gets over it", () => {
    const { motion, wait } = start();
    motion.poke();
    wait(0.1);
    expect(motion.pose.squash).toBeGreaterThan(0.3);
    expect(motion.pose.lids).toBe("squeeze");
    expect(motion.pose.blink).toBeLessThan(0.3);
    wait(1.8);
    expect(Math.abs(motion.pose.squash)).toBeLessThan(0.06);
    expect(motion.pose.blink).toBeCloseTo(1, 1);
  });

  it("feels every poke, however quickly they follow", () => {
    const { motion, wait } = start();
    for (let poke = 0; poke < 12; poke++) {
      motion.poke();
      let pressed = 0;
      for (let step = 0; step < 9; step++) {
        wait(1 / 60);
        pressed = Math.max(pressed, motion.pose.squash);
      }
      expect(pressed).toBeGreaterThan(0.35);
      expect(motion.pose.lids).toBe("squeeze");
      expect(motion.pose.blink).toBeLessThan(0.1);
    }
  });

  it("shuts her eyes happily while she is stroked", () => {
    const { motion, wait } = start();
    for (let stroke = 0; stroke < 40; stroke++) {
      motion.stroke(0, 0.3, stroke % 2 ? 0.2 : -0.2, 0);
      wait(1 / 60);
    }
    expect(motion.pose.lids).toBe("smile");
    expect(motion.pose.blink).toBeLessThan(0.1);
    wait(3);
    expect(motion.pose.lids).toBe("rest");
  });

  it("enjoys gentle strokes without blinking in and out of it", () => {
    const { motion, wait } = start();
    wait(0.1);
    let from = -0.7;
    let changes = 0;
    let lids = motion.pose.lids;
    expect(lids).toBe("rest");
    for (let step = 1; step <= 5 * 60; step++) {
      /* There and back in a bit more than a second. */
      const to = -0.7 * Math.cos((step / 60) * 0.75 * 2 * Math.PI);
      motion.stroke(to, 0.3, to - from, 0);
      from = to;
      wait(1 / 60);
      if (motion.pose.lids !== lids) changes += 1;
      lids = motion.pose.lids;
    }
    expect(lids).toBe("smile");
    expect(changes).toBe(1);
  });

  it("does not take a pointer that passes over her for a stroke", () => {
    const { motion, wait } = start();
    for (let step = 0; step < 12; step++) {
      motion.stroke(-1.15 + step * 0.19, 0, 0.19, 0);
      wait(1 / 60);
      expect(motion.pose.lids).not.toBe("smile");
    }
  });

  it("lets a hand comb her coat no further than hair reaches", () => {
    const { motion, wait } = start();
    for (let stroke = 0; stroke < 200; stroke++) motion.stroke(0, 0, 0.5, 0.5);
    const pushed = Math.max(...motion.combed.map(Math.abs));
    expect(pushed).toBeGreaterThan(0.1);
    expect(pushed).toBeLessThan(0.2);
    wait(4);
    expect(Math.max(...motion.combed.map(Math.abs))).toBeLessThan(0.01);
  });

  it("dozes off when nothing happens, and wakes when something does", () => {
    const { motion, wait } = start();
    wait(47);
    expect(motion.pose.blink).toBeLessThan(0.05);
    motion.look({ x: 0, y: 0 });
    wait(0.5);
    expect(motion.pose.blink).toBeGreaterThan(0.9);
  });

  it("does not jump after a long pause", () => {
    const { motion } = start();
    motion.poke();
    motion.step(600);
    for (const value of [motion.pose.squash, motion.pose.loopX, motion.view.yaw]) {
      expect(Math.abs(value!)).toBeLessThan(1.01);
    }
  });

  it("knows when there is something new to draw", () => {
    const { motion } = start();
    const drawings = (seconds: number, before?: () => void) => {
      let count = 0;
      for (let step = 0; step < seconds * 60; step++) {
        before?.();
        motion.step(1 / 60);
        if (motion.moved() * 200 < 0.5) continue;
        motion.drawn();
        expect(motion.moved()).toBe(0);
        count += 1;
      }
      return count / seconds;
    };
    /* Breathing takes a few drawings, being looked at and stroked all of them. */
    motion.look({ x: 0, y: 0 });
    drawings(3);
    expect(drawings(5)).toBeGreaterThan(5);
    expect(drawings(5)).toBeLessThan(35);
    motion.look({ x: 1, y: 0 });
    expect(drawings(0.3)).toBeGreaterThan(55);
    expect(drawings(0.3, () => motion.stroke(0, 0, 0.1, 0))).toBeGreaterThan(55);
  });

  it("starts out the way she is drawn when nothing may move", () => {
    const { motion } = start();
    expect(motion.pose).toMatchObject(REST_POSE);
    expect(motion.view).toMatchObject(REST_VIEW);
  });
});

describe("Puff, poked again and again", () => {
  const start = () => {
    const motion = createPuffMotion(growCoat(120), () => 0.5);
    const wait = (seconds: number) => {
      for (let step = 0; step < seconds * 60; step++) motion.step(1 / 60);
    };
    return { motion, wait };
  };

  it("has had enough at the tenth quick poke", () => {
    const { motion, wait } = start();
    for (let poke = 1; poke < POKES_TO_BURST; poke++) {
      expect(motion.poke()).toBe(false);
      wait(0.2);
    }
    expect(motion.poke()).toBe(true);
    motion.calm();
    expect(motion.poke()).toBe(false);
  });

  it("shows how much she has had, and forgets it when left alone", () => {
    const { motion, wait } = start();
    let before = 0;
    for (let poke = 1; poke < POKES_TO_BURST; poke++) {
      motion.poke();
      wait(0.7);
      expect(motion.pose.swell).toBeGreaterThan(before);
      expect(motion.pose.bristle).toBeGreaterThan(0);
      before = motion.pose.swell!;
    }
    wait(9);
    expect(motion.pose.swell).toBeCloseTo(0, 2);
    for (let poke = 1; poke < POKES_TO_BURST; poke++) {
      expect(motion.poke()).toBe(false);
    }
  });
});

describe("Puff in pieces", () => {
  const ROOMS: Record<string, Room> = {
    "a wide window": { left: -5.4, right: 1.44, top: 2.9, bottom: -1.41 },
    "a phone": { left: -1.56, right: 1.56, top: 5.5, bottom: -1.3 },
    "a short phone": { left: -1.6, right: 1.6, top: 4.4, bottom: -0.7 },
  };
  const everyRoom = Object.entries(ROOMS);
  const place = { x: 600, y: 400, radius: 80 };

  const goToPieces = (room = ROOMS["a wide window"]!) => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const coat = growCoat(240);
    const motion = createPuffMotion(coat, random);
    let bangs = 0;
    const burst = createPuffBurst({
      coat,
      motion,
      room,
      random,
      onBang: () => {
        bangs += 1;
      },
    });
    const wait = (seconds: number, meanwhile?: () => void) => {
      for (let step = 0; step < seconds * 60; step++) {
        meanwhile?.();
        motion.step(1 / 60);
        burst.step(1 / 60);
      }
    };
    const picture = (): Drawing => {
      const { fills, pen } = notes();
      burst.draw(pen, place);
      return { fills, place };
    };
    return { burst, coat, motion, picture, wait, bangs: () => bangs };
  };

  it("holds her breath and then goes off, once", () => {
    const { burst, bangs, wait } = goToPieces();
    wait(0.5);
    expect(burst.age).toBeLessThan(0);
    expect(bangs()).toBe(0);
    wait(0.2);
    expect(bangs()).toBe(1);
    wait(7);
    expect(bangs()).toBe(1);
  });

  it.each(everyRoom)("fills %s with fluff that is all hers", (_, room) => {
    const { picture, wait } = goToPieces(room);
    wait(1.8);
    const { fills } = picture();
    const { ink, coat, marker, markerCrossing, eyeGlow } = PUFF_COLORS;
    const hers = new Set([ink, ...coat, marker, markerCrossing, eyeGlow]);
    for (const { color } of fills) expect(hers).toContain(color);
    const spread = box(fills.flatMap(({ points }) => points));
    const wide = (room.right - room.left) * place.radius;
    const tall = (room.top - room.bottom) * place.radius;
    expect(spread.right - spread.left).toBeGreaterThan(wide * 0.8);
    expect(spread.bottom - spread.top).toBeGreaterThan(tall * 0.8);
  });

  it.each(everyRoom)("lets both eyes come to rest in %s", (_, room) => {
    const { picture, wait } = goToPieces(room);
    wait(0.6 + 2.2);
    const found = eyes(picture());
    expect(found).toHaveLength(2);
    for (const { eye } of found) {
      expect(eye.left).toBeGreaterThan(place.x + room.left * place.radius);
      expect(eye.right).toBeLessThan(place.x + room.right * place.radius);
      expect(eye.bottom).toBeLessThan(place.y - FLOOR * place.radius);
      expect(eye.top).toBeGreaterThan(place.y);
    }
  });

  it("pulls herself together until nothing is missing", () => {
    const { burst, coat, motion, picture, wait } = goToPieces();
    let seconds = 0;
    while (!burst.over && seconds < 20) {
      wait(0.1);
      seconds += 0.1;
    }
    expect(seconds).toBeLessThan(7);
    const whole = notes();
    drawPuff(whole.pen, coat, motion.pose, motion.view, place, motion.combed);
    const again = picture().fills;
    expect(again.map(({ color }) => color)).toEqual(
      whole.fills.map(({ color }) => color),
    );
    again.forEach(({ points }, index) => {
      const should = box(whole.fills[index]!.points);
      expect(box(points).x).toBeCloseTo(should.x, 0);
      expect(box(points).y).toBeCloseTo(should.y, 0);
    });
  });

  it("stays in pieces while someone plays with them, but not for ever", () => {
    const { burst, wait } = goToPieces();
    wait(2);
    const play = () => burst.stir(-2, 0.5, 0.1, 0.05);
    wait(5, play);
    /* Left alone she would have been whole by now. */
    expect(burst.over).toBe(false);
    wait(8, play);
    expect(burst.over).toBe(true);
  });

  it("does not wait for a hand that only rests on them", () => {
    const { burst, wait } = goToPieces();
    wait(7, () => burst.stir(-2, 0.5, 0, 0));
    expect(burst.over).toBe(true);
  });

  it("never loses a piece to a number that is none", () => {
    const { burst, picture, wait } = goToPieces(ROOMS["a phone"]);
    burst.look({ x: 0, y: 0 });
    while (!burst.over) {
      wait(0.15, () => burst.stir(0, 0, 0, 0));
      for (const { points } of picture().fills) {
        expect(points.flat().every(Number.isFinite)).toBe(true);
      }
    }
  });

  it("comes apart into less on a machine that has trouble", () => {
    const count = (effort: number) => {
      const coat = growCoat(120);
      const motion = createPuffMotion(coat, () => 0.5);
      let seed = 7;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const burst = createPuffBurst({ coat, motion, room: ROOMS["a phone"]!, effort, random });
      for (let step = 0; step < 90; step++) burst.step(1 / 60);
      const { fills, pen } = notes();
      burst.draw(pen, place);
      return fills.reduce((sum, { points }) => sum + points.length, 0);
    };
    expect(count(0.4)).toBeLessThan(count(1) * 0.7);
  });
});

describe("Puff's gaze rig", () => {
  it("maps the viewport edge on each side to the full turn", () => {
    expect(lookAngle(0, 900, 400, 0.5)).toBe(0);
    expect(lookAngle(-900, 900, 400, 0.5)).toBeCloseTo(-0.5);
    expect(lookAngle(400, 900, 400, 0.5)).toBeCloseTo(0.5);
    expect(lookAngle(2000, 900, 400, 0.5)).toBeCloseTo(0.5);
  });

  it("keeps responding across the page instead of saturating near Puff", () => {
    const near = lookAngle(-300, 1100, 340, 0.5);
    const far = lookAngle(-800, 1100, 340, 0.5);
    expect(Math.abs(near)).toBeLessThan(0.5);
    expect(Math.abs(far)).toBeGreaterThan(Math.abs(near));
  });

  it("does not snap to full turn when Puff sits near an edge", () => {
    expect(lookAngle(40, 900, 10, 0.5)).toBeLessThan(0.25);
  });
});
