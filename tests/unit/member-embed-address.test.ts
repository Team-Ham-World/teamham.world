import { describe, expect, it } from "vitest";

import {
  pageForPlayer,
  playerForPage,
} from "@/lib/members/v2/embed-address";

const VIDEO = "dQw4w9WgXcQ";
const LIST = "PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI";
const TRACK = "4uLU6hMCjMI75M1A2tKUQC";

describe("playerForPage", () => {
  it.each([
    `https://www.youtube.com/watch?v=${VIDEO}`,
    `https://youtube.com/watch?v=${VIDEO}&t=42s&list=PL123`,
    `https://m.youtube.com/watch?app=desktop&v=${VIDEO}`,
    `https://music.youtube.com/watch?v=${VIDEO}`,
    `https://youtu.be/${VIDEO}?si=share`,
    `https://www.youtube.com/shorts/${VIDEO}`,
    `https://www.youtube.com/live/${VIDEO}?feature=share`,
  ])("finds the YouTube player that does not track, for %s", (address) => {
    expect(playerForPage(address)).toEqual({
      url: `https://www.youtube-nocookie.com/embed/${VIDEO}`,
      variant: "widescreen",
    });
  });

  it("finds the player of a whole YouTube playlist", () => {
    expect(
      playerForPage(`https://www.youtube.com/playlist?list=${LIST}&si=x`),
    ).toEqual({
      url: `https://www.youtube-nocookie.com/embed/videoseries?list=${LIST}`,
      variant: "widescreen",
    });
  });

  it("finds the Vimeo player, asks it not to track, and keeps unlisted videos open", () => {
    expect(playerForPage("https://vimeo.com/76979871?share=copy")).toEqual({
      url: "https://player.vimeo.com/video/76979871?dnt=1",
      variant: "widescreen",
    });
    expect(playerForPage("https://vimeo.com/76979871/8272103f6e")).toEqual({
      url: "https://player.vimeo.com/video/76979871?h=8272103f6e&dnt=1",
      variant: "widescreen",
    });
  });

  it("finds the Spotify player and picks a height that suits it", () => {
    expect(playerForPage(`https://open.spotify.com/track/${TRACK}?si=x`)).toEqual({
      url: `https://open.spotify.com/embed/track/${TRACK}`,
      variant: "compact",
    });
    expect(
      playerForPage(`https://open.spotify.com/intl-de/album/${TRACK}`),
    ).toEqual({
      url: `https://open.spotify.com/embed/album/${TRACK}`,
      variant: "standard",
    });
  });

  it.each([
    // Already a player.
    `https://www.youtube.com/embed/${VIDEO}`,
    `https://www.youtube-nocookie.com/embed/${VIDEO}`,
    "https://player.vimeo.com/video/76979871",
    `https://open.spotify.com/embed/track/${TRACK}`,
    // No single thing to play.
    "https://www.youtube.com/@teamham",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/playlist",
    "https://www.youtube.com/watch?v=too-short",
    "https://vimeo.com/channels/staffpicks",
    "https://open.spotify.com/user/teamham",
    "https://open.spotify.com/",
    // Someone else's site, whatever it calls itself.
    `https://youtube.com.example/watch?v=${VIDEO}`,
    `https://notyoutube.com/watch?v=${VIDEO}`,
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "not an address",
  ])("leaves %s as it is", (address) => {
    expect(playerForPage(address)).toBeNull();
  });
});

describe("pageForPlayer", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${VIDEO}`, "YouTube"],
    [`https://www.youtube.com/playlist?list=${LIST}`, "YouTube"],
    ["https://vimeo.com/76979871", "Vimeo"],
    ["https://vimeo.com/76979871/8272103f6e", "Vimeo"],
    [`https://open.spotify.com/album/${TRACK}`, "Spotify"],
  ])("leads from the player back to %s", (address, service) => {
    const player = playerForPage(address);
    expect(pageForPlayer(player?.url ?? "")).toEqual({ service, url: address });
  });

  it("knows the ordinary YouTube player that older pages use", () => {
    expect(
      pageForPlayer(`https://www.youtube.com/embed/${VIDEO}?start=10`),
    ).toEqual({
      service: "YouTube",
      url: `https://www.youtube.com/watch?v=${VIDEO}`,
    });
  });

  it.each([
    // Players that belong to no single page.
    "https://www.youtube.com/embed/live_stream?channel=UC1234567890",
    "https://www.youtube.com/embed/videoseries",
    "https://player.vimeo.com/video/example",
    // Not a player at all.
    `https://www.youtube.com/watch?v=${VIDEO}`,
    "https://example.com/embed/dQw4w9WgXcQ",
    "not an address",
  ])("has no page for %s", (address) => {
    expect(pageForPlayer(address)).toBeNull();
  });
});
