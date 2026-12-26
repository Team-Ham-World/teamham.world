"use client";

import type { ReactNode } from "react";

import { PuffPrint } from "@/components/puff-print";
import type {
  AdditionalLinksBlock,
  CalloutQuoteBlock,
  DividerBlock,
  EmbedBlock,
  FactsBlock,
  FeaturedProjectBlock,
  GalleryBlock,
  ImageBlock,
  ProjectListBlock,
  RichTextVariant,
} from "@/lib/members/v2/document";
import type { MemberHeaderLayout } from "@/lib/members/v2/look";
import {
  MEMBER_HEADER_LAYOUT_OPTIONS,
  MEMBER_HEADER_LAYOUTS,
} from "@/lib/members/v2/look";
import { PUFF_STILLS, type PuffStillId } from "@/lib/puff/poses";

import type { Choice } from "./choice-tiles";

/*
 * What every block can look like, as small drawings.
 *
 * All of them use the same few parts at the same scale: a line of writing, a
 * picture, a card with its hard shadow. A drawing shows where things go and
 * nothing more, so it holds on every paper and with any content.
 */
const RED = "var(--color-decorative-red)";

function Drawing({
  children,
  height = 40,
}: Readonly<{ children: ReactNode; height?: number }>) {
  return (
    <svg
      viewBox={`0 0 64 ${height}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      className="h-auto w-16 max-w-full"
    >
      {children}
    </svg>
  );
}

/** Lines of writing, one under the other. */
function Words({
  x,
  y,
  lines,
  gap = 5,
}: Readonly<{ x: number; y: number; lines: readonly number[]; gap?: number }>) {
  return (
    <path
      opacity="0.5"
      strokeWidth="2"
      d={lines.map((width, index) => `M${x} ${y + index * gap}h${width}`).join("")}
    />
  );
}

/** A title: the same line of writing, only louder. */
function Title({ x, y, width }: Readonly<{ x: number; y: number; width: number }>) {
  return <path strokeWidth="3.5" d={`M${x} ${y}h${width}`} />;
}

interface BoxProps {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function Photo({ x, y, w, h, turn = 0 }: BoxProps & { turn?: number }) {
  const hills = `M${x} ${y + h}V${y + h * 0.72}l${w * 0.32} ${-h * 0.34} ${w * 0.26} ${h * 0.26} ${w * 0.16} ${-h * 0.14} ${w * 0.26} ${h * 0.24}V${y + h}Z`;
  return (
    <g
      stroke="none"
      fill="currentColor"
      transform={`rotate(${turn} ${x + w / 2} ${y + h / 2})`}
    >
      <rect x={x} y={y} width={w} height={h} fill="var(--color-surface)" />
      <rect x={x} y={y} width={w} height={h} opacity="0.22" />
      <path d={hills} opacity="0.5" />
    </g>
  );
}

function Card({ x, y, w, h }: BoxProps) {
  return (
    <>
      <rect
        x={x + 2.5}
        y={y + 2.5}
        width={w}
        height={h}
        fill="currentColor"
        stroke="none"
      />
      <rect x={x} y={y} width={w} height={h} fill="var(--color-surface)" />
    </>
  );
}

function Polaroid({ x, y, w, turn }: { x: number; y: number; w: number; turn: number }) {
  return (
    <g transform={`rotate(${turn} ${x + w / 2} ${y + w / 2})`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={w * 1.22}
        fill="#fffdf6"
        stroke="#1c1a17"
        strokeWidth="1"
      />
      <rect
        x={x + w * 0.1}
        y={y + w * 0.1}
        width={w * 0.8}
        height={w * 0.8}
        fill="#8d8a83"
        stroke="none"
      />
    </g>
  );
}

function QuoteMarks({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <path
      stroke={RED}
      strokeWidth="2.6"
      strokeLinecap="round"
      d={`M${x + 3} ${y}q-3 1.5 -3 5M${x + 9} ${y}q-3 1.5 -3 5`}
    />
  );
}

export const RICH_TEXT_LOOKS: readonly Choice<RichTextVariant>[] = [
  {
    value: "plain",
    label: "Plain",
    art: (
      <Drawing>
        <Words x={8} y={8} lines={[48, 44, 48, 40, 26]} gap={6} />
      </Drawing>
    ),
  },
  {
    value: "card",
    label: "On a card",
    art: (
      <Drawing>
        <Card x={6} y={4} w={49} h={30} />
        <Words x={12} y={11} lines={[36, 32, 36, 20]} gap={5.5} />
      </Drawing>
    ),
  },
  {
    value: "columns",
    label: "Two columns",
    art: (
      <Drawing>
        <Words x={5} y={8} lines={[23, 21, 23, 19, 23]} gap={6} />
        <path d="M32 6v28" strokeWidth="1" opacity="0.4" />
        <Words x={36} y={8} lines={[23, 20, 23, 21, 12]} gap={6} />
      </Drawing>
    ),
  },
  {
    value: "notebook",
    label: "Notebook",
    art: (
      <Drawing>
        <Card x={6} y={3} w={49} h={32} />
        <path
          d="M7 11h47M7 17h47M7 23h47M7 29h47"
          strokeWidth="1"
          stroke="var(--color-interactive-blue)"
          opacity="0.5"
        />
        <path d="M15 4v30" stroke={RED} strokeWidth="1.5" />
        <Words x={20} y={9.5} lines={[28, 24, 28, 16]} gap={6} />
      </Drawing>
    ),
  },
];

export const FEATURED_PROJECT_LOOKS: readonly Choice<
  FeaturedProjectBlock["variant"]
>[] = [
  {
    value: "card",
    label: "Words first",
    art: (
      <Drawing>
        <Card x={12} y={3} w={38} h={33} />
        <Title x={17} y={9} width={20} />
        <Words x={17} y={14} lines={[28]} />
        <Photo x={17} y={18} w={28} h={14} />
      </Drawing>
    ),
  },
  {
    value: "artwork-first",
    label: "Picture first",
    art: (
      <Drawing>
        <Card x={12} y={3} w={38} h={33} />
        <Photo x={17} y={7} w={28} h={14} />
        <Title x={17} y={26} width={20} />
        <Words x={17} y={31} lines={[28]} />
      </Drawing>
    ),
  },
  {
    value: "spread",
    label: "Wide",
    art: (
      <Drawing>
        <Card x={3} y={7} w={56} h={24} />
        <Photo x={7} y={11} w={26} h={16} />
        <Title x={37} y={14} width={14} />
        <Words x={37} y={20} lines={[18, 14]} />
      </Drawing>
    ),
  },
];

export const PROJECT_LIST_LOOKS: readonly Choice<ProjectListBlock["variant"]>[] =
  [
    {
      value: "stacked",
      label: "Big cards",
      art: (
        <Drawing>
          <Card x={5} y={2} w={52} h={14} />
          <Photo x={8} y={4.5} w={17} h={9} />
          <Words x={29} y={7} lines={[22, 16]} />
          <Card x={5} y={21} w={52} h={14} />
          <Photo x={37} y={23.5} w={17} h={9} />
          <Words x={9} y={26} lines={[22, 16]} />
        </Drawing>
      ),
    },
    {
      value: "compact",
      label: "Short list",
      art: (
        <Drawing>
          <path d="M6 5h52M6 15h52M6 25h52M6 35h52" strokeWidth="1.5" />
          <path d="M10 10h20M10 20h15M10 30h22" strokeWidth="3" />
          <Words x={46} y={10} lines={[8, 8, 8]} gap={10} />
        </Drawing>
      ),
    },
    {
      value: "grid",
      label: "Grid",
      art: (
        <Drawing>
          <Card x={4} y={4} w={24} h={29} />
          <Photo x={7} y={7} w={18} h={12} />
          <Words x={8} y={24} lines={[15, 10]} />
          <Card x={34} y={4} w={24} h={29} />
          <Photo x={37} y={7} w={18} h={12} />
          <Words x={38} y={24} lines={[15, 10]} />
        </Drawing>
      ),
    },
  ];

export const LINKS_LOOKS: readonly Choice<AdditionalLinksBlock["variant"]>[] = [
  {
    value: "list",
    label: "List",
    art: (
      <Drawing>
        <path d="M6 5h52M6 15h52M6 25h52M6 35h52" strokeWidth="1.5" />
        <path d="M10 10h22M10 20h16M10 30h26" strokeWidth="3" />
        <path d="m50 12 4-4M50 22l4-4M50 32l4-4" strokeWidth="1.75" />
      </Drawing>
    ),
  },
  {
    value: "buttons",
    label: "Buttons",
    art: (
      <Drawing>
        <Card x={5} y={6} w={24} h={10} />
        <Card x={36} y={6} w={20} h={10} />
        <Card x={5} y={23} w={18} h={10} />
        <Card x={30} y={23} w={26} h={10} />
        <path
          d="M10 11h14M41 11h10M10 28h8M35 28h16"
          strokeWidth="2.5"
        />
      </Drawing>
    ),
  },
  {
    value: "cards",
    label: "Cards",
    art: (
      <Drawing>
        <Card x={4} y={7} w={24} h={24} />
        <Title x={8} y={13} width={12} />
        <Words x={8} y={19} lines={[16, 11]} />
        <Card x={34} y={7} w={24} h={24} />
        <Title x={38} y={13} width={14} />
        <Words x={38} y={19} lines={[16, 9]} />
      </Drawing>
    ),
  },
];

export const IMAGE_LOOKS: readonly Choice<ImageBlock["variant"]>[] = [
  {
    value: "framed",
    label: "Framed",
    art: (
      <Drawing>
        <Card x={13} y={5} w={36} h={26} />
        <Photo x={14} y={6} w={34} h={24} />
      </Drawing>
    ),
  },
  {
    value: "wide",
    label: "Full width",
    art: (
      <Drawing>
        <Card x={2} y={7} w={57} h={24} />
        <Photo x={3} y={8} w={55} h={22} />
      </Drawing>
    ),
  },
  {
    value: "polaroid",
    label: "Instant photo",
    art: (
      <Drawing>
        <Polaroid x={19} y={3} w={26} turn={-3} />
      </Drawing>
    ),
  },
  {
    value: "small",
    label: "Small",
    art: (
      <Drawing>
        <Card x={22} y={11} w={19} h={15} />
        <Photo x={23} y={12} w={17} h={13} />
      </Drawing>
    ),
  },
];

export const GALLERY_LOOKS: readonly Choice<GalleryBlock["variant"]>[] = [
  {
    value: "grid",
    label: "Wall",
    art: (
      <Drawing>
        <Photo x={4} y={4} w={24} h={15} />
        <Photo x={31} y={4} w={11} h={15} />
        <Photo x={45} y={4} w={15} h={15} />
        <Photo x={4} y={22} w={13} h={14} />
        <Photo x={20} y={22} w={26} h={14} />
        <Photo x={49} y={22} w={11} h={14} />
      </Drawing>
    ),
  },
  {
    value: "strip",
    label: "One by one",
    art: (
      <Drawing>
        <Photo x={17} y={2} w={30} h={16} />
        <Photo x={17} y={22} w={30} h={16} />
      </Drawing>
    ),
  },
  {
    value: "collage",
    label: "Collage",
    art: (
      <Drawing>
        <Photo x={5} y={5} w={28} h={20} turn={-4} />
        <Photo x={36} y={4} w={22} h={17} turn={3} />
        <Photo x={23} y={16} w={22} h={19} turn={5} />
      </Drawing>
    ),
  },
  {
    value: "polaroids",
    label: "Instant photos",
    art: (
      <Drawing>
        <Polaroid x={4} y={8} w={17} turn={-4} />
        <Polaroid x={24} y={6} w={17} turn={3} />
        <Polaroid x={44} y={9} w={17} turn={-2} />
      </Drawing>
    ),
  },
];

export const CALLOUT_LOOKS: readonly Choice<CalloutQuoteBlock["variant"]>[] = [
  {
    value: "note",
    label: "Note",
    art: (
      <Drawing>
        <Card x={8} y={8} w={46} h={21} />
        <Words x={14} y={15} lines={[34, 24]} gap={6.5} />
      </Drawing>
    ),
  },
  {
    value: "quote",
    label: "Quote",
    art: (
      <Drawing>
        <Card x={8} y={3} w={46} h={31} />
        <QuoteMarks x={14} y={8} />
        <Words x={14} y={18} lines={[34, 26]} gap={5.5} />
        <path d="M14 29h12" strokeWidth="2" />
      </Drawing>
    ),
  },
  {
    value: "sticky",
    label: "Sticky note",
    art: (
      <Drawing>
        <g transform="rotate(-4 32 20)">
          <path
            d="M18 5h28v24q-1 5-7 5.5H18Z"
            stroke="none"
            fill={`color-mix(in srgb, ${RED} 28%, var(--color-surface))`}
          />
          <Words x={23} y={14} lines={[18, 14, 18]} gap={5.5} />
        </g>
      </Drawing>
    ),
  },
  {
    value: "banner",
    label: "Banner",
    art: (
      <Drawing>
        <path
          d="M2 10 12 7l12 2.5L38 6l12 3 12-2v23l-12 2.5L36 30l-13 3-10-2.5L2 32Z"
          fill="currentColor"
          stroke="none"
        />
        <path
          d="M14 17h36M20 23.5h24"
          stroke="var(--color-paper)"
          strokeWidth="3.5"
        />
      </Drawing>
    ),
  },
  {
    value: "pull",
    label: "Big quote",
    art: (
      <Drawing>
        <QuoteMarks x={27} y={4} />
        <path d="M9 17h46M14 24.5h36" strokeWidth="4" />
        <path d="M26 33h12" strokeWidth="2" opacity="0.5" />
      </Drawing>
    ),
  },
];

export const EMBED_LOOKS: readonly Choice<EmbedBlock["variant"]>[] = [
  {
    value: "compact",
    label: "Small player",
    art: (
      <Drawing>
        <rect x="5" y="13" width="54" height="14" fill="var(--color-surface)" />
        <Play x={12} y={20} />
        <Words x={20} y={20} lines={[32]} />
      </Drawing>
    ),
  },
  {
    value: "standard",
    label: "Large player",
    art: (
      <Drawing>
        <rect x="12" y="3" width="40" height="34" fill="var(--color-surface)" />
        <Photo x={16} y={7} w={12} h={12} />
        <Play x={44} y={13} />
        <Words x={17} y={24} lines={[30, 24]} gap={6} />
      </Drawing>
    ),
  },
  {
    value: "widescreen",
    label: "Video",
    art: (
      <Drawing>
        <rect x="5" y="4" width="54" height="31" fill="var(--color-surface)" />
        <Play x={31} y={19.5} size={6} />
      </Drawing>
    ),
  },
];

function Play({ x, y, size = 3.5 }: { x: number; y: number; size?: number }) {
  return (
    <path
      d={`M${x - size * 0.7} ${y - size}v${size * 2}l${size * 1.7} ${-size}Z`}
      fill="currentColor"
      strokeWidth="1"
    />
  );
}

export const FACTS_LOOKS: readonly Choice<FactsBlock["variant"]>[] = [
  {
    value: "list",
    label: "List",
    art: (
      <Drawing>
        <path d="M6 5h52M6 15h52M6 25h52M6 35h52" strokeWidth="1.5" />
        <path d="M9 10h13M9 20h10M9 30h14" strokeWidth="3" />
        <Words x={30} y={10} lines={[24, 18, 22]} gap={10} />
      </Drawing>
    ),
  },
  {
    value: "tickets",
    label: "Tickets",
    art: (
      <Drawing>
        <path
          d="M5 5h26v4a2.5 2.5 0 0 0 0 5v3H5v-3a2.5 2.5 0 0 0 0-5ZM36 5h22v4a2.5 2.5 0 0 0 0 5v3H36v-3a2.5 2.5 0 0 0 0-5ZM5 23h20v4a2.5 2.5 0 0 0 0 5v3H5v-3a2.5 2.5 0 0 0 0-5ZM30 23h28v4a2.5 2.5 0 0 0 0 5v3H30v-3a2.5 2.5 0 0 0 0-5Z"
          fill="currentColor"
          stroke="none"
        />
        <path
          d="M11 11h14M42 11h10M11 29h8M36 29h16"
          stroke="var(--color-paper)"
          strokeWidth="2.5"
        />
      </Drawing>
    ),
  },
  {
    value: "ranked",
    label: "Top list",
    art: (
      <Drawing>
        <g
          fill={RED}
          stroke="none"
          fontFamily="var(--font-display)"
          fontWeight="800"
          fontSize="13"
        >
          <text x="8" y="13">1</text>
          <text x="8" y="25.5">2</text>
          <text x="8" y="38">3</text>
        </g>
        <path d="M22 7h22M22 19.5h16M22 32h24" strokeWidth="3" />
        <Words x={22} y={12} lines={[32, 26, 30]} gap={12.5} />
      </Drawing>
    ),
  },
];

export const DIVIDER_LOOKS: readonly Choice<DividerBlock["variant"]>[] = [
  {
    value: "squiggle",
    label: "Squiggle",
    art: (
      <Drawing height={20}>
        <path
          d="M4 7c4 0 6 6 10 6s6-6 10-6 6 6 10 6 6-6 10-6 6 6 10 6 4-2 6-3.5"
          stroke={RED}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </Drawing>
    ),
  },
  {
    value: "cut",
    label: "Cut line",
    art: (
      <Drawing height={20}>
        <path d="M22 10h38" strokeDasharray="5 4" strokeWidth="2" />
        <path d="M7 5.5a2.2 2.2 0 1 0 .1 0ZM7 10.2a2.2 2.2 0 1 0 .1 0ZM9 8.5l9 4.5M9 11.5l9-4.5" />
      </Drawing>
    ),
  },
  {
    value: "stars",
    label: "Stars",
    art: (
      <Drawing height={20}>
        <g stroke="none" fill={RED}>
          <path d="M18 5.5q.8 3.7 4.5 4.5-3.7.8-4.5 4.5-.8-3.7-4.5-4.5 3.7-.8 4.5-4.5ZM46 5.5q.8 3.7 4.5 4.5-3.7.8-4.5 4.5-.8-3.7-4.5-4.5 3.7-.8 4.5-4.5Z" />
          <path
            fill="var(--color-interactive-blue)"
            d="M32 3q1.2 5.8 7 7-5.8 1.2-7 7-1.2-5.8-7-7 5.8-1.2 7-7Z"
          />
        </g>
      </Drawing>
    ),
  },
  {
    value: "rule",
    label: "Double line",
    art: (
      <Drawing height={20}>
        <path d="M4 8h56" strokeWidth="3" />
        <path d="M4 13h56" strokeWidth="1" />
      </Drawing>
    ),
  },
];

export const PUFF_LOOKS: readonly Choice<PuffStillId>[] = (
  Object.keys(PUFF_STILLS) as PuffStillId[]
).map((pose) => ({
  value: pose,
  label: PUFF_STILLS[pose].label,
  art: <PuffPrint pose={pose} className="w-16" />,
}));

const HEADER_DRAWINGS: Record<MemberHeaderLayout, ReactNode> = {
  classic: (
    <>
      <Photo x={4} y={4} w={14} h={14} />
      <Title x={4} y={24} width={20} />
      <Words x={4} y={30} lines={[20, 16]} />
      <Card x={30} y={4} w={28} h={33} />
      <Photo x={33} y={7} w={22} h={14} />
      <Words x={33} y={26} lines={[20, 15]} />
    </>
  ),
  poster: (
    <>
      <path d="M4 10h54" strokeWidth="9" />
      <path d="M4 18.5h56" strokeWidth="1.5" />
      <Photo x={4} y={23} w={18} h={18} />
      <Words x={27} y={26} lines={[33, 28, 31]} gap={6} />
    </>
  ),
  banner: (
    <>
      <Photo x={3} y={3} w={58} h={19} />
      <Card x={7} y={15} w={14} h={14} />
      <Photo x={8} y={16} w={12} h={12} />
      <Title x={27} y={28} width={24} />
      <Words x={27} y={34} lines={[33, 25]} />
    </>
  ),
  centered: (
    <>
      <Photo x={24} y={3} w={16} h={16} />
      <Title x={16} y={25} width={32} />
      <Words x={12} y={32} lines={[40]} />
      <Words x={19} y={37.5} lines={[26]} />
    </>
  ),
  card: (
    <>
      <Card x={7} y={4} w={49} h={35} />
      <rect x="7" y="4" width="49" height="6" fill={RED} />
      <Photo x={12} y={15} w={15} h={18} />
      <Title x={32} y={18} width={18} />
      <Words x={32} y={25} lines={[19, 14]} />
    </>
  ),
  sidebar: (
    <>
      <Photo x={4} y={4} w={13} h={13} />
      <Title x={4} y={23} width={13} />
      <Words x={4} y={29} lines={[13, 10]} />
      <path d="M22 3v39" strokeWidth="1" opacity="0.4" />
      <Card x={27} y={4} w={31} h={15} />
      <Card x={27} y={25} w={31} h={14} />
      <Words x={31} y={10} lines={[22, 16]} />
      <Words x={31} y={31} lines={[22]} />
    </>
  ),
};

export const HEADER_LOOKS: readonly Choice<MemberHeaderLayout>[] =
  MEMBER_HEADER_LAYOUTS.map((layout) => ({
    value: layout,
    ...MEMBER_HEADER_LAYOUT_OPTIONS[layout],
    art: <Drawing height={45}>{HEADER_DRAWINGS[layout]}</Drawing>,
  }));
