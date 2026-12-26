import { describe, expect, it } from "vitest";

import type {
  MemberPageDocumentV2,
  MemberPageFrameV2,
} from "@/lib/members/v2/document";
import {
  MEMBER_CARD_STYLES,
  MEMBER_HEADER_LAYOUTS,
  MEMBER_LOOK_DEFAULTS,
  MEMBER_NAME_STYLES,
  MEMBER_PORTRAIT_STYLES,
  MEMBER_STICKER_IDS,
  MEMBER_STICKER_SLOTS,
  MEMBER_THEME_PATTERNS,
  resolveMemberLook,
} from "@/lib/members/v2/look";
import { extractMemberPageAssetIds } from "@/lib/members/v2/asset-references";
import {
  MAX_BLOCK_HEADING_CHARS,
  MAX_COLLECTION_ITEMS,
  MAX_FACT_LABEL_CHARS,
  MAX_FACT_VALUE_CHARS,
  MAX_PUFF_TEXT_CHARS,
  MAX_TAG_CHARS,
} from "@/lib/members/v2/limits";
import { parseMemberPageDocumentV2 } from "@/lib/members/v2/validation";
import { PUFF_STILLS } from "@/lib/puff/poses";

import {
  canonicalMemberPageDocument,
  dressedMemberPageDocument,
  minimalMemberPageDocument,
} from "../fixtures/member-v2/documents";

function withFrame(changes: Record<string, unknown>) {
  const page = minimalMemberPageDocument();
  return { ...page, frame: { ...page.frame, ...changes } };
}

function withBlock(block: Record<string, unknown>) {
  return { ...minimalMemberPageDocument(), blocks: [{ id: "one", ...block }] };
}

function errorPaths(value: unknown): string[] {
  const result = parseMemberPageDocumentV2(value);
  return result.success
    ? []
    : result.errors.map((error) => error.path.join("."));
}

function parsedFrame(value: unknown): MemberPageFrameV2 {
  const result = parseMemberPageDocumentV2(value);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.doc.frame;
}

const COVER = { assetId: "asset-cover", alt: null, decorative: true } as const;

