import type { EmbedBlock } from "@/lib/members/v2/document";

/*
 * YouTube, Vimeo and Spotify have two addresses for everything: a page for
 * people and a player for other sites. A page refuses to be shown inside
 * another one, and a player opened on its own is a bare box or an error. These
 * two functions translate between them, so members can paste the address they
 * are looking at and visitors get back to it.
 */

const YOUTUBE_VIDEO = /^[\w-]{11}$/u;
const YOUTUBE_LIST = /^[\w-]{12,64}$/u;
const VIMEO_VIDEO = /^\d{6,12}$/u;
/* Unlisted videos carry a second part, without which they stay private. */
const VIMEO_UNLISTED = /^[0-9a-f]{8,12}$/u;
const SPOTIFY_ID = /^[0-9A-Za-z]{22}$/u;
const SPOTIFY_KINDS = ["track", "album", "playlist", "artist", "episode", "show"];

/* Words in the place of a video ID, exactly as long as one. */
const YOUTUBE_LIST_PLAYER = "videoseries";
const YOUTUBE_LIVE_PLAYER = "live_stream";

function readAddress(address: string) {
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  return {
    host: url.hostname.replace(/^(?:www|m|music)\./u, ""),
    path: url.pathname.split("/").filter(Boolean),
    query: url.searchParams,
  };
}

/**
 * The player that belongs to a page, or null when the address is not a page
 * of one of these services and should be used as it is.
 *
 * YouTube and Vimeo offer a player that does not track people for ads or
 * statistics; those are the ones used here.
 */
export function playerForPage(
  address: string,
): Pick<EmbedBlock, "url" | "variant"> | null {
  const parts = readAddress(address);
  if (!parts) return null;
  const { host, path, query } = parts;

  if (host === "youtube.com" || host === "youtu.be") {
    const list = query.get("list") ?? "";
    if (path[0] === "playlist" && YOUTUBE_LIST.test(list)) {
      return {
        url: `https://www.youtube-nocookie.com/embed/${YOUTUBE_LIST_PLAYER}?list=${list}`,
        variant: "widescreen",
      };
    }
    const id =
      host === "youtu.be"
        ? path[0]
        : path[0] === "watch"
          ? query.get("v")
          : path[0] === "shorts" || path[0] === "live"
            ? path[1]
            : null;
    return id && YOUTUBE_VIDEO.test(id)
      ? {
          url: `https://www.youtube-nocookie.com/embed/${id}`,
          variant: "widescreen",
        }
      : null;
  }

  if (host === "vimeo.com" && VIMEO_VIDEO.test(path[0] ?? "")) {
    const unlisted = VIMEO_UNLISTED.test(path[1] ?? "") ? `h=${path[1]}&` : "";
    return {
      url: `https://player.vimeo.com/video/${path[0]}?${unlisted}dnt=1`,
      variant: "widescreen",
    };
  }

  if (host === "open.spotify.com") {
    // Shared links may start with a language: /intl-de/track/…
    const [kind, id] = path[0]?.startsWith("intl-") ? path.slice(1) : path;
    return SPOTIFY_KINDS.includes(kind) && SPOTIFY_ID.test(id ?? "")
      ? {
          url: `https://open.spotify.com/embed/${kind}/${id}`,
          variant: kind === "track" ? "compact" : "standard",
        }
      : null;
  }

  return null;
}

/**
 * The page that belongs to a player, and the name people know the service by.
 * Null when the address is no player of these services.
 */
export function pageForPlayer(
  address: string,
): { service: string; url: string } | null {
  const parts = readAddress(address);
  if (!parts) return null;
  const { host, path, query } = parts;

  if (
    (host === "youtube.com" || host === "youtube-nocookie.com") &&
    path[0] === "embed"
  ) {
    const list = query.get("list") ?? "";
    if (path[1] === YOUTUBE_LIST_PLAYER) {
      return YOUTUBE_LIST.test(list)
        ? {
            service: "YouTube",
            url: `https://www.youtube.com/playlist?list=${list}`,
          }
        : null;
    }
    return path[1] !== YOUTUBE_LIVE_PLAYER && YOUTUBE_VIDEO.test(path[1] ?? "")
      ? {
          service: "YouTube",
          url: `https://www.youtube.com/watch?v=${path[1]}`,
        }
      : null;
  }

  if (host === "player.vimeo.com" && path[0] === "video") {
    if (!VIMEO_VIDEO.test(path[1] ?? "")) return null;
    const unlisted = query.get("h") ?? "";
    return {
      service: "Vimeo",
      url: `https://vimeo.com/${path[1]}${
        VIMEO_UNLISTED.test(unlisted) ? `/${unlisted}` : ""
      }`,
    };
  }

  if (host === "open.spotify.com" && path[0] === "embed") {
    const [, kind, id] = path;
    return SPOTIFY_KINDS.includes(kind) && SPOTIFY_ID.test(id ?? "")
      ? { service: "Spotify", url: `https://open.spotify.com/${kind}/${id}` }
      : null;
  }

  return null;
}
