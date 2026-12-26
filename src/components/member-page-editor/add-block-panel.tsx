"use client";

import { useState } from "react";

import {
  calloutTakesAttribution,
  type CalloutQuoteVariant,
  type EmbedBlock,
  type FactsBlock,
  type GalleryBlock,
  type ImageBlock,
  type MemberBlock,
  type MemberBlockType,
  type MemberProjectRef,
  type RichTextDoc,
} from "@/lib/members/v2/document";
import {
  MAX_CAPTION_CHARS,
  MAX_COLLECTION_ITEMS,
  MIN_GALLERY_ITEMS,
} from "@/lib/members/v2/limits";

import {
  EDITOR_BLOCK_KINDS,
  EDITOR_FIELD_LIMITS,
  HAM_PROJECT_CHOICES,
  buildAdditionalLinksBlock,
  buildCalloutQuoteBlock,
  buildEmbedBlock,
  buildFactsBlock,
  buildFeaturedProjectBlock,
  buildHamProjectRef,
  buildProjectListBlock,
  buildRichTextBlock,
  isLikelyHttpsUrl,
  parseEmbedInput,
} from "./block-catalog";
import type { EditorAsset } from "./asset-api";
import {
  buildGalleryBlockFromDraft,
  buildImageBlockFromDraft,
  buildReadyImageRef,
  imageRefToDraft,
  type GalleryItemDraft,
  type ImageUseDraft,
} from "./asset-model";
import { EmbedNotice, FACT_EXAMPLES } from "./block-inspector";
import {
  CALLOUT_LOOKS,
  EMBED_LOOKS,
  FACTS_LOOKS,
  GALLERY_LOOKS,
  IMAGE_LOOKS,
} from "./block-looks";
import { ChoiceTiles } from "./choice-tiles";
import { CollectionItem } from "./collection-item";
import {
  CheckboxField,
  EDITOR_CONTROL,
  EDITOR_HINT,
  EDITOR_PRIMARY_CONTROL,
  TextAreaField,
  TextField,
} from "./editor-controls";
import { BlockTypeIcon, PlusIcon } from "./editor-icons";
import type { MemberEditorIdGenerator } from "./ids";
import { ImageDraftFields, emptyImageUseDraft } from "./image-fields";
import { ProjectRefFields } from "./project-ref-fields";
import { RichTextEditorLazy } from "./rich-text-editor-lazy";

/**
 * Add block flow.
 *
 * Creation state lives here and never touches the draft. A block is inserted
 * only once it holds enough valid content to satisfy its own schema, so an
 * empty placeholder can never reach autosave.
 */
type CreationDraft =
  | { kind: "featuredProject" | "projectList"; project: MemberProjectRef }
  | {
      kind: "additionalLinks";
      label: string;
      url: string;
      description: string;
    }
  | {
      kind: "calloutQuote";
      variant: CalloutQuoteVariant;
      text: string;
      attribution: string;
    }
  | {
      kind: "facts";
      variant: FactsBlock["variant"];
      items: Array<{ label: string; value: string }>;
    }
  | { kind: "richText"; content: RichTextDoc | null }
  | {
      kind: "image";
      variant: ImageBlock["variant"];
      image: ImageUseDraft;
      caption: string;
    }
  | {
      kind: "gallery";
      variant: GalleryBlock["variant"];
      items: GalleryItemDraft[];
    }
  | {
      kind: "embed";
      input: string;
      title: string;
      variant: EmbedBlock["variant"];
      showFrame: boolean;
    };

function newGalleryItem(nextId: MemberEditorIdGenerator): GalleryItemDraft {
  return { draftId: nextId(), ...emptyImageUseDraft(), caption: "" };
}

/** A finished block for the types that need nothing filled in. */
function readyMadeBlock(
  type: MemberBlockType,
  nextId: MemberEditorIdGenerator,
): MemberBlock | null {
  if (type === "divider") return { id: nextId(), type, variant: "squiggle" };
  if (type === "puff") return { id: nextId(), type, variant: "hello", text: null };
  return null;
}

