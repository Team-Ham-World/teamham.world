import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  DesignPanel,
  designTabControlId,
  sampleWord,
} from "@/components/member-page-editor/design-panel";
import {
  changeLook,
  changeSticker,
  changeTheme,
  plainLook,
  shuffleLook,
} from "@/components/member-page-editor/look-ops";
import type { MemberPageFrameV2 } from "@/lib/members/v2/document";
import {
  MEMBER_PATTERN_OPTIONS,
  MEMBER_THEME_PATTERNS,
} from "@/lib/members/v2/look";
import { getSelectableMemberThemes } from "@/lib/members/v2/themes";
import { parseMemberPageDocumentV2 } from "@/lib/members/v2/validation";
import {
  dressedMemberPageDocument,
  minimalMemberPageDocument,
} from "../fixtures/member-v2/documents";

const COVER = { assetId: "asset-cover", alt: "A cover", decorative: false } as const;

function frame(overrides: Partial<MemberPageFrameV2> = {}): MemberPageFrameV2 {
  return { ...minimalMemberPageDocument().frame, ...overrides };
}

/** What would be stored: a removed key is gone, not `undefined`. */
function stored(value: MemberPageFrameV2): MemberPageFrameV2 {
  return JSON.parse(JSON.stringify(value));
}

function render(value: MemberPageFrameV2, canUndo = false): string {
  return renderToStaticMarkup(
    <DesignPanel
      frame={value}
      assets={[]}
      canUndo={canUndo}
      onChange={() => undefined}
      onUndo={() => undefined}
      onShow={() => undefined}
      onEditProfile={() => undefined}
    />,
  );
}

describe("changing how a page looks", () => {
  it("never writes a default down, so an untouched look stays absent", () => {
    const dressed = frame({ look: { name: "marker", cards: "flat" } });

    expect(changeLook(dressed, { name: "underline" })).toEqual({
      look: { cards: "flat" },
    });
    expect(changeLook(frame({ look: { cards: "flat" } }), { cards: "cut" })).toEqual({
      look: undefined,
    });
  });

  it("stores the same look the same way, whatever order it was picked in", () => {
    const one = frame(changeLook(frame({ look: { cards: "flat" } }), { header: "poster" }));
    const other = frame(changeLook(frame({ look: { header: "poster" } }), { cards: "flat" }));
    expect(JSON.stringify(one)).toBe(JSON.stringify(other));
  });

  it("keeps a chosen pattern on a new paper, unless the paper brings that one", () => {
    const riso = getSelectableMemberThemes().find(({ id }) => id === "riso")!;
    const other = MEMBER_THEME_PATTERNS.find((id) => id !== riso.pattern && id !== "plain")!;
    const theme = { id: riso.id, accentId: riso.defaultAccentId };

    expect(changeTheme(frame({ look: { pattern: other } }), theme)).toEqual({
      theme,
      look: { pattern: other },
    });
    expect(changeTheme(frame({ look: { pattern: riso.pattern } }), theme)).toEqual({
      theme,
      look: undefined,
    });
  });

  it("takes the cover off every header but the banner, and puts it back", () => {
    const banner = frame({ look: { header: "banner" }, cover: COVER });

    const poster = changeLook(banner, { header: "poster" });
    expect(poster).toEqual({ look: { header: "poster" }, cover: undefined });

    expect(changeLook(frame({ ...poster }), { header: "banner" }, COVER)).toEqual({
      look: { header: "banner" },
      cover: COVER,
    });
    // Anything that is not about the header leaves the cover alone.
    expect(changeLook(banner, { cards: "open" })).not.toHaveProperty("cover");
  });

  it("puts up, swaps and takes down one sticker at a time", () => {
    const one = frame(changeSticker(frame(), "name", "star"));
    expect(one.look).toEqual({ stickers: { name: "star" } });

    const two = frame({ ...one, ...changeSticker(one, "end", "ghost") });
    expect(two.look?.stickers).toEqual({ name: "star", end: "ghost" });

    const back = changeSticker(two, "name", null);
    expect(back.look).toEqual({ stickers: { end: "ghost" } });
    expect(changeSticker(one, "name", null).look).toBeUndefined();
  });

  it("goes back to a plain page without touching what the page says", () => {
    const dressed = dressedMemberPageDocument().frame;
    const plain = stored({ ...dressed, ...plainLook() });

    expect(plain).toEqual({
      ...minimalMemberPageDocument().frame,
      displayName: dressed.displayName,
      summary: dressed.summary,
      websiteUrl: dressed.websiteUrl,
      socialLinks: dressed.socialLinks,
      portrait: dressed.portrait,
      tag: dressed.tag,
    });
  });
});

