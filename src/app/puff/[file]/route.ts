import { PUFF_STILLS, type PuffStillId } from "@/lib/puff/poses";
import { puffSvg } from "@/lib/puff/svg";

/**
 * Puff's still pictures, one address per pose: `/puff/hello.svg`.
 *
 * They are drawn once, while the site is built, by the same code that draws the
 * live mascot, so there is no artwork in the repository that could fall behind.
 */
export const dynamicParams = false;

/** Fine enough for the biggest still on the site, and legible as a thumbnail. */
const DETAIL = 240;

export function generateStaticParams() {
  return Object.keys(PUFF_STILLS).map((pose) => ({ file: `${pose}.svg` }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const still = PUFF_STILLS[file.replace(/\.svg$/, "") as PuffStillId];
  return new Response(puffSvg(still.pose, still.view, DETAIL), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=2592000",
    },
  });
}
