"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  getHeaderSlotBlock,
  MEMBER_CARD_SELECTOR,
  type AssetMetadata,
} from "@/components/member-page-v2";
import themeStyles from "@/components/member-page-v2/MemberPageV2View.module.css";
import { memberThemeStyle } from "@/components/member-page-v2/member-theme-presentation";
import type { MemberPageDocumentV2 } from "@/lib/members/v2/document";
import { extractMemberPageAssetIds } from "@/lib/members/v2/asset-references";
import { resolveMemberLook } from "@/lib/members/v2/look";
import { analyzeMemberPageEntries } from "@/lib/members/v2/member-page-entries";
import { MAX_BLOCKS } from "@/lib/members/v2/limits";
import {
  resolveEnabledThemeAccent,
  type ResolvedMemberThemeAccent,
} from "@/lib/members/v2/themes";

import { AddBlockPanel } from "./add-block-panel";
import { AssetLibrary } from "./asset-library";
import type { EditorAsset } from "./asset-api";
import {
  assetMetadataMap,
  editorAssetsFromMetadata,
  isReadyAssetId,
} from "./asset-model";
import { BlockInspector } from "./block-inspector";
import { BlockOutline } from "./block-outline";
import { DesignPanel, designTabControlId, type DesignArea } from "./design-panel";
import {
  blockTypeLabel,
  canAddBlock,
  canAddFeaturedProject,
} from "./document-ops";
import { memberPageDndContextId } from "./dnd-config";
import {
  blockDragHandleId,
  blockSelectControlId,
  FRAME_SELECT_CONTROL_ID,
} from "./editor-canvas";
import { EditorCanvasLazyDnd } from "./editor-canvas-lazy";
import { EDITOR_CONTROL, EDITOR_ICON_CONTROL } from "./editor-controls";
import {
  BlockTypeIcon,
  CloseIcon,
  DesktopIcon,
  LayoutIcon,
  PersonIcon,
  PhoneIcon,
  PlusIcon,
  TabletIcon,
  UndoIcon,
} from "./editor-icons";
import { EditorRail, type EditorRailTab } from "./editor-rail";
import shellStyles from "./editor-shell.module.css";
import {
  EditorNoticeStrip,
  EditorTopBar,
  MODE_EDIT_CONTROL_ID,
  PUBLISH_CONTROL_ID,
  type EditorMode,
} from "./editor-topbar";
import {
  focusFirstInvalidControl,
  summarizeEditorValidation,
  type EditorValidationSummary,
} from "./editor-validation";
import { FrameInspector } from "./frame-inspector";
import { createRandomIdGenerator, type MemberEditorIdGenerator } from "./ids";
import { ImageUploadProvider } from "./image-fields";
import type { LookPatch } from "./look-ops";
import {
  focusInspectorReturnTarget,
  MobileInspectorSheet,
} from "./mobile-inspector-sheet";
import type { RichTextTransientDraft } from "./rich-text-editor-lazy";
import { useDesktopEditorLayout } from "./use-editor-layout";
import {
  applyBeforeUnloadWarning,
  useMemberPageEditor,
  type MemberEditorActions,
} from "./use-member-page-editor";

export interface MemberPageEditorProps {
  slug: string;
  initialDocument: MemberPageDocumentV2;
  initialDraftRev: number;
  initialIsPublished: boolean;
  initialModerationHold: boolean;
  initialHasPublishedSnapshot: boolean;
  theme: ResolvedMemberThemeAccent;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  initialAssets?: readonly EditorAsset[];
  actions: MemberEditorActions;
  idGenerator?: MemberEditorIdGenerator;
  debounceMs?: number;
  /** Seam for the reset confirmation, so tests can answer it directly. */
  confirmReset?: (message: string) => boolean;
}

type PendingFocus =
  | { token: number; kind: "id"; id: string }
  | {
      token: number;
      kind: "invalid";
      fallbackId: string;
      preferredId: string | null;
    };

/** What the one responsive inspector is currently showing. */
type InspectorSubject = "selection" | "add-block";

/** How wide the page is shown: the three sizes people visit it with. */
type PageWidth = "phone" | "tablet" | "desktop";

const PAGE_WIDTHS: ReadonlyArray<{
  id: PageWidth;
  label: string;
  Icon: typeof PhoneIcon;
  className: string;
}> = [
  { id: "phone", label: "Phone", Icon: PhoneIcon, className: "max-w-[24.625rem]" },
  { id: "tablet", label: "Tablet", Icon: TabletIcon, className: "max-w-[52rem]" },
  {
    id: "desktop",
    label: "Desktop",
    Icon: DesktopIcon,
    className: "max-w-[87.25rem]",
  },
];