function initialDraft(
  kind: CreationDraft["kind"],
  nextId: MemberEditorIdGenerator,
): CreationDraft {
  switch (kind) {
    case "featuredProject":
    case "projectList":
      return {
        kind,
        project: buildHamProjectRef(HAM_PROJECT_CHOICES[0]?.slug ?? ""),
      };
    case "additionalLinks":
      return { kind, label: "", url: "", description: "" };
    case "calloutQuote":
      return { kind, variant: "note", text: "", attribution: "" };
    case "facts":
      return {
        kind,
        variant: "list",
        items: FACT_EXAMPLES.map(() => ({ label: "", value: "" })),
      };
    case "richText":
      return { kind, content: null };
    case "image":
      return {
        kind,
        variant: "framed",
        image: emptyImageUseDraft(),
        caption: "",
      };
    case "embed":
      return {
        kind,
        input: "",
        title: "",
        variant: "standard",
        showFrame: true,
      };
    case "gallery":
      return {
        kind,
        variant: "grid",
        items: [newGalleryItem(nextId), newGalleryItem(nextId)],
      };
  }
}

function isDraftComplete(
  draft: CreationDraft,
  assets: readonly EditorAsset[],
): boolean {
  switch (draft.kind) {
    case "featuredProject":
    case "projectList":
      return draft.project.kind === "ham"
        ? draft.project.projectSlug.trim() !== ""
        : draft.project.name.trim() !== "" &&
            draft.project.shortDescription.trim() !== "" &&
            draft.project.type.trim() !== "" &&
            (!draft.project.url || isLikelyHttpsUrl(draft.project.url)) &&
            (!draft.project.repository || isLikelyHttpsUrl(draft.project.repository)) &&
            (!draft.project.artwork ||
              buildReadyImageRef(
                imageRefToDraft(draft.project.artwork),
                assets,
              ) !== null);
    case "additionalLinks":
      return draft.label.trim() !== "" && isLikelyHttpsUrl(draft.url);
    case "calloutQuote":
      return draft.text.trim() !== "";
    case "facts":
      return (
        draft.items.some((item) => item.label.trim() !== "") &&
        // A detail with no name would silently go missing.
        draft.items.every(
          (item) => item.label.trim() !== "" || item.value.trim() === "",
        )
      );
    case "richText":
      return draft.content !== null;
    case "image":
      return buildReadyImageRef(draft.image, assets) !== null;
    case "gallery":
      return (
        draft.items.length >= MIN_GALLERY_ITEMS &&
        draft.items.length <= MAX_COLLECTION_ITEMS &&
        draft.items.every((item) => buildReadyImageRef(item, assets) !== null)
      );
    case "embed":
      return parseEmbedInput(draft.input) !== null && draft.title.trim() !== "";
  }
}

/** Commit point: whitespace is tidied here, not while typing. */
function buildBlock(
  draft: CreationDraft,
  assets: readonly EditorAsset[],
  nextId: MemberEditorIdGenerator,
): MemberBlock | null {
  switch (draft.kind) {
    case "featuredProject":
      return buildFeaturedProjectBlock(draft.project, nextId);
    case "projectList":
      return buildProjectListBlock(draft.project, nextId);
    case "additionalLinks":
      return buildAdditionalLinksBlock(
        {
          label: draft.label.trim(),
          url: draft.url.trim(),
          description: draft.description.trim() || null,
        },
        nextId,
      );
    case "calloutQuote":
      return buildCalloutQuoteBlock(
        {
          variant: draft.variant,
          text: draft.text.trim(),
          attribution: draft.attribution.trim() || null,
        },
        nextId,
      );
    case "facts":
      return buildFactsBlock(
        {
          variant: draft.variant,
          items: draft.items
            .filter((item) => item.label.trim() !== "")
            .map((item) => ({
              label: item.label.trim(),
              value: item.value.trim() || null,
            })),
        },
        nextId,
      );
    case "richText":
      return draft.content ? buildRichTextBlock(draft.content, nextId) : null;
    case "image":
      return buildImageBlockFromDraft(draft, assets, nextId);
    case "gallery":
      return buildGalleryBlockFromDraft(draft, assets, nextId);
    case "embed": {
      const parsed = parseEmbedInput(draft.input);
      return parsed
        ? buildEmbedBlock(
            {
              url: parsed.url,
              title: draft.title,
              variant: draft.variant,
              showFrame: draft.showFrame,
            },
            nextId,
          )
        : null;
    }
  }
}

