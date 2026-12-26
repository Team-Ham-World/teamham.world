"use client";

import { useSyncExternalStore } from "react";

/**
 * From this width the tools and the forms stand beside the page. Below it they
 * come up from the bottom edge one at a time, over the page.
 *
 * It asks about room only. A finger and a mouse get the same editor.
 */
export const DESKTOP_EDITOR_MEDIA_QUERY = "(min-width: 80rem)";

function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia)
    return () => undefined;
  const media = window.matchMedia(DESKTOP_EDITOR_MEDIA_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function snapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia(DESKTOP_EDITOR_MEDIA_QUERY).matches;
}

/**
 * Whether there is room for the side regions.
 *
 * The server cannot know, so it draws them and the stylesheet keeps them out
 * of sight on a small screen; the sheets take over once the browser has
 * answered. Only one of the two is ever in the document, because both hold the
 * same fields under the same ids.
 */
export function useDesktopEditorLayout(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => true);
}