/** How far back "Undo" goes in the Design panel. */
const LOOK_HISTORY_LENGTH = 50;

const ADD_BLOCK_PANEL_ID = "member-page-add-block";
const RAIL_SHEET_TITLE_ID = "member-page-rail-sheet-title";
const RAIL_SHEET_DESCRIPTION_ID = "member-page-rail-sheet-description";

/**
 * Owner editor, laid out as a workbench rather than as a page section.
 *
 * It fills the window and never scrolls as a whole: a bar at the top, and
 * under it the member's page on a canvas that does scroll. What stands around
 * the canvas depends on the mode and the room there is. While editing, the
 * page's structure is on the left and the form for the selected thing on the
 * right; from `xl` down both become sheets that come up from the bottom edge.
 * While designing, one panel sits beside the canvas, or under it on a screen
 * that is taller than it is wide, so a change can be watched as it is made.
 */
export function MemberPageEditor(props: MemberPageEditorProps) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const focusToken = useRef(0);
  const inspectorReturnElement = useRef<HTMLElement | null>(null);
  const inspectorReturnId = useRef<string>(FRAME_SELECT_CONTROL_ID);
  const previousDocument = useRef(props.initialDocument);
  const [idGenerator] = useState(
    () => props.idGenerator ?? createRandomIdGenerator(),
  );
  const [mode, setMode] = useState<EditorMode>("edit");
  const [pageWidth, setPageWidth] = useState<PageWidth>("desktop");
  /** What the page looked like before each change made in Design. */
  const [lookHistory, setLookHistory] = useState<LookPatch[]>([]);
  const [frameSelected, setFrameSelected] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorSubject, setInspectorSubject] =
    useState<InspectorSubject>("selection");
  const [railTab, setRailTab] = useState<EditorRailTab>("outline");
  const [railSheetOpen, setRailSheetOpen] = useState(false);
  const [pendingFocus, setPendingFocus] = useState<PendingFocus | null>(null);
  const [publishErrors, setPublishErrors] = useState<string[]>([]);
  const [richTextTransients, setRichTextTransients] = useState<
    Record<string, RichTextTransientDraft>
  >({});
  const [resetSequence, setResetSequence] = useState(0);
  const [assets, setAssets] = useState<EditorAsset[]>(() =>
    props.initialAssets
      ? [...props.initialAssets]
      : editorAssetsFromMetadata(props.assetMetadata),
  );
  const uploads = useMemo(
    () => ({ slug: props.slug, onAssetsChange: setAssets }),
    [props.slug],
  );
  const desktopLayout = useDesktopEditorLayout();

  const editor = useMemberPageEditor({
    slug: props.slug,
    initialDocument: props.initialDocument,
    initialDraftRev: props.initialDraftRev,
    initialIsPublished: props.initialIsPublished,
    initialModerationHold: props.initialModerationHold,
    initialHasPublishedSnapshot: props.initialHasPublishedSnapshot,
    actions: props.actions,
    idGenerator,
    debounceMs: props.debounceMs,
    confirmReset: props.confirmReset,
  });
  const liveTheme = useMemo(() => {
    if (
      props.theme.themeId === editor.document.frame.theme.id &&
      props.theme.accentId === editor.document.frame.theme.accentId
    ) {
      return props.theme;
    }
    const resolved = resolveEnabledThemeAccent(
      editor.document.frame.theme.id,
      editor.document.frame.theme.accentId,
    );
    if (!resolved) {
      throw new Error("Editor document contains an unavailable theme/accent pair.");
    }
    return resolved;
  }, [
    editor.document.frame.theme.accentId,
    editor.document.frame.theme.id,
    props.theme,
  ]);

  const entryAnalysis = useMemo(
    () => analyzeMemberPageEntries(editor.document.blocks),
    [editor.document.blocks],
  );
  const selectedBlock =
    editor.selectedBlockId === null
      ? null
      : entryAnalysis.leafDescriptorFor(editor.selectedBlockId)?.block ?? null;
  const selectedRowPlacement = selectedBlock
    ? entryAnalysis.rowPlacementFor(selectedBlock.id)
    : null;
  const selectedEntryIndex = selectedBlock
    ? entryAnalysis.leafDescriptorFor(selectedBlock.id)?.entryIndex ?? null
    : null;
  const pairingAvailability =
    selectedBlock && !selectedRowPlacement && selectedEntryIndex !== null
      ? {
          previous:
            selectedEntryIndex > 0 &&
            editor.document.blocks[selectedEntryIndex - 1].type !== "row",
          next:
            selectedEntryIndex < editor.document.blocks.length - 1 &&
            editor.document.blocks[selectedEntryIndex + 1].type !== "row",
        }
      : null;
  const selection = useMemo(
    () =>
      selectedBlock
        ? ({ kind: "block", blockId: selectedBlock.id } as const)
        : frameSelected
          ? ({ kind: "frame" } as const)
          : null,
    [frameSelected, selectedBlock],
  );
  const editing = mode === "edit";
  const livePattern = resolveMemberLook(
    editor.document.frame.look,
    liveTheme.pattern,
  ).pattern;
  const liveAssetMetadata = useMemo(() => assetMetadataMap(assets), [assets]);
  const referencedAssetIds = useMemo(
    () => new Set(extractMemberPageAssetIds(editor.document)),
    [editor.document],
  );
  const validation = useMemo(
    () => summarizeEditorValidation(editor.document),
    [editor.document],
  );
  const transientRichTextValidation = useMemo(
    () => summarizeTransientRichTextValidation(editor.document, richTextTransients),
    [editor.document, richTextTransients],
  );
  const invalidBlockIds = useMemo(
    () =>
      new Set([
        ...validation.invalidBlockIds,
        ...transientRichTextValidation.invalidBlockIds,
      ]),
    [transientRichTextValidation.invalidBlockIds, validation.invalidBlockIds],
  );

  useEffect(() => {
    if (previousDocument.current === editor.document) return;
    previousDocument.current = editor.document;
    setPublishErrors([]);
  }, [editor.document]);

  useEffect(() => {
    if (transientRichTextValidation.messages.length === 0) return;
    const handler = (event: BeforeUnloadEvent) => applyBeforeUnloadWarning(event);
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [transientRichTextValidation.messages.length]);

  useEffect(() => {
    if (!pendingFocus || !rootRef.current) return;
    const request = pendingFocus;
    const frame = window.requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const fallbackId = request.kind === "id" ? request.id : request.fallbackId;
      const fallback = document.getElementById(fallbackId);
      if (request.kind === "invalid") {
        const preferred = request.preferredId
          ? document.getElementById(request.preferredId)
          : null;
        focusFirstInvalidControl(
          root,
          fallback && root.contains(fallback) ? fallback : null,
          preferred && root.contains(preferred) ? preferred : null,
        );
      } else if (fallback && root.contains(fallback)) {
        fallback.focus();
      }
      setPendingFocus((current) =>
        current?.token === request.token ? null : current,
      );
    });
    return () => window.cancelAnimationFrame(frame);
  }, [desktopLayout, inspectorOpen, mode, pendingFocus, selection]);

  function scheduleFocusById(id: string): void {
    focusToken.current += 1;
    setPendingFocus({ token: focusToken.current, kind: "id", id });
  }

  function scheduleInvalidFocus(
    fallbackId: string,
    preferredId: string | null = null,
  ): void {
    focusToken.current += 1;
    setPendingFocus({
      token: focusToken.current,
      kind: "invalid",
      fallbackId,
      preferredId,
    });
  }

  /**
   * Brings a canvas region into view after a rail selection.
   *
   * The rail is the only place that can select something several screens away,
   * so it is the only place that needs to move the canvas. Jumping instantly
   * rather than smoothly keeps the behaviour identical under reduced motion.
   */
  function revealRegion(selector: string): void {
    window.requestAnimationFrame(() => {
      canvasRef.current
        ?.querySelector(selector)
        ?.scrollIntoView({ block: "center", inline: "nearest" });
    });
  }

  /** Turns the canvas to the part of the page a design choice shows on. */
  function showDesignArea(area: DesignArea): void {
    window.requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const target =
        area === "cards"
          ? canvas.querySelector(MEMBER_CARD_SELECTOR)
          : area === "portrait"
            ? canvas.querySelector("[data-portrait-style]")
            : null;
      if (target) {
        target.scrollIntoView({ block: "center", inline: "nearest" });
      } else if (area !== "cards") {
        canvas.scrollTop = area === "end" ? canvas.scrollHeight : 0;
      }
    });
  }

  function applyLook(patch: LookPatch, message?: string): void {
    const { theme, look, cover } = editor.document.frame;
    if (!editor.updateFrameFields(patch)) return;
    setLookHistory((history) =>
      [...history, { theme, look, cover }].slice(-LOOK_HISTORY_LENGTH),
    );
    if (message) editor.announce(message);
  }

  function undoLook(): void {
    const previous = lookHistory.at(-1);
    if (!previous) return;
    setLookHistory((history) => history.slice(0, -1));
    // The picture may have been deleted from the library in the meantime.
    const cover =
      previous.cover && isReadyAssetId(assets, previous.cover.assetId)
        ? previous.cover
        : undefined;
    editor.updateFrameFields({ ...previous, cover });
    editor.announce("Took back the last design change.");
  }

  function changeMode(next: EditorMode): void {
    if (next !== "edit") {
      setInspectorOpen(false);
      setRailSheetOpen(false);
      setPendingFocus(null);
    }
    setMode(next);
  }

  function openDesign(): void {
    changeMode("design");
    scheduleFocusById(designTabControlId("paper"));
  }

  function editPortrait(): void {
    setMode("edit");
    setInspectorSubject("selection");
    editor.selectBlock(null);
    setFrameSelected(true);
    openInspectorSheet(
      document.getElementById(MODE_EDIT_CONTROL_ID) ?? rootRef.current!,
      FRAME_SELECT_CONTROL_ID,
    );
    scheduleFocusById("new-frame-portrait-add");
  }

  function openInspectorSheet(invoker: HTMLElement, fallbackId: string): void {
    if (desktopLayout) return;
    inspectorReturnElement.current = invoker;
    inspectorReturnId.current = fallbackId;
    setInspectorOpen(true);
  }

  function closeInspectorSheet(): void {
    const directTarget = inspectorReturnElement.current;
    const fallbackId = inspectorReturnId.current;
    setInspectorOpen(false);
    window.requestAnimationFrame(() => {
      const fallback = document.getElementById(fallbackId);
      focusInspectorReturnTarget(directTarget, fallback);
    });
  }

  function selectFrame(invoker: HTMLElement, reveal = false): void {
    setInspectorSubject("selection");
    editor.selectBlock(null);
    setFrameSelected(true);
    openInspectorSheet(invoker, FRAME_SELECT_CONTROL_ID);
    if (reveal) revealRegion('[data-canvas-region="frame"]');
  }

  function selectBlock(
    blockId: string,
    invoker: HTMLElement,
    reveal = false,
  ): void {
    setInspectorSubject("selection");
    setFrameSelected(false);
    editor.selectBlock(blockId);
    openInspectorSheet(invoker, blockSelectControlId(blockId));
    if (reveal) revealRegion(`[data-block-id="${blockId}"]`);
  }

  function startAddingBlock(invoker: HTMLElement): void {
    setInspectorSubject("add-block");
    setRailSheetOpen(false);
    openInspectorSheet(invoker, ADD_BLOCK_PANEL_ID);
    scheduleFocusById(ADD_BLOCK_PANEL_ID);
  }

  function focusValidationTarget(
    summary: EditorValidationSummary,
    invoker: HTMLElement,
  ): void {
    // The field that needs attention is only there while editing.
    setMode("edit");
    setInspectorSubject("selection");
    if (summary.firstTarget?.kind === "block") {
      setFrameSelected(false);
      editor.selectBlock(summary.firstTarget.blockId);
      const fallbackId = blockSelectControlId(summary.firstTarget.blockId);
      openInspectorSheet(invoker, fallbackId);
      revealRegion(`[data-block-id="${summary.firstTarget.blockId}"]`);
      scheduleInvalidFocus(fallbackId, summary.firstControlId);
      return;
    }
    setFrameSelected(true);
    editor.selectBlock(null);
    openInspectorSheet(invoker, FRAME_SELECT_CONTROL_ID);
    revealRegion('[data-canvas-region="frame"]');
    scheduleInvalidFocus(FRAME_SELECT_CONTROL_ID, summary.firstControlId);
  }

  async function handlePublish(invoker: HTMLButtonElement): Promise<void> {
    if (validation.messages.length > 0) {
      setPublishErrors(validation.messages);
      focusValidationTarget(validation, invoker);
      return;
    }

    if (transientRichTextValidation.messages.length > 0) {
      setPublishErrors(transientRichTextValidation.messages);
      focusValidationTarget(transientRichTextValidation, invoker);
      return;
    }

    const mountedInvalid = rootRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    if (mountedInvalid) {
      setPublishErrors(["Review the highlighted field before publishing."]);
      mountedInvalid.focus();
      return;
    }

    const result = await editor.publish();
    if (result.status !== "invalid") return;
    const messages = Object.values(result.fieldErrors).filter(
      (message): message is string => Boolean(message),
    );
    setPublishErrors(
      messages.length > 0
        ? [...new Set(messages)]
        : ["Review the highlighted field before publishing."],
    );
    focusValidationTarget(validation, invoker);
  }

  async function handleReset(): Promise<void> {
    const result = await editor.reset();
    if (result.status !== "reset") return;
    setRichTextTransients({});
    setPublishErrors([]);
    setLookHistory([]);
    setResetSequence((current) => current + 1);
  }

  const addingBlock = inspectorSubject === "add-block";
  const inspectorTitle = addingBlock
    ? "Add a block"
    : selectedBlock
      ? blockTypeLabel(selectedBlock.type)
      : frameSelected
        ? "Profile header"
        : "Nothing selected";
  const inspectorIcon = addingBlock ? (
    <PlusIcon className="size-5 shrink-0" />
  ) : selectedBlock ? (
    <BlockTypeIcon type={selectedBlock.type} className="size-5 shrink-0" />
  ) : frameSelected ? (
    <PersonIcon className="size-5 shrink-0" />
  ) : (
    <LayoutIcon className="size-5 shrink-0" />
  );
  // Another subject is another form: nothing half-filled or scrolled carries
  // over from the one before.
  const inspectorKey = `${resetSequence}-${
    addingBlock ? "add" : selectedBlock?.id ?? "frame"
  }`;
  const inspectorFields = addingBlock ? (
    <AddBlockPanel
      canAddBlock={canAddBlock(editor.document)}
      canAddFeaturedProject={canAddFeaturedProject(editor.document)}
      blockCount={entryAnalysis.leafCount}
      maxBlocks={MAX_BLOCKS}
      nextId={idGenerator}
      assets={assets}
      onAdd={(block) => {
        const result = editor.addBlock(block);
        if (result.status !== "ok") return;
        setInspectorSubject("selection");
        setFrameSelected(false);
        editor.selectBlock(block.id);
        revealRegion(`[data-block-id="${block.id}"]`);
        if (desktopLayout) {
          scheduleFocusById(blockSelectControlId(block.id));
        } else {
          // The sheet stays up with the new block's form. Closing it leads to
          // the block, not to the button that started all this.
          inspectorReturnElement.current = null;
          inspectorReturnId.current = blockSelectControlId(block.id);
        }
      }}
    />
  ) : selectedBlock ? (
    <BlockInspector
      block={selectedBlock}
      nextId={idGenerator}
      assets={assets}
      besideProfile={
        getHeaderSlotBlock(editor.document)?.id === selectedBlock.id
      }
      richTextTransient={richTextTransients[selectedBlock.id]}
      onRichTextTransientChange={(draft) => {
        if (!draft) setPublishErrors([]);
        setRichTextTransients((current) => {
          if (draft) return { ...current, [selectedBlock.id]: draft };
          if (!(selectedBlock.id in current)) return current;
          const next = { ...current };
          delete next[selectedBlock.id];
          return next;
        });
      }}
      onChange={(block) => editor.updateBlock(block)}
      rowRatio={selectedRowPlacement?.ratio ?? null}
      pairingAvailability={pairingAvailability}
      onPair={(side) => {
        editor.pairBlocks(selectedBlock.id, side);
      }}
      onSetRatio={(ratio) => editor.setRowRatio(selectedBlock.id, ratio)}
      onSwapSides={() => editor.swapRowSides(selectedBlock.id)}
      onSplitRow={() => editor.splitRow(selectedBlock.id)}
    />
  ) : frameSelected ? (
    <FrameInspector
      frame={editor.document.frame}
      assets={assets}
      onChange={(patch) => editor.updateFrameFields(patch)}
      onOpenDesign={openDesign}
    />
  ) : (
    <EditorInspectorEmptyState
      onSelectFrame={() => {
        editor.selectBlock(null);
        setFrameSelected(true);
      }}
    />
  );

  const rail = (
    <EditorRail
      activeTab={railTab}
      onTabChange={setRailTab}
      imageCount={assets.length}
      outline={
        <BlockOutline
          document={editor.document}
          selection={selection}
          invalidBlockIds={invalidBlockIds}
          frameInvalid={validation.frameInvalid}
          canAddBlock={canAddBlock(editor.document)}
          onSelectFrame={(invoker) => {
            selectFrame(invoker, true);
            setRailSheetOpen(false);
          }}
          onSelectBlock={(blockId, invoker) => {
            selectBlock(blockId, invoker, true);
            setRailSheetOpen(false);
          }}
          onAddBlock={startAddingBlock}
        />
      }
      images={
        <AssetLibrary
          slug={props.slug}
          assets={assets}
          referencedAssetIds={referencedAssetIds}
          onAssetsChange={setAssets}
        />
      }
    />
  );

  function openRailSheet(tab: EditorRailTab): void {
    setRailTab(tab);
    setRailSheetOpen(true);
  }

  return (
    <ImageUploadProvider value={uploads}>
      <section
        ref={rootRef}
        id="edit-page"
        aria-labelledby="edit-page-heading"
        data-editor-workspace="app-shell"
        className="flex h-[calc(100dvh-var(--nav-height))] min-w-0 flex-col overflow-hidden"
      >
        <h2 id="edit-page-heading" className="sr-only">
          Edit your page
        </h2>

        <div className="relative z-30 shrink-0">
          <EditorTopBar
            slug={props.slug}
            editor={editor}
            mode={mode}
            publishErrors={publishErrors}
            onModeChange={changeMode}
            onPublish={(invoker) => void handlePublish(invoker)}
            onReset={() => void handleReset()}
          />
          <EditorNoticeStrip
            editor={editor}
            publishErrors={publishErrors}
            onFocusFirstError={() =>
              focusValidationTarget(
                validation.messages.length > 0
                  ? validation
                  : transientRichTextValidation,
                document.getElementById(PUBLISH_CONTROL_ID) ?? rootRef.current!,
              )
            }
          />
        </div>

        <div className={shellStyles.workbench} data-mode={mode}>
          {/*
            * Gated on the media query, not just on a `hidden xl:flex` class: the
            * rail carries fixed control ids, and rendering it here as well as in
            * the sheet would put every one of them in the document twice.
            */}
          {editing && desktopLayout ? (
            <aside
              aria-label="Page tools"
              data-editor-rail-region="true"
              className="hidden min-h-0 w-68 shrink-0 border-r-2 border-ink bg-surface xl:flex xl:flex-col 2xl:w-80"
            >
              {rail}
            </aside>
          ) : null}

          {mode === "design" ? (
            <aside
              aria-label="Design"
              data-editor-design="true"
              className={shellStyles.design}
            >
              <DesignPanel
                key={resetSequence}
                frame={editor.document.frame}
                assets={assets}
                canUndo={lookHistory.length > 0}
                onChange={applyLook}
                onUndo={undoLook}
                onShow={showDesignArea}
                onEditProfile={editPortrait}
              />
            </aside>
          ) : null}

          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <div
              ref={canvasRef}
              data-editor-canvas="true"
              className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-x-clip overflow-y-auto overscroll-contain bg-ink/10 sm:p-5 ${
                editing ? "" : "min-[56rem]:pr-21"
              }`}
            >
              <div
                className={`mx-auto flex w-full min-w-0 shrink-0 grow flex-col border-ink sm:border-2 sm:shadow-[6px_6px_0_0_var(--color-ink)] ${
                  PAGE_WIDTHS.find(
                    ({ id }) => id === (editing ? "desktop" : pageWidth),
                  )!.className
                }`}
              >
                {/*
                  * The sheet is the member's page, so the sheet is what wears
                  * their theme all the way to its edge. Panel scope keeps it to
                  * the sheet, so the workbench holding it stays house-coloured.
                  */}
                <div
                  data-editor-sheet="true"
                  data-member-theme-surface="true"
                  data-theme-scope="panel"
                  data-theme-id={liveTheme.themeId}
                  data-accent-id={liveTheme.accentId}
                  data-pattern={livePattern}
                  style={memberThemeStyle(liveTheme)}
                  className={`${themeStyles.themeSurface} min-w-0 grow px-5 pb-16 ${
                    editing
                      ? "pt-18 sm:px-8 2xl:px-10"
                      : pageWidth === "phone"
                        ? "pt-8"
                        : "pt-8 sm:px-9 sm:pt-12 2xl:px-10"
                  }`}
                >
                  <EditorCanvasLazyDnd
                    document={editor.document}
                    theme={liveTheme}
                    assetMetadata={liveAssetMetadata}
                    selection={selection}
                    interactive={editing}
                    frameInvalid={validation.frameInvalid}
                    invalidBlockIds={invalidBlockIds}
                    dndContextId={memberPageDndContextId(props.slug)}
                    onReorder={(blockId, targetIndex) => {
                      const result = editor.reorderBlock(blockId, targetIndex);
                      if (result.status === "ok") {
                        setFrameSelected(false);
                        // A row drag reports the row's representative child;
                        // focus lands on the handle the row actually owns.
                        const descriptor =
                          entryAnalysis.entryDescriptorFor(blockId);
                        scheduleFocusById(
                          blockDragHandleId(descriptor?.key ?? blockId),
                        );
                      }
                    }}
                    onAnnounce={editor.announce}
                    callbacks={{
                      onSelectFrame: (invoker) => selectFrame(invoker),
                      onSelectBlock: (blockId, invoker) =>
                        selectBlock(blockId, invoker),
                      onDuplicate: (blockId) => {
                        const result = editor.duplicateBlock(blockId);
                        if (result.status === "ok" && result.duplicatedId) {
                          setFrameSelected(false);
                          scheduleFocusById(
                            blockSelectControlId(result.duplicatedId),
                          );
                        }
                      },
                      onDelete: (blockId) => {
                        const result = editor.deleteBlock(blockId);
                        if (result.status !== "ok" || !result.removed) return;
                        setInspectorOpen(false);
                        const nextIndex = Math.min(
                          result.removed.index,
                          result.document.blocks.length - 1,
                        );
                        const nextEntry = result.document.blocks[nextIndex];
                        const nextBlockId = nextEntry
                          ? nextEntry.type === "row"
                            ? nextEntry.blocks[0].id
                            : nextEntry.id
                          : null;
                        if (nextBlockId) {
                          editor.selectBlock(nextBlockId);
                          setFrameSelected(false);
                          scheduleFocusById(blockSelectControlId(nextBlockId));
                        } else {
                          // Nothing left to select. Land on the profile header,
                          // which is the one region a page always has, rather
                          // than dropping focus with the block gone.
                          editor.selectBlock(null);
                          setFrameSelected(true);
                          scheduleFocusById(FRAME_SELECT_CONTROL_ID);
                        }
                      },
                      onMove: (blockId, direction) => {
                        if (editor.moveBlock(blockId, direction)) {
                          setFrameSelected(false);
                          scheduleFocusById(blockSelectControlId(blockId));
                        }
                      },
                      // Refocus the child because splitting replaces its row
                      // chrome.
                      onTakeOutOfRow: (blockId) => {
                        if (editor.splitRow(blockId)) {
                          setFrameSelected(false);
                          scheduleFocusById(blockSelectControlId(blockId));
                        }
                      },
                    }}
                  />
                </div>
              </div>
            </div>

            {!editing ? (
              <PageWidthSwitch value={pageWidth} onChange={setPageWidth} />
            ) : null}

            {editing && editor.undoable ? (
              <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center">
                <div className="pointer-events-auto flex min-w-0 items-center gap-2 border-2 border-ink bg-surface py-1.5 pr-1.5 pl-4 shadow-[4px_4px_0_0_var(--color-ink)]">
                  <p className="mr-2 min-w-0 truncate text-sm font-bold">
                    Deleted {editor.undoable.label}.
                  </p>
                  <button
                    type="button"
                    className={`${EDITOR_CONTROL} shrink-0`}
                    onClick={() => {
                      const restoredId = editor.undoable?.block.id;
                      const result = editor.undoDelete();
                      if (restoredId && result?.status === "ok") {
                        setFrameSelected(false);
                        scheduleFocusById(blockSelectControlId(restoredId));
                      }
                    }}
                  >
                    <UndoIcon />
                    Undo
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss"
                    className={EDITOR_ICON_CONTROL}
                    onClick={() => editor.dismissUndo()}
                  >
                    <CloseIcon />
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {editing && desktopLayout ? (
            <aside
              aria-label="Inspector"
              data-editor-inspector="true"
              className="hidden min-h-0 w-84 shrink-0 flex-col border-l-2 border-ink bg-surface xl:flex 2xl:w-100"
            >
              <div className="flex min-h-12 shrink-0 items-center gap-2.5 border-b border-ink/25 bg-paper px-4 py-1">
                {inspectorIcon}
                <h3 className="min-w-0 flex-1 truncate font-bold">
                  {inspectorTitle}
                </h3>
                {addingBlock ? (
                  <button
                    type="button"
                    className={`${EDITOR_CONTROL} -mr-2 shrink-0 border-transparent bg-transparent`}
                    onClick={() => setInspectorSubject("selection")}
                  >
                    <CloseIcon />
                    Cancel
                  </button>
                ) : null}
              </div>
              <div
                key={inspectorKey}
                className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-4 2xl:p-5"
              >
                {inspectorFields}
              </div>
            </aside>
          ) : null}
        </div>

        {editing ? (
          <div
            data-editor-tool-bar="true"
            className="flex shrink-0 gap-2 border-t-2 border-ink bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] xl:hidden"
          >
            <button
              type="button"
              className={`${EDITOR_CONTROL} flex-1`}
              onClick={() => openRailSheet("outline")}
            >
              Outline
            </button>
            <button
              type="button"
              className={`${EDITOR_CONTROL} flex-1 whitespace-nowrap max-sm:px-1.5`}
              onClick={() => openRailSheet("images")}
            >
              Images ({assets.length})
            </button>
            <button
              type="button"
              className={`${EDITOR_CONTROL} flex-1`}
              disabled={!canAddBlock(editor.document)}
              onClick={(event) => startAddingBlock(event.currentTarget)}
            >
              <PlusIcon />
              Add
            </button>
          </div>
        ) : null}

        {editing && !desktopLayout && railSheetOpen ? (
          <MobileInspectorSheet
            title="Page tools"
            flush
            description="Choose a part of your page, or manage its images."
            titleId={RAIL_SHEET_TITLE_ID}
            descriptionId={RAIL_SHEET_DESCRIPTION_ID}
            onClose={() => setRailSheetOpen(false)}
          >
            {rail}
          </MobileInspectorSheet>
        ) : null}

        {editing && !desktopLayout && inspectorOpen ? (
          <MobileInspectorSheet
            key={inspectorKey}
            title={inspectorTitle}
            titleId="mobile-inspector-title"
            descriptionId="mobile-inspector-description"
            onClose={closeInspectorSheet}
          >
            {inspectorFields}
          </MobileInspectorSheet>
        ) : null}

        <p
          key={editor.announcementSequence}
          aria-live="polite"
          aria-atomic="true"
          aria-relevant="additions text"
          role="status"
          className="sr-only"
        >
          {editor.announcement}
        </p>
      </section>
    </ImageUploadProvider>
  );
}

/**
 * Shows the page as wide as a phone, a tablet or a computer would.
 *
 * Pages answer to the width of their sheet, so narrowing the sheet is all it
 * takes. It stands upright in a margin the canvas keeps free for it, so it
 * covers nothing, and is left out where the window is hardly wider than a phone.
 */
function PageWidthSwitch({
  value,
  onChange,
}: {
  value: PageWidth;
  onChange: (width: PageWidth) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Page width"
      className="absolute top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col border-2 border-ink bg-surface min-[56rem]:flex"
    >
      {PAGE_WIDTHS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          aria-label={label}
          title={label}
          className="grid size-11 place-items-center text-ink transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-interactive-blue aria-pressed:bg-ink aria-pressed:hover:bg-ink aria-pressed:text-paper"
          onClick={() => onChange(id)}
        >
          <Icon className="size-5" />
        </button>
      ))}
    </div>
  );
}

/** Explicit inspector state for the gap after a block selection is cleared. */
export function EditorInspectorEmptyState({
  onSelectFrame,
}: {
  onSelectFrame: () => void;
}) {
  return (
    <div>
      <p className="max-w-prose leading-relaxed text-muted">
        Pick a block on your page to change it, or edit the profile header at the
        top.
      </p>
      <button
        type="button"
        className={`${EDITOR_CONTROL} mt-5`}
        onClick={onSelectFrame}
      >
        Edit profile header
      </button>
    </div>
  );
}

export function summarizeTransientRichTextValidation(
  document: MemberPageDocumentV2,
  transients: Readonly<Record<string, RichTextTransientDraft | undefined>>,
): EditorValidationSummary {
  const messages: string[] = [];
  const invalidBlockIds = new Set<string>();
  let firstBlockId: string | null = null;
  for (const leaf of analyzeMemberPageEntries(document.blocks).leaves) {
    if (leaf.block.type !== "richText") continue;
    const transient = transients[leaf.id];
    if (!transient) continue;
    firstBlockId ??= leaf.id;
    invalidBlockIds.add(leaf.id);
    messages.push(
      `Rich text, block ${leaf.entryIndex + 1}: ${transient.message}`,
    );
  }

  return {
    messages,
    frameInvalid: false,
    invalidBlockIds,
    firstTarget: firstBlockId
      ? { kind: "block", blockId: firstBlockId }
      : null,
    firstControlId: firstBlockId
      ? `block-${firstBlockId}-rich-text`
      : null,
  };
}
