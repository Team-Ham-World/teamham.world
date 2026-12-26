"use client";

import type { ComponentType, ReactNode } from "react";

import { WarningIcon } from "@/components/icons";
import type { AssetMetadata } from "@/components/member-page-v2";
import {
  composeMemberPageV2Layout,
  planMemberPageV2Entry,
  MEMBER_PAGE_ENTRIES_CLASS,
  MEMBER_PAGE_ENTRY_CLASS,
  MemberPageV2EntryFrame,
  MemberPageV2Frame,
  MemberPageV2Sheet,
  type MemberPageV2Placement,
} from "@/components/member-page-v2";
import themeStyles from "@/components/member-page-v2/MemberPageV2View.module.css";
import { memberThemeStyle } from "@/components/member-page-v2/member-theme-presentation";
import type {
  MemberBlock,
  MemberPageDocumentV2,
} from "@/lib/members/v2/document";
import { resolveMemberLook } from "@/lib/members/v2/look";
import { analyzeMemberPageEntries } from "@/lib/members/v2/member-page-entries";
import type { ResolvedMemberThemeAccent } from "@/lib/members/v2/themes";

import { CanvasBlock } from "./canvas-block";
import canvasStyles from "./editor-canvas.module.css";
import { blockTypeLabel, canMoveBlock } from "./document-ops";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BlockTypeIcon,
  DuplicateIcon,
  ExtractIcon,
  LayoutIcon,
  PersonIcon,
  TrashIcon,
} from "./editor-icons";

export const FRAME_SELECT_CONTROL_ID = "member-page-frame-select";

export const MEMBER_ROW_ENTRY_LABEL = "Two-block row";

export function blockSelectControlId(blockId: string): string {
  return `member-page-block-${blockId}-select`;
}

export function blockDragHandleId(dragId: string): string {
  return `member-page-block-${dragId}-drag-handle`;
}

export interface CanvasCallbacks {
  onSelectFrame: (invoker: HTMLButtonElement) => void;
  onSelectBlock: (blockId: string, invoker: HTMLButtonElement) => void;
  onDuplicate: (blockId: string) => void;
  onDelete: (blockId: string) => void;
  onMove: (blockId: string, direction: "up" | "down") => void;
  onTakeOutOfRow: (blockId: string) => void;
}

export interface CanvasBlockContainerProps {
  block: MemberBlock;
  /** The entry's descriptor key: the DnD identity this entry registers under. */
  entryKey: string;
  position: number;
  total: number;
  selected: boolean;
  invalid: boolean;
  interactive: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  callbacks: CanvasCallbacks;
  children: React.ReactNode;
}

export interface CanvasRowContainerProps {
  entryKey: string;
  representativeId: string;
  position: number;
  total: number;
  interactive: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  callbacks: CanvasCallbacks;
  children: React.ReactNode;
}

export interface EditorCanvasProps {
  document: MemberPageDocumentV2;
  theme: ResolvedMemberThemeAccent;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  selection: { kind: "frame" } | { kind: "block"; blockId: string } | null;
  callbacks: CanvasCallbacks;
  interactive: boolean;
  frameInvalid?: boolean;
  invalidBlockIds?: ReadonlySet<string>;
  BlockContainer?: ComponentType<CanvasBlockContainerProps>;
  RowContainer?: ComponentType<CanvasRowContainerProps>;
}

/**
 * The live canvas uses the public components while editor-only chrome remains
 * outside them. A lazy sortable enhancement supplies different block and row
 * containers; the fallback keeps every explicit control usable without drag.
 */
