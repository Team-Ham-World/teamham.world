import type { ReactNode } from "react";

import type { PuffStillId } from "@/lib/puff/poses";

/**
 * The pictures on the Puffcade cards: one glance at what each game is, with
 * Puff in it. They are plain drawings in one shared frame, so they scale with
 * their card and need none of the games' code.
 */

const PAPER = "var(--color-paper)";
const SURFACE = "var(--color-surface)";
const INK = "var(--color-ink)";
const RED = "var(--color-decorative-red)";

/** Puff from one of her stills. `x` and `y` are the middle of the picture. */
function Puff({
  pose,
  x,
  y,
  size,
  turn = 0,
}: Readonly<{
  pose: PuffStillId;
  x: number;
  y: number;
  size: number;
  turn?: number;
}>) {
  return (
    <image
      href={`/puff/${pose}.svg`}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}
    />
  );
}

/** What moves a little when the card is pointed at. */
function Lively({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <g className="transition-transform duration-500 ease-paper group-hover:-translate-y-2 motion-reduce:transform-none">
      {children}
    </g>
  );
}

function Scene({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <svg
      viewBox="0 0 420 236"
      preserveAspectRatio="xMidYMid slice"
      className="block h-auto w-full"
    >
      {children}
    </svg>
  );
}

/** A square of type with one letter on it. */
function Letter({
  x,
  y,
  size,
  turn = 0,
  fill = SURFACE,
  color = INK,
  children,
}: Readonly<{
  x: number;
  y: number;
  size: number;
  turn?: number;
  fill?: string;
  color?: string;
  children: string;
}>) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect
        x={-size / 2 + 3}
        y={-size / 2 + 3}
        width={size}
        height={size}
        fill={INK}
      />
      <rect
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        fill={fill}
        stroke={INK}
        strokeWidth="2.5"
      />
      <text
        y={size * 0.235}
        fill={color}
        textAnchor="middle"
        fontSize={size * 0.66}
        fontWeight="700"
      >
        {children}
      </text>
    </g>
  );
}

function TonerStack({
  x,
  gapTop,
  gapBottom,
}: Readonly<{ x: number; gapTop: number; gapBottom: number }>) {
  return (
    <g>
      <g fill="url(#puffcade-toner)" stroke={INK} strokeWidth="2.5">
        <path d={`M${x} -4h56V${gapTop - 12}h-56Z`} />
        <path d={`M${x} ${gapBottom + 12}h56V240h-56Z`} />
      </g>
      <g fill={RED}>
        <path d={`M${x - 8} ${gapTop - 12}h72v12h-72Z`} />
        <path d={`M${x - 8} ${gapBottom}h72v12h-72Z`} />
      </g>
    </g>
  );
}

export function FlappyPuffScene() {
  return (
    <Scene>
      <defs>
        <pattern
          id="puffcade-toner"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-38)"
        >
          <rect width="9" height="9" fill={PAPER} />
          <path d="M0 2h9" stroke={INK} strokeWidth="3" />
        </pattern>
      </defs>
      <TonerStack x={-22} gapTop={24} gapBottom={150} />
      <TonerStack x={296} gapTop={66} gapBottom={196} />
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <path d="M62 118h28M50 138h30M66 158h20" />
      </g>
      <Lively>
        <Puff pose="right" x={176} y={118} size={186} turn={-9} />
      </Lively>
    </Scene>
  );
}

export function PrintRunScene() {
  return (
    <Scene>
      <path
        d="M0 28h420M0 70h420M0 112h420M0 154h420M0 196h420M42 0v236M84 0v236M126 0v236M168 0v236M210 0v236M252 0v236M294 0v236M336 0v236M378 0v236"
        fill="none"
        stroke="var(--color-interactive-blue)"
        strokeOpacity="0.16"
      />
      <Letter x={63} y={175} size={36} turn={-3}>
        P
      </Letter>
      <Letter x={105} y={175} size={36} turn={2}>
        R
      </Letter>
      <Letter x={147} y={175} size={36} turn={-2}>
        O
      </Letter>
      <Letter x={189} y={175} size={36} turn={3}>
        O
      </Letter>
      <Letter x={357} y={91} size={36} turn={5}>
        F
      </Letter>
      <Lively>
        <Puff pose="right" x={262} y={130} size={164} />
      </Lively>
    </Scene>
  );
}

export function SuipuffScene() {
  return (
    <Scene>
      <path
        d="M70 54h280"
        fill="none"
        stroke={RED}
        strokeWidth="2.5"
        strokeDasharray="9 8"
      />
      {/* From the floor up, so that nobody's loop crosses a face. */}
      <Puff pose="asleep" x={136} y={150} size={160} />
      <Puff pose="right" x={314} y={182} size={84} />
      <Puff pose="hello" x={238} y={162} size={132} />
      <Puff pose="left" x={193} y={99} size={92} turn={-5} />
      <Puff pose="squished" x={297} y={118} size={100} turn={7} />
      <Lively>
        <Puff pose="up" x={176} y={27} size={56} />
      </Lively>
      <path
        d="M72 44v176h276V44"
        fill="none"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Scene>
  );
}

export function PuffdleScene() {
  return (
    <Scene>
      <Lively>
        <Puff pose="hello" x={208} y={84} size={176} />
      </Lively>
      <Letter x={82} y={186} size={56} fill="#15803d" color="#fff">
        F
      </Letter>
      <Letter x={146} y={186} size={56} fill="#5c5648" color="#fff">
        L
      </Letter>
      <Letter x={210} y={186} size={56} fill="#d97706" color="#fff">
        U
      </Letter>
      <Letter x={274} y={186} size={56} fill="#15803d" color="#fff">
        F
      </Letter>
      <Letter x={338} y={186} size={56}>
        F
      </Letter>
    </Scene>
  );
}
