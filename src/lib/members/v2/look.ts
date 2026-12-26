/**
 * The closed set of looks a member can give their page.
 *
 * Same contract as the theme registry: a document stores one of these IDs and
 * nothing else. What an ID looks like belongs to the application, so a page can
 * be dressed up in thousands of ways without a single member-written style.
 *
 * Every choice has a default, and a document never stores the default: an
 * absent key is what "I did not pick anything" looks like. That keeps pages
 * saved before these options existed byte for byte the same.
 */

import type { MemberThemePattern } from "@/lib/members/v2/themes";
import { MEMBER_THEME_PATTERNS } from "@/lib/members/v2/themes";

/** How the profile and the blocks share the page. */
export const MEMBER_HEADER_LAYOUTS = [
  "classic",
  "poster",
  "banner",
  "centered",
  "card",
  "sidebar",
] as const;
export type MemberHeaderLayout = (typeof MEMBER_HEADER_LAYOUTS)[number];

/** How the member's name is lettered. */
export const MEMBER_NAME_STYLES = [
  "underline",
  "marker",
  "label",
  "cutout",
  "stamp",
  "plain",
] as const;
export type MemberNameStyle = (typeof MEMBER_NAME_STYLES)[number];

/** How the portrait is mounted. */
export const MEMBER_PORTRAIT_STYLES = [
  "print",
  "polaroid",
  "taped",
  "postage",
  "round",
] as const;
export type MemberPortraitStyle = (typeof MEMBER_PORTRAIT_STYLES)[number];

/** How every card on the page is made. */
export const MEMBER_CARD_STYLES = [
  "cut",
  "flat",
  "taped",
  "stitched",
  "open",
] as const;
export type MemberCardStyle = (typeof MEMBER_CARD_STYLES)[number];

/** Drawn stickers. Decoration only: none of them says something on its own. */
export const MEMBER_STICKER_IDS = [
  "star",
  "heart",
  "bolt",
  "smiley",
  "eyes",
  "flower",
  "mushroom",
  "cherry",
  "leaf",
  "gamepad",
  "dice",
  "music",
  "coffee",
  "cat",
  "paw",
  "ghost",
  "flame",
  "moon",
  "crown",
  "planet",
] as const;
export type MemberStickerId = (typeof MEMBER_STICKER_IDS)[number];

/** The places on a page that can hold one sticker each. */
export const MEMBER_STICKER_SLOTS = ["portrait", "name", "end"] as const;
export type MemberStickerSlot = (typeof MEMBER_STICKER_SLOTS)[number];

export type MemberStickers = Partial<Record<MemberStickerSlot, MemberStickerId>>;

/** What a document stores. Every key is optional and never holds its default. */
export interface MemberPageLook {
  header?: Exclude<MemberHeaderLayout, "classic">;
  name?: Exclude<MemberNameStyle, "underline">;
  portrait?: Exclude<MemberPortraitStyle, "print">;
  cards?: Exclude<MemberCardStyle, "cut">;
  /** Absent means the pattern the chosen paper comes with. */
  pattern?: MemberThemePattern;
  stickers?: MemberStickers;
}

export const MEMBER_LOOK_DEFAULTS = {
  header: "classic",
  name: "underline",
  portrait: "print",
  cards: "cut",
} as const satisfies {
  header: MemberHeaderLayout;
  name: MemberNameStyle;
  portrait: MemberPortraitStyle;
  cards: MemberCardStyle;
};

/** A look with every default filled in, which is what renderers consume. */
export interface ResolvedMemberLook {
  readonly header: MemberHeaderLayout;
  readonly name: MemberNameStyle;
  readonly portrait: MemberPortraitStyle;
  readonly cards: MemberCardStyle;
  readonly pattern: MemberThemePattern;
  readonly stickers: Readonly<MemberStickers>;
}

export function resolveMemberLook(
  look: MemberPageLook | undefined,
  themePattern: MemberThemePattern,
): ResolvedMemberLook {
  return {
    header: look?.header ?? MEMBER_LOOK_DEFAULTS.header,
    name: look?.name ?? MEMBER_LOOK_DEFAULTS.name,
    portrait: look?.portrait ?? MEMBER_LOOK_DEFAULTS.portrait,
    cards: look?.cards ?? MEMBER_LOOK_DEFAULTS.cards,
    pattern: look?.pattern ?? themePattern,
    stickers: look?.stickers ?? {},
  };
}

