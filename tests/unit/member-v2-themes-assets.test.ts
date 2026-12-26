import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { extractMemberPageAssetIds } from "@/lib/members/v2/asset-references";
import {
  BLUEPRINT_DEFAULT_ACCENT_ID,
  MEMBER_PAGE_THEME_REGISTRY,
  MEMBER_THEME_PATTERNS,
  NEWSPRINT_DEFAULT_ACCENT_ID,
  PAPER_DEFAULT_ACCENT_ID,
  RISO_DEFAULT_ACCENT_ID,
  getDefaultEnabledThemeAccent,
  getEnabledMemberThemes,
  isEnabledThemeAccent,
  resolveEnabledThemeAccent,
  type MemberThemeSemanticTokens,
} from "@/lib/members/v2/themes";
import { canonicalMemberPageDocument, minimalMemberPageDocument } from "../fixtures/member-v2/documents";

describe("member V2 themes and asset references", () => {
  it("registers exact Paper semantics and finite reviewed launch palettes", () => {
    expect(PAPER_DEFAULT_ACCENT_ID).toBe("default");
    expect(NEWSPRINT_DEFAULT_ACCENT_ID).toBe("press-red");
    expect(BLUEPRINT_DEFAULT_ACCENT_ID).toBe("technical-blue");
    expect(RISO_DEFAULT_ACCENT_ID).toBe("soy-red");
    expect(MEMBER_PAGE_THEME_REGISTRY.paper.accents.default.tokens).toEqual({
      paper: "#f6f1e5",
      ink: "#1c1a17",
      border: "#1c1a17",
      muted: "#5c5648",
      surface: "#fffdf6",
      decorativeRed: "#d93625",
      interactiveBlue: "#1d4ed8",
    });

    // The whole registry, first accent first. A palette is reviewed before it
    // is offered, so adding one means adding it here and to the evidence.
    expect(
      Object.fromEntries(
        getEnabledMemberThemes().map((theme) => [
          theme.id,
          [theme.label, theme.tone, theme.pattern, ...Object.keys(theme.accents)],
        ]),
      ),
    ).toEqual({
      paper: ["Paper", "light", "plain", "default", "moss", "plum", "tangerine", "ink"],
      newsprint: ["Newsprint", "light", "ruled", "press-red", "archive-blue", "bottle-green", "all-black"],
      blueprint: ["Blueprint", "light", "grid", "technical-blue", "survey-orange", "plotter-magenta"],
      riso: ["Riso", "light", "dots", "soy-red", "indigo", "teal", "violet"],
      gallery: ["Gallery", "light", "plain", "signal-red", "cobalt", "evergreen", "violet"],
      postcard: ["Postcard", "light", "dots", "cherry", "lagoon", "plum"],
      sunday: ["Sunday comics", "light", "dots", "comic-red", "comic-blue", "comic-green"],
      ledger: ["Ledger", "light", "grid", "ledger-green", "correction-red"],
      airmail: ["Airmail", "light", "stripes", "air-red", "air-blue"],
      kraft: ["Kraft", "light", "plain", "stamp-red", "parcel-blue", "twine-green"],
      carbon: ["Carbon copy", "dark", "plain", "toner-red", "highlighter", "cyan", "hot-pink"],
      chalkboard: ["Chalkboard", "dark", "plain", "chalk-yellow", "chalk-pink", "chalk-blue"],
      cyanotype: ["Cyanotype", "dark", "grid", "print-white", "signal-yellow", "coral"],
      midnight: ["Midnight", "dark", "crosses", "flamingo", "mint", "ember"],
    });
    for (const theme of getEnabledMemberThemes()) {
      expect(theme.defaultAccentId).toBe(Object.keys(theme.accents)[0]);
      expect(MEMBER_THEME_PATTERNS).toContain(theme.pattern);
    }
  });

  it("resolves only enabled known theme/accent pairs", () => {
    expect(resolveEnabledThemeAccent("paper", "default")).toMatchObject({
      themeId: "paper",
      accentId: "default",
    });
    expect(isEnabledThemeAccent("paper", "default")).toBe(true);

    for (const pair of [
      ["paper", "missing"],
      ["newsprint", "default"],
      ["newsprint", "retired-black"],
      ["nightshift", "default"],
    ]) {
      expect(resolveEnabledThemeAccent(pair[0], pair[1])).toBeNull();
      expect(isEnabledThemeAccent(pair[0], pair[1])).toBe(false);
    }

    for (const theme of getEnabledMemberThemes()) {
      expect(getDefaultEnabledThemeAccent(theme.id)).toMatchObject({
        themeId: theme.id,
        accentId: theme.defaultAccentId,
      });
      for (const accentId of Object.keys(theme.accents)) {
        expect(resolveEnabledThemeAccent(theme.id, accentId)).toMatchObject({
          themeId: theme.id,
          themeLabel: theme.label,
          accentId,
          accentLabel: theme.accents[accentId]?.label,
        });
      }
    }
  });

  it("keeps every paper true to its tone and every required state at WCAG contrast", () => {
    for (const theme of getEnabledMemberThemes()) {
      for (const [accentId, accent] of Object.entries(theme.accents)) {
        const { tokens } = accent;
        const pair = `${theme.id}/${accentId}`;

        // `tone` decides how the browser draws its own controls and where the
        // shadows go, so it has to be what the paper really looks like. There
        // is nothing in between.
        for (const ground of ["paper", "surface"] as const) {
          const luminance = relativeLuminance(tokens[ground]);
          if (theme.tone === "light") {
            expect(luminance, `${pair} ${ground}`).toBeGreaterThan(0.5);
          } else {
            expect(luminance, `${pair} ${ground}`).toBeLessThan(0.1);
          }
        }
        // A card is always a little lighter than the paper it lies on.
        expect(relativeLuminance(tokens.surface), `${pair} card`).toBeGreaterThan(
          relativeLuminance(tokens.paper),
        );

        for (const [state, foreground, background] of normalTextChecks(tokens)) {
          expect(
            contrastRatio(foreground, background),
            `${pair} ${state}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
        for (const [state, foreground, background] of structuralChecks(tokens)) {
          expect(
            contrastRatio(foreground, background),
            `${pair} ${state}`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("keeps the checked-in contrast evidence synchronized with calculated ratios", async () => {
    const evidence = await readFile(CONTRAST_EVIDENCE, "utf8");

    let pairs = 0;
    for (const theme of getEnabledMemberThemes()) {
      for (const [accentId, accent] of Object.entries(theme.accents)) {
        pairs += 1;
        expect(evidence).toContain(
          evidenceRow(`${theme.id}/${accentId}`, accent.tokens),
        );
      }
    }
    // One row each, so a palette that is gone does not live on in the table.
    expect(evidence.match(/^\| [a-z]+\/[a-z-]+ \|/gmu)).toHaveLength(pairs);
  });

  it("leaves text at 4.5:1 on top of every pattern, on every paper", async () => {
    const [css, evidence] = await Promise.all([
      readFile(
        path.join(
          process.cwd(),
          "src/components/member-page-v2/MemberPageV2View.module.css",
        ),
        "utf8",
      ),
      readFile(CONTRAST_EVIDENCE, "utf8"),
    ]);

    for (const pattern of MEMBER_THEME_PATTERNS) {
      const marks = patternMarks(css, pattern);
      if (pattern === "plain") {
        expect(marks).toEqual([]);
        continue;
      }
      expect(marks.length, pattern).toBeGreaterThan(0);
      if (pattern === "dots") {
        // Specks, not ground: under two pixels across and a good fifteen apart.
        expect(css).toMatch(/0 0\.9px,\s*transparent 1\.4px/u);
        expect(css).toMatch(/0 0\.8px,\s*transparent 1\.3px/u);
        expect(css).toContain("background-size: 0.95rem 0.95rem");
        continue;
      }

      let worst = { ratio: Infinity, pair: "", text: "" };
      for (const theme of getEnabledMemberThemes()) {
        for (const [accentId, { tokens }] of Object.entries(theme.accents)) {
          for (const mark of marks) {
            const ground = mixHex(tokens[mark.token], tokens.paper, mark.share);
            for (const text of ["ink", "muted", "interactiveBlue"] as const) {
              const ratio = contrastRatio(tokens[text], ground);
              if (ratio < worst.ratio) {
                worst = { ratio, pair: `${theme.id}/${accentId}`, text };
              }
            }
          }
        }
      }
      expect(worst.ratio, `${pattern} ${JSON.stringify(worst)}`).toBeGreaterThanOrEqual(4.5);
      expect(evidence).toContain(
        `| ${pattern} | ${marks
          .map((mark) => `${mark.token} ${Math.round(mark.share * 100)}%`)
          .join(", ")} | ${worst.ratio.toFixed(2)} | ${worst.text} on ${worst.pair} |`,
      );
    }
  });

  it("extracts unique asset IDs in first-reference order from every location", () => {
    const doc = canonicalMemberPageDocument();
    const featured = doc.blocks[1];
    if (featured.type !== "featuredProject" || featured.project.kind !== "external") {
      throw new Error("fixture mismatch");
    }
    featured.project.artwork = {
      assetId: "asset-portrait",
      alt: "Reused portrait",
      decorative: false,
    };
    const projectList = doc.blocks[2];
    if (projectList.type !== "projectList") throw new Error("fixture mismatch");
    const nestedExternal = projectList.projects[1].project;
    if (nestedExternal.kind !== "external") throw new Error("fixture mismatch");
    nestedExternal.artwork = {
      assetId: "asset-project-list",
      alt: "Nested project artwork",
      decorative: false,
    };

    expect(extractMemberPageAssetIds(doc)).toEqual([
      "asset-portrait",
      "asset-project-list",
      "asset-image-1",
      "asset-image-2",
      "asset-gallery-1",
      "asset-gallery-2",
      "asset-gallery-3",
      "asset-gallery-4",
    ]);
  });

  it("extracts asset IDs from blocks inside rows", () => {
    const doc = minimalMemberPageDocument();
    doc.blocks = [
      {
        type: "row",
        ratio: "1:1",
        blocks: [
          {
            id: "row-image",
            type: "image",
            variant: "framed",
            image: { assetId: "asset-row-image", alt: "Row image", decorative: false },
            caption: null,
          },
          {
            id: "row-gallery",
            type: "gallery",
            variant: "grid",
            items: [
              {
                id: "row-gallery-1",
                image: { assetId: "asset-row-gallery", alt: null, decorative: true },
                caption: null,
              },
            ],
          },
        ],
      },
    ];

    expect(extractMemberPageAssetIds(doc)).toEqual([
      "asset-row-image",
      "asset-row-gallery",
    ]);
  });
});

type Tokens = MemberThemeSemanticTokens;

const CONTRAST_EVIDENCE = path.join(
  process.cwd(),
  "docs/website/evidence/MEMBER_PAGE_V2_THEME_CONTRAST.md",
);

const TOKEN_BY_VARIABLE = {
  border: "border",
  "decorative-red": "decorativeRed",
  "interactive-blue": "interactiveBlue",
} as const satisfies Record<string, keyof Tokens>;

interface PatternMark {
  token: (typeof TOKEN_BY_VARIABLE)[keyof typeof TOKEN_BY_VARIABLE];
  share: number;
}

/** What a pattern is printed in and how strongly, read from the style sheet. */
function patternMarks(css: string, pattern: string): PatternMark[] {
  const rule =
    css.match(
      new RegExp(`\\.themeSurface\\[data-pattern="${pattern}"\\]::before \\{([^}]*)\\}`, "u"),
    )?.[1] ?? "";
  // `--mark-*` strengths are shared by the patterns made of lines.
  const resolved = rule.replace(/var\((--(?:mark-[a-z]+|check))\)/gu, (_, name) => {
    const value = css.match(new RegExp(`${name}: (color-mix\\([^;]+\\));`, "u"))?.[1];
    if (!value) throw new Error(`${name} is not defined`);
    return value;
  });
  const marks = new Map<string, PatternMark>();
  for (const [, variable, percent] of resolved.matchAll(
    /color-mix\(in srgb, var\(--color-([a-z-]+)\) (\d+)%, transparent\)/gu,
  )) {
    const token = TOKEN_BY_VARIABLE[variable as keyof typeof TOKEN_BY_VARIABLE];
    if (!token) throw new Error(`${pattern} is printed in ${variable}`);
    marks.set(`${token}-${percent}`, { token, share: Number(percent) / 100 });
  }
  return [...marks.values()];
}

function mixHex(first: string, second: string, share: number): string {
  const channel = (hex: string, offset: number) =>
    Number.parseInt(hex.slice(offset, offset + 2), 16);
  return `#${[1, 3, 5]
    .map((offset) =>
      Math.round(channel(first, offset) * share + channel(second, offset) * (1 - share))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
type ContrastCheck = readonly [state: string, foreground: string, background: string];

function normalTextChecks(tokens: Tokens): ContrastCheck[] {
  return [
    ["ink on paper", tokens.ink, tokens.paper],
    ["ink on surface", tokens.ink, tokens.surface],
    ["muted text on paper", tokens.muted, tokens.paper],
    ["muted text on surface", tokens.muted, tokens.surface],
    ["link on paper", tokens.interactiveBlue, tokens.paper],
    ["link on surface", tokens.interactiveBlue, tokens.surface],
    ["accent button text", tokens.paper, tokens.interactiveBlue],
    ["primary button text", tokens.paper, tokens.ink],
    ["error text", tokens.ink, tokens.paper],
  ];
}

function structuralChecks(tokens: Tokens): ContrastCheck[] {
  return [
    ["border on paper", tokens.border, tokens.paper],
    ["border on surface", tokens.border, tokens.surface],
    ["disabled border on paper", tokens.muted, tokens.paper],
    ["disabled border on surface", tokens.muted, tokens.surface],
    ["focus on paper", tokens.interactiveBlue, tokens.paper],
    ["focus on surface", tokens.interactiveBlue, tokens.surface],
    ["error indicator on paper", tokens.decorativeRed, tokens.paper],
    ["error indicator on surface", tokens.decorativeRed, tokens.surface],
  ];
}

function relativeLuminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/gu)
    ?.map((value) => Number.parseInt(value, 16) / 255)
    .map((value) =>
      value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4,
    );
  if (!channels || channels.length !== 3) throw new Error(`Invalid hex: ${hex}`);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

function formatRatio(first: string, second: string): string {
  return contrastRatio(first, second).toFixed(2);
}

function evidenceRow(id: string, tokens: Tokens): string {
  return [
    id,
    tokens.paper,
    tokens.ink,
    tokens.border,
    tokens.muted,
    tokens.surface,
    tokens.decorativeRed,
    tokens.interactiveBlue,
    formatRatio(tokens.ink, tokens.paper),
    formatRatio(tokens.ink, tokens.surface),
    formatRatio(tokens.muted, tokens.paper),
    formatRatio(tokens.muted, tokens.surface),
    formatRatio(tokens.border, tokens.paper),
    formatRatio(tokens.border, tokens.surface),
    formatRatio(tokens.interactiveBlue, tokens.paper),
    formatRatio(tokens.interactiveBlue, tokens.surface),
    formatRatio(tokens.paper, tokens.interactiveBlue),
    formatRatio(tokens.ink, tokens.paper),
    formatRatio(tokens.decorativeRed, tokens.paper),
    formatRatio(tokens.decorativeRed, tokens.surface),
  ].join(" | ");
}
