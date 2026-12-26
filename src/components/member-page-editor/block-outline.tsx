"use client";

import { WarningIcon } from "@/components/icons";
import type { MemberBlock, MemberPageDocumentV2 } from "@/lib/members/v2/document";
import { analyzeMemberPageEntries } from "@/lib/members/v2/member-page-entries";
import { MAX_BLOCKS } from "@/lib/members/v2/limits";

import { hamProjectFacts } from "./block-catalog";
import { DIVIDER_LOOKS } from "./block-looks";
import { blockTypeLabel } from "./document-ops";
import { EDITOR_PRIMARY_CONTROL } from "./editor-controls";
import {
  BlockTypeIcon,
  LayoutIcon,
  PersonIcon,
  PlusIcon,
} from "./editor-icons";
import { MEMBER_ROW_ENTRY_LABEL } from "./editor-canvas";

/** The chosen row is printed the other way round: light on dark. */
const ROW =
  "group/row flex w-full min-h-13 min-w-0 items-center gap-3 px-4 py-2 text-left transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-interactive-blue hover:bg-paper aria-pressed:bg-ink aria-pressed:hover:bg-ink aria-pressed:text-paper";

const ROW_CHILD = `${ROW} pl-11`;

const ROW_QUIET = "text-muted group-aria-pressed/row:text-paper";

/** First words of a block, so two blocks of one type stay distinguishable. */
export function blockOutlineSummary(block: MemberBlock): string {
  if ("heading" in block && block.heading) return block.heading;
  switch (block.type) {
    case "richText":
      return firstText(block.content) ?? "Empty";
    case "featuredProject":
      return block.project.kind === "ham"
        ? (hamProjectFacts(block.project.projectSlug)?.name ??
            block.project.projectSlug)
        : block.project.name;
    case "projectList":
      return `${block.projects.length} project${block.projects.length === 1 ? "" : "s"}`;
    case "additionalLinks":
      return block.links.map((link) => link.label).join(", ");
    case "image":
      return block.caption ?? block.image.alt ?? "Image";
    case "gallery":
      return `${block.items.length} images`;
    case "calloutQuote":
      return block.text;
    case "embed":
      try {
        return new URL(block.url).hostname.replace(/^www\./u, "");
      } catch {
        return block.title;
      }
    case "facts":
      return block.items.map((item) => item.label).join(", ");
    case "divider":
      return DIVIDER_LOOKS.find((look) => look.value === block.variant)!.label;
    case "puff":
      return block.text ?? "Standing by";
  }
}

function firstText(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  const candidate = node as { text?: unknown; content?: unknown };
  if (typeof candidate.text === "string" && candidate.text.trim() !== "") {
    return candidate.text;
  }
  if (!Array.isArray(candidate.content)) return null;
  for (const child of candidate.content) {
    const found = firstText(child);
    if (found) return found;
  }
  return null;
}

