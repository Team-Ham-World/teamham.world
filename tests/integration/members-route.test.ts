import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/members/route";
import * as memberDal from "@/lib/members/dal";
import { MEMBER_PAGE_THEME_REGISTRY } from "@/lib/members/v2/themes";

vi.mock("@/lib/members/dal", () => ({
  listPublishedMembers: vi.fn(),
}));

describe("public members endpoint", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns what a member card shows and nothing else", async () => {
    const { tokens } = MEMBER_PAGE_THEME_REGISTRY.riso.accents["soy-red"];
    const card = {
      slug: "alice",
      displayName: "Alice",
      blurb: "Makes games.",
      palette: tokens,
      portraitAssetId: "550e8400-e29b-41d4-a716-446655440020",
    };
    vi.mocked(memberDal.listPublishedMembers).mockResolvedValueOnce([
      // Stands in for whatever the directory may learn to carry one day.
      { ...card, discordId: "80351110224678912" } as typeof card,
    ]);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("cache-control")).not.toContain(
      "stale-while-revalidate",
    );
    expect(await response.json()).toEqual({ members: [card] });
    expect(memberDal.listPublishedMembers).toHaveBeenCalledWith(6);
  });

  it("degrades disabled storage to an empty preview", async () => {
    vi.mocked(memberDal.listPublishedMembers).mockResolvedValueOnce([]);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ members: [] });
  });

  it("reports a database outage without leaking details", async () => {
    vi.mocked(memberDal.listPublishedMembers).mockRejectedValueOnce(new Error("secret host"));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "service_unavailable" });
  });
});