describe("a page's look", () => {
  it("stores and returns every look, title and newer block unchanged", () => {
    const doc = dressedMemberPageDocument();
    expect(parseMemberPageDocumentV2(doc)).toEqual({ success: true, doc });
  });

  it("adds nothing to a page saved before looks existed", () => {
    for (const doc of [
      canonicalMemberPageDocument(),
      minimalMemberPageDocument(),
    ]) {
      const parsed = parseMemberPageDocumentV2(JSON.parse(JSON.stringify(doc)));
      if (!parsed.success) throw new Error("fixture must parse");
      expect(JSON.stringify(parsed.doc)).toBe(JSON.stringify(doc));
      expect(parsed.doc.frame).not.toHaveProperty("look");
      expect(parsed.doc.frame).not.toHaveProperty("tag");
      expect(parsed.doc.frame).not.toHaveProperty("cover");
    }
  });

  it("accepts every choice in the registry and nothing outside it", () => {
    const choices = {
      header: MEMBER_HEADER_LAYOUTS,
      name: MEMBER_NAME_STYLES,
      portrait: MEMBER_PORTRAIT_STYLES,
      cards: MEMBER_CARD_STYLES,
      pattern: MEMBER_THEME_PATTERNS,
    };
    for (const [key, ids] of Object.entries(choices)) {
      const standard = (MEMBER_LOOK_DEFAULTS as Record<string, string>)[key];
      for (const id of ids) {
        const value = withFrame({ look: { [key]: id } });
        if (id === standard) {
          // One look has exactly one stored form: the default is left out.
          expect(errorPaths(value)).toEqual([`frame.look.${key}`]);
        } else {
          expect(parsedFrame(value).look).toEqual({ [key]: id });
        }
      }
      for (const wrong of ["", "neon", null, 3, { id: ids[1] }, "#ff0000"]) {
        expect(errorPaths(withFrame({ look: { [key]: wrong } }))).toContain(
          `frame.look.${key}`,
        );
      }
    }
  });

  it("holds one reviewed sticker in each of three places", () => {
    for (const slot of MEMBER_STICKER_SLOTS) {
      for (const sticker of MEMBER_STICKER_IDS) {
        const look = { stickers: { [slot]: sticker } };
        expect(parsedFrame(withFrame({ look })).look).toEqual(look);
      }
      expect(
        errorPaths(withFrame({ look: { stickers: { [slot]: "unicorn" } } })),
      ).toEqual([`frame.look.stickers.${slot}`]);
    }
    expect(
      errorPaths(withFrame({ look: { stickers: { forehead: "star" } } })),
    ).toEqual(["frame.look.stickers.forehead"]);
    expect(errorPaths(withFrame({ look: { stickers: ["star"] } }))).toEqual([
      "frame.look.stickers",
    ]);
  });

  it("refuses anything that looks like a style of the member's own", () => {
    for (const look of [
      { color: "#ff0000" },
      { css: "body{display:none}" },
      { className: "fixed inset-0" },
      { pattern: "url(https://example.com/pixel.png)" },
      { style: { position: "fixed" } },
    ]) {
      expect(errorPaths(withFrame({ look }))).toHaveLength(1);
    }
    expect(errorPaths(withFrame({ look: null }))).toEqual(["frame.look"]);
    expect(errorPaths(withFrame({ look: [] }))).toEqual(["frame.look"]);
  });

  it("keeps a cover only where a header shows it", () => {
    const banner = withFrame({ cover: COVER, look: { header: "banner" } });
    expect(parsedFrame(banner).cover).toEqual(COVER);

    // Publishing makes referenced pictures public, so one nobody can see on
    // the page must not be referenced by it.
    expect(errorPaths(withFrame({ cover: COVER }))).toEqual(["frame.cover"]);
    for (const header of ["poster", "centered", "card", "sidebar"]) {
      expect(errorPaths(withFrame({ cover: COVER, look: { header } }))).toEqual(
        ["frame.cover"],
      );
    }
    expect(
      errorPaths(withFrame({ cover: null, look: { header: "banner" } })),
    ).toContain("frame.cover");

    const parsed = parseMemberPageDocumentV2(banner);
    if (!parsed.success) throw new Error("a banner takes a cover");
    expect(extractMemberPageAssetIds(parsed.doc)).toEqual(["asset-cover"]);
  });

  it("takes a short stamp text and never an empty one", () => {
    expect(parsedFrame(withFrame({ tag: "  Est. 2019 " })).tag).toBe(
      "Est. 2019",
    );
    expect(
      parsedFrame(withFrame({ tag: "a".repeat(MAX_TAG_CHARS) })).tag,
    ).toHaveLength(MAX_TAG_CHARS);
    for (const tag of ["", "   ", null, "a".repeat(MAX_TAG_CHARS + 1), 7]) {
      expect(errorPaths(withFrame({ tag }))).toEqual(["frame.tag"]);
    }
  });

  it("fills in what a page did not choose, and the paper's own pattern", () => {
    expect(resolveMemberLook(undefined, "dots")).toEqual({
      header: "classic",
      name: "underline",
      portrait: "print",
      cards: "cut",
      pattern: "dots",
      stickers: {},
    });
    expect(
      resolveMemberLook({ pattern: "plain", header: "poster" }, "dots"),
    ).toMatchObject({ header: "poster", pattern: "plain", name: "underline" });
  });
});

describe("block titles", () => {
  const links = {
    type: "additionalLinks",
    variant: "list",
    links: [{ id: "a", label: "Shop", url: "https://shop.example", description: null }],
  };
  const note = {
    type: "calloutQuote",
    variant: "note",
    text: "Hello",
    attribution: null,
  };

  function heading(value: unknown) {
    const result = parseMemberPageDocumentV2(value);
    if (!result.success) return result.errors.map((error) => error.path.join("."));
    const [block] = result.doc.blocks as MemberPageDocumentV2["blocks"];
    return "heading" in block ? block.heading : "absent";
  }

  it("keeps a member's own title, trimmed", () => {
    expect(heading(withBlock({ ...links, heading: "  Find me  " }))).toBe("Find me");
    expect(heading(withBlock({ ...note, heading: "News" }))).toBe("News");
    expect(heading(withBlock(links))).toBe("absent");
  });

  it("can remove a title only from a block that comes with one", () => {
    expect(heading(withBlock({ ...links, heading: null }))).toBeNull();
    expect(heading(withBlock({ ...note, heading: null }))).toEqual([
      "blocks.0.heading",
    ]);
  });

  it("limits a title's length and refuses an empty one", () => {
    const longest = "a".repeat(MAX_BLOCK_HEADING_CHARS);
    expect(heading(withBlock({ ...links, heading: longest }))).toBe(longest);
    for (const wrong of ["", " ", `${longest}a`, 4]) {
      expect(heading(withBlock({ ...links, heading: wrong }))).toEqual([
        "blocks.0.heading",
      ]);
    }
  });

  it("has no title on a divider or on Puff", () => {
    for (const block of [
      { type: "divider", variant: "cut" },
      { type: "puff", variant: "hello", text: null },
    ]) {
      expect(heading(withBlock(block))).toBe("absent");
      expect(heading(withBlock({ ...block, heading: "Nope" }))).toEqual([
        "blocks.0.heading",
      ]);
    }
  });
});

