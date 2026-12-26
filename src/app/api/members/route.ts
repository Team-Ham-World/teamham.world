import { listPublishedMembers } from "@/lib/members/dal";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET() {
  try {
    const members = await listPublishedMembers(6);
    // Named one by one, so a field added to the directory later does not become
    // public by itself. Everything here is on the public members page already.
    return json({
      members: members.map(
        ({ slug, displayName, blurb, palette, portraitAssetId }) => ({
          slug,
          displayName,
          blurb,
          palette,
          portraitAssetId,
        }),
      ),
    });
  } catch {
    return json({ error: "service_unavailable" }, 503);
  }
}
