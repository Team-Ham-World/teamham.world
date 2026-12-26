/**
 * The sizes a member picture can be asked for.
 *
 * A closed set, so a page can offer a phone a phone-sized file while nobody can
 * make the server cut thousands of different ones. The original stays available
 * without a width.
 */
export const MEMBER_ASSET_WIDTHS = [320, 640, 1080, 1600] as const;

export type MemberAssetWidth = (typeof MEMBER_ASSET_WIDTHS)[number];

/** Null for anything outside the set: the caller then serves the original. */
export function parseMemberAssetWidth(
  value: string | null,
): MemberAssetWidth | null {
  return (
    MEMBER_ASSET_WIDTHS.find((width) => String(width) === value) ?? null
  );
}

export function memberAssetPath(
  assetId: string,
  width?: MemberAssetWidth,
): string {
  const path = `/member-assets/${encodeURIComponent(assetId)}`;
  return width === undefined ? path : `${path}?w=${width}`;
}

/**
 * Every useful size of one picture, for the browser to choose from. Sizes at or
 * above the original's own width would only upscale it, so the list ends with
 * the original instead.
 */
export function memberAssetSrcSet(
  assetId: string,
  originalWidth: number,
): string {
  return [
    ...MEMBER_ASSET_WIDTHS.filter((width) => width < originalWidth).map(
      (width) => `${memberAssetPath(assetId, width)} ${width}w`,
    ),
    `${memberAssetPath(assetId)} ${originalWidth}w`,
  ].join(", ");
}
