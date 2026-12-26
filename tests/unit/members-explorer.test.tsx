import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MembersExplorer } from "@/components/members-explorer";
import type { MemberDirectoryItem } from "@/lib/members/model";
import { resolveRenderableThemeAccent } from "@/lib/members/v2/themes";

function member(overrides: Partial<MemberDirectoryItem> = {}): MemberDirectoryItem {
  return {
    slug: "friend",
    displayName: "HAM Friend",
    blurb: "Makes tiny tools.",
    palette: null,
    portraitAssetId: null,
    ...overrides,
  };
}

function render(...members: MemberDirectoryItem[]): string {
  return renderToStaticMarkup(<MembersExplorer members={members} />);
}

describe("MembersExplorer", () => {
  it("shows a long name whole and stops only what would stretch a row", () => {
    const html = render(
      member({
        displayName: "A deliberately long member name",
        blurb: "A long description ".repeat(40),
      }),
    );

    // Four lines hold every ordinary name, even in the narrowest card.
    expect(html.match(/line-clamp-4/gu)).toHaveLength(1);
    expect(html.match(/line-clamp-2/gu)).toHaveLength(1);
    expect(html).toContain("sm:line-clamp-3");
    expect(html).toContain("wrap-anywhere");
  });

  it("dresses a card in the colours of the page it leads to", () => {
    const palette = resolveRenderableThemeAccent("midnight", "flamingo")!.tokens;
    const html = render(member({ palette }));

    expect(html).toContain(`--color-paper:${palette.paper}`);
    expect(html).toContain(`--color-ink:${palette.ink}`);
    expect(html).toContain(`--color-interactive-blue:${palette.interactiveBlue}`);
    expect(render(member())).not.toContain("--color-paper:");
  });

  it("shows the portrait at a card's size and an initial without one", () => {
    const portraitAssetId = "550e8400-e29b-41d4-a716-446655440020";
    const withPortrait = render(member({ portraitAssetId }));
    expect(withPortrait).toContain(`/member-assets/${portraitAssetId}?w=640`);
    expect(withPortrait).toContain("320w");
    // The name beside it already says who this is.
    expect(withPortrait).toContain('alt=""');

    const without = render(member({ displayName: "éclair" }));
    expect(without).not.toContain("<img");
    expect(without).toContain(">É</span>");
  });

  it("opens a fourth column only once there are people to fill it", () => {
    const few = Array.from({ length: 8 }, (_, index) =>
      member({ slug: `friend-${index}` }),
    );
    expect(render(...few)).not.toContain("xl:grid-cols-4");
    expect(render(...few, member({ slug: "friend-8" }))).toContain(
      "xl:grid-cols-4",
    );
  });
});