/** A choice in a picker: what it is called and what it does, in plain words. */
export interface MemberLookOption {
  readonly label: string;
  readonly description: string;
}

export const MEMBER_HEADER_LAYOUT_OPTIONS = {
  classic: {
    label: "Side by side",
    description: "Your profile, with your first block next to it.",
  },
  poster: {
    label: "Poster",
    description: "Your name as big as the page allows.",
  },
  banner: {
    label: "Banner",
    description: "A wide cover picture across the top.",
  },
  centered: {
    label: "Centered",
    description: "Everything on one line down the middle.",
  },
  card: {
    label: "Member card",
    description: "Your profile on one big card.",
  },
  sidebar: {
    label: "Sidebar",
    description: "Your profile stays in view while the blocks scroll.",
  },
} as const satisfies Record<MemberHeaderLayout, MemberLookOption>;

export const MEMBER_NAME_STYLE_OPTIONS = {
  underline: { label: "Underlined", description: "A quick stroke of the pen." },
  marker: { label: "Marker", description: "Highlighted in your accent color." },
  label: { label: "Label", description: "Light letters on a dark strip." },
  cutout: { label: "Cut out", description: "Letters cut from old magazines." },
  stamp: { label: "Stamp", description: "Inside a stamped border." },
  plain: { label: "Plain", description: "Just your name." },
} as const satisfies Record<MemberNameStyle, MemberLookOption>;

export const MEMBER_PORTRAIT_STYLE_OPTIONS = {
  print: { label: "Print", description: "A framed print with a hard shadow." },
  polaroid: { label: "Instant photo", description: "White edge, thick bottom." },
  taped: { label: "Taped", description: "Stuck to the page with tape." },
  postage: { label: "Postage stamp", description: "Perforated all the way round." },
  round: { label: "Round", description: "Cut out in a circle." },
} as const satisfies Record<MemberPortraitStyle, MemberLookOption>;

export const MEMBER_CARD_STYLE_OPTIONS = {
  cut: { label: "Cut paper", description: "Dark edge and a hard shadow." },
  flat: { label: "Flat", description: "A dark edge, no shadow." },
  taped: { label: "Taped", description: "No edge, a strip of tape on top." },
  stitched: { label: "Stitched", description: "A dashed seam inside the edge." },
  open: { label: "Open", description: "No card, only a line above." },
} as const satisfies Record<MemberCardStyle, MemberLookOption>;

export const MEMBER_PATTERN_OPTIONS = {
  plain: { label: "Plain", description: "Nothing but paper." },
  ruled: { label: "Ruled", description: "Writing lines." },
  grid: { label: "Grid", description: "Drafting squares." },
  dots: { label: "Dots", description: "Halftone dots." },
  stripes: { label: "Stripes", description: "Diagonal stripes." },
  checks: { label: "Checks", description: "A picnic cloth." },
  crosses: { label: "Crosses", description: "Little printer's marks." },
  confetti: { label: "Confetti", description: "Scraps of cut paper." },
} as const satisfies Record<MemberThemePattern, MemberLookOption>;

export const MEMBER_STICKER_LABELS = {
  star: "Star",
  heart: "Heart",
  bolt: "Lightning bolt",
  smiley: "Smiley",
  eyes: "Eyes",
  flower: "Flower",
  mushroom: "Mushroom",
  cherry: "Cherries",
  leaf: "Leaf",
  gamepad: "Gamepad",
  dice: "Dice",
  music: "Music",
  coffee: "Coffee",
  cat: "Cat",
  paw: "Paw",
  ghost: "Ghost",
  flame: "Flame",
  moon: "Moon",
  crown: "Crown",
  planet: "Planet",
} as const satisfies Record<MemberStickerId, string>;

export const MEMBER_STICKER_SLOT_LABELS = {
  portrait: "On your portrait",
  name: "Next to your name",
  end: "At the end of the page",
} as const satisfies Record<MemberStickerSlot, string>;

export { MEMBER_THEME_PATTERNS };
export type { MemberThemePattern };
