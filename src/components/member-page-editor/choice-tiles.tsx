"use client";

import type { ReactNode } from "react";

import { EDITOR_HINT, EDITOR_LABEL } from "./editor-controls";
import { CheckIcon } from "./editor-icons";

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly description?: string;
  /** What the choice looks like. Decoration: the label says it in words. */
  readonly art: ReactNode;
}

/**
 * One choice out of a few, shown rather than named.
 *
 * Plain radio buttons underneath, so the arrow keys, form navigation and
 * screen readers all work the way they do everywhere else. The chosen tile
 * has a heavier edge and a tick; neither depends on colour.
 */
export function ChoiceTiles<T extends string>({
  id,
  label,
  hint,
  value,
  choices,
  onChange,
  tileWidth = "5.6rem",
  artClassName = "h-14",
  iconsOnly = false,
}: {
  /** Belongs to the chosen radio, so "take me to this field" lands on it. */
  id: string;
  label: string;
  hint?: string;
  /** Null while nothing has been chosen yet. */
  value: T | null;
  choices: readonly Choice<T>[];
  onChange: (value: T) => void;
  /** The least width of a tile; as many as fit share a row. */
  tileWidth?: string;
  artClassName?: string;
  /** Keeps the labels for screen readers and shows the pictures alone. */
  iconsOnly?: boolean;
}) {
  const idHolder = value ?? choices[0]?.value;

  return (
    <fieldset className="min-w-0">
      <legend className={EDITOR_LABEL}>{label}</legend>
      <div
        className="mt-2 grid gap-2"
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${tileWidth}), 1fr))`,
        }}
      >
        {choices.map((choice) => (
          <label
            key={choice.value}
            title={iconsOnly ? choice.label : undefined}
            className="group/tile relative flex min-h-11 min-w-0 flex-col border border-ink/25 bg-paper text-ink transition-colors hover:border-ink has-checked:border-ink has-checked:bg-surface has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-interactive-blue"
          >
            <input
              id={choice.value === idHolder ? id : undefined}
              type="radio"
              name={id}
              value={choice.value}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
              className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
            />
            <span
              aria-hidden="true"
              className={`relative grid place-items-center overflow-hidden ${artClassName}`}
            >
              {choice.art}
            </span>
            <span
              className={
                iconsOnly
                  ? "sr-only"
                  : "block px-1.5 pt-1 pb-2 text-center text-[0.8125rem] leading-tight font-bold"
              }
            >
              {choice.label}
              {choice.description ? (
                <span className="mt-1 block text-xs leading-snug font-normal text-muted">
                  {choice.description}
                </span>
              ) : null}
            </span>
            <span
              aria-hidden="true"
              className="absolute top-0 right-0 hidden size-5 place-items-center bg-ink text-paper group-has-checked/tile:grid"
            >
              <CheckIcon className="size-3.5" />
            </span>
          </label>
        ))}
      </div>
      {hint ? <p className={EDITOR_HINT}>{hint}</p> : null}
    </fieldset>
  );
}
