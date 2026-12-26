import type {
  MemberImageRef,
  MemberPageFrameV2,
} from "@/lib/members/v2/document";
import {
  MEMBER_CARD_STYLES,
  MEMBER_HEADER_LAYOUTS,
  MEMBER_LOOK_DEFAULTS,
  MEMBER_NAME_STYLES,
  MEMBER_PORTRAIT_STYLES,
  MEMBER_STICKER_SLOTS,
  MEMBER_THEME_PATTERNS,
  type MemberPageLook,
  type MemberStickerId,
  type MemberStickerSlot,
  type MemberStickers,
  type ResolvedMemberLook,
} from "@/lib/members/v2/look";
import {
  getSelectableMemberThemes,
  resolveRenderableThemeAccent,
  type MemberThemePattern,
} from "@/lib/members/v2/themes";

/**
 * Pure changes to how a page looks.
 *
 * Each returns the piece of the frame to store. A document never holds a
 * default, so choosing one removes the key instead of writing it down; a look
 * with nothing left in it disappears altogether.
 */
export type LookChoice = Omit<ResolvedMemberLook, "stickers">;

/** What changes when the look does. `undefined` removes the key. */
export type LookPatch = Partial<
  Pick<MemberPageFrameV2, "theme" | "look" | "cover">
>;

/** One stored form per look: fixed key order, no defaults, no empty parts. */
function tidyLook(
  look: Partial<LookChoice> & { stickers?: MemberStickers },
  themePattern: MemberThemePattern,
): MemberPageLook | undefined {
  const stickers: MemberStickers = {};
  for (const slot of MEMBER_STICKER_SLOTS) {
    const id = look.stickers?.[slot];
    if (id) stickers[slot] = id;
  }
  const tidy: MemberPageLook = {
    ...(look.header && look.header !== MEMBER_LOOK_DEFAULTS.header
      ? { header: look.header }
      : {}),
    ...(look.name && look.name !== MEMBER_LOOK_DEFAULTS.name
      ? { name: look.name }
      : {}),
    ...(look.portrait && look.portrait !== MEMBER_LOOK_DEFAULTS.portrait
      ? { portrait: look.portrait }
      : {}),
    ...(look.cards && look.cards !== MEMBER_LOOK_DEFAULTS.cards
      ? { cards: look.cards }
      : {}),
    ...(look.pattern && look.pattern !== themePattern
      ? { pattern: look.pattern }
      : {}),
    ...(Object.keys(stickers).length > 0 ? { stickers } : {}),
  };
  return Object.keys(tidy).length > 0 ? tidy : undefined;
}

function patternOf(frame: Pick<MemberPageFrameV2, "theme">): MemberThemePattern {
  return (
    resolveRenderableThemeAccent(frame.theme.id, frame.theme.accentId)?.pattern ??
    "plain"
  );
}

/**
 * Changes one or more choices.
 *
 * A cover picture only exists on the banner header, so leaving that header
 * takes the picture off the page. `rememberedCover` puts it back when the
 * owner returns to the banner in the same sitting.
 */
export function changeLook(
  frame: MemberPageFrameV2,
  choice: Partial<LookChoice>,
  rememberedCover?: MemberImageRef,
): LookPatch {
  const look = tidyLook({ ...frame.look, ...choice }, patternOf(frame));
  if (choice.header === undefined) return { look };
  return {
    look,
    cover:
      choice.header === "banner" ? (frame.cover ?? rememberedCover) : undefined,
  };
}

export function changeSticker(
  frame: MemberPageFrameV2,
  slot: MemberStickerSlot,
  sticker: MemberStickerId | null,
): LookPatch {
  const stickers = { ...frame.look?.stickers };
  if (sticker) stickers[slot] = sticker;
  else delete stickers[slot];
  return { look: tidyLook({ ...frame.look, stickers }, patternOf(frame)) };
}

/** A new paper keeps every other choice, and brings its own first colour. */
export function changeTheme(
  frame: MemberPageFrameV2,
  theme: MemberPageFrameV2["theme"],
): LookPatch {
  return {
    theme,
    look: tidyLook({ ...frame.look }, patternOf({ theme })),
  };
}

/** Back to what a new page looks like. Words and pictures stay. */
export function plainLook(): LookPatch {
  return {
    theme: { id: "paper", accentId: "default" },
    look: undefined,
    cover: undefined,
  };
}

/**
 * A random page outfit: paper, colours, pattern, header, lettering, portrait
 * and cards. Stickers and the cover were picked by hand and are not shuffled;
 * the banner only comes up for somebody who has a cover to put on it.
 */
export function shuffleLook(
  frame: MemberPageFrameV2,
  cover: MemberImageRef | undefined = frame.cover,
  random: () => number = Math.random,
): LookPatch {
  const pick = <T,>(from: readonly T[]): T =>
    from[Math.min(from.length - 1, Math.floor(random() * from.length))];

  // Never the paper that is already there: a shuffle has to show.
  const theme = pick(
    getSelectableMemberThemes().filter(({ id }) => id !== frame.theme.id),
  );
  const accentId = pick(Object.keys(theme.accents));
  const header = pick(
    MEMBER_HEADER_LAYOUTS.filter((id) => id !== "banner" || cover),
  );
  const look = tidyLook(
    {
      header,
      name: pick(MEMBER_NAME_STYLES),
      portrait: pick(MEMBER_PORTRAIT_STYLES),
      cards: pick(MEMBER_CARD_STYLES),
      // Half of the time the paper's own pattern, which always suits it.
      pattern: random() < 0.5 ? theme.pattern : pick(MEMBER_THEME_PATTERNS),
      stickers: frame.look?.stickers,
    },
    theme.pattern,
  );
  return {
    theme: { id: theme.id, accentId },
    look,
    cover: header === "banner" ? cover : undefined,
  };
}
