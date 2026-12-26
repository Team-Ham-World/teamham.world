"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { WarningIcon } from "@/components/icons";
import { memberPath } from "@/lib/site";

import { AUTOSAVE_INVALID_MESSAGE } from "./autosave-controller";
import { EDITOR_CONTROL, EDITOR_PRIMARY_CONTROL } from "./editor-controls";
import {
  ArrowLeftIcon,
  BrushIcon,
  EyeIcon,
  MoreIcon,
  PencilIcon,
} from "./editor-icons";
import type { useMemberPageEditor } from "./use-member-page-editor";

export const PUBLISH_CONTROL_ID = "member-page-publish";
export const MODE_EDIT_CONTROL_ID = "member-page-mode-edit";
export const MODE_DESIGN_CONTROL_ID = "member-page-mode-design";
export const MODE_PREVIEW_CONTROL_ID = "member-page-mode-preview";

/** What it says, how it looks, and what everybody else gets to see. */
export type EditorMode = "edit" | "design" | "preview";

type Editor = ReturnType<typeof useMemberPageEditor>;

/**
 * Where the owner edits this page.
 *
 * The editor is the owner route with the edit flag set, so a fresh tab opened
 * on this exact URL loads the stored draft — the recovery path for a tab that
 * lost a revision race.
 */
export function memberPageEditorPath(slug: string): string {
  return `${memberPath(slug)}?edit=1`;
}

/**
 * The one destructive way out of a conflict.
 *
 * Reloading is what throws the unsaved local version away, so the control
 * says so. Takes the location as an argument so the surrender is testable.
 */
export function discardLocalVersionAndReload(
  target: { reload: () => void } = window.location,
): void {
  target.reload();
}

const MODES: ReadonlyArray<{
  mode: EditorMode;
  id: string;
  label: string;
  Icon: typeof PencilIcon;
}> = [
  { mode: "edit", id: MODE_EDIT_CONTROL_ID, label: "Edit", Icon: PencilIcon },
  {
    mode: "design",
    id: MODE_DESIGN_CONTROL_ID,
    label: "Design",
    Icon: BrushIcon,
  },
  {
    mode: "preview",
    id: MODE_PREVIEW_CONTROL_ID,
    label: "Preview",
    Icon: EyeIcon,
  },
];

/**
 * The editor's one persistent bar: the way out, what is saved, which of the
 * three modes is on, and publishing. On a phone the modes take a row of their
 * own underneath, full width, where a thumb reaches them.
 */
