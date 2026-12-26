import type { MemberThemeId } from "@/lib/members/v2/document";

export const PAPER_DEFAULT_ACCENT_ID = "default" as const;
export const NEWSPRINT_DEFAULT_ACCENT_ID = "press-red" as const;
export const BLUEPRINT_DEFAULT_ACCENT_ID = "technical-blue" as const;
export const RISO_DEFAULT_ACCENT_ID = "soy-red" as const;

/**
 * The textures a page's paper can carry. They are drawn by the renderer in the
 * theme's own ink, so a pattern works on every paper.
 */
export const MEMBER_THEME_PATTERNS = [
  "plain",
  "ruled",
  "grid",
  "dots",
  "stripes",
  "checks",
  "crosses",
  "confetti",
] as const;

export type MemberThemePattern = (typeof MEMBER_THEME_PATTERNS)[number];

/**
 * Whether the paper is lighter than the ink. Browsers need to know this for
 * scrollbars and form controls, and hard shadows are drawn softer on dark
 * paper, where a shadow in full ink would be the brightest thing on the page.
 */
export type MemberThemeTone = "light" | "dark";

export interface MemberThemeSemanticTokens {
  readonly paper: string;
  readonly ink: string;
  readonly border: string;
  readonly muted: string;
  readonly surface: string;
  readonly decorativeRed: string;
  readonly interactiveBlue: string;
}

export interface MemberThemeAccentDefinition {
  readonly label: string;
  readonly tokens: MemberThemeSemanticTokens;
}

/**
 * Theme lifecycle.
 *
 * - `active`: selectable in the editor picker and renderable everywhere.
 * - `legacy`: renderable and valid for stored documents, but omitted from the
 *   picker so it cannot be newly selected.
 * - `revoked`: rejected by validation and rendering everywhere (fail closed).
 *
 * Retiring a theme moves it to `legacy` so existing pages keep rendering.
 * Only a reviewed safety revocation moves a theme to `revoked`, and only
 * after every stored draft and published snapshot has been audited.
 */
export type MemberThemeLifecycle = "active" | "legacy" | "revoked";

interface MemberThemeDefinitionBase {
  readonly id: MemberThemeId;
  readonly label: string;
  readonly description: string;
  readonly tone: MemberThemeTone;
  /** The texture this paper comes with; a member may pick another one. */
  readonly pattern: MemberThemePattern;
}

export type ActiveMemberThemeDefinition = MemberThemeDefinitionBase & {
  readonly lifecycle: "active";
  readonly defaultAccentId: string;
  readonly accents: Readonly<Record<string, MemberThemeAccentDefinition>>;
};

export type LegacyMemberThemeDefinition = MemberThemeDefinitionBase & {
  readonly lifecycle: "legacy";
  readonly defaultAccentId: string;
  readonly accents: Readonly<Record<string, MemberThemeAccentDefinition>>;
};

export type RevokedMemberThemeDefinition = MemberThemeDefinitionBase & {
  readonly lifecycle: "revoked";
  readonly defaultAccentId: null;
  readonly accents: Readonly<Record<string, never>>;
};

/** Themes a stored document may render: `active` and `legacy`. */
export type RenderableMemberThemeDefinition =
  | ActiveMemberThemeDefinition
  | LegacyMemberThemeDefinition;

export type MemberThemeDefinition =
  | ActiveMemberThemeDefinition
  | LegacyMemberThemeDefinition
  | RevokedMemberThemeDefinition;

/** What every accent of one theme shares. */
type MemberThemeSheet = Omit<
  MemberThemeSemanticTokens,
  "decorativeRed" | "interactiveBlue"
>;

function accent(
  sheet: MemberThemeSheet,
  label: string,
  decorativeRed: string,
  interactiveBlue: string,
): MemberThemeAccentDefinition {
  return { label, tokens: { ...sheet, decorativeRed, interactiveBlue } };
}

const PAPER_SHEET: MemberThemeSheet = {
  paper: "#f6f1e5",
  ink: "#1c1a17",
  border: "#1c1a17",
  muted: "#5c5648",
  surface: "#fffdf6",
};