export function EditorCanvas({
  document,
  theme,
  assetMetadata,
  selection,
  callbacks,
  interactive,
  frameInvalid = false,
  invalidBlockIds = new Set(),
  BlockContainer = StaticCanvasBlockContainer,
  RowContainer = StaticCanvasRowContainer,
}: EditorCanvasProps) {
  const frameSelected = selection?.kind === "frame";
  const { layout, headerSlotBlock } = composeMemberPageV2Layout(document);
  const analysis = analyzeMemberPageEntries(document.blocks);
  const look = resolveMemberLook(document.frame.look, theme.pattern);
  const total = document.blocks.length;

  const rowChild = (
    block: MemberBlock,
    placement: MemberPageV2Placement,
    position: number,
  ) => (
    <CanvasRowChild
      block={block}
      assetMetadata={assetMetadata}
      placement={placement}
      position={position}
      total={total}
      selected={selection?.kind === "block" && selection.blockId === block.id}
      invalid={invalidBlockIds.has(block.id)}
      interactive={interactive}
      callbacks={callbacks}
    />
  );

  return (
    <div
      data-member-theme-surface="true"
      data-theme-id={theme.themeId}
      data-accent-id={theme.accentId}
      data-member-layout={layout}
      className={`${themeStyles.themeSurface} min-w-0 max-w-full ${
        interactive ? canvasStyles.interactive : ""
      }`}
      style={memberThemeStyle(theme)}
    >
      <MemberPageV2Sheet
        look={look}
        profileShowcase={headerSlotBlock !== null}
        profile={
          <RegionWrapper
            label="Profile header"
            selected={frameSelected}
            invalid={frameInvalid}
            interactive={interactive}
            onSelect={callbacks.onSelectFrame}
          >
            <MemberPageV2Frame
              frame={document.frame}
              look={look}
              assetMetadata={assetMetadata}
            />
          </RegionWrapper>
        }
      >
        {total === 0 ? (
          interactive ? (
            <p className="border-2 border-dashed border-muted p-5 leading-relaxed text-muted">
              No blocks yet. Add one and it appears here straight away.
            </p>
          ) : null
        ) : (
          <ol className={MEMBER_PAGE_ENTRIES_CLASS} data-editor-block-list="true">
            {document.blocks.map((entry, index) => {
              const descriptor = analysis.entries[index];
              const position = index + 1;
              const inHeaderSlot = headerSlotBlock !== null && index === 0;
              const item = {
                className: MEMBER_PAGE_ENTRY_CLASS,
                "data-sortable-block-id": descriptor.key,
                "data-header-slot": inHeaderSlot ? "true" : undefined,
              };

              if (entry.type === "row") {
                const plan = planMemberPageV2Entry(entry, assetMetadata);
                if (plan.kind === "omitted") return null;
                const representativeId =
                  plan.kind === "survivor"
                    ? plan.block.id
                    : entry.blocks[0].id;
                return (
                  <li key={descriptor.key} {...item}>
                    <RowContainer
                      entryKey={descriptor.key}
                      representativeId={representativeId}
                      position={position}
                      total={total}
                      interactive={interactive}
                      canMoveUp={canMoveBlock(document, representativeId, "up")}
                      canMoveDown={canMoveBlock(
                        document,
                        representativeId,
                        "down",
                      )}
                      callbacks={callbacks}
                    >
                      {plan.kind === "survivor" ? (
                        rowChild(plan.block, "full", position)
                      ) : plan.kind === "row" ? (
                        <MemberPageV2EntryFrame
                          ratio={plan.ratio}
                          left={rowChild(
                            plan.left.block,
                            plan.left.placement,
                            position,
                          )}
                          right={rowChild(
                            plan.right.block,
                            plan.right.placement,
                            position,
                          )}
                        />
                      ) : null}
                    </RowContainer>
                  </li>
                );
              }

              return (
                <li key={descriptor.key} {...item}>
                  <BlockContainer
                    block={entry}
                    entryKey={descriptor.key}
                    position={position}
                    total={total}
                    selected={
                      selection?.kind === "block" &&
                      selection.blockId === entry.id
                    }
                    invalid={invalidBlockIds.has(entry.id)}
                    interactive={interactive}
                    canMoveUp={canMoveBlock(document, entry.id, "up")}
                    canMoveDown={canMoveBlock(document, entry.id, "down")}
                    callbacks={callbacks}
                  >
                    <CanvasBlock
                      block={entry}
                      assetMetadata={assetMetadata}
                      featuredProjectLayout={
                        inHeaderSlot ? "showcase" : "standard"
                      }
                    />
                  </BlockContainer>
                </li>
              );
            })}
          </ol>
        )}
      </MemberPageV2Sheet>
    </div>
  );
}

