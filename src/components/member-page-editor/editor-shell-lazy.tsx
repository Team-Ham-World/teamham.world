"use client";

import dynamic from "next/dynamic";

import type { MemberPageEditorProps } from "./editor-shell";

/**
 * Keeps the editor out of a visitor's download.
 *
 * The route's own `import()` of the editor decides what is rendered, not what
 * is sent: Next bundles every client component a route can reach into the same
 * browser files. Loading the shell from this small client file is what puts it
 * in files of its own, which only a member who opens the editor asks for. The
 * editor is still rendered on the server first.
 */
export const MemberPageEditorLazy = dynamic<MemberPageEditorProps>(() =>
  import("./editor-shell").then((module) => module.MemberPageEditor),
);
