import type { CSSProperties, ReactElement } from "react";

import type { MemberStickerId } from "@/lib/members/v2/look";

/*
 * One sheet of stickers.
 *
 * They are printed things stuck onto a page, so unlike everything else on a
 * member page they keep their own colours on every paper: flat fills, one ink
 * line, a white edge where the die cut around them. Six fills in all, so any
 * two of them look like they came off the same sheet.
 */
const INK = "#1c1a17";
const WHITE = "#fffdf6";
const RED = "#d93625";
const BLUE = "#2f62e0";
const YELLOW = "#ffc53d";
const GREEN = "#4b9a55";
const PINK = "#ff9db5";
const ORANGE = "#f2792b";

interface StickerArt {
  /** The outline the die followed, filled in the main colour. */
  readonly cut: string;
  readonly fill: string;
  /** Everything drawn on top of it. */
  readonly art?: ReactElement;
}

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

const PETALS = [0, 60, 120, 180, 240, 300]
  .map((angle) => {
    const radians = (angle * Math.PI) / 180;
    return circle(
      Math.round((32 + Math.sin(radians) * 15.5) * 10) / 10,
      Math.round((32 - Math.cos(radians) * 15.5) * 10) / 10,
      10,
    );
  })
  .join("");

const NOTES = `${ellipse(16.5, 48, 10.5, 8.5)}${ellipse(45.5, 43, 10.5, 8.5)}M20 48V13.5L56 6.5V43H48.5V22.5L27 27V48Z`;