function BlockOutlineButton({
  block,
  position,
  selected,
  invalid,
  className,
  onSelectBlock,
}: {
  block: MemberBlock;
  position: number;
  selected: boolean;
  invalid: boolean;
  className?: string;
  onSelectBlock: (blockId: string, invoker: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-current={selected ? "true" : undefined}
      className={className ?? ROW}
      onClick={(event) => onSelectBlock(block.id, event.currentTarget)}
    >
      <span
        aria-hidden="true"
        className={`w-4 shrink-0 text-right text-xs font-bold tabular-nums ${ROW_QUIET}`}
      >
        {position}
      </span>
      <BlockTypeIcon
        type={block.type}
        className={`size-4.5 shrink-0 ${ROW_QUIET}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">
          {blockTypeLabel(block.type)}
        </span>
        <span className={`block truncate text-[0.8125rem] ${ROW_QUIET}`}>
          {blockOutlineSummary(block)}
        </span>
      </span>
      {invalid ? <RowFlag /> : null}
    </button>
  );
}

export function BlockOutline({
  document,
  selection,
  invalidBlockIds,
  frameInvalid,
  canAddBlock,
  onSelectFrame,
  onSelectBlock,
  onAddBlock,
}: {
  document: MemberPageDocumentV2;
  selection: { kind: "frame" } | { kind: "block"; blockId: string } | null;
  invalidBlockIds: ReadonlySet<string>;
  frameInvalid: boolean;
  canAddBlock: boolean;
  onSelectFrame: (invoker: HTMLButtonElement) => void;
  onSelectBlock: (blockId: string, invoker: HTMLButtonElement) => void;
  onAddBlock: (invoker: HTMLButtonElement) => void;
}) {
  const frameSelected = selection?.kind === "frame";
  const analysis = analyzeMemberPageEntries(document.blocks);
  const selectedBlockId =
    selection?.kind === "block" ? selection.blockId : null;

  return (
    <div className="flex min-h-0 min-w-0 flex-col" data-editor-outline="true">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ol className="min-w-0">
          <li>
            <button
              type="button"
              aria-pressed={frameSelected}
              aria-current={frameSelected ? "true" : undefined}
              className={ROW}
              onClick={(event) => onSelectFrame(event.currentTarget)}
            >
              <PersonIcon
                className={`ml-7 size-4.5 shrink-0 ${ROW_QUIET}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">
                  Profile header
                </span>
                <span
                  className={`block truncate text-[0.8125rem] ${ROW_QUIET}`}
                >
                  {document.frame.displayName}
                </span>
              </span>
              {frameInvalid ? <RowFlag /> : null}
            </button>
          </li>

          {analysis.entries.map((descriptor) => {
            const position = descriptor.index + 1;
            const entry = descriptor.entry;
            if (entry.type !== "row") {
              return (
                <li key={descriptor.key}>
                  <BlockOutlineButton
                    block={entry}
                    position={position}
                    selected={selectedBlockId === entry.id}
                    invalid={invalidBlockIds.has(entry.id)}
                    onSelectBlock={onSelectBlock}
                  />
                </li>
              );
            }

            return (
              <li key={descriptor.key}>
                <div
                  className="flex min-h-11 min-w-0 items-center gap-3 px-4 pt-2"
                  aria-hidden="true"
                >
                  <span className="w-4 shrink-0 text-right text-xs font-bold text-muted tabular-nums">
                    {position}
                  </span>
                  <LayoutIcon className="size-4.5 shrink-0 text-muted" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">
                    {MEMBER_ROW_ENTRY_LABEL}
                  </span>
                </div>
                <ul>
                  {entry.blocks.map((child) => (
                    <li key={child.id}>
                      <BlockOutlineButton
                        block={child}
                        position={position}
                        selected={selectedBlockId === child.id}
                        invalid={invalidBlockIds.has(child.id)}
                        className={ROW_CHILD}
                        onSelectBlock={onSelectBlock}
                      />
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>

        {document.blocks.length === 0 ? (
          <p className="m-4 border border-dashed border-ink/55 p-4 text-sm leading-relaxed text-muted">
            No blocks yet. Add one and it appears on the page straight away.
          </p>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-ink/25 p-4">
        <button
          type="button"
          disabled={!canAddBlock}
          className={`${EDITOR_PRIMARY_CONTROL} w-full`}
          onClick={(event) => onAddBlock(event.currentTarget)}
        >
          <PlusIcon />
          Add a block
        </button>
        <p className="mt-3 text-[0.8125rem] text-muted">
          {analysis.leafCount} of {MAX_BLOCKS} blocks used
        </p>
      </div>
    </div>
  );
}

function RowFlag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 border border-decorative-red bg-surface px-1.5 py-0.5 text-xs font-bold text-ink">
      <WarningIcon className="size-3.5 text-decorative-red" />
      Fix
    </span>
  );
}