describe("shuffling", () => {
  /** A short, repeatable run of numbers between 0 and 1. */
  function numbers(seed: number): () => number {
    let state = seed;
    return () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
  }

  it("always gives another paper and always a page that can be saved", () => {
    const papers = new Set<string>();
    const headers = new Set<string>();
    let current = frame({ look: { stickers: { name: "moon" } } });

    for (let seed = 1; seed <= 300; seed += 1) {
      const patch = shuffleLook(current, undefined, numbers(seed * 7919));
      expect(patch.theme?.id).not.toBe(current.theme.id);
      expect(patch.look?.stickers).toEqual({ name: "moon" });
      // No cover, no banner: an empty strip is nobody's idea of a surprise.
      expect(patch.look?.header).not.toBe("banner");

      current = stored({ ...current, ...patch });
      const document = { ...minimalMemberPageDocument(), frame: current };
      expect(parseMemberPageDocumentV2(document)).toEqual({
        success: true,
        doc: document,
      });
      papers.add(current.theme.id);
      headers.add(current.look?.header ?? "classic");
    }
    expect(papers.size).toBe(getSelectableMemberThemes().length);
    expect(headers.size).toBe(5);
  });

  it("brings the cover along whenever the banner comes up", () => {
    let banners = 0;
    for (let seed = 1; seed <= 120; seed += 1) {
      const patch = shuffleLook(frame(), COVER, numbers(seed * 7919));
      const banner = patch.look?.header === "banner";
      if (banner) banners += 1;
      expect(patch.cover).toEqual(banner ? COVER : undefined);
    }
    expect(banners).toBeGreaterThan(0);
  });

  it("survives a random number of exactly one", () => {
    expect(() => shuffleLook(frame(), undefined, () => 1)).not.toThrow();
  });
});

/** The words on the page, the way a reader sees them. */
function words(html: string): string {
  return html.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
}

/** The values one group of radio buttons offers. */
function choices(html: string, group: string): string[] {
  return (html.match(/<input[^>]*>/gu) ?? [])
    .filter((input) => input.includes(`name="${group}"`))
    .map((input) => input.match(/value="([^"]*)"/u)?.[1] ?? "");
}

describe("Design panel", () => {
  it("offers only reviewed papers, colours and patterns, each by name", () => {
    for (const theme of getSelectableMemberThemes()) {
      const html = render(
        frame({ theme: { id: theme.id, accentId: theme.defaultAccentId } }),
      );

      expect(choices(html, "frame-theme")).toEqual(
        getSelectableMemberThemes().map(({ id }) => id),
      );
      expect(choices(html, "frame-accent")).toEqual(Object.keys(theme.accents));
      expect(choices(html, "frame-pattern")).toEqual([...MEMBER_THEME_PATTERNS]);
      for (const { label } of [
        ...getSelectableMemberThemes(),
        ...Object.values(theme.accents),
        ...Object.values(MEMBER_PATTERN_OPTIONS),
      ]) {
        expect(words(html)).toContain(label);
      }
      expect(words(html)).toContain(theme.description);
      // Nothing takes a colour, a number or a style of the member's own.
      expect(html).not.toContain('type="color"');
      expect(html).not.toContain('type="text"');
    }
  });

  it("puts the field's id on whatever is chosen, one id per group", () => {
    const html = render(frame({ theme: { id: "midnight", accentId: "flamingo" } }));

    for (const [group, value] of [
      ["frame-theme", "midnight"],
      ["frame-accent", "flamingo"],
    ]) {
      const [holder, ...others] = (html.match(/<input[^>]*>/gu) ?? []).filter(
        (input) => input.includes(`id="${group}"`),
      );
      expect(others).toEqual([]);
      expect(holder).toContain(`value="${value}"`);
      expect(holder).toContain('checked=""');
    }
  });

  it("has six tabs of which one is open, and undo only when there is something", () => {
    const html = render(frame());
    expect(html.match(/role="tab"/gu)).toHaveLength(6);
    expect(html.match(/aria-selected="true"/gu)).toHaveLength(1);
    expect(html).toContain(`id="${designTabControlId("paper")}"`);

    const undo = (value: string) =>
      value.match(/<button[^>]*aria-label="Undo the last design change"[^>]*>/u)?.[0];
    expect(undo(html)).toContain('disabled=""');
    expect(undo(render(frame(), true))).not.toContain('disabled=""');
  });

  it("offers the way back to a plain page only from one that is not", () => {
    expect(render(frame())).not.toContain("Back to the plain look");
    expect(render(frame({ look: { cards: "open" } }))).toContain(
      "Back to the plain look",
    );
  });

  it("letters a short first name, and a stand-in for a long one", () => {
    expect(sampleWord("Nova Reyes")).toBe("Nova");
    expect(sampleWord("  Kit ")).toBe("Kit");
    expect(sampleWord("Bartholomew")).toBe("Name");
    expect(sampleWord("")).toBe("Name");
  });
});
