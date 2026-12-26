import type { MemberNameStyle } from "@/lib/members/v2/look";

/**
 * How wide a name is in the display face, in ems.
 *
 * A name should be as big as its place allows, whether it is "Jo" or
 * "Maximiliana Featherstonehaugh". CSS can fit text to a box once it knows the
 * width of the text, and it cannot work that out by itself, so it is estimated
 * here from the letters. The figures are the measured advance widths of
 * Bricolage Grotesque at weight 800, rounded up within each group: a name can
 * come out a touch small, never wider than the page.
 */
const WIDTH_GROUPS: ReadonlyArray<readonly [ems: number, characters: string]> = [
  [0.27, "Iijl.,':;!()/|’"],
  [0.41, "1Jfrt-?"],
  [0.56, "257EFLTZacegkusvxyz_+*\"“”"],
  [0.63, "034689BCDPRSUYbdhnopq#ß"],
  [0.69, "AGHKNOQVX&"],
  [0.94, "MWmw@"],
];

const CHARACTER_EMS = new Map(
  WIDTH_GROUPS.flatMap(([ems, characters]) =>
    [...characters].map((character) => [character, ems] as const),
  ),
);

/** Scripts and symbols that fill a whole square, set in a fallback face. */
const FULL_WIDTH =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}]/u;

const SPACE_EMS = 0.2;
/** A cut-out letter brings its own scrap of paper: padding, edge and gap. */
const SCRAP_EMS = 0.31;
const FULL_WIDTH_EMS = 1.05;
const UNKNOWN_EMS = 0.78;

function measureWord(word: string): number {
  let ems = 0;
  // Accents sit on top of a letter and add no width once taken apart.
  for (const character of word.normalize("NFD")) {
    if (/\p{Mark}/u.test(character)) continue;
    ems +=
      CHARACTER_EMS.get(character) ??
      (FULL_WIDTH.test(character) ? FULL_WIDTH_EMS : UNKNOWN_EMS);
  }
  return ems;
}

/** A run of letters a line may break before: a word, or half of a double name. */
interface NamePart {
  readonly text: string;
  readonly spaced: boolean;
}

function partsOf(name: string): NamePart[] {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .flatMap((word) =>
      word
        .split(/(?<=[^-]-)(?=[^-])/u)
        .map((text, index) => ({ text, spaced: index === 0 })),
    );
}

export interface NameMeasure {
  /** The widest part: the least width that never cuts a word in two. */
  readonly word: number;
  /** The widest line when the name is set on two lines as evenly as it goes. */
  readonly lines: number;
}

export function measureName(name: string, style: MemberNameStyle): NameMeasure {
  // A stamp is set in capitals, which are wider.
  const shown = style === "stamp" ? name.toLocaleUpperCase("en") : name;
  const parts = partsOf(shown);
  const scraps = style === "cutout" ? cutNameIntoScraps(shown) : null;
  const widths = parts.map(
    ({ text }, index) =>
      measureWord(text) + (scraps?.[index].length ?? 0) * SCRAP_EMS,
  );
  if (widths.length === 0) return { word: 1, lines: 1 };

  const lineWidth = (from: number, to: number) => {
    let total = 0;
    for (let index = from; index < to; index += 1) {
      const gap = index > from && (scraps || parts[index].spaced);
      total += widths[index] + (gap ? SPACE_EMS : 0);
    }
    return total;
  };

  let lines = lineWidth(0, widths.length);
  for (let split = 1; split < widths.length; split += 1) {
    lines = Math.min(
      lines,
      Math.max(lineWidth(0, split), lineWidth(split, widths.length)),
    );
  }
  return {
    word: round(Math.max(1, ...widths)),
    lines: round(Math.max(1, lines)),
  };
}

function round(ems: number): number {
  return Math.round(ems * 100) / 100;
}

/**
 * Scripts whose letters stand apart, so a name can be cut between them. In
 * Arabic or Devanagari the letters join, and cutting between them would leave
 * something that no longer reads as the name; those are cut word by word.
 */
const SEPARABLE =
  /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]*$/u;

/** The scraps each part of a cut-out name is made of. */
export function cutNameIntoScraps(name: string): string[][] {
  const parts = partsOf(name);
  if (!SEPARABLE.test(name)) return parts.map(({ text }) => [text]);
  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  return parts.map(({ text }) =>
    Array.from(segmenter.segment(text), (part) => part.segment),
  );
}
