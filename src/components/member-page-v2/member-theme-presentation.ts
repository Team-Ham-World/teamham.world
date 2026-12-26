import type { CSSProperties } from "react";

import type { ResolvedMemberThemeAccent } from "@/lib/members/v2/themes";

/**
 * One application-owned bridge from reviewed registry tokens to local CSS.
 *
 * Tailwind's color utilities read the `--color-*` aliases declared by the
 * theme-surface class; documents never provide any value here. The order is
 * fixed so the inline style and the stylesheet form below stay identical.
 */
const MEMBER_THEME_CUSTOM_PROPERTIES = [
  ["--member-paper", "paper"],
  ["--member-ink", "ink"],
  ["--member-border", "border"],
  ["--member-muted", "muted"],
  ["--member-surface", "surface"],
  ["--member-decorative-red", "decorativeRed"],
  ["--member-interactive-blue", "interactiveBlue"],
] as const satisfies ReadonlyArray<
  readonly [string, keyof ResolvedMemberThemeAccent["tokens"]]
>;

/** Registry tokens are literal six-digit hex; nothing else may reach CSS. */
const REVIEWED_TOKEN = /^#[0-9a-f]{6}$/i;

/** How much of the ink a hard shadow keeps on dark paper. */
const DARK_SHADOW_INK = 0.38;

function mixHex(first: string, second: string, share: number): string {
  const channels = [1, 3, 5].map((offset) => {
    const a = Number.parseInt(first.slice(offset, offset + 2), 16);
    const b = Number.parseInt(second.slice(offset, offset + 2), 16);
    return Math.round(a * share + b * (1 - share))
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/**
 * What a theme needs beyond its seven colours: which way round the browser
 * should draw its own controls, and a shadow that stays behind the page. On
 * light paper that is the ink; on dark paper the ink is the lightest colour
 * there is, so the shadow is mostly paper.
 */
function derivedProperties(
  theme: ResolvedMemberThemeAccent,
): ReadonlyArray<readonly [string, string]> {
  const { ink, paper } = theme.tokens;
  return [
    [
      "--member-shadow",
      theme.tone === "dark" ? mixHex(ink, paper, DARK_SHADOW_INK) : ink,
    ],
    ["--member-scheme", theme.tone],
  ];
}

export function memberThemeStyle(
  theme: ResolvedMemberThemeAccent,
): CSSProperties {
  return Object.fromEntries([
    ...MEMBER_THEME_CUSTOM_PROPERTIES.map(([property, token]) => [
      property,
      theme.tokens[token],
    ]),
    ...derivedProperties(theme),
  ]) as CSSProperties;
}

/**
 * The same declarations as text, for the one stylesheet a member page installs.
 *
 * A page's theme has to reach `body` for the whole sheet to carry it, and no
 * element inside the page can hand a custom property to an ancestor. React
 * escapes the `style` prop for us but not stylesheet text, so every value is
 * checked against the shape the reviewed registry is allowed to hold. The
 * registry is a closed `as const` map, so this can only fail if someone edits
 * it into something that is no longer a colour — which is exactly when a page
 * should refuse to install it.
 */
export function memberThemeCustomPropertyText(
  theme: ResolvedMemberThemeAccent,
): string {
  const tokens = MEMBER_THEME_CUSTOM_PROPERTIES.map(([property, token]) => {
    const value = theme.tokens[token];
    if (!REVIEWED_TOKEN.test(value)) {
      throw new Error(
        `member theme ${theme.themeId}/${theme.accentId} has a non-reviewed ${token} token`,
      );
    }
    return `${property}:${value}`;
  });
  const derived = derivedProperties(theme).map(
    ([property, value]) => `${property}:${value}`,
  );
  return [...tokens, ...derived].join(";");
}