const NEWSPRINT_SHEET: MemberThemeSheet = {
  paper: "#f1efe8",
  ink: "#161616",
  border: "#161616",
  muted: "#55534e",
  surface: "#fbfaf4",
};

const BLUEPRINT_SHEET: MemberThemeSheet = {
  paper: "#edf5f3",
  ink: "#102f39",
  border: "#1e5261",
  muted: "#43636b",
  surface: "#f8fcfb",
};

const RISO_SHEET: MemberThemeSheet = {
  paper: "#f6eedf",
  ink: "#251d1d",
  border: "#251d1d",
  muted: "#665651",
  surface: "#fff9ee",
};

const GALLERY_SHEET: MemberThemeSheet = {
  paper: "#fafaf7",
  ink: "#111111",
  border: "#111111",
  muted: "#565656",
  surface: "#ffffff",
};

const POSTCARD_SHEET: MemberThemeSheet = {
  paper: "#fbe6e1",
  ink: "#2b1418",
  border: "#2b1418",
  muted: "#6d484d",
  surface: "#fff6f3",
};

const SUNDAY_SHEET: MemberThemeSheet = {
  paper: "#fdeeb5",
  ink: "#1d1a12",
  border: "#1d1a12",
  muted: "#5d532f",
  surface: "#fffae3",
};

const LEDGER_SHEET: MemberThemeSheet = {
  paper: "#e6efdc",
  ink: "#16271b",
  border: "#23422d",
  muted: "#445a43",
  surface: "#f7fbf1",
};

const AIRMAIL_SHEET: MemberThemeSheet = {
  paper: "#e9f0fa",
  ink: "#14213d",
  border: "#1d3057",
  muted: "#465574",
  surface: "#f9fbff",
};

const KRAFT_SHEET: MemberThemeSheet = {
  paper: "#dcc4a2",
  ink: "#231a10",
  border: "#231a10",
  muted: "#4f3f2b",
  surface: "#f1e4cd",
};

const CARBON_SHEET: MemberThemeSheet = {
  paper: "#17171a",
  ink: "#f3efe4",
  border: "#f3efe4",
  muted: "#b5b0a4",
  surface: "#232328",
};

const CHALKBOARD_SHEET: MemberThemeSheet = {
  paper: "#1d382f",
  ink: "#f4f1e4",
  border: "#f4f1e4",
  muted: "#bccabd",
  surface: "#28473c",
};

const CYANOTYPE_SHEET: MemberThemeSheet = {
  paper: "#123a6d",
  ink: "#f3f7ff",
  border: "#f3f7ff",
  muted: "#bfd0ea",
  surface: "#1b4a86",
};

const MIDNIGHT_SHEET: MemberThemeSheet = {
  paper: "#25173a",
  ink: "#fbf3ff",
  border: "#fbf3ff",
  muted: "#c6b7d9",
  surface: "#33224e",
};

/**
 * Closed, reviewed theme registry.
 *
 * Documents store only the IDs below. Colors and labels remain application
 * owned so arbitrary or revoked values fail validation instead of becoming
 * member-authored presentation. Retired themes stay here as `legacy`; only a
 * reviewed revocation flips an entry to `revoked` after auditing stored docs.
 *
 * Every pair below is measured in
 * `docs/website/evidence/MEMBER_PAGE_V2_THEME_CONTRAST.md`, and a test
 * recalculates that table, so a colour cannot change without its evidence.
 */
