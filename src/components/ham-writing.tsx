import type { CSSProperties } from "react";

import { HAM_VIEW_BOX, HamMark } from "@/components/ham-wordmark";

import styles from "./ham-writing.module.css";

interface Stroke {
  /** When the pen comes down, and how long it takes, in milliseconds. */
  readonly at: number;
  readonly takes: number;
  /** Along the middle of the ink, from a little before it to a little after. */
  readonly line: string;
  /**
   * The part of the drawing that belongs to this stroke. It cuts off whatever a
   * later one adds to it: without that, the ends of a crossbar would stick out
   * of the H before anyone has drawn it. Later strokes lie over the cut.
   */
  readonly own?: string;
  /** Part of one movement: the pen turns at its ends and does not stop. */
  readonly flows?: true;
}

/**
 * The wordmark the way a hand makes it: three strokes for the H, three for the
 * A, and the M in one go, which here is five strokes without a pause.
 */
const STROKES: readonly Stroke[] = [
  {
    at: 200,
    takes: 230,
    line: "M-3 75C8 95 14 106 18 118 24 136 27 154 31 172 36 192 40 211 45 231 51 250 58 269 63 289 72 324 80 360 89 395 94 412 99 429 108 455",
    own: "-30,40 60,40 85,225 60,247 68.5,271 100,282 140,476 60,476 25,300 53.5,283 43,252 5,245",
  },
  {
    at: 510,
    takes: 220,
    line: "M135 -4C145 14 150 23 154 33 161 52 167 72 172 92 174 103 174 115 177 126 180 145 185 164 190 183 195 202 199 222 204 240 211 263 220 285 228 307 236 330 242 353 250 375 259 399 271 422 285 455",
    own: "110,-30 180,-30 235,175 204,200.5 209.5,228 245,235 320,476 250,476 160,248 193.4,232 186,203.5 150,188",
  },
  {
    at: 815,
    takes: 215,
    line: "M24 279C45 269 55 263 66 258 98 245 130 234 162 223 181 217 201 212 220 206 241 200 262 193 283 187 312 180 341 174 370 166 391 160 411 152 440 142",
  },
  {
    at: 1120,
    takes: 195,
    line: "M518 66C511 96 508 112 503 127 499 139 491 150 486 161 478 182 470 202 462 223 453 243 443 263 437 284 429 307 424 330 419 353 418 359 418 366 418 384",
    own: "480,50 548,50 532,88 518,119 520,150 505,200 480,209.5 467,230.5 500,245 470,400 385,400 408,250 449.5,227.5 459.5,207 433,188",
  },
  {
    at: 1385,
    takes: 185,
    line: "M512 67C523 95 528 111 535 126 542 144 551 161 559 178 567 194 574 211 583 226 589 237 598 245 605 255 616 274 625 295 636 314 641 323 648 331 659 349",
    own: "490,60 565,60 628,213 597,231 615.6,256 642,270 692,380 630,380 573,264 590.5,249 572.8,223.5 545,195",
  },
  {
    at: 1640,
    takes: 170,
    line: "M372 211C394 211 406 210 417 211 441 213 464 217 488 221 512 224 536 228 560 233 587 238 614 245 654 254",
  },
  {
    at: 1900,
    takes: 180,
    flows: true,
    line: "M691 91C695 111 698 120 700 130 702 148 704 165 705 183 706 218 705 254 706 290 707 310 711 331 713 351",
    own: "660,70 735,70 735,200 714,290 717.5,350 717.5,375 660,375",
  },
  {
    at: 2080,
    takes: 190,
    flows: true,
    line: "M713 351C716 335 717 318 722 302 734 268 749 235 764 203 771 188 779 174 788 160 800 141 812 123 825 104 838 85 851 66 864 47",
    own: "695,280 820,15 880,15 873,44 854,76.5 850,104 775,262 735,375 695,375",
  },
  {
    at: 2270,
    takes: 165,
    flows: true,
    line: "M864 47C864 80 863 113 864 145 864 178 866 210 866 243 866 259 865 275 864 291",
    own: "835,15 895,15 885,190 872.3,224 871.8,305 835,305",
  },
  {
    at: 2435,
    takes: 175,
    flows: true,
    line: "M864 291C868 274 868 257 875 241 882 224 896 211 905 195 923 166 939 136 957 107 968 90 981 74 993 57",
    own: "850,230 950,25 1012,25 1007,53 982.5,87.8 977,110 925,245 890,310 850,310",
  },
  {
    at: 2610,
    takes: 250,
    flows: true,
    line: "M993 57C993 81 994 106 994 130 994 154 995 178 993 202 990 238 983 274 979 310 977 322 978 334 977 346 976 356 974 366 970 388",
  },
];

/**
 * The wordmark, written once as the page opens. For one place on a page: the
 * pen and the mark are known by name, so that a copy can follow the same hand.
 *
 * A mask uncovers the real drawing along each stroke. The stylesheet has the
 * tip of the pen; the live Puff reads the lines to watch it.
 */
export function WrittenMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={HAM_VIEW_BOX}
      fill="currentColor"
      role="img"
      aria-label="HAM"
      className={className}
    >
      <defs>
        {STROKES.map(
          ({ own }, index) =>
            own && (
              <clipPath key={index} id={`ham-stroke-${index}`}>
                <polygon points={own} />
              </clipPath>
            ),
        )}
        <mask
          id="ham-pen"
          maskUnits="userSpaceOnUse"
          x="-30"
          y="-30"
          width="1060"
          height="506"
        >
          {STROKES.map(({ at, takes, line, own, flows }, index) => (
            <g
              key={index}
              clipPath={own && `url(#ham-stroke-${index})`}
              className={flows ? `${styles.stroke} ${styles.flowing}` : styles.stroke}
              style={{ "--at": `${at}ms`, "--takes": `${takes}ms` } as CSSProperties}
            >
              {/* The point of the pen first; Puff watches that one. */}
              <path d={line} pathLength={1} data-pen-stroke="" />
              <path d={line} pathLength={1} />
              <path d={line} pathLength={1} />
              <path d={line} pathLength={1} />
            </g>
          ))}
        </mask>
        <g id="ham-mark">
          <HamMark />
        </g>
      </defs>
      <use href="#ham-mark" mask="url(#ham-pen)" />
    </svg>
  );
}

/** The same writing once more, for a second ground that it runs on to. */
export function WrittenMarkCopy({ className }: { className?: string }) {
  return (
    <svg viewBox={HAM_VIEW_BOX} fill="currentColor" className={className}>
      <use href="#ham-mark" mask="url(#ham-pen)" />
    </svg>
  );
}
