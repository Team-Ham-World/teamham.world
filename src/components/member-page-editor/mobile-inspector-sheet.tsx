"use client";

import { useEffect, useRef } from "react";

import { EDITOR_ICON_CONTROL } from "./editor-controls";
import { CloseIcon } from "./editor-icons";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export interface InspectorKeyboardEvent {
  key: string;
  shiftKey: boolean;
  target: EventTarget | null;
  preventDefault: () => void;
  stopPropagation: () => void;
}

/** Escape closes; Tab and Shift+Tab remain inside the modal sheet. */
export function handleInspectorDialogKeyDown(
  event: InspectorKeyboardEvent,
  dialog: Pick<HTMLElement, "querySelectorAll">,
  onClose: () => void,
): void {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    onClose();
    return;
  }
  if (event.key !== "Tab") return;

  const focusable = Array.from(
    dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((element) => element.getAttribute("aria-hidden") !== "true");
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && event.target === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && event.target === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Restores focus to the real invoker, or its stable replacement after render. */
export function focusInspectorReturnTarget(
  directTarget: Pick<HTMLElement, "focus" | "isConnected"> | null,
  fallbackTarget: Pick<HTMLElement, "focus"> | null,
): Pick<HTMLElement, "focus"> | null {
  const target = directTarget?.isConnected ? directTarget : fallbackTarget;
  target?.focus();
  return target;
}

export function MobileInspectorSheet({
  title,
  titleId,
  descriptionId,
  description = "Changes appear on the page as you type.",
  flush = false,
  onClose,
  children,
}: {
  title: string;
  titleId: string;
  descriptionId: string;
  description?: string;
  /** The content reaches the sheet's edges and brings its own padding. */
  flush?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => closeRef.current?.focus());
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/35 xl:hidden"
      data-mobile-inspector-backdrop="true"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-mobile-inspector-sheet="true"
        className="fixed inset-x-0 bottom-0 mx-auto box-border w-full max-w-[40rem] min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain border-t-2 border-ink bg-surface px-5 focus:outline-none sm:bottom-4 sm:border-2 sm:shadow-[6px_6px_0_0_var(--color-ink)]"
        style={{
          maxHeight:
            "min(76dvh, calc(100dvh - max(1rem, env(safe-area-inset-top))))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
          // Fields scroll into view between the title bar and a margin below.
          scrollPaddingTop: "4.75rem",
          scrollPaddingBottom: "max(6rem, env(safe-area-inset-bottom))",
        }}
        onKeyDown={(event) => {
          if (!dialogRef.current) return;
          handleInspectorDialogKeyDown(event, dialogRef.current, onClose);
        }}
        onFocusCapture={(event) => {
          const target = event.target;
          if (!(target instanceof HTMLElement)) return;
          requestAnimationFrame(() =>
            target.scrollIntoView({ block: "nearest", inline: "nearest" }),
          );
        }}
      >
        {/* The way out stays in reach however far the form is scrolled. */}
        <div className="sticky top-0 z-20 -mx-5 flex min-w-0 items-center justify-between gap-4 border-b border-ink/25 bg-surface py-2 pr-3 pl-5">
          <div className="min-w-0">
            <h3 id={titleId} className="truncate text-lg font-bold">
              {title}
            </h3>
            <p id={descriptionId} className="sr-only">
              {description}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className={EDITOR_ICON_CONTROL}
            aria-label={`Close ${title}`}
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className={flush ? "-mx-5 min-w-0" : "mt-5 min-w-0"}>
          {children}
        </div>
      </div>
    </div>
  );
}