export const MEMBER_PAGE_THEME_REGISTRY = {
  paper: {
    id: "paper",
    label: "Paper",
    description: "HAM's warm cut-and-paste house style.",
    lifecycle: "active",
    tone: "light",
    pattern: "plain",
    defaultAccentId: PAPER_DEFAULT_ACCENT_ID,
    accents: {
      [PAPER_DEFAULT_ACCENT_ID]: accent(
        PAPER_SHEET,
        "House accents",
        "#d93625",
        "#1d4ed8",
      ),
      moss: accent(PAPER_SHEET, "Moss", "#4b7a2b", "#33621a"),
      plum: accent(PAPER_SHEET, "Plum", "#93357f", "#7a2869"),
      tangerine: accent(PAPER_SHEET, "Tangerine", "#c4560c", "#994106"),
      ink: accent(PAPER_SHEET, "Only ink", "#1c1a17", "#1c1a17"),
    },
  },
  newsprint: {
    id: "newsprint",
    label: "Newsprint",
    description: "Crisp editorial rules on a soft monochrome sheet.",
    lifecycle: "active",
    tone: "light",
    pattern: "ruled",
    defaultAccentId: NEWSPRINT_DEFAULT_ACCENT_ID,
    accents: {
      [NEWSPRINT_DEFAULT_ACCENT_ID]: accent(
        NEWSPRINT_SHEET,
        "Press red",
        "#a62b24",
        "#8f2f27",
      ),
      "archive-blue": accent(
        NEWSPRINT_SHEET,
        "Archive blue",
        "#245875",
        "#174f78",
      ),
      "bottle-green": accent(
        NEWSPRINT_SHEET,
        "Bottle green",
        "#2a6146",
        "#1d5338",
      ),
      "all-black": accent(NEWSPRINT_SHEET, "All black", "#161616", "#161616"),
    },
  },
  blueprint: {
    id: "blueprint",
    label: "Blueprint",
    description: "A light drafting grid with precise technical ink.",
    lifecycle: "active",
    tone: "light",
    pattern: "grid",
    defaultAccentId: BLUEPRINT_DEFAULT_ACCENT_ID,
    accents: {
      [BLUEPRINT_DEFAULT_ACCENT_ID]: accent(
        BLUEPRINT_SHEET,
        "Technical blue",
        "#0e5a70",
        "#0b4f75",
      ),
      "survey-orange": accent(
        BLUEPRINT_SHEET,
        "Survey orange",
        "#a34a1b",
        "#873817",
      ),
      "plotter-magenta": accent(
        BLUEPRINT_SHEET,
        "Plotter magenta",
        "#a12a6b",
        "#8a1e59",
      ),
    },
  },
  riso: {
    id: "riso",
    label: "Riso",
    description: "Warm stock with a restrained halftone ink texture.",
    lifecycle: "active",
    tone: "light",
    pattern: "dots",
    defaultAccentId: RISO_DEFAULT_ACCENT_ID,
    accents: {
      [RISO_DEFAULT_ACCENT_ID]: accent(
        RISO_SHEET,
        "Soy red",
        "#ad2443",
        "#8b244b",
      ),
      indigo: accent(RISO_SHEET, "Indigo", "#41529a", "#33458a"),
      teal: accent(RISO_SHEET, "Teal", "#0f7470", "#0b5f5c"),
      violet: accent(RISO_SHEET, "Violet", "#7547a8", "#613592"),
    },
  },
  gallery: {
    id: "gallery",
    label: "Gallery",
    description: "Bright white walls that leave the talking to your pictures.",
    lifecycle: "active",
    tone: "light",
    pattern: "plain",
    defaultAccentId: "signal-red",
    accents: {
      "signal-red": accent(GALLERY_SHEET, "Signal red", "#d7261e", "#b3190f"),
      cobalt: accent(GALLERY_SHEET, "Cobalt", "#2747d9", "#1d3bc4"),
      evergreen: accent(GALLERY_SHEET, "Evergreen", "#1f7a4d", "#17643e"),
      violet: accent(GALLERY_SHEET, "Violet", "#7a3cc7", "#6429b3"),
    },
  },
  postcard: {
    id: "postcard",
    label: "Postcard",
    description: "Faded pink card from a seaside kiosk.",
    lifecycle: "active",
    tone: "light",
    pattern: "dots",
    defaultAccentId: "cherry",
    accents: {
      cherry: accent(POSTCARD_SHEET, "Cherry", "#c2203f", "#a11533"),
      lagoon: accent(POSTCARD_SHEET, "Lagoon", "#0f6f78", "#0a5a63"),
      plum: accent(POSTCARD_SHEET, "Plum", "#87327c", "#722768"),
    },
  },
  sunday: {
    id: "sunday",
    label: "Sunday comics",
    description: "Yellowed newsprint from the funny pages.",
    lifecycle: "active",
    tone: "light",
    pattern: "dots",
    defaultAccentId: "comic-red",
    accents: {
      "comic-red": accent(SUNDAY_SHEET, "Comic red", "#cf2a1d", "#a51f15"),
      "comic-blue": accent(SUNDAY_SHEET, "Comic blue", "#1f4fbf", "#1a43a6"),
      "comic-green": accent(SUNDAY_SHEET, "Comic green", "#2f6f2f", "#225c25"),
    },
  },
  ledger: {
    id: "ledger",
    label: "Ledger",
    description: "Pale green accounting paper, squared for sums.",
    lifecycle: "active",
    tone: "light",
    pattern: "grid",
    defaultAccentId: "ledger-green",
    accents: {
      "ledger-green": accent(
        LEDGER_SHEET,
        "Ledger green",
        "#2b6b3f",
        "#1f5a33",
      ),
      "correction-red": accent(
        LEDGER_SHEET,
        "Correction red",
        "#b02a20",
        "#93211a",
      ),
    },
  },
  airmail: {
    id: "airmail",
    label: "Airmail",
    description: "Thin blue writing paper with a striped edge.",
    lifecycle: "active",
    tone: "light",
    pattern: "stripes",
    defaultAccentId: "air-red",
    accents: {
      "air-red": accent(AIRMAIL_SHEET, "Air red", "#c9302c", "#a8231f"),
      "air-blue": accent(AIRMAIL_SHEET, "Air blue", "#2456b8", "#1b479e"),
    },
  },
  kraft: {
    id: "kraft",
    label: "Kraft",
    description: "Brown parcel paper, the kind you keep for wrapping.",
    lifecycle: "active",
    tone: "light",
    pattern: "plain",
    defaultAccentId: "stamp-red",
    accents: {
      "stamp-red": accent(KRAFT_SHEET, "Stamp red", "#a3231b", "#8a1a14"),
      "parcel-blue": accent(KRAFT_SHEET, "Parcel blue", "#1f438f", "#1a397d"),
      "twine-green": accent(KRAFT_SHEET, "Twine green", "#2f5a2c", "#264c24"),
    },
  },
  carbon: {
    id: "carbon",
    label: "Carbon copy",
    description: "Black carbon paper with one bright ink.",
    lifecycle: "active",
    tone: "dark",
    pattern: "plain",
    defaultAccentId: "toner-red",
    accents: {
      "toner-red": accent(CARBON_SHEET, "Toner red", "#ff6b57", "#ff8f7f"),
      highlighter: accent(CARBON_SHEET, "Highlighter", "#e6f24a", "#dfee5c"),
      cyan: accent(CARBON_SHEET, "Cyan", "#57d3ff", "#7cdcff"),
      "hot-pink": accent(CARBON_SHEET, "Hot pink", "#ff7ac6", "#ff9ad4"),
    },
  },
  chalkboard: {
    id: "chalkboard",
    label: "Chalkboard",
    description: "Green slate, dusty chalk.",
    lifecycle: "active",
    tone: "dark",
    pattern: "plain",
    defaultAccentId: "chalk-yellow",
    accents: {
      "chalk-yellow": accent(
        CHALKBOARD_SHEET,
        "Yellow chalk",
        "#ffd866",
        "#ffe08a",
      ),
      "chalk-pink": accent(
        CHALKBOARD_SHEET,
        "Pink chalk",
        "#ffa9b8",
        "#ffbcc8",
      ),
      "chalk-blue": accent(
        CHALKBOARD_SHEET,
        "Blue chalk",
        "#a4d6ff",
        "#b9e0ff",
      ),
    },
  },
  cyanotype: {
    id: "cyanotype",
    label: "Cyanotype",
    description: "A sun print: white lines on deep blue.",
    lifecycle: "active",
    tone: "dark",
    pattern: "grid",
    defaultAccentId: "print-white",
    accents: {
      "print-white": accent(
        CYANOTYPE_SHEET,
        "Print white",
        "#d9e8ff",
        "#dcebff",
      ),
      "signal-yellow": accent(
        CYANOTYPE_SHEET,
        "Signal yellow",
        "#ffd447",
        "#ffdf73",
      ),
      coral: accent(CYANOTYPE_SHEET, "Coral", "#ffa593", "#ffb8aa"),
    },
  },
  midnight: {
    id: "midnight",
    label: "Midnight",
    description: "Purple dark, made for reading late.",
    lifecycle: "active",
    tone: "dark",
    pattern: "crosses",
    defaultAccentId: "flamingo",
    accents: {
      flamingo: accent(MIDNIGHT_SHEET, "Flamingo", "#ff7fb0", "#ff9cc3"),
      mint: accent(MIDNIGHT_SHEET, "Mint", "#6fe3b5", "#8cebc5"),
      ember: accent(MIDNIGHT_SHEET, "Ember", "#ffab57", "#ffbd7a"),
    },
  },
} as const satisfies Record<MemberThemeId, MemberThemeDefinition>;