describe("the newer blocks", () => {
  it("never stores the plain text look, which is the default", () => {
    const content = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }],
    };
    for (const variant of ["card", "columns", "notebook"]) {
      expect(errorPaths(withBlock({ type: "richText", variant, content }))).toEqual([]);
    }
    for (const variant of ["plain", "comic-sans", null]) {
      expect(errorPaths(withBlock({ type: "richText", variant, content }))).toEqual([
        "blocks.0.variant",
      ]);
    }
  });

  it("gives an attribution to quotes and to nothing else", () => {
    for (const variant of ["quote", "pull"]) {
      expect(
        errorPaths(
          withBlock({ type: "calloutQuote", variant, text: "Yes", attribution: "Me" }),
        ),
      ).toEqual([]);
    }
    for (const variant of ["note", "sticky", "banner"]) {
      expect(
        errorPaths(
          withBlock({ type: "calloutQuote", variant, text: "Yes", attribution: "Me" }),
        ),
      ).toEqual(["blocks.0.attribution"]);
    }
  });

  it("limits facts in number and in length", () => {
    const facts = (items: unknown) =>
      withBlock({ type: "facts", variant: "list", items });
    const fact = (index: number, changes: Record<string, unknown> = {}) => ({
      id: `fact-${index}`,
      label: "Snack",
      value: "Plums",
      ...changes,
    });

    const most = Array.from({ length: MAX_COLLECTION_ITEMS }, (_, index) => fact(index));
    expect(errorPaths(facts(most))).toEqual([]);
    expect(errorPaths(facts([...most, fact(99)]))).toEqual(["blocks.0.items"]);
    expect(errorPaths(facts([]))).toEqual(["blocks.0.items"]);
    expect(errorPaths(facts("Snack: plums"))).toEqual(["blocks.0.items"]);
    expect(errorPaths(facts([fact(1), fact(1)]))).toContain("blocks.0.items.1.id");

    expect(errorPaths(facts([fact(1, { value: null })]))).toEqual([]);
    expect(
      errorPaths(
        facts([
          fact(1, { label: "a".repeat(MAX_FACT_LABEL_CHARS + 1) }),
          fact(2, { value: "a".repeat(MAX_FACT_VALUE_CHARS + 1) }),
          fact(3, { label: "" }),
          fact(4, { icon: "star" }),
        ]),
      ),
    ).toEqual([
      "blocks.0.items.0.label",
      "blocks.0.items.1.value",
      "blocks.0.items.2.label",
      "blocks.0.items.3.icon",
    ]);
  });

  it("lets Puff strike only a pose Puff has", () => {
    for (const variant of Object.keys(PUFF_STILLS)) {
      expect(errorPaths(withBlock({ type: "puff", variant, text: null }))).toEqual([]);
    }
    expect(
      errorPaths(withBlock({ type: "puff", variant: "constructor", text: null })),
    ).toEqual(["blocks.0.variant"]);
    expect(
      errorPaths(
        withBlock({
          type: "puff",
          variant: "hello",
          text: "a".repeat(MAX_PUFF_TEXT_CHARS + 1),
        }),
      ),
    ).toEqual(["blocks.0.text"]);
  });

  it("can stand in a row like any other block", () => {
    const row = {
      ...minimalMemberPageDocument(),
      blocks: [
        {
          type: "row",
          ratio: "1:1",
          blocks: [
            {
              id: "left",
              type: "facts",
              heading: "Now",
              variant: "tickets",
              items: [{ id: "fact", label: "Snack", value: null }],
            },
            { id: "right", type: "puff", variant: "hello", text: "Hi!" },
          ],
        },
      ],
    };
    expect(parseMemberPageDocumentV2(row)).toEqual({ success: true, doc: row });
  });
});
