"use client";

import { useEffect, useRef } from "react";

import { createPuffBurst, type PuffBurst } from "@/lib/puff/burst";
import { drawPuff, placePuff, type PuffPlacement } from "@/lib/puff/draw";
import { growCoat, type Coat } from "@/lib/puff/model";
import {
  REST_POSE,
  REST_VIEW,
  createPuffMotion,
  type PuffMotion,
} from "@/lib/puff/motion";

/**
 * Puff, live.
 *
 * React owns two empty canvases and nothing else: one for her, and one as big
 * as the cover for when she is all over it. This file listens to the page and
 * tells her what is going on; `motion.ts` decides how she takes it and `draw.ts`
 * draws her.
 *
 * Ten quick pokes are one too many, and she bursts: that is `burst.ts`.
 */

/** Room around her frame for a leaning loop and hair on the move. */
const MARGIN = 0.14;
const PIXEL_RATIO_LIMIT = 2;

const FRAME_MS = 1000 / 60;
/** Phones and tablets: half the frames is still smooth, and kind to them. */
const FRAME_MS_COARSE = 1000 / 30;
/** Pixels she has to move before she is drawn again. Less than this is not seen. */
const LEAST_MOVE = 0.5;

/* A slow machine gets a simpler drawing. It only ever steps down, so she never
   flickers between two levels of detail. */
const SLOW_FRAME_MS = 48;
const SLOW_FRAMES_BEFORE_STEP = 24;
const EFFORT_STEP = 0.6;
const LEAST_EFFORT = 0.35;

/**
 * The pointer's offset is measured against the distance from Puff to the
 * viewport edge on that side, so the whole window maps onto the whole turn
 * instead of saturating a short way past the mascot. The floor keeps a mascot
 * near an edge from snapping to full turn over a few pixels.
 */
const MIN_LOOK_REACH = 220;
/** Below 1 gives the pointer more pull near Puff, where it is looked at. */
const LOOK_CURVE = 0.8;

/** How far a press may wander, in pixels, and still be a tap. */
const TAP_REACH = 12;

/** The moment of the burst that stands for it when nothing may move. */
const STILL_AT = 0.13;
const STILL_FOR_MS = 2600;

/**
 * Maps a pointer offset from Puff onto a look in -limit..limit.
 * `reachNegative` and `reachPositive` are the distances to the viewport edge
 * on either side, so the edge of the window is the edge of the turn.
 */
export function lookAngle(
  offset: number,
  reachNegative: number,
  reachPositive: number,
  limit: number,
): number {
  const reach = Math.max(
    MIN_LOOK_REACH,
    offset < 0 ? reachNegative : reachPositive,
  );
  const amount = Math.min(1, Math.abs(offset) / reach);
  return Math.sign(offset) * amount ** LOOK_CURVE * limit;
}

/**
 * Where the pen is that writes the wordmark, in viewport pixels, or null once
 * it is done. Read from the drawing itself, so the two cannot run apart,
 * whenever this script happens to arrive.
 */
function penTip(strokes: SVGPathElement[]): { x: number; y: number } | null {
  for (const stroke of strokes) {
    /* 0 when a stroke is all there. A whole one is still to come, and the pen
       is on its way through the air to where it starts. */
    const left = Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    if (!(left > 0)) continue;
    /* The strokes sit in a mask, which has no place on the screen; the drawing
       they belong to does. */
    const matrix = stroke.ownerSVGElement?.getScreenCTM();
    if (!matrix) return null;
    const written = Math.max(0, 1 - left) * stroke.getTotalLength();
    const tip = stroke.getPointAtLength(written).matrixTransform(matrix);
    return { x: tip.x, y: tip.y };
  }
  return null;
}

/** Links and buttons keep their clicks to themselves. */
function onControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("a, button") !== null;
}