export interface ResolvedMemberThemeAccent {
  themeId: MemberThemeId;
  themeLabel: string;
  tone: MemberThemeTone;
  pattern: MemberThemePattern;
  accentId: string;
  accentLabel: string;
  tokens: MemberThemeSemanticTokens;
}

/**
 * Exhaustiveness guard for the theme lifecycle union. Adding a lifecycle
 * state without updating the switches below becomes a compile error.
 */
export function assertNeverMemberThemeLifecycle(definition: never): never {
  throw new Error(
    `Unhandled member theme lifecycle: ${String(definition)}.`,
  );
}

export function isMemberThemeId(value: string): value is MemberThemeId {
  return Object.hasOwn(MEMBER_PAGE_THEME_REGISTRY, value);
}

export function isSelectableMemberThemeDefinition(
  definition: MemberThemeDefinition,
): definition is ActiveMemberThemeDefinition {
  return definition.lifecycle === "active";
}

export function isRenderableMemberThemeDefinition(
  definition: MemberThemeDefinition,
): definition is RenderableMemberThemeDefinition {
  return definition.lifecycle === "active" || definition.lifecycle === "legacy";
}

/** Pure picker filter: keeps only themes that may be newly selected. */
export function selectSelectableMemberThemes(
  definitions: readonly MemberThemeDefinition[],
): readonly ActiveMemberThemeDefinition[] {
  return definitions.filter(isSelectableMemberThemeDefinition);
}