function CanvasRowChild({
  block,
  assetMetadata,
  placement,
  position,
  total,
  selected,
  invalid,
  interactive,
  callbacks,
}: {
  block: MemberBlock;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  placement: MemberPageV2Placement;
  position: number;
  total: number;
  selected: boolean;
  invalid: boolean;
  interactive: boolean;
  callbacks: CanvasCallbacks;
}) {
  return (
    <CanvasBlockChrome
      block={block}
      position={position}
      total={total}
      selected={selected}
      invalid={invalid}
      interactive={interactive}
      callbacks={callbacks}
      mode="row-child"
    >
      <CanvasBlock
        block={block}
        assetMetadata={assetMetadata}
        featuredProjectLayout="standard"
        placement={placement}
      />
    </CanvasBlockChrome>
  );
}
/**
 * Shared chrome geometry for the two kinds of selectable canvas region.
 *
 * Editor affordances float above a region rather than stacking in front of
 * it, so the canvas reads as the member's page instead of as a list of
 * buttons. Which states reveal the strip — hover, focus, selection, and
 * invalidity — is stated once in `editor-canvas.module.css`.
 */
const REGION_TOOLBAR_INNER =
  "flex min-w-0 max-w-full items-center border border-ink bg-surface shadow-[2px_2px_0_0_var(--print-shadow)]";

const REGION_CONTROL =
  "inline-flex h-11 min-w-0 items-center justify-center gap-2 text-sm font-bold text-ink transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-interactive-blue not-disabled:hover:bg-ink not-disabled:hover:text-paper disabled:cursor-not-allowed disabled:opacity-35";

/** Names the region in a word; the accessible name says what pressing it does. */
const REGION_LABEL_CONTROL = `${REGION_CONTROL} shrink px-3 aria-pressed:bg-ink aria-pressed:text-paper`;

/** One icon in a region's strip; needs an accessible name. */
export const REGION_ICON_CONTROL = `${REGION_CONTROL} w-11 shrink-0`;

/**
 * Clicking the region's own artwork or prose selects it.
 *
 * The guard keeps the member's real links, fields, and buttons working: a
 * click that lands on anything interactive is left alone, and only clicks on
 * inert page content are treated as a selection.
 */
function selectOnInertClick(
  event: React.MouseEvent<HTMLElement>,
  select: () => void,
): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (
    target.closest(
      'a,button,input,select,textarea,label,summary,[contenteditable="true"]',
    )
  ) {
    return;
  }
  select();
}