const STICKERS: Record<MemberStickerId, StickerArt> = {
  star: {
    cut: "M32 5.5 40 23.2 59 25.3 44.8 38 48.8 56.8 32 47.1 15.2 56.8 19.2 38 5 25.3 24 23.2Z",
    fill: YELLOW,
    art: (
      <>
        <path d="M25.5 32v3.4M38.5 32v3.4" />
        <path d="M27.6 39.2c2.4 2.6 6.4 2.6 8.8 0" />
      </>
    ),
  },
  heart: {
    cut: "M32 56.5C19.5 47.5 6.5 37 6.5 23 6.5 14.2 13 8.5 20.3 8.5 25.8 8.5 30 11.4 32 16 34 11.4 38.2 8.5 43.7 8.5 51 8.5 57.5 14.2 57.5 23 57.5 37 44.5 47.5 32 56.5Z",
    fill: RED,
    art: (
      <path
        d="M14 23.5c.2-4.4 2.8-7.2 6.6-7.6"
        stroke={WHITE}
        strokeWidth="3.4"
      />
    ),
  },
  bolt: {
    cut: "M36.5 4.5 11.5 35.5H27L22 59.5 52.5 26.5H36.5L44 4.5Z",
    fill: YELLOW,
    art: <path d="M33 11.5 20 28.5" stroke={WHITE} strokeWidth="3.2" />,
  },
  smiley: {
    cut: circle(32, 32, 25.5),
    fill: YELLOW,
    art: (
      <>
        <path
          d={ellipse(23.5, 26.5, 2.6, 4.2) + ellipse(40.5, 26.5, 2.6, 4.2)}
          fill={INK}
          stroke="none"
        />
        <path d="M17.5 36.5C21 49 43 49 46.5 36.5" strokeWidth="3" />
      </>
    ),
  },
  eyes: {
    cut: ellipse(19.5, 32, 13.5, 19) + ellipse(44.5, 32, 13.5, 19),
    fill: WHITE,
    art: (
      <>
        <path
          d={ellipse(23.5, 36, 6.4, 8.6) + ellipse(48.5, 36, 6.4, 8.6)}
          fill={INK}
          stroke="none"
        />
        <path
          d={circle(25.8, 32.4, 2.2) + circle(50.8, 32.4, 2.2)}
          fill={WHITE}
          stroke="none"
        />
      </>
    ),
  },
  flower: {
    cut: PETALS,
    fill: PINK,
    art: (
      <>
        <path d={circle(32, 32, 9.5)} fill={YELLOW} />
        <path d="M28.7 30.4v1.6M35.3 30.4v1.6M29 35.2c1.8 1.7 4.2 1.7 6 0" />
      </>
    ),
  },
  mushroom: {
    cut: "M5.5 34C5.5 17.5 17.5 6.5 32 6.5S58.5 17.5 58.5 34C58.5 38.4 54.5 39.5 50.5 39.5H42.5C42.5 47 45.5 50.5 45.5 54.5 45.5 58.6 40 59.5 32 59.5S18.5 58.6 18.5 54.5C18.5 50.5 21.5 47 21.5 39.5H13.5C9.5 39.5 5.5 38.4 5.5 34Z",
    fill: RED,
    art: (
      <>
        <path
          d="M21.5 39.5C21.5 47 18.5 50.5 18.5 54.5 18.5 58.6 24 59.5 32 59.5S45.5 58.6 45.5 54.5C45.5 50.5 42.5 47 42.5 39.5Z"
          fill={WHITE}
        />
        <path
          d={
            ellipse(20, 24, 5, 5.8) +
            ellipse(39.5, 17, 6, 5) +
            ellipse(48, 30.5, 4, 3.6) +
            ellipse(31, 32, 3.6, 3)
          }
          fill={WHITE}
          strokeWidth="1.8"
        />
        <path d="M27.5 47.5v2.8M36.5 47.5v2.8" />
      </>
    ),
  },
  cherry: {
    cut: `${circle(18, 46, 12)}${circle(46, 42.5, 12)}M18 34C22 24 30 13 40 8 41.5 18 44.5 25 46 30.5L40 34 34 26 24 38ZM39 9C44 2.5 54 2 61 6.5 56.5 14.5 47 17 39 9Z`,
    fill: "none",
    art: (
      <>
        <path d="M18.5 35.5C22 24.5 30.5 13.5 40 8.5 40.5 17 43 25 45.6 31.5" strokeWidth="3" />
        <path d="M39 9C44 2.5 54 2 61 6.5 56.5 14.5 47 17 39 9Z" fill={GREEN} />
        <path d={circle(18, 46, 12) + circle(46, 42.5, 12)} fill={RED} />
        <path
          d="M11.6 44.5c.6-2.7 2.2-4.4 4.6-5M39.6 41c.6-2.7 2.2-4.4 4.6-5"
          stroke={WHITE}
          strokeWidth="2.8"
        />
      </>
    ),
  },
  leaf: {
    cut: "M11 55.5C2.5 32.5 19.5 9.5 57.5 7 59 39 38 60.5 16.5 52L11.5 59.5 7.5 57Z",
    fill: GREEN,
    art: (
      <>
        <path d="M10 57.5C17 44 28 31.5 42.5 21.5" />
        <path d="M21.5 42.5 20 31M30 33.5 29 21M21.5 42.5l12 1.5M30 33.5l13.5.5" />
      </>
    ),
  },
  gamepad: {
    cut: "M18.5 18.5H45.5C55.5 18.5 60.5 28.5 60.5 41 60.5 49.5 54.5 52.5 49 48L42.5 42H21.5L15 48C9.5 52.5 3.5 49.5 3.5 41 3.5 28.5 8.5 18.5 18.5 18.5Z",
    fill: BLUE,
    art: (
      <>
        <path
          d="M16.8 24h5v4.8h4.8v5h-4.8v4.8h-5v-4.8H12v-5h4.8Z"
          fill={WHITE}
          strokeWidth="1.8"
        />
        <path d={circle(42, 34.5, 3.7)} fill={YELLOW} strokeWidth="1.8" />
        <path d={circle(49.5, 28, 3.7)} fill={RED} strokeWidth="1.8" />
      </>
    ),
  },
  dice: {
    cut: "M32 5 57 17.5V46L32 59.5 7 46V17.5Z",
    fill: WHITE,
    art: (
      <>
        <path d="M7 17.5 32 31V59.5L7 46Z" fill={RED} />
        <path d="M57 17.5 32 31V59.5L57 46Z" fill="#a92a1d" />
        <path
          d={ellipse(32, 18, 4.2, 2.5)}
          fill={INK}
          stroke="none"
        />
        <path
          d={
            ellipse(13.5, 30, 2.1, 3.1) +
            ellipse(25.5, 47, 2.1, 3.1) +
            ellipse(19.5, 38.5, 2.1, 3.1) +
            ellipse(38.7, 47.5, 2.1, 3.1) +
            ellipse(50.5, 29.5, 2.1, 3.1)
          }
          fill={WHITE}
          stroke="none"
        />
      </>
    ),
  },
  music: {
    cut: NOTES,
    fill: "none",
    art: (
      <>
        {/* Ink first, colour over it: the heads and stems read as one shape. */}
        <path d={NOTES} fill={INK} strokeWidth="4.8" />
        <path d={NOTES} fill={BLUE} stroke="none" />
        <path d="M27 20.5 48.5 16" stroke={WHITE} strokeWidth="2.6" />
      </>
    ),
  },
  coffee: {
    cut: "M9 24.5H46V28C53.5 26.5 59.5 30.5 59.5 37S53 48.5 44.5 47C42.5 53.5 38 57.5 32 57.5H23C14.5 57.5 9 51.5 9 43.5ZM15 20C11.5 15 18.5 12 15.5 6H20.5C24 12 17.5 15 20.5 20ZM28 20C24.5 15 31.5 12 28.5 6H33.5C37 12 30.5 15 33.5 20Z",
    fill: WHITE,
    art: (
      <>
        <path d="M9 24.5H46V43.5C46 51.5 40.5 57.5 32 57.5H23C14.5 57.5 9 51.5 9 43.5Z" fill={RED} />
        <path d="M46 33.5C50 32.5 53.5 34 53.5 37.2S50 42 45.8 41.2" />
        <path d="M15.5 32v11" stroke={WHITE} strokeWidth="3.2" />
      </>
    ),
  },
  cat: {
    cut: "M10.5 8.5 23.5 18.5C29 17 35 17 40.5 18.5L53.5 8.5C56.5 21 59 32 56.5 41 53.8 51 43.5 57.5 32 57.5S10.2 51 7.5 41C5 32 7.5 21 10.5 8.5Z",
    fill: ORANGE,
    art: (
      <>
        <path d="M32 18v7M26 18.6v4.6M38 18.6v4.6" />
        <path
          d={ellipse(21.5, 35, 2.8, 4) + ellipse(42.5, 35, 2.8, 4)}
          fill={INK}
          stroke="none"
        />
        <path d="M29.5 41.5h5L32 44.5Z" fill={PINK} strokeWidth="2" />
        <path d="M32 44.5c-1 4-6 4.4-7.4 1.4M32 44.5c1 4 6 4.4 7.4 1.4" />
        <path d="M11 40.5l6 .8M12.5 46.5l5.4-1.6M53 40.5l-6 .8M51.5 46.5l-5.4-1.6" strokeWidth="1.8" />
      </>
    ),
  },
  paw: {
    cut: `${ellipse(12.5, 30, 6.5, 8.5)}${ellipse(24.5, 16.5, 7, 9.5)}${ellipse(40, 16.5, 7, 9.5)}${ellipse(52, 30, 6.5, 8.5)}M32.2 29.5C41 29.5 49.5 40 49.5 48.5 49.5 55.5 44 58 39 56.5 34 55 30.5 55 25.5 56.5 20.5 58 15 55.5 15 48.5 15 40 23.5 29.5 32.2 29.5Z`,
    fill: PINK,
  },
  ghost: {
    cut: "M10.5 57.5V29C10.5 15.5 20 6 32 6S53.5 15.5 53.5 29V57.5L46.3 51.5 39.2 57.5 32 51.5 24.8 57.5 17.7 51.5Z",
    fill: WHITE,
    art: (
      <>
        <path
          d={ellipse(24, 27.5, 3.2, 4.8) + ellipse(40, 27.5, 3.2, 4.8)}
          fill={INK}
          stroke="none"
        />
        <path d={ellipse(32, 38.5, 3.4, 4)} fill={RED} strokeWidth="2" />
        <path
          d={ellipse(17.8, 35.5, 2.8, 1.9) + ellipse(46.2, 35.5, 2.8, 1.9)}
          fill={PINK}
          stroke="none"
        />
      </>
    ),
  },
  flame: {
    cut: "M34 4.5C36 16 53 23 53 40.5 53 51.5 43.5 59.5 32 59.5S11 51.5 11 40.5C11 31 16.5 26.5 19 19 22.5 22.5 24.5 25.5 25.5 29 30.5 22.5 33 14 34 4.5Z",
    fill: ORANGE,
    art: (
      <path
        d="M33 31.5C34.5 37.5 42 40 42 47.5 42 53.5 37.5 57 32 57S22 53.5 22 47.5C22 43 25 41 26.5 37.5 28 39 28.8 40 29.4 41.6 31.5 38.8 32.6 35.5 33 31.5Z"
        fill={YELLOW}
      />
    ),
  },
  moon: {
    cut: "M41.5 6.5C23.5 7.5 11.5 19 11.5 34S23.5 59 39 59C46.5 59 53 56 57 51 42.5 51 32.5 42 32.5 29.5 32.5 19.5 36 12 41.5 6.5Z",
    fill: YELLOW,
    art: (
      <>
        <path d="M17.5 32.5c1.8 1.9 4.6 1.9 6.4 0" />
        <path d="M24 43.5c1.8 2 4.6 2.6 7 1.4" />
      </>
    ),
  },
  crown: {
    cut: "M8.5 53.5 5 18.5 20 30.5 32 8.5 44 30.5 59 18.5 55.5 53.5Z",
    fill: YELLOW,
    art: (
      <>
        <path d="M9.5 44H54.5" />
        <path d={circle(32, 34.5, 3.6)} fill={RED} strokeWidth="2" />
        <path
          d={circle(19, 38, 2.4) + circle(45, 38, 2.4)}
          fill={BLUE}
          strokeWidth="1.8"
        />
      </>
    ),
  },
  planet: {
    cut: `${circle(32, 32, 19)}M58.8 20.4C62.5 27 53 37.2 37.6 43.2 22.2 49.2 8.4 48.7 5.2 43.6 2 38.5 9 30 20 24L22 30C16 33.5 12.5 37 13.3 38.7 14.6 41.4 24.5 40.6 35.4 36.4S53.2 26.2 51.6 23.6C50.8 22.2 47.5 21.8 43 22.4L40 17.5C49.5 15.5 56.8 16.8 58.8 20.4Z`,
    fill: PINK,
    art: (
      <>
        <path d={circle(32, 32, 19)} fill={BLUE} />
        <path d="M22 20.5C26 22.5 33 22.5 38.5 19.5M24 47C29.5 48.5 37 47.5 43 43.5" stroke={WHITE} strokeWidth="2.4" />
        <path
          d="M58.8 20.4C62.5 27 53 37.2 37.6 43.2 22.2 49.2 8.4 48.7 5.2 43.6 2.6 39.4 6.6 33 13.8 27.6L14.4 34C12.8 36 12.4 37.4 13.3 38.7 15.2 41.2 24.5 40.6 35.4 36.4S53.2 26.2 51.6 23.6C51 22.6 49.5 22.2 47.4 22.1L43.6 17C51.4 16 57 17.2 58.8 20.4Z"
          fill={PINK}
        />
      </>
    ),
  },
};

/** A sticker, sized by its container. Always decoration, never information. */
export function MemberSticker({
  id,
  className = "",
  style,
}: Readonly<{ id: MemberStickerId; className?: string; style?: CSSProperties }>) {
  const { cut, fill, art } = STICKERS[id];
  return (
    <svg
      aria-hidden="true"
      viewBox="-5 -5 74 74"
      data-member-sticker={id}
      className={`pointer-events-none block overflow-visible select-none ${className}`}
      style={style}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={cut} fill={INK} stroke={INK} strokeWidth="11" opacity="0.9" />
      <path d={cut} fill={WHITE} stroke={WHITE} strokeWidth="8.4" />
      <g fill="none" stroke={INK} strokeWidth="2.4">
        {fill === "none" ? null : <path d={cut} fill={fill} />}
        {art}
      </g>
    </svg>
  );
}