/** Pure renderability filter: keeps themes stored documents may render. */
export function selectRenderableMemberThemes(
  definitions: readonly MemberThemeDefinition[],
): readonly RenderableMemberThemeDefinition[] {
  return definitions.filter(isRenderableMemberThemeDefinition);
}

function getMemberThemeDefinitions(): readonly MemberThemeDefinition[] {
  return Object.values(MEMBER_PAGE_THEME_REGISTRY);
}

/** Picker data: `active` themes only. Legacy themes are omitted. */
export function getSelectableMemberThemes(): readonly ActiveMemberThemeDefinition[] {
  return selectSelectableMemberThemes(getMemberThemeDefinitions());
}

/** Themes a stored document may render: `active` and `legacy`. */
export function getRenderableMemberThemes(): readonly RenderableMemberThemeDefinition[] {
  return selectRenderableMemberThemes(getMemberThemeDefinitions());
}

/**
 * Typed registry lookup. Returns `null` for values outside the registry; the
 * union return type (not the `as const` literal type) is what lets callers
 * switch over the lifecycle exhaustively.
 */
export function getMemberThemeDefinition(
  themeId: string,
): MemberThemeDefinition | null {
  if (!isMemberThemeId(themeId)) return null;
  return MEMBER_PAGE_THEME_REGISTRY[themeId];
}

/**
 * Looks up a theme definition that a stored document may render. Returns
 * `null` for unknown and revoked themes so callers fail closed.
 */
export function getRenderableMemberThemeDefinition(
  themeId: string,
): RenderableMemberThemeDefinition | null {
  if (!isMemberThemeId(themeId)) return null;
  const definition = MEMBER_PAGE_THEME_REGISTRY[themeId];
  return isRenderableMemberThemeDefinition(definition) ? definition : null;
}