function RegionWrapper({
  label,
  selected,
  invalid,
  interactive,
  onSelect,
  children,
}: {
  label: string;
  selected: boolean;
  invalid: boolean;
  interactive: boolean;
  onSelect: (invoker: HTMLButtonElement) => void;
  children: React.ReactNode;
}) {
  if (!interactive) return <div>{children}</div>;

  return (
    <section
      aria-label={label}
      data-selected={selected ? "true" : undefined}
      data-invalid={invalid ? "true" : undefined}
      data-canvas-region="frame"
      className={canvasStyles.region}
      onClick={(event) =>
        selectOnInertClick(event, () => {
          const control = window.document.getElementById(
            FRAME_SELECT_CONTROL_ID,
          );
          if (control instanceof HTMLButtonElement) onSelect(control);
        })
      }
    >
      <div className={canvasStyles.overlay}>
        <div className={canvasStyles.toolbar}>
          <div className={REGION_TOOLBAR_INNER}>
            <button
              id={FRAME_SELECT_CONTROL_ID}
              type="button"
              aria-pressed={selected}
              aria-label={
                selected ? "Editing profile header" : "Edit profile header"
              }
              className={REGION_LABEL_CONTROL}
              onClick={(event) => onSelect(event.currentTarget)}
            >
              <PersonIcon className="size-4 shrink-0" />
              <span className="truncate">Profile header</span>
            </button>
            {invalid ? <ErrorBadge /> : null}
          </div>
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function StaticCanvasBlockContainer(props: CanvasBlockContainerProps) {
  if (!props.interactive) return <div>{props.children}</div>;
  return <CanvasBlockChrome {...props} />;
}

export function StaticCanvasRowContainer(props: CanvasRowContainerProps) {
  if (!props.interactive) return <div>{props.children}</div>;
  return <CanvasRowChrome {...props} />;
}

/** A row's own strip stands on a line above the strips of its two blocks. */
export function CanvasRowChrome({
  entryKey,
  representativeId,
  position,
  total,
  canMoveUp,
  canMoveDown,
  callbacks,
  children,
  dragHandle,
  containerRef,
  containerStyle,
  dragging = false,
}: CanvasRowContainerProps & {
  dragHandle?: ReactNode;
  containerRef?: (node: HTMLElement | null) => void;
  containerStyle?: React.CSSProperties;
  dragging?: boolean;
}) {
  return (
    <section
      ref={containerRef}
      style={containerStyle}
      aria-label={`${MEMBER_ROW_ENTRY_LABEL}, position ${position} of ${total}`}
      data-block-row-key={entryKey}
      data-dragging={dragging ? "true" : undefined}
      data-canvas-region="row"
      className={canvasStyles.region}
    >
      <div className={canvasStyles.overlay}>
        <div className={canvasStyles.toolbar}>
          <div className={REGION_TOOLBAR_INNER}>
            <span
              aria-hidden="true"
              className="flex items-center gap-2 pr-1 pl-3 text-sm font-bold text-ink"
            >
              <LayoutIcon className="size-4 shrink-0" />
              Row
            </span>
            {dragHandle}
            {total > 1 ? (
              <>
                <button
                  type="button"
                  className={REGION_ICON_CONTROL}
                  disabled={!canMoveUp}
                  aria-label={`Move ${MEMBER_ROW_ENTRY_LABEL} up`}
                  onClick={() => callbacks.onMove(representativeId, "up")}
                >
                  <ArrowUpIcon />
                  <span className="sr-only">Move up</span>
                </button>
                <button
                  type="button"
                  className={REGION_ICON_CONTROL}
                  disabled={!canMoveDown}
                  aria-label={`Move ${MEMBER_ROW_ENTRY_LABEL} down`}
                  onClick={() => callbacks.onMove(representativeId, "down")}
                >
                  <ArrowDownIcon />
                  <span className="sr-only">Move down</span>
                </button>
              </>
            ) : null}
            <button
              type="button"
              className={REGION_ICON_CONTROL}
              aria-label={`Duplicate ${MEMBER_ROW_ENTRY_LABEL}`}
              onClick={() => callbacks.onDuplicate(representativeId)}
            >
              <DuplicateIcon />
              <span className="sr-only">Duplicate</span>
            </button>
          </div>
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function CanvasBlockChrome({
  block,
  position,
  total,
  selected,
  invalid,
  canMoveUp = false,
  canMoveDown = false,
  callbacks,
  children,
  mode = "standalone",
  dragHandle,
  containerRef,
  containerStyle,
  dragging = false,
}: Omit<
  CanvasBlockContainerProps,
  "canMoveUp" | "canMoveDown" | "entryKey"
> & {
  mode?: "standalone" | "row-child";
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  dragHandle?: React.ReactNode;
  containerRef?: (node: HTMLElement | null) => void;
  containerStyle?: React.CSSProperties;
  dragging?: boolean;
}) {
  const label = blockTypeLabel(block.type);

  return (
    <section
      ref={containerRef}
      style={containerStyle}
      aria-label={`${label}, position ${position} of ${total}`}
      data-block-id={block.id}
      data-selected={selected ? "true" : undefined}
      data-invalid={invalid ? "true" : undefined}
      data-dragging={dragging ? "true" : undefined}
      data-canvas-region="block"
      className={canvasStyles.region}
      onClick={(event) =>
        selectOnInertClick(event, () => {
          const control = window.document.getElementById(
            blockSelectControlId(block.id),
          );
          if (control instanceof HTMLButtonElement) {
            callbacks.onSelectBlock(block.id, control);
          }
        })
      }
    >
      <div className={canvasStyles.overlay}>
        <div className={canvasStyles.toolbar}>
          <div className={REGION_TOOLBAR_INNER}>
            <button
              id={blockSelectControlId(block.id)}
              type="button"
              aria-pressed={selected}
              aria-label={
                selected
                  ? `Editing ${label}, position ${position} of ${total}`
                  : `Edit ${label}, position ${position} of ${total}`
              }
              className={REGION_LABEL_CONTROL}
              onClick={(event) =>
                callbacks.onSelectBlock(block.id, event.currentTarget)
              }
            >
              <BlockTypeIcon type={block.type} className="size-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
            {/*
              * Ordering controls appear only on a page that has an order. On a
              * single-block page they were three permanently dead buttons, and
              * they are what pushed the strip onto a second row.
              */}
            {mode === "standalone" && total > 1 ? (
              <>
                {dragHandle}
                <button
                  id={`member-page-block-${block.id}-move-up`}
                  type="button"
                  className={REGION_ICON_CONTROL}
                  disabled={!canMoveUp}
                  aria-label={`Move ${label} up`}
                  onClick={() => callbacks.onMove(block.id, "up")}
                >
                  <ArrowUpIcon />
                  <span className="sr-only">Move up</span>
                </button>
                <button
                  id={`member-page-block-${block.id}-move-down`}
                  type="button"
                  className={REGION_ICON_CONTROL}
                  disabled={!canMoveDown}
                  aria-label={`Move ${label} down`}
                  onClick={() => callbacks.onMove(block.id, "down")}
                >
                  <ArrowDownIcon />
                  <span className="sr-only">Move down</span>
                </button>
              </>
            ) : null}
            {mode === "standalone" ? (
              <button
                type="button"
                className={REGION_ICON_CONTROL}
                aria-label={`Duplicate ${label}`}
                onClick={() => callbacks.onDuplicate(block.id)}
              >
                <DuplicateIcon />
                <span className="sr-only">Duplicate</span>
              </button>
            ) : null}
            {mode === "row-child" ? (
              <button
                type="button"
                className={REGION_ICON_CONTROL}
                aria-label={`Take ${label} out of row`}
                onClick={() => callbacks.onTakeOutOfRow(block.id)}
              >
                <ExtractIcon />
                <span className="sr-only">Take out</span>
              </button>
            ) : null}
            <button
              type="button"
              className={REGION_ICON_CONTROL}
              aria-label={`Delete ${label}`}
              onClick={() => callbacks.onDelete(block.id)}
            >
              <TrashIcon />
              <span className="sr-only">Delete</span>
            </button>
            {invalid ? <ErrorBadge /> : null}
          </div>
        </div>
      </div>

      <div className="min-w-0">{children}</div>
    </section>
  );
}

function ErrorBadge() {
  return (
    <span className="inline-flex h-11 shrink-0 items-center gap-1.5 border-l border-ink px-3 text-sm font-bold text-ink">
      <WarningIcon className="size-4.5 text-decorative-red" />
      <span className="max-sm:sr-only">Needs attention</span>
    </span>
  );
}
