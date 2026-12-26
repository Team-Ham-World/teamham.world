"use client";

import type { MemberBlock } from "@/lib/members/v2/document";

/**
 * Editor chrome glyphs.
 *
 * Every icon here is decorative: each control that uses one also carries a
 * text label, an `aria-label`, or `sr-only` text, so nothing about the editor
 * depends on recognising a shape. They are drawn with `currentColor` and a
 * 2px stroke so they sit at the same weight as the HAM Paper rules around
 * them.
 */

const ICON_BASE = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

type IconProps = { className?: string };

function Icon({
  className = "size-4",
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg {...ICON_BASE} className={className}>
      {children}
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Icon>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </Icon>
  );
}

export function ArrowDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </Icon>
  );
}

export function DuplicateIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="9" y="9" width="11" height="11" />
      <path d="M5 15H4V4h11v1" />
    </Icon>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </Icon>
  );
}

export function GripIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="6" r="1.1" fill="currentColor" />
      <circle cx="15" cy="6" r="1.1" fill="currentColor" />
      <circle cx="9" cy="12" r="1.1" fill="currentColor" />
      <circle cx="15" cy="12" r="1.1" fill="currentColor" />
      <circle cx="9" cy="18" r="1.1" fill="currentColor" />
      <circle cx="15" cy="18" r="1.1" fill="currentColor" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Icon>
  );
}

export function ExtractIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="5" width="8" height="14" />
      <path d="M15 7v10M19 7v10" />
    </Icon>
  );
}

export function PersonIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-5.5 7-5.5s7 1.9 7 5.5" />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.5 4.5L19 7" strokeWidth="3" />
    </Icon>
  );
}

export function MoreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" />
    </Icon>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 5 4 9l4 4" />
      <path d="M4 9h10a5.5 5.5 0 0 1 0 11H9" />
    </Icon>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v4h16v-4" />
    </Icon>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m14.7 5.3 4 4" />
      <path d="M5 19l3.8-.8L19 8a1.9 1.9 0 0 0-3-3L5.8 15.2 5 19Z" />
    </Icon>
  );
}

export function BrushIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20 4c-4.5 1.5-8.5 5-10.5 8.5l2.5 2.5C15.5 13 19 8.5 20 4Z" />
      <path d="M8.5 13.5C6 13.5 5 15 5 17c0 1.5-.7 2.5-2 3 4.5.8 8.5-.5 8.5-4" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12C5 8 8.2 6 12 6s7 2 9.5 6c-2.5 4-5.7 6-9.5 6s-7-2-9.5-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  );
}

export function DiceIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <circle cx="8.7" cy="8.7" r="1.1" fill="currentColor" />
      <circle cx="15.3" cy="15.3" r="1.1" fill="currentColor" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" />
    </Icon>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="7" y="3" width="10" height="18" rx="1.5" />
      <path d="M11 17.5h2" />
    </Icon>
  );
}

export function TabletIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4.5" y="3" width="15" height="18" rx="1.5" />
      <path d="M11 17.5h2" />
    </Icon>
  );
}

export function DesktopIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="12.5" rx="1" />
      <path d="M8 20.5h8M12 16.5v4" />
    </Icon>
  );
}

/** The tabs of the Design panel. */
export function PaperIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 3.5h9.5L19 8v12.5H5Z" />
      <path d="M14 3.5V8.5h5" />
    </Icon>
  );
}

export function LayoutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4" width="17" height="16" />
      <path d="M3.5 9.5h17M10 9.5V20" />
    </Icon>
  );
}

export function LetteringIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 16 5.2-12h1.6L18 16" />
      <path d="M8.2 11.5h7.6" />
      <path d="M4 20.5c3-1.5 5 1 8 0s5-1 8 0" />
    </Icon>
  );
}

export function CardsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4" width="13" height="12" />
      <path d="M20 8v12H7.5" strokeWidth="3" />
    </Icon>
  );
}

export function StickerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9Z" />
    </Icon>
  );
}

function RichTextIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6h16M4 11h16M4 16h11" />
    </Icon>
  );
}

function FeaturedProjectIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" />
      <path d="M3.5 14.5 9 10l4 3.5 3-2.5 4.5 3.5" />
      <circle cx="15.5" cy="8" r="1.3" />
    </Icon>
  );
}

function ProjectListIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </Icon>
  );
}

/* ---- Writing tools ---- */

export function ParagraphIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13 5v14M17 5v14M19.5 5H10a4 4 0 0 0 0 8h3" />
    </Icon>
  );
}