/**
 * Resolves an accent against a single definition. This is the one place that
 * turns a lifecycle into renderability, so tests can exercise every state
 * without mutating the registry.
 */
export function resolveThemeAccentFromDefinition(
  definition: MemberThemeDefinition,
  accentId: string,
): ResolvedMemberThemeAccent | null {
  switch (definition.lifecycle) {
    case "active":
    case "legacy": {
      if (!Object.hasOwn(definition.accents, accentId)) return null;
      const accent = definition.accents[accentId];
      if (!accent) return null;
      return {
        themeId: definition.id,
        themeLabel: definition.label,
        tone: definition.tone,
        pattern: definition.pattern,
        accentId,
        accentLabel: accent.label,
        tokens: accent.tokens,
      };
    }
    case "revoked":
      return null;
    default:
      return assertNeverMemberThemeLifecycle(definition);
  }
}

/**
 * The stored-document acceptance decision used by validation: `active` and
 * `legacy` pairs are valid when the accent exists; `revoked` always fails.
 */
export function isRenderableThemeAccentPair(
  definition: MemberThemeDefinition,
  accentId: unknown,
): boolean {
  switch (definition.lifecycle) {
    case "active":
    case "legacy":
      return (
        typeof accentId === "string" &&
        Object.hasOwn(definition.accents, accentId)
      );
    case "revoked":
      return false;
    default:
      return assertNeverMemberThemeLifecycle(definition);
  }
}

/**
 * Write-boundary predicate for new selections: only an `active` theme with an
 * existing accent may be newly chosen. Legacy pairs are not selectable and
 * must reach writes only through the guarded unchanged comparison in autosave
 * (`classifyThemeAccentPairForWrite`).
 */
export function isSelectableThemeAccentPair(
  definition: MemberThemeDefinition,
  accentId: unknown,
): boolean {
  switch (definition.lifecycle) {
    case "active":
      return (
        typeof accentId === "string" &&
        Object.hasOwn(definition.accents, accentId)
      );
    case "legacy":
    case "revoked":
      return false;
    default:
      return assertNeverMemberThemeLifecycle(definition);
  }
}

/**
 * Write-acceptance decision for a theme pair submitted through a mutation.
 *
 * This is deliberately narrower than the read/render acceptance
 * (`isRenderableThemeAccentPair`) that validation applies to stored
 * documents:
 *
 * - `selectable`: an active pair; may be written freely.
 * - `legacy-unchanged-only`: a legacy pair; may be written only when it
 *   exactly equals the pair already stored on the draft. The comparison runs
 *   inside the guarded autosave statement so it stays atomic with the write.
 * - `rejected`: revoked or otherwise unknown pairs; never writable.
 */
export type MemberThemeWriteDecision =
  | { readonly kind: "selectable" }
  | { readonly kind: "legacy-unchanged-only" }
  | { readonly kind: "rejected" };

function classifyThemeAccentPairForWriteFromLifecycle(
  definition: MemberThemeDefinition,
  accentId: unknown,
): MemberThemeWriteDecision {
  switch (definition.lifecycle) {
    case "active":
      return isSelectableThemeAccentPair(definition, accentId)
        ? { kind: "selectable" }
        : { kind: "rejected" };
    case "legacy":
      return isRenderableThemeAccentPair(definition, accentId)
        ? { kind: "legacy-unchanged-only" }
        : { kind: "rejected" };
    case "revoked":
      return { kind: "rejected" };
    default:
      return assertNeverMemberThemeLifecycle(definition);
  }
}

/** Definition-level write-acceptance classification. */
export function classifyThemeAccentPairForWriteFromDefinition(
  definition: MemberThemeDefinition,
  accentId: unknown,
): MemberThemeWriteDecision {
  return classifyThemeAccentPairForWriteFromLifecycle(definition, accentId);
}

/** Registry-level write-acceptance classification for submitted theme pairs. */
export function classifyThemeAccentPairForWrite(
  themeId: unknown,
  accentId: unknown,
): MemberThemeWriteDecision {
  if (typeof themeId !== "string" || !isMemberThemeId(themeId)) {
    return { kind: "rejected" };
  }
  return classifyThemeAccentPairForWriteFromLifecycle(
    MEMBER_PAGE_THEME_REGISTRY[themeId],
    accentId,
  );
}

