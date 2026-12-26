"use client";

import type { ReactNode } from "react";

import { EDITOR_ICON_CONTROL } from "./editor-controls";
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from "./editor-icons";

/** Swaps two neighbours; hands back the same list when there is no neighbour. */
export function moveItem<T>(
  items: readonly T[],
  index: number,
  offset: -1 | 1,
): T[] {
  const target = index + offset;
  const next = [...items];
  if (target < 0 || target >= items.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** One entry of a list inside a block, with its place in that list. */
export function CollectionItem({
  noun,
  index,
  count,
  minimum = 1,
  removeLabel,
  onMove,
  onRemove,
  children,
}: {
  /** What one of these is called, in lower case: "link", "gallery image". */
  noun: string;
  index: number;
  count: number;
  /** The list may not get any shorter than this. */
  minimum?: number;
  removeLabel?: string;
  /** Left out where the order does not matter yet. */
  onMove?: (offset: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const name = `${noun} ${index + 1}`;
  const control = `${EDITOR_ICON_CONTROL} border-transparent bg-transparent`;

  return (
    <li className="border-t border-ink/25 pt-3 first:border-t-0 first:pt-0">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink first-letter:uppercase">
          {name}
        </p>
        <div className="flex shrink-0">
          {onMove && count > 1 ? (
            <>
              <button
                type="button"
                className={control}
                disabled={index === 0}
                aria-label={`Move ${name} up`}
                onClick={() => onMove(-1)}
              >
                <ArrowUpIcon />
              </button>
              <button
                type="button"
                className={control}
                disabled={index === count - 1}
                aria-label={`Move ${name} down`}
                onClick={() => onMove(1)}
              >
                <ArrowDownIcon />
              </button>
            </>
          ) : null}
          <button
            type="button"
            className={control}
            disabled={count <= minimum}
            aria-label={removeLabel ?? `Remove ${name}`}
            onClick={onRemove}
          >
            <TrashIcon />
          </button>
        </div>
      </div>
      <div className="mt-2 space-y-5 pb-3">{children}</div>
    </li>
  );
}