export function EditorTopBar({
  slug,
  editor,
  mode,
  publishErrors,
  onModeChange,
  onPublish,
  onReset,
}: {
  slug: string;
  editor: Editor;
  mode: EditorMode;
  publishErrors: readonly string[];
  onModeChange: (mode: EditorMode) => void;
  onPublish: (invoker: HTMLButtonElement) => void;
  onReset: () => void;
}) {
  const { status } = editor;
  const publishBlocked =
    editor.moderationHold ||
    status.state === "failed" ||
    status.state === "conflict" ||
    editor.busy !== null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 border-b-2 border-ink bg-surface px-3 py-2 min-[22rem]:gap-x-3 xl:px-4">
      <Link
        href={memberPath(slug)}
        aria-label="Done editing"
        className={`${EDITOR_CONTROL} shrink-0`}
      >
        <ArrowLeftIcon />
        <span className="max-xl:hidden">Done editing</span>
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-2 min-[22rem]:gap-2.5">
        <span className="truncate text-sm font-bold text-ink max-xl:hidden">
          /m/{slug}
        </span>
        <StateChip
          tone={
            editor.moderationHold ? "warn" : editor.isPublished ? "live" : "quiet"
          }
        >
          {editor.moderationHold
            ? "On hold"
            : editor.isPublished
              ? "Live"
              : "Private"}
        </StateChip>
        {/*
          * The chip is a glance; the sentence is the fact. Assistive tech gets
          * the sentence so nobody has to infer what a one-word badge means
          * before deciding whether to publish.
          */}
        <span className="sr-only">
          {editor.isPublished
            ? "This page is live."
            : "This page is private to you."}
        </span>
        <p
          aria-live="polite"
          aria-atomic="true"
          role="status"
          data-autosave-state={status.state}
          className="min-w-0 truncate text-sm text-muted"
        >
          {status.statusText}
        </p>
      </div>

      <div
        role="group"
        aria-label="Editor mode"
        className="flex border border-ink max-md:order-last max-md:w-full"
      >
        {MODES.map(({ mode: value, id, label, Icon }) => (
          <button
            id={id}
            key={value}
            type="button"
            aria-pressed={mode === value}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 px-4 text-sm font-bold text-ink transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-interactive-blue aria-pressed:bg-ink aria-pressed:hover:bg-ink aria-pressed:text-paper"
            onClick={() => onModeChange(value)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 xl:flex-1">
        {status.canRetry ? (
          <button
            type="button"
            className={EDITOR_CONTROL}
            onClick={() => editor.retrySave()}
          >
            Retry save
          </button>
        ) : null}
        {editor.hasPublishedSnapshot || editor.isPublished ? (
          <MoreActions>
            {editor.hasPublishedSnapshot ? (
              <button
                type="button"
                className={EDITOR_CONTROL}
                disabled={editor.busy !== null}
                onClick={onReset}
              >
                {editor.busy === "reset" ? "Resetting…" : "Reset to live"}
              </button>
            ) : null}
            {editor.isPublished ? (
              <button
                type="button"
                className={EDITOR_CONTROL}
                disabled={editor.busy !== null}
                onClick={() => void editor.unpublish()}
              >
                Unpublish
              </button>
            ) : null}
          </MoreActions>
        ) : null}
        <button
          id={PUBLISH_CONTROL_ID}
          type="button"
          className={EDITOR_PRIMARY_CONTROL}
          disabled={publishBlocked}
          aria-describedby={
            publishErrors.length > 0 ? "publish-error-summary" : undefined
          }
          onClick={(event) => onPublish(event.currentTarget)}
        >
          {editor.busy === "publish" ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}

/**
 * Two things one rarely wants, out of the way of the one that matters. Where
 * the bar has room for them they simply stand in it.
 */
function MoreActions({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        rootRef.current?.querySelector("button")?.focus();
      }}
    >
      <button
        type="button"
        aria-label="More actions"
        aria-expanded={open}
        className={`${EDITOR_CONTROL} xl:hidden`}
        onClick={() => setOpen(!open)}
      >
        <MoreIcon />
      </button>
      <div
        className={`${open ? "flex" : "hidden"} absolute top-full right-0 z-40 mt-2 w-max flex-col gap-2 border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_0_var(--color-ink)] xl:static xl:mt-0 xl:flex xl:flex-row xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none`}
        onClick={() => setOpen(false)}
      >
        {children}
      </div>
    </div>
  );
}

function StateChip({
  tone,
  children,
}: {
  tone: "live" | "quiet" | "warn";
  children: React.ReactNode;
}) {
  const skin = {
    live: "border-ink bg-ink text-paper",
    quiet: "border-ink/45 bg-paper text-ink",
    warn: "border-decorative-red bg-paper text-ink",
  }[tone];
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 border px-2 py-0.5 text-xs font-bold ${skin}`}
    >
      {children}
    </span>
  );
}

/**
 * Everything the owner must read before publishing, in one strip.
 *
 * Pinned under the bar, so it stays in sight for as long as it applies while
 * the bar itself never changes height.
 */
export function EditorNoticeStrip({
  editor,
  publishErrors,
  onFocusFirstError,
}: {
  editor: Editor;
  publishErrors: readonly string[];
  onFocusFirstError: () => void;
}) {
  const { status } = editor;
  const hasNotice =
    publishErrors.length > 0 ||
    editor.moderationHold ||
    status.state === "conflict" ||
    status.state === "invalid" ||
    Boolean(editor.publicationMessage);
  if (!hasNotice) return null;

  return (
    <div className="max-h-[40dvh] min-w-0 divide-y divide-ink/25 overflow-y-auto border-b-2 border-ink bg-paper px-4 text-sm text-ink">
      {publishErrors.length > 0 ? (
        <Notice
          id="publish-error-summary"
          titleId="publish-error-heading"
          title="Fix this before publishing"
        >
          <ul className="list-disc space-y-1 pl-5">
            {publishErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
          <button
            type="button"
            className={`${EDITOR_CONTROL} mt-3`}
            onClick={onFocusFirstError}
          >
            Go to first problem
          </button>
        </Notice>
      ) : null}

      {editor.moderationHold ? (
        <Notice>
          An administrator placed this page on hold, so publishing is off for
          now. You can keep editing and you can still reset to your last live
          version.
        </Notice>
      ) : null}

      {status.state === "conflict" ? (
        <Notice
          titleId="conflict-recovery-heading"
          title="Saving stopped to protect both versions"
        >
          <p className="max-w-prose leading-relaxed">
            This page was saved from another tab, so this tab stopped saving.
            Your local version is still on screen here, but it is not saved.
            Open the latest draft in a new tab and move anything you want to
            keep over there. Then discard this version to pick up the saved one
            here.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {/*
              * The safe way first: a plain link (not a scripted open) with
              * opener isolation, so the fresh editor can never reach back
              * into this stranded tab. The current tab keeps the local
              * version either way; nothing navigates on its own.
              */}
            <a
              href={memberPageEditorPath(editor.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className={EDITOR_CONTROL}
            >
              Open latest draft in a new tab
            </a>
            <button
              type="button"
              className={EDITOR_CONTROL}
              onClick={() => discardLocalVersionAndReload()}
            >
              Discard this local version and reload
            </button>
          </div>
        </Notice>
      ) : null}

      {status.state === "invalid" ? (
        <Notice>
          {status.invalidMessage ?? AUTOSAVE_INVALID_MESSAGE} Your work is still
          here and will save as soon as it is valid.
        </Notice>
      ) : null}

      {editor.publicationMessage ? (
        <p aria-live="polite" aria-atomic="true" className="py-3 font-bold">
          {editor.publicationMessage}
        </p>
      ) : null}
    </div>
  );
}

/** One warning: a sign, a title where there is more than a sentence, the rest. */
function Notice({
  id,
  title,
  titleId,
  children,
}: {
  id?: string;
  title?: string;
  titleId?: string;
  children: React.ReactNode;
}) {
  const body = (
    <>
      <WarningIcon className="mt-px size-5 text-decorative-red" />
      <div className="min-w-0">
        {title ? (
          <h3 id={titleId} className="mb-2 font-bold">
            {title}
          </h3>
        ) : null}
        {title ? children : <p className="font-bold">{children}</p>}
      </div>
    </>
  );
  const className = "flex items-start gap-2.5 py-3";
  return title ? (
    <section id={id} aria-labelledby={titleId} className={className}>
      {body}
    </section>
  ) : (
    <div className={className}>{body}</div>
  );
}