export function PuffScene({
  anchorId,
  className,
}: {
  /** The square element that says where she stands and how big she is. */
  anchorId: string;
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLCanvasElement>(null);
  const blastRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const mascot = mascotRef.current;
    const blast = blastRef.current;
    const anchor = document.getElementById(anchorId);
    const pen = mascot?.getContext("2d");
    const blastPen = blast?.getContext("2d");
    if (!stage || !mascot || !blast || !anchor || !pen || !blastPen) return;
    const cover = stage.closest<HTMLElement>("[data-cover]") ?? stage;

    const stillPreferred = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const frameMs = coarse ? FRAME_MS_COARSE : FRAME_MS;
    const writing = [
      ...document.querySelectorAll<SVGPathElement>("[data-pen-stroke]"),
    ];

    let size = 0;
    let placed = "";
    let effort = 1;
    let pixelRatio = 1;
    let coat: Coat | null = null;
    let motion: PuffMotion | null = null;
    /* Page coordinates, so scrolling needs no layout read. */
    let centerX = 0;
    let centerY = 0;
    /** Where she stands on the stage. */
    let place: PuffPlacement = { x: 0, y: 0, radius: 1 };

    let frame = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let onScreen = true;

    let pointer: { x: number; y: number } | null = null;
    /** Where the press began that may still turn out to be a tap. */
    let pressed: { x: number; y: number } | null = null;
    let lastScrollY = window.scrollY;

    let burst: PuffBurst | null = null;
    let stillTimer = 0;

    // ---- Drawing.
    function draw() {
      if (!coat) return;
      if (burst) {
        blastPen!.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        blastPen!.clearRect(0, 0, blast!.width, blast!.height);
        burst.draw(blastPen!, place);
        return;
      }
      const still = stillPreferred.matches || !motion;
      pen!.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      pen!.clearRect(0, 0, size * (1 + 2 * MARGIN), size * (1 + 2 * MARGIN));
      drawPuff(
        pen!,
        coat,
        still ? REST_POSE : motion!.pose,
        still ? REST_VIEW : motion!.view,
        placePuff(size, size * MARGIN, size * MARGIN),
        still ? undefined : motion!.combed,
      );
      motion?.drawn();
      /* The still picture under her has done its job. */
      anchor!.dataset.puffLive = "";
    }

    function grow() {
      coat = growCoat(size * effort);
      motion = createPuffMotion(coat);
      motion.land();
    }

    function resize() {
      const stageBox = stage!.getBoundingClientRect();
      const box = anchor!.getBoundingClientRect();
      if (box.width < 1) return;
      const left = box.left - stageBox.left - box.width * MARGIN;
      const top = box.top - stageBox.top - box.width * MARGIN;
      /* Watching the page starts with a report of how everything stands. */
      const standing = [
        left,
        top,
        box.width,
        stageBox.width,
        stageBox.height,
        window.devicePixelRatio,
        effort,
      ].join();
      if (standing === placed) return;
      placed = standing;

      const grown = Math.abs(box.width - size) > size * 0.12;
      size = box.width;
      if (grown) {
        grow();
        /* The pieces are cut to the size she was. */
        endBurst();
      }
      place = placePuff(size, box.left - stageBox.left, box.top - stageBox.top);
      centerX = place.x + stageBox.left + window.scrollX;
      centerY = place.y + stageBox.top + window.scrollY;

      pixelRatio =
        effort < 1
          ? 1
          : Math.min(window.devicePixelRatio || 1, PIXEL_RATIO_LIMIT);
      const across = size * (1 + 2 * MARGIN);
      mascot!.width = mascot!.height = Math.round(across * pixelRatio);
      mascot!.style.width = mascot!.style.height = `${across}px`;
      mascot!.style.left = `${left}px`;
      mascot!.style.top = `${top}px`;
      mascot!.hidden = burst !== null;
      if (burst) sizeBlast();
      draw();
    }

    function sizeBlast() {
      blast!.width = Math.round(stage!.clientWidth * pixelRatio);
      blast!.height = Math.round(stage!.clientHeight * pixelRatio);
    }

    // ---- Time.
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const elapsed = now - lastFrame;
      /* Things that fly need every frame there is, on a phone as well. */
      if (elapsed < (burst ? FRAME_MS : frameMs) - 2 || !motion) return;
      lastFrame = now;

      if (writing.length > 0) {
        const tip = penTip(writing);
        if (tip) aimAt(tip.x, tip.y);
        else {
          writing.length = 0;
          /* The last stroke comes down on her ear. */
          motion.land();
          lookAround();
        }
      }

      motion.step(elapsed / 1000);
      if (burst) {
        burst.step(elapsed / 1000);
        if (burst.over) endBurst();
        draw();
        return;
      }
      if (motion.moved() * placePuff(size).radius >= LEAST_MOVE) draw();

      if (elapsed < 250) slowFrames += elapsed > SLOW_FRAME_MS ? 1 : -slowFrames;
      if (slowFrames >= SLOW_FRAMES_BEFORE_STEP && effort > LEAST_EFFORT) {
        slowFrames = 0;
        effort *= EFFORT_STEP;
        grow();
        resize();
      }
    }

    function play() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (stillPreferred.matches) draw();
      else if (onScreen && !document.hidden) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    /** Less motion, or more again: either way she starts out in one piece. */
    function onPreference() {
      endBurst();
      play();
    }

    // ---- What happens around her.
    function lookAround() {
      if (pointer) aimAt(pointer.x, pointer.y);
      else motion?.look(null);
    }

    function aimAt(clientX: number, clientY: number) {
      if (burst) {
        burst.look(onHer(clientX, clientY));
        return;
      }
      const x = centerX - window.scrollX;
      const y = centerY - window.scrollY;
      motion?.look({
        x: lookAngle(clientX - x, x, window.innerWidth - x, 1),
        y: lookAngle(clientY - y, y, window.innerHeight - y, 1),
      });
    }

    /** A point on the screen in body radii from her middle, `y` upwards. */
    function onHer(clientX: number, clientY: number) {
      const { radius } = placePuff(size);
      return {
        x: (clientX + window.scrollX - centerX) / radius,
        y: -(clientY + window.scrollY - centerY) / radius,
      };
    }

    function touches(clientX: number, clientY: number): boolean {
      const { x, y } = onHer(clientX, clientY);
      return Math.hypot(x, y) < 1.15;
    }

    function onPointerMove(event: PointerEvent) {
      const from = pointer;
      pointer = { x: event.clientX, y: event.clientY };
      if (stillPreferred.matches) return;
      if (writing.length === 0) aimAt(event.clientX, event.clientY);
      if (!from) return;
      const before = onHer(from.x, from.y);
      const after = onHer(event.clientX, event.clientY);
      const by = [after.x - before.x, after.y - before.y] as const;
      if (burst) burst.stir(after.x, after.y, ...by);
      else if (touches(event.clientX, event.clientY)) {
        motion?.stroke(after.x, after.y, ...by);
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (!event.isPrimary) return;
      if (event.pointerType !== "mouse") {
        pointer = { x: event.clientX, y: event.clientY };
        aimAt(event.clientX, event.clientY);
      }
      if (event.button !== 0 || onControl(event.target)) return;
      pressed = { x: event.clientX, y: event.clientY };
    }

    /* Taps are read from the pointer, because Safari on a phone only sends a
       click to things it takes for controls. */
    function onPointerUp(event: PointerEvent) {
      const wandered =
        pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
      if (
        wandered !== null &&
        wandered < TAP_REACH &&
        !burst &&
        touches(event.clientX, event.clientY) &&
        motion?.poke()
      ) {
        startBurst();
      }
      release(event);
    }

    function release(event: PointerEvent) {
      pressed = null;
      /* A lifted finger leaves nothing to look at. */
      if (event.pointerType !== "mouse") leave();
    }

    function leave() {
      pressed = null;
      pointer = null;
      if (burst) burst.look(null);
      else motion?.look(null);
    }

    function onPointerOut(event: PointerEvent) {
      if (event.relatedTarget === null) leave();
    }

    function onScroll() {
      const moved = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      if (!onScreen || stillPreferred.matches) return;
      motion?.gust(0, moved * 0.02);
      if (pointer && writing.length === 0) aimAt(pointer.x, pointer.y);
    }

    // ---- One poke too many.
    function startBurst() {
      const paper = cover.getBoundingClientRect();
      const topLeft = onHer(paper.left, stage!.getBoundingClientRect().top);
      const bottomRight = onHer(paper.right, paper.bottom);
      burst = createPuffBurst({
        coat: coat!,
        motion: motion!,
        effort,
        room: {
          left: topLeft.x,
          right: bottomRight.x,
          top: topLeft.y,
          bottom: bottomRight.y,
        },
        /* Fluff comes to lie on the buttons, too. */
        ledges: [...cover.querySelectorAll("a")].map((link) => {
          const { left, right, top } = link.getBoundingClientRect();
          const { x, y } = onHer(left, top);
          return { left: x, right: onHer(right, top).x, y };
        }),
        onBang: () => {
          if (!stillPreferred.matches) cover.dataset.puffBang = "";
        },
      });
      stage!.dataset.puffMode = "burst";
      mascot!.hidden = true;
      blast!.hidden = false;
      sizeBlast();
      if (stillPreferred.matches) {
        /* One picture of it, and then she is back. */
        while (burst.age < STILL_AT) burst.step(1 / 60);
        stillTimer = window.setTimeout(() => {
          endBurst();
          draw();
        }, STILL_FOR_MS);
      }
      draw();
    }

    function endBurst() {
      if (!burst) return;
      window.clearTimeout(stillTimer);
      burst = null;
      motion?.calm();
      lookAround();
      delete stage!.dataset.puffMode;
      delete cover.dataset.puffBang;
      mascot!.hidden = false;
      blast!.hidden = true;
      /* A canvas as big as the cover is worth giving back. */
      blast!.width = blast!.height = 0;
    }

    const resized = new ResizeObserver(resize);
    resized.observe(stage);
    resized.observe(anchor);
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry!.isIntersecting;
      play();
    });
    seen.observe(anchor);

    resize();
    play();
    const passive = { passive: true };
    window.addEventListener("pointermove", onPointerMove, passive);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp, passive);
    window.addEventListener("pointercancel", release, passive);
    window.addEventListener("pointerout", onPointerOut, passive);
    window.addEventListener("blur", leave);
    window.addEventListener("scroll", onScroll, passive);
    document.addEventListener("visibilitychange", play);
    stillPreferred.addEventListener("change", onPreference);

    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("blur", leave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", play);
      stillPreferred.removeEventListener("change", onPreference);
      endBurst();
      delete anchor.dataset.puffLive;
    };
  }, [anchorId]);

  return (
    <div
      ref={stageRef}
      role="img"
      aria-label="Puff, HAM's round furry mascot, with two dark eyes and a red marker loop curling from her head."
      className={`pointer-events-none select-none ${className ?? ""}`}
    >
      {/* Shown once it is in its place, so that nothing jumps. */}
      <canvas ref={mascotRef} hidden className="absolute" />
      <canvas ref={blastRef} hidden className="absolute inset-0 h-full w-full" />
    </div>
  );
}
