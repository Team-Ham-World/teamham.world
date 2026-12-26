import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MemberPageV2View } from "@/components/member-page-v2/MemberPageV2View";
import { extractMemberPageAssetIds } from "@/lib/members/v2/asset-references";
import type {
  MemberBlock,
  MemberPageDocumentV2,
  MemberPageFrameV2,
} from "@/lib/members/v2/document";
import {
  MEMBER_HEADER_LAYOUTS,
  MEMBER_NAME_STYLES,
  MEMBER_PORTRAIT_STYLES,
  MEMBER_STICKER_IDS,
} from "@/lib/members/v2/look";
import { resolveRenderableThemeAccent } from "@/lib/members/v2/themes";
import { PUFF_STILLS } from "@/lib/puff/poses";

import {
  dressedMemberPageDocument,
  minimalMemberPageDocument,
} from "../fixtures/member-v2/documents";

/** Renders a page as the public route does, with every picture available. */
function render(
  document: MemberPageDocumentV2,
  { without = [] }: { without?: readonly string[] } = {},
): string {
  const { id, accentId } = document.frame.theme;
  const theme = resolveRenderableThemeAccent(id, accentId);
  if (!theme) throw new Error(`fixture pair unavailable: ${id}/${accentId}`);
  return renderToStaticMarkup(
    <MemberPageV2View
      document={document}
      theme={theme}
      assetMetadata={
        new Map(
          extractMemberPageAssetIds(document)
            .filter((assetId) => !without.includes(assetId))
            .map((assetId) => [
              assetId,
              { width: 1200, height: 800, mimeType: "image/png" },
            ]),
        )
      }
    />,
  );
}

function pageWith(
  frame: Partial<MemberPageFrameV2>,
  blocks: MemberBlock[] = [],
): MemberPageDocumentV2 {
  const page = minimalMemberPageDocument();
  return { ...page, frame: { ...page.frame, ...frame }, blocks };
}

function headings(html: string): string[] {
  return [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gu)].map((match) => match[1]);
}

const PORTRAIT = { assetId: "asset-me", alt: "Me", decorative: false } as const;

describe("a page wearing everything at once", () => {
  const html = render(dressedMemberPageDocument());

  it("still has one name, one landmark for each title, and unique ids", () => {
    expect(html.match(/<h1/gu)).toHaveLength(1);
    const ids = [...html.matchAll(/ id="([^"]+)"/gu)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const attribute of ["aria-labelledby", "aria-describedby"]) {
      for (const [, id] of html.matchAll(new RegExp(` ${attribute}="([^"]+)"`, "gu"))) {
        expect(ids).toContain(id);
      }
    }
  });

  it("shows the member's own titles, the standard ones, and none where removed", () => {
    expect(headings(html)).toEqual([
      "Now",
      "What I am making",
      // The project grid's title was removed by its owner.
      "Elsewhere",
      "Gallery",
      "Gallery",
      "Facts as list",
      "Facts as tickets",
      "Facts as ranked",
    ]);
  });

  it("draws nothing with a colour or a class out of the document", () => {
    const document = dressedMemberPageDocument();
    expect(JSON.stringify(document)).not.toMatch(/#[0-9a-f]{3,8}|class|style/iu);
    expect(html).toContain('data-pattern="confetti"');
    expect(html).toContain('data-theme-id="midnight"');
  });

  it("keeps its words when every picture is gone", () => {
    const document = dressedMemberPageDocument();
    const bare = render(document, {
      without: extractMemberPageAssetIds(document),
    });
    expect(bare).not.toContain("/member-assets/");
    // Captions leave with the pictures they belong to.
    expect(bare).not.toContain("The first one.");
    expect(headings(bare)).not.toContain("Gallery");
    expect(bare).toContain("Certified gremlin");
    expect(bare).toContain("Open for commissions.");
    expect(bare).toContain("Welcome in!");
  });
});

describe("headers", () => {
  it("tells the same story in every layout", () => {
    const frame = {
      summary: "Makes tiny games.",
      websiteUrl: "https://hamfriend.example",
      socialLinks: { github: "https://github.com/hamfriend" },
      portrait: PORTRAIT,
      tag: "Est. 2019",
    };
    const words = MEMBER_HEADER_LAYOUTS.map((header) => {
      const html = render(
        pageWith({ ...frame, ...(header === "classic" ? {} : { look: { header } }) }),
      );
      expect(html).toContain(`data-header="${header}"`);
      expect(html).toContain('alt="Me"');
      return html
        .replace(/<style[^]*?<\/style>/gu, "")
        .replace(/<[^>]+>/gu, " ")
        .replace(/\s+/gu, " ")
        .trim();
    });
    expect(new Set(words).size).toBe(1);
    expect(words[0]).toBe("Est. 2019 HAM Friend Makes tiny games. hamfriend.example");
  });

  it("shows a cover in the banner, and paper when there is none", () => {
    const cover = { assetId: "asset-cover", alt: null, decorative: true } as const;
    const covered = pageWith({ look: { header: "banner" }, cover });
    expect(render(covered)).toContain("/member-assets/asset-cover");
    expect(render(covered)).toContain('data-member-cover="true"');

    for (const html of [
      render(covered, { without: ["asset-cover"] }),
      render(pageWith({ look: { header: "banner" } })),
    ]) {
      expect(html).toContain('data-member-cover="true"');
      expect(html).not.toContain("<img");
    }
    expect(render(pageWith({}))).not.toContain("data-member-cover");
  });

  it("uses HAM's own stamp until the member writes one", () => {
    expect(render(pageWith({}))).toContain(">HAM member</p>");
    const own = render(pageWith({ tag: "Night owl" }));
    expect(own).toContain(">Night owl</p>");
    expect(own).not.toContain("HAM member");
  });
});