export function BoldIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        strokeWidth="2.6"
        d="M7.5 5h5.2a3.4 3.4 0 0 1 0 6.9H7.5zM7.5 11.9h6a3.55 3.55 0 0 1 0 7.1h-6z"
      />
    </Icon>
  );
}

export function ItalicIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 5h8M6 19h8M14.5 5l-5 14" />
    </Icon>
  );
}

const ALIGNED_LINES = {
  left: "M4 6h16M4 10.5h10M4 15h16M4 19.5h8",
  center: "M4 6h16M7 10.5h10M4 15h16M8 19.5h8",
  right: "M4 6h16M10 10.5h10M4 15h16M12 19.5h8",
} as const;

export function AlignIcon({
  to,
  ...props
}: IconProps & { to: keyof typeof ALIGNED_LINES }) {
  return (
    <Icon {...props}>
      <path d={ALIGNED_LINES[to]} />
    </Icon>
  );
}

export function BulletsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <path strokeWidth="3.4" d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </Icon>
  );
}

export function NumbersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <path
        strokeWidth="1.7"
        d="M3.5 5 5 4v5.2M3.2 14.6c.2-1.7 3-1.6 2.8.1-.1 1.2-2.8 2.4-2.8 4.8h3.2"
      />
    </Icon>
  );
}

export function LinksIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10.5 13.5a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 1 0-5.7-5.7L11.5 6.8" />
      <path d="M13.5 10.5a4 4 0 0 0-5.7 0l-2.3 2.3a4 4 0 1 0 5.7 5.7l1.3-1.3" />
    </Icon>
  );
}

function ImageIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="14" />
      <circle cx="8.5" cy="10" r="1.4" />
      <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
    </Icon>
  );
}

function GalleryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" />
      <rect x="13.5" y="3.5" width="7" height="7" />
      <rect x="3.5" y="13.5" width="7" height="7" />
      <rect x="13.5" y="13.5" width="7" height="7" />
    </Icon>
  );
}

export function QuoteIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 7c-2.5 1-3.8 3-3.8 5.6V17h4.6v-4.6H7.6c0-1.7.7-2.9 2.4-3.7Z" />
      <path d="M18 7c-2.5 1-3.8 3-3.8 5.6V17h4.6v-4.6h-2.7c0-1.7.7-2.9 2.4-3.7Z" />
    </Icon>
  );
}

function EmbedIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="14" />
      <path d="m9 9-3 3 3 3M15 9l3 3-3 3" />
    </Icon>
  );
}

function FactsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h5M4 12h5M4 17h5" />
      <path d="M13 7h7M13 12h7M13 17h7" strokeDasharray="0.1 3.4" />
    </Icon>
  );
}

function DividerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 12c1.5 0 1.5-3 3-3s1.5 6 3 6 1.5-6 3-6 1.5 6 3 6 1.5-6 3-6 1.5 3 3 3" />
      <path d="M5 4h14M5 20h14" opacity="0.45" />
    </Icon>
  );
}

function PuffIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 7.6c4.9 0 8.3 2.6 8.3 6.6 0 4.1-3.4 6.3-8.3 6.3s-8.3-2.2-8.3-6.3c0-4 3.4-6.6 8.3-6.6Z" />
      <path d="M8.9 13.2v2M15.1 13.2v2" />
      <path d="M4.9 9.9C3.7 7.7 6 6 7.7 7.9M19.1 9.9c1.2-2.2-1.1-3.9-2.8-2" />
      <path d="M12 7.4c.2-2 3.6-2.2 3.4-4.2-.2-1.7-2.9-1.5-2.9.2 0 1.5 1.6 2 3.1 1.8" />
    </Icon>
  );
}

const BLOCK_ICONS: Record<
  MemberBlock["type"],
  (props: IconProps) => React.ReactElement
> = {
  richText: RichTextIcon,
  featuredProject: FeaturedProjectIcon,
  projectList: ProjectListIcon,
  additionalLinks: LinksIcon,
  image: ImageIcon,
  gallery: GalleryIcon,
  calloutQuote: QuoteIcon,
  embed: EmbedIcon,
  facts: FactsIcon,
  divider: DividerIcon,
  puff: PuffIcon,
};

/** Decorative type glyph for a block, used beside its always-present label. */
export function BlockTypeIcon({
  type,
  className,
}: {
  type: MemberBlock["type"];
  className?: string;
}) {
  const Glyph = BLOCK_ICONS[type];
  return <Glyph className={className} />;
}