function resolveThemeAccentWithLifecycle(
  themeId: unknown,
  accentId: unknown,
  lifecycleAccepts: (definition: MemberThemeDefinition) => boolean,
): ResolvedMemberThemeAccent | null {
  if (typeof themeId !== "string" || typeof accentId !== "string") return null;
  if (!isMemberThemeId(themeId)) return null;
  const definition = MEMBER_PAGE_THEME_REGISTRY[themeId];
  if (!lifecycleAccepts(definition)) return null;
  return resolveThemeAccentFromDefinition(definition, accentId);
}

/** Resolution for new selections: `active` themes only. */
export function resolveSelectableThemeAccent(
  themeId: unknown,
  accentId: unknown,
): ResolvedMemberThemeAccent | null {
  return resolveThemeAccentWithLifecycle(
    themeId,
    accentId,
    isSelectableMemberThemeDefinition,
  );
}

/** Resolution for stored documents and rendering: `active` and `legacy`. */
export function resolveRenderableThemeAccent(
  themeId: unknown,
  accentId: unknown,
): ResolvedMemberThemeAccent | null {
  return resolveThemeAccentWithLifecycle(
    themeId,
    accentId,
    isRenderableMemberThemeDefinition,
  );
}

export function isSelectableThemeAccent(
  themeId: unknown,
  accentId: unknown,
): boolean {
  return resolveSelectableThemeAccent(themeId, accentId) !== null;
}

export function isRenderableThemeAccent(
  themeId: unknown,
  accentId: unknown,
): boolean {
  return resolveRenderableThemeAccent(themeId, accentId) !== null;
}

/** Default accent of a theme a stored document may render. */
export function getDefaultRenderableThemeAccent(
  themeId: unknown,
): ResolvedMemberThemeAccent | null {
  if (typeof themeId !== "string") return null;
  const definition = getRenderableMemberThemeDefinition(themeId);
  if (!definition) return null;
  return resolveThemeAccentFromDefinition(definition, definition.defaultAccentId);
}

/** Default accent of a theme that may be newly selected. */
export function getDefaultSelectableThemeAccent(
  themeId: unknown,
): ResolvedMemberThemeAccent | null {
  if (typeof themeId !== "string" || !isMemberThemeId(themeId)) return null;
  const definition = MEMBER_PAGE_THEME_REGISTRY[themeId];
  if (!isSelectableMemberThemeDefinition(definition)) return null;
  return resolveThemeAccentFromDefinition(definition, definition.defaultAccentId);
}

/**
 * @deprecated Backward-compatible alias for `getSelectableMemberThemes`.
 * Pickers must use selectable themes; stored-document iteration should use
 * `getRenderableMemberThemes` so legacy themes are not skipped.
 */
export function getEnabledMemberThemes(): readonly ActiveMemberThemeDefinition[] {
  return getSelectableMemberThemes();
}

/**
 * @deprecated Backward-compatible alias for `resolveRenderableThemeAccent`.
 * Use `resolveRenderableThemeAccent` for stored documents and public
 * rendering, or `resolveSelectableThemeAccent` for new selections.
 */
export function resolveEnabledThemeAccent(
  themeId: unknown,
  accentId: unknown,
): ResolvedMemberThemeAccent | null {
  return resolveRenderableThemeAccent(themeId, accentId);
}

/**
 * @deprecated Backward-compatible alias for `isRenderableThemeAccent`.
 */
export function isEnabledThemeAccent(
  themeId: unknown,
  accentId: unknown,
): boolean {
  return resolveRenderableThemeAccent(themeId, accentId) !== null;
}

/**
 * @deprecated Backward-compatible alias for `getDefaultRenderableThemeAccent`.
 */
export function getDefaultEnabledThemeAccent(
  themeId: unknown,
): ResolvedMemberThemeAccent | null {
  return getDefaultRenderableThemeAccent(themeId);
}