describe("lettering, mounts and stickers", () => {
  it("reads a name as a name in every lettering", () => {
    for (const name of MEMBER_NAME_STYLES) {
      const html = render(
        pageWith(name === "underline" ? {} : { look: { name } }),
      );
      const heading = html.match(/<h1[^>]*>(.*?)<\/h1>/u);
      expect(heading?.[0]).toContain(`data-name="${name}"`);
      // What is left once everything hidden from assistive tech is taken out.
      const spoken = (heading?.[1] ?? "")
        .replace(/<span aria-hidden="true".*$/u, "")
        .replace(/<[^>]+>/gu, "");
      expect(spoken).toBe("HAM Friend");
    }
  });

  it("mounts the portrait without changing the picture", () => {
    for (const portrait of MEMBER_PORTRAIT_STYLES) {
      const html = render(
        pageWith({
          portrait: PORTRAIT,
          ...(portrait === "print" ? {} : { look: { portrait } }),
        }),
      );
      expect(html).toContain(`data-portrait-style="${portrait}"`);
      expect(html).toContain('src="/member-assets/asset-me"');
    }
  });

  it("keeps every sticker silent", () => {
    for (const id of MEMBER_STICKER_IDS) {
      const html = render(
        pageWith({
          portrait: PORTRAIT,
          look: { stickers: { portrait: id, name: id, end: id } },
        }),
      );
      const stickers = html.match(/<svg[^>]*data-member-sticker="[^"]*"[^>]*>/gu) ?? [];
      expect(stickers).toHaveLength(3);
      for (const sticker of stickers) {
        expect(sticker).toContain(`data-member-sticker="${id}"`);
        expect(sticker).toContain('aria-hidden="true"');
      }
    }
  });

  it("leaves a sticker out with the portrait it was stuck on", () => {
    const html = render(pageWith({ look: { stickers: { portrait: "star" } } }));
    expect(html).not.toContain("data-member-sticker=");
  });
});

describe("the newer blocks", () => {
  const facts = (variant: "list" | "tickets" | "ranked"): MemberBlock => ({
    id: "facts",
    type: "facts",
    variant,
    items: [
      { id: "one", label: "Snack", value: "Salted plums" },
      { id: "two", label: "Window seat", value: null },
    ],
  });

  it("numbers only a ranking", () => {
    expect(render(pageWith({}, [facts("ranked")]))).toMatch(/<ol[^>]*><li/u);
    for (const variant of ["list", "tickets"] as const) {
      const html = render(pageWith({}, [facts(variant)]));
      expect(html).toMatch(/<ul[^>]*><li/u);
      expect(html).not.toContain("<ol");
      expect(html).toContain('aria-label="Facts"');
    }
  });

  it("marks a divider as a separator and draws it without words", () => {
    for (const variant of ["squiggle", "cut", "stars", "rule"] as const) {
      const html = render(pageWith({}, [{ id: "d", type: "divider", variant }]));
      const separator = html.match(/<div role="separator"[^]*?<\/div>/u)?.[0];
      expect(separator).toContain(`data-divider-variant="${variant}"`);
      expect(separator?.replace(/<[^>]+>/gu, "")).toBe("");
    }
  });

  it("describes Puff in words, with or without a speech bubble", () => {
    for (const variant of Object.keys(PUFF_STILLS) as (keyof typeof PUFF_STILLS)[]) {
      const talking = render(
        pageWith({}, [{ id: "p", type: "puff", variant, text: "Hi!" }]),
      );
      expect(talking).toContain('aria-label="Puff says"');
      expect(talking).toContain("Hi!");
      const silent = render(
        pageWith({}, [{ id: "p", type: "puff", variant, text: null }]),
      );
      // A picture with a name, and no landmark around nothing.
      expect(silent).toContain(
        `alt="Puff, ${PUFF_STILLS[variant].label.toLowerCase()}"`,
      );
      expect(silent).not.toContain("Puff says");
      // Nothing about her holds up the rest of the page.
      expect(silent).toContain('loading="lazy"');
      expect(silent).not.toContain('rel="preload"');
    }
  });

  it("escapes what members type into them", () => {
    const attack = '<img src=x onerror="alert(1)">';
    const html = render(
      pageWith({ tag: attack }, [
        {
          id: "facts",
          type: "facts",
          heading: attack,
          variant: "list",
          items: [{ id: "one", label: attack, value: attack }],
        },
        { id: "puff", type: "puff", variant: "hello", text: attack },
        { id: "note", type: "calloutQuote", variant: "sticky", text: attack, attribution: null },
      ]),
    );
    // The one picture on this page is Puff's own.
    expect(html.match(/<img[^>]*>/gu)).toEqual([
      expect.stringContaining('src="/puff/hello.svg"'),
    ]);
    expect(html).not.toContain('onerror="');
    expect(html.match(/&lt;img src=x/gu)).toHaveLength(6);
  });
});
