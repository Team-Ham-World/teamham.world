import "server-only";

import type { MemberAssetWidth } from "@/lib/members/assets/widths";

/**
 * Cuts one stored picture down to a requested width.
 *
 * Runs per request, after the route has decided the viewer may see the picture,
 * and keeps nothing: taking a picture down has to take every size of it down in
 * the same moment, which a stored or cached copy would not. Uploads are already
 * limited to 4000 × 4000 still images, so the work per request stays small.
 *
 * Returns null when a smaller file cannot be made; the original is always an
 * acceptable answer.
 */
export async function resizeMemberAsset(
  bytes: Uint8Array,
  width: MemberAssetWidth,
): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const { default: sharp } = await import("sharp");
    const resized = await sharp(bytes, { limitInputPixels: 4_000 * 4_000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 3, smartSubsample: true })
      .toBuffer();
    return resized.byteLength < bytes.byteLength
      ? Uint8Array.from(resized)
      : null;
  } catch {
    return null;
  }
}
