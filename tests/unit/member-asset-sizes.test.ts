import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";

import { resizeMemberAsset } from "@/lib/members/assets/resize";
import {
  MEMBER_ASSET_WIDTHS,
  memberAssetPath,
  memberAssetSrcSet,
  parseMemberAssetWidth,
} from "@/lib/members/assets/widths";

describe("the sizes a picture can be asked for", () => {
  it("knows its own widths and treats everything else as no width at all", () => {
    for (const width of MEMBER_ASSET_WIDTHS) {
      expect(parseMemberAssetWidth(String(width))).toBe(width);
    }
    for (const value of [null, "", "0", "641", "640.0", " 640", "640px", "-640", "1e3", "99999"]) {
      expect(parseMemberAssetWidth(value)).toBeNull();
    }
  });

  it("escapes an asset id into one path segment", () => {
    expect(memberAssetPath("a/../b?c")).toBe("/member-assets/a%2F..%2Fb%3Fc");
    expect(memberAssetPath("one", 640)).toBe("/member-assets/one?w=640");
  });

  it("offers only sizes smaller than the picture, then the picture", () => {
    expect(memberAssetSrcSet("one", 1200)).toBe(
      [
        "/member-assets/one?w=320 320w",
        "/member-assets/one?w=640 640w",
        "/member-assets/one?w=1080 1080w",
        "/member-assets/one 1200w",
      ].join(", "),
    );
    expect(memberAssetSrcSet("one", 320)).toBe("/member-assets/one 320w");
    expect(memberAssetSrcSet("one", 90)).toBe("/member-assets/one 90w");
  });
});

describe("resizeMemberAsset", () => {
  let photo: Uint8Array;

  beforeAll(async () => {
    // Noise does not compress, so a smaller version really is a smaller file.
    photo = await sharp({
      create: {
        width: 1600,
        height: 1000,
        channels: 3,
        background: "#888888",
        noise: { type: "gaussian", mean: 128, sigma: 40 },
      },
    })
      .jpeg({ quality: 90 })
      .toBuffer();
  });

  it("cuts a picture to the width and keeps its shape", async () => {
    const small = await resizeMemberAsset(photo, 320);
    if (!small) throw new Error("a large photo must get smaller");
    const { format, width, height } = await sharp(small).metadata();
    expect({ format, width, height }).toEqual({
      format: "webp",
      width: 320,
      height: 200,
    });
    expect(small.byteLength).toBeLessThan(photo.byteLength / 4);
  });

  it("carries nothing over that was hidden in the original", async () => {
    const tagged = await sharp(photo)
      .withExif({ IFD0: { Artist: "somebody" }, IFD3: { GPSLatitude: "51/1 30/1 0/1" } })
      .jpeg({ quality: 90 })
      .toBuffer();
    expect((await sharp(tagged).metadata()).exif).toBeDefined();

    const small = await resizeMemberAsset(tagged, 640);
    if (!small) throw new Error("a large photo must get smaller");
    const metadata = await sharp(small).metadata();
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
  });

  it("keeps transparency", async () => {
    const sticker = await sharp({
      create: {
        width: 1200,
        height: 1200,
        channels: 4,
        background: { r: 200, g: 40, b: 30, alpha: 0.4 },
      },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    const small = await resizeMemberAsset(sticker, 320);
    if (!small) throw new Error("an uncompressed picture must get smaller");
    expect((await sharp(small).metadata()).hasAlpha).toBe(true);
  });

  it("answers with nothing when the original is the better file", async () => {
    const flat = await sharp({
      create: { width: 400, height: 4, channels: 3, background: "#ffffff" },
    })
      .webp({ quality: 1 })
      .toBuffer();
    // A strip this small only grows by being encoded again.
    const result = await resizeMemberAsset(flat, 320);
    expect(result === null || result.byteLength < flat.byteLength).toBe(true);
  });

  it("answers with nothing for bytes that are no picture", async () => {
    expect(await resizeMemberAsset(new Uint8Array(), 320)).toBeNull();
    expect(
      await resizeMemberAsset(new TextEncoder().encode("<svg onload=alert(1)>"), 320),
    ).toBeNull();
    expect(await resizeMemberAsset(photo.subarray(0, 40), 320)).toBeNull();
  });
});
