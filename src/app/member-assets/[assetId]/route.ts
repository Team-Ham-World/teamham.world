import {
  MEMBER_ASSET_PRIVATE_CACHE_CONTROL,
  MEMBER_ASSET_PUBLIC_CACHE_CONTROL,
} from "@/lib/members/assets/config";
import { readMemberPageAssetForServing } from "@/lib/members/assets/dal";
import { resizeMemberAsset } from "@/lib/members/assets/resize";
import { formatR2IfMatch } from "@/lib/members/assets/types";
import { parseMemberAssetWidth } from "@/lib/members/assets/widths";

export const dynamic = "force-dynamic";

function notFound(): Response {
  return new Response(null, {
    status: 404,
    headers: {
      "Cache-Control": MEMBER_ASSET_PRIVATE_CACHE_CONTROL,
      Pragma: "no-cache",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ assetId: string }> },
): Promise<Response> {
  const { assetId } = await params;
  let result;
  try {
    result = await readMemberPageAssetForServing(assetId);
  } catch {
    result = { status: "unavailable" } as const;
  }
  if (result.status === "not-found") return notFound();
  if (result.status === "unavailable") {
    return new Response(null, {
      status: 503,
      headers: {
        "Cache-Control": MEMBER_ASSET_PRIVATE_CACHE_CONTROL,
        Pragma: "no-cache",
        Vary: "Cookie",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const etag = formatR2IfMatch(result.etag);
  if (etag === null) return notFound();
  const headers = new Headers({
    "Cache-Control": result.visibility === "public"
      ? MEMBER_ASSET_PUBLIC_CACHE_CONTROL
      : MEMBER_ASSET_PRIVATE_CACHE_CONTROL,
    "Content-Length": String(result.byteSize),
    "Content-Type": result.mimeType,
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  });
  if (result.visibility === "private") {
    headers.set("Pragma", "no-cache");
    headers.set("Vary", "Cookie");
  }

  // Everything above has already decided that this viewer may see the picture;
  // the width only chooses how much of it to send.
  const width = parseMemberAssetWidth(
    new URL(request.url).searchParams.get("w"),
  );
  if (width !== null && width < result.width) {
    const resized = await resizeMemberAsset(result.bytes, width);
    if (resized) {
      headers.set("Content-Type", "image/webp");
      headers.set("Content-Length", String(resized.byteLength));
      // The stored ETag names the original file, which this no longer is.
      headers.delete("ETag");
      return new Response(resized, { status: 200, headers });
    }
  }
  return new Response(result.bytes as BodyInit, { status: 200, headers });
}