export function AddBlockPanel({
  canAddBlock,
  canAddFeaturedProject,
  blockCount,
  maxBlocks,
  nextId,
  assets,
  onAdd,
}: {
  canAddBlock: boolean;
  canAddFeaturedProject: boolean;
  blockCount: number;
  maxBlocks: number;
  nextId: MemberEditorIdGenerator;
  assets: readonly EditorAsset[];
  onAdd: (block: MemberBlock) => void;
}) {
  const [draft, setDraft] = useState<CreationDraft | null>(null);

  function start(type: MemberBlockType): void {
    const finished = readyMadeBlock(type, nextId);
    if (finished) onAdd(finished);
    else setDraft(initialDraft(type as CreationDraft["kind"], nextId));
  }

  return (
    <section
      id="member-page-add-block"
      tabIndex={-1}
      aria-label="Add a block"
      className="min-w-0 max-w-full scroll-mt-4 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-interactive-blue"
    >
      {!canAddBlock ? (
        <p className={EDITOR_HINT}>
          This page is full at {maxBlocks} blocks. Delete one to add another.
        </p>
      ) : draft === null ? (
        <>
          <ul className="divide-y divide-ink/20 border-y border-ink/20">
            {EDITOR_BLOCK_KINDS.map((kind) => {
              const blocked =
                kind.type === "featuredProject" && !canAddFeaturedProject;

              return (
                <li key={kind.type}>
                  <button
                    type="button"
                    disabled={blocked}
                    aria-label={`Add ${kind.label}`}
                    aria-describedby={`add-${kind.type}-about`}
                    className="group/kind flex w-full items-start gap-3 px-1 py-3 text-left text-ink transition-colors focus-visible:outline-3 focus-visible:outline-interactive-blue not-disabled:hover:bg-ink not-disabled:hover:text-paper disabled:cursor-not-allowed disabled:text-muted"
                    onClick={() => start(kind.type)}
                  >
                    <BlockTypeIcon
                      type={kind.type}
                      className="mt-0.5 size-5 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">
                        {kind.label}
                      </span>
                      <span
                        id={`add-${kind.type}-about`}
                        className="mt-0.5 block text-sm leading-snug text-muted group-not-disabled/kind:group-hover/kind:text-paper"
                      >
                        {blocked
                          ? "Your page already has a featured project."
                          : kind.description}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={EDITOR_HINT}>
            {blockCount} of {maxBlocks} blocks used
          </p>
        </>
      ) : (
        <DraftForm
          draft={draft}
          assets={assets}
          nextId={nextId}
          setDraft={setDraft}
          onCancel={() => setDraft(null)}
          onConfirm={() => {
            if (!isDraftComplete(draft, assets)) return;
            const block = buildBlock(draft, assets, nextId);
            if (!block) return;
            onAdd(block);
            setDraft(null);
          }}
        />
      )}
    </section>
  );
}

function DraftForm({
  draft,
  assets,
  nextId,
  setDraft,
  onCancel,
  onConfirm,
}: {
  draft: CreationDraft;
  assets: readonly EditorAsset[];
  nextId: MemberEditorIdGenerator;
  setDraft: (draft: CreationDraft) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const complete = isDraftComplete(draft, assets);

  return (
    <div>
      <div className="space-y-5">
        <DraftFields
          draft={draft}
          assets={assets}
          nextId={nextId}
          setDraft={setDraft}
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={EDITOR_PRIMARY_CONTROL}
          disabled={!complete}
          onClick={onConfirm}
        >
          Add block
        </button>
        <button type="button" className={EDITOR_CONTROL} onClick={onCancel}>
          Back
        </button>
      </div>
      <p className={EDITOR_HINT}>
        {complete
          ? "Ready. You can change all of this later."
          : "Fill in the required details above to add this block."}
      </p>
    </div>
  );
}

function DraftFields({
  draft,
  assets,
  nextId,
  setDraft,
}: Omit<Parameters<typeof DraftForm>[0], "onCancel" | "onConfirm">) {
  switch (draft.kind) {
    case "featuredProject":
    case "projectList":
      return (
        <ProjectRefFields
          idPrefix="new-block-project"
          project={draft.project}
          assets={assets}
          onChange={(project) => setDraft({ ...draft, project })}
        />
      );

    case "additionalLinks":
      return (
        <>
          <TextField
            id="new-block-link-label"
            label="Label"
            value={draft.label}
            maxLength={EDITOR_FIELD_LIMITS.linkLabel}
            onChange={(label) => setDraft({ ...draft, label })}
          />
          <TextField
            id="new-block-link-url"
            label="Address"
            type="url"
            inputMode="url"
            value={draft.url}
            maxLength={EDITOR_FIELD_LIMITS.url}
            error={
              draft.url !== "" && !isLikelyHttpsUrl(draft.url)
                ? "Use a full https:// address."
                : undefined
            }
            onChange={(url) => setDraft({ ...draft, url })}
          />
          <TextField
            id="new-block-link-description"
            label="Description"
            optional
            value={draft.description}
            maxLength={EDITOR_FIELD_LIMITS.linkDescription}
            onChange={(description) => setDraft({ ...draft, description })}
          />
        </>
      );

    case "calloutQuote": {
      const quoted = calloutTakesAttribution(draft.variant);
      return (
        <>
          <ChoiceTiles
            id="new-block-callout-variant"
            label="Look"
            value={draft.variant}
            choices={CALLOUT_LOOKS}
            onChange={(variant) => setDraft({ ...draft, variant })}
          />
          <TextAreaField
            id="new-block-callout-text"
            label={quoted ? "Quote" : "Note"}
            rows={4}
            value={draft.text}
            maxLength={EDITOR_FIELD_LIMITS.callout}
            onChange={(text) => setDraft({ ...draft, text })}
          />
          {quoted ? (
            <TextField
              id="new-block-callout-attribution"
              label="Who said it"
              optional
              value={draft.attribution}
              maxLength={EDITOR_FIELD_LIMITS.linkLabel}
              onChange={(attribution) => setDraft({ ...draft, attribution })}
            />
          ) : null}
        </>
      );
    }

    case "facts":
      return (
        <>
          <ChoiceTiles
            id="new-block-facts-variant"
            label="Look"
            value={draft.variant}
            choices={FACTS_LOOKS}
            onChange={(variant) => setDraft({ ...draft, variant })}
          />
          {draft.items.map((item, index) => {
            const update = (patch: Partial<typeof item>) =>
              setDraft({
                ...draft,
                items: draft.items.map((entry, at) =>
                  at === index ? { ...entry, ...patch } : entry,
                ),
              });
            return (
              <div key={index} className="grid gap-3 border-t border-ink/25 pt-4">
                <TextField
                  id={`new-block-fact-${index + 1}-label`}
                  label={`Fact ${index + 1}`}
                  optional={index > 0}
                  value={item.label}
                  placeholder={FACT_EXAMPLES[index].label}
                  maxLength={EDITOR_FIELD_LIMITS.factLabel}
                  error={
                    item.label.trim() === "" && item.value.trim() !== ""
                      ? "Add a few words here too."
                      : undefined
                  }
                  onChange={(label) => update({ label })}
                />
                <TextField
                  id={`new-block-fact-${index + 1}-value`}
                  label="Detail"
                  optional
                  value={item.value}
                  placeholder={FACT_EXAMPLES[index].value}
                  maxLength={EDITOR_FIELD_LIMITS.factValue}
                  onChange={(value) => update({ value })}
                />
              </div>
            );
          })}
          <p className={EDITOR_HINT}>You can add more once the block is there.</p>
        </>
      );

    case "richText":
      return (
        <RichTextEditorLazy
          content={draft.content}
          controlId="new-block-rich-text"
          label="New rich text block"
          onCanonicalChange={(content) => setDraft({ ...draft, content })}
        />
      );

    case "image":
      return (
        <>
          <ImageDraftFields
            idPrefix="new-block-image"
            draft={draft.image}
            assets={assets}
            onChange={(image) => setDraft({ ...draft, image })}
          />
          <TextField
            id="new-block-image-caption"
            label="Caption"
            optional
            value={draft.caption}
            maxLength={MAX_CAPTION_CHARS}
            onChange={(caption) => setDraft({ ...draft, caption })}
          />
          <ChoiceTiles
            id="new-block-image-variant"
            label="Look"
            value={draft.variant}
            choices={IMAGE_LOOKS}
            onChange={(variant) => setDraft({ ...draft, variant })}
          />
        </>
      );

    case "gallery":
      return (
        <>
          <ChoiceTiles
            id="new-block-gallery-variant"
            label="Look"
            value={draft.variant}
            choices={GALLERY_LOOKS}
            onChange={(variant) => setDraft({ ...draft, variant })}
          />
          <ul className="space-y-2 border-t border-ink/25 pt-3">
            {draft.items.map((item, index) => {
              const update = (patch: Partial<GalleryItemDraft>) =>
                setDraft({
                  ...draft,
                  items: draft.items.map((entry) =>
                    entry.draftId === item.draftId
                      ? { ...entry, ...patch }
                      : entry,
                  ),
                });
              return (
                <CollectionItem
                  key={item.draftId}
                  noun="gallery image"
                  index={index}
                  count={draft.items.length}
                  minimum={MIN_GALLERY_ITEMS}
                  onRemove={() =>
                    setDraft({
                      ...draft,
                      items: draft.items.filter(
                        (entry) => entry.draftId !== item.draftId,
                      ),
                    })
                  }
                >
                  <ImageDraftFields
                    idPrefix={`new-block-gallery-${item.draftId}`}
                    draft={item}
                    assets={assets}
                    onChange={update}
                  />
                  <TextField
                    id={`new-block-gallery-${item.draftId}-caption`}
                    label="Caption"
                    optional
                    value={item.caption}
                    maxLength={MAX_CAPTION_CHARS}
                    onChange={(caption) => update({ caption })}
                  />
                </CollectionItem>
              );
            })}
          </ul>
          <button
            type="button"
            className={`${EDITOR_CONTROL} w-full`}
            disabled={draft.items.length >= MAX_COLLECTION_ITEMS}
            onClick={() =>
              setDraft({
                ...draft,
                items: [...draft.items, newGalleryItem(nextId)],
              })
            }
          >
            <PlusIcon />
            Add another gallery image
          </button>
        </>
      );

    case "embed":
      return (
        <>
          <TextAreaField
            id="new-block-embed-input"
            label="Link or embed code"
            rows={4}
            value={draft.input}
            maxLength={EDITOR_FIELD_LIMITS.embedInput}
            hint="YouTube, Vimeo and Spotify links work as they are. Others offer embed code under Share; only its https:// address is kept."
            error={
              draft.input !== "" && !parseEmbedInput(draft.input)
                ? "Paste a full https:// link, or the embed code from Share."
                : undefined
            }
            onChange={(input) => {
              const parsed = parseEmbedInput(input);
              setDraft({
                ...draft,
                input,
                ...(parsed
                  ? {
                      variant: parsed.variant,
                      title: parsed.title
                        ? parsed.title.slice(0, EDITOR_FIELD_LIMITS.embedTitle)
                        : draft.title,
                    }
                  : {}),
              });
            }}
          />
          <TextField
            id="new-block-embed-title"
            label="Accessible title"
            value={draft.title}
            maxLength={EDITOR_FIELD_LIMITS.embedTitle}
            hint="Says what this is to people using a screen reader."
            onChange={(title) => setDraft({ ...draft, title })}
          />
          <ChoiceTiles
            id="new-block-embed-variant"
            label="Look"
            value={draft.variant}
            choices={EMBED_LOOKS}
            onChange={(variant) => setDraft({ ...draft, variant })}
          />
          <CheckboxField
            id="new-block-embed-show-frame"
            label="Show HAM frame"
            checked={draft.showFrame}
            hint="Turn this off to show only the provider's embed."
            onChange={(showFrame) => setDraft({ ...draft, showFrame })}
          />
          <EmbedNotice />
        </>
      );
  }
}
