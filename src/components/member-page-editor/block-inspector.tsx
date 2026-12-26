"use client";

import { useState, type ReactNode } from "react";

import {
  calloutTakesAttribution,
  memberBlockDefaultHeading,
  memberBlockTakesHeading,
  type AdditionalLinksBlock,
  type CalloutQuoteBlock,
  type DividerBlock,
  type EmbedBlock,
  type FactsBlock,
  type FeaturedProjectBlock,
  type GalleryBlock,
  type HeadedMemberBlock,
  type ImageBlock,
  type MemberBlock,
  type MemberBlockRowRatio,
  type ProjectListBlock,
  type PuffBlock,
  type RichTextBlock,
} from "@/lib/members/v2/document";
import {
  MAX_BLOCK_HEADING_CHARS,
  MAX_CAPTION_CHARS,
  MAX_COLLECTION_ITEMS,
  MIN_GALLERY_ITEMS,
} from "@/lib/members/v2/limits";

import type { EditorAsset } from "./asset-api";
import { buildReadyImageRef, type ImageUseDraft } from "./asset-model";
import {
  EDITOR_FIELD_LIMITS,
  buildHamProjectRef,
  isLikelyHttpsUrl,
  parseEmbedInput,
  HAM_PROJECT_CHOICES,
} from "./block-catalog";
import {
  CALLOUT_LOOKS,
  DIVIDER_LOOKS,
  EMBED_LOOKS,
  FACTS_LOOKS,
  FEATURED_PROJECT_LOOKS,
  GALLERY_LOOKS,
  IMAGE_LOOKS,
  LINKS_LOOKS,
  PROJECT_LIST_LOOKS,
  PUFF_LOOKS,
  RICH_TEXT_LOOKS,
} from "./block-looks";
import { ChoiceTiles } from "./choice-tiles";
import { CollectionItem, moveItem } from "./collection-item";
import { withBlockHeading } from "./document-ops";
import {
  CheckboxField,
  EDITOR_CONTROL,
  EDITOR_HINT,
  EDITOR_PRIMARY_CONTROL,
  InspectorSection,
  SelectField,
  TextAreaField,
  TextField,
} from "./editor-controls";
import { PlusIcon } from "./editor-icons";
import type { MemberEditorIdGenerator } from "./ids";
import {
  ImageDraftFields,
  ImageReferenceFields,
  emptyImageUseDraft,
} from "./image-fields";
import { ProjectRefFields } from "./project-ref-fields";
import {
  RichTextEditorLazy,
  type RichTextTransientDraft,
} from "./rich-text-editor-lazy";

type OnBlockChange = (block: MemberBlock) => void;

export interface BlockInspectorProps {
  block: MemberBlock;
  onChange: OnBlockChange;
  nextId: MemberEditorIdGenerator;
  assets: readonly EditorAsset[];
  /** The block stands beside the profile, which gives it another title. */
  besideProfile?: boolean;
  richTextTransient?: RichTextTransientDraft;
  onRichTextTransientChange?: (draft: RichTextTransientDraft | null) => void;
  rowRatio?: MemberBlockRowRatio | null;
  pairingAvailability?: { previous: boolean; next: boolean } | null;
  onPair?: (side: "previous" | "next") => void;
  onSetRatio?: (ratio: MemberBlockRowRatio) => void;
  onSwapSides?: () => void;
  onSplitRow?: () => void;
}

/** Everything about one block: how it looks, its title, what is in it. */
export function BlockInspector({
  block,
  onChange,
  besideProfile = false,
  rowRatio = null,
  pairingAvailability = null,
  onPair,
  onSetRatio,
  onSwapSides,
  onSplitRow,
  ...content
}: BlockInspectorProps) {
  return (
    <div className="space-y-6">
      <InspectorSection>
        <BlockLook block={block} onChange={onChange} />
      </InspectorSection>

      {block.type !== "divider" ? (
        <InspectorSection>
          {memberBlockTakesHeading(block) ? (
            <HeadingFields
              block={block}
              besideProfile={besideProfile}
              onChange={onChange}
            />
          ) : null}
          <BlockContent block={block} onChange={onChange} {...content} />
        </InspectorSection>
      ) : null}

      {rowRatio ? (
        <InspectorSection
          title="Row"
          description="This block shares a row with another one."
        >
          <SelectField
            id={`block-${block.id}-row-ratio`}
            label="Column widths"
            value={rowRatio}
            options={[
              { value: "1:1", label: "Equal width" },
              { value: "1:2", label: "Right wider" },
              { value: "2:1", label: "Left wider" },
            ]}
            onChange={(value) => onSetRatio?.(value as MemberBlockRowRatio)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={EDITOR_CONTROL}
              onClick={() => onSwapSides?.()}
            >
              Swap sides
            </button>
            <button
              type="button"
              className={EDITOR_CONTROL}
              onClick={() => onSplitRow?.()}
            >
              Split row
            </button>
          </div>
        </InspectorSection>
      ) : null}

      {pairingAvailability?.previous || pairingAvailability?.next ? (
        <InspectorSection
          title="Side by side"
          description="Put this block next to its neighbor. Phones still show them one after the other."
        >
          <div className="flex flex-wrap gap-2">
            {pairingAvailability.previous ? (
              <button
                type="button"
                className={EDITOR_CONTROL}
                onClick={() => onPair?.("previous")}
              >
                Pair with previous
              </button>
            ) : null}
            {pairingAvailability.next ? (
              <button
                type="button"
                className={EDITOR_CONTROL}
                onClick={() => onPair?.("next")}
              >
                Pair with next
              </button>
            ) : null}
          </div>
        </InspectorSection>
      ) : null}
    </div>
  );
}

/** The one choice every block has: which of its looks it wears. */
function BlockLook({
  block,
  onChange,
}: {
  block: MemberBlock;
  onChange: OnBlockChange;
}) {
  const field = { id: `block-${block.id}-variant`, label: "Look" };

  switch (block.type) {
    case "richText":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant ?? "plain"}
          choices={RICH_TEXT_LOOKS}
          onChange={(variant) => {
            const next: RichTextBlock = { ...block };
            if (variant === "plain") delete next.variant;
            else next.variant = variant;
            onChange(next);
          }}
        />
      );
    case "featuredProject":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={FEATURED_PROJECT_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "projectList":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={PROJECT_LIST_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "additionalLinks":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={LINKS_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "image":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={IMAGE_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "gallery":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={GALLERY_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "calloutQuote":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={CALLOUT_LOOKS}
          onChange={(variant) =>
            onChange({
              ...block,
              variant,
              // Only a quote names somebody, so leaving one clears the name.
              attribution: calloutTakesAttribution(variant)
                ? block.attribution
                : null,
            })
          }
        />
      );
    case "embed":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={EMBED_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "facts":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={FACTS_LOOKS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
    case "divider":
      return (
        <ChoiceTiles
          {...field}
          value={block.variant}
          choices={DIVIDER_LOOKS}
          onChange={(variant) =>
            onChange({ ...block, variant } satisfies DividerBlock)
          }
        />
      );
    case "puff":
      return (
        <ChoiceTiles
          {...field}
          label="Pose"
          value={block.variant}
          choices={PUFF_LOOKS}
          artClassName="h-20"
          onChange={(variant) => onChange({ ...block, variant })}
        />
      );
  }
}

/**
 * The title above a block.
 *
 * An empty field means "the usual title", which the placeholder shows. Blocks
 * that never had a title of their own simply stay without one.
 */
function HeadingFields({
  block,
  besideProfile,
  onChange,
}: {
  block: HeadedMemberBlock;
  besideProfile: boolean;
  onChange: OnBlockChange;
}) {
  const usual =
    besideProfile && block.type === "featuredProject"
      ? "Showcase"
      : memberBlockDefaultHeading(block.type);
  const hidden = block.heading === null;

  return (
    <div className="space-y-2">
      {hidden ? null : (
        <TextField
          id={`block-${block.id}-heading`}
          label="Title"
          optional
          value={block.heading ?? ""}
          placeholder={usual ?? "No title"}
          maxLength={MAX_BLOCK_HEADING_CHARS}
          onChange={(heading) => onChange(withBlockHeading(block, heading))}
        />
      )}
      {usual ? (
        <CheckboxField
          id={`block-${block.id}-heading-hidden`}
          label="Leave the title out"
          checked={hidden}
          onChange={(leaveOut) =>
            onChange(withBlockHeading(block, leaveOut ? null : undefined))
          }
        />
      ) : null}
    </div>
  );
}

function BlockContent({
  block,
  onChange,
  nextId,
  assets,
  richTextTransient,
  onRichTextTransientChange,
}: Pick<
  BlockInspectorProps,
  | "block"
  | "onChange"
  | "nextId"
  | "assets"
  | "richTextTransient"
  | "onRichTextTransientChange"
>): ReactNode {
  switch (block.type) {
    case "richText":
      return (
        <RichTextEditorLazy
          content={block.content}
          controlId={`block-${block.id}-rich-text`}
          label="Rich text block content"
          transientDraft={richTextTransient}
          onTransientChange={onRichTextTransientChange}
          onCanonicalChange={(content) => {
            if (content) onChange({ ...block, content });
          }}
        />
      );
    case "featuredProject":
      return (
        <FeaturedProjectFields
          block={block}
          assets={assets}
          onChange={onChange}
        />
      );
    case "projectList":
      return (
        <ProjectListFields
          block={block}
          assets={assets}
          onChange={onChange}
          nextId={nextId}
        />
      );
    case "additionalLinks":
      return (
        <AdditionalLinksFields
          block={block}
          onChange={onChange}
          nextId={nextId}
        />
      );
    case "image":
      return (
        <ImageBlockFields block={block} assets={assets} onChange={onChange} />
      );
    case "gallery":
      return (
        <GalleryBlockFields
          block={block}
          assets={assets}
          nextId={nextId}
          onChange={onChange}
        />
      );
    case "calloutQuote":
      return <CalloutQuoteFields block={block} onChange={onChange} />;
    case "embed":
      return <EmbedFields block={block} onChange={onChange} />;
    case "facts":
      return (
        <FactsFields block={block} onChange={onChange} nextId={nextId} />
      );
    case "puff":
      return <PuffFields block={block} onChange={onChange} />;
    case "divider":
      return null;
  }
}

function FeaturedProjectFields({
  block,
  assets,
  onChange,
}: {
  block: FeaturedProjectBlock;
  assets: readonly EditorAsset[];
  onChange: OnBlockChange;
}) {
  return (
    <ProjectRefFields
      idPrefix={`block-${block.id}-project`}
      project={block.project}
      assets={assets}
      onChange={(project) => onChange({ ...block, project })}
    />
  );
}

function ProjectListFields({
  block,
  assets,
  onChange,
  nextId,
}: {
  block: ProjectListBlock;
  assets: readonly EditorAsset[];
  onChange: OnBlockChange;
  nextId: MemberEditorIdGenerator;
}) {
  const { projects } = block;

  return (
    <>
      <ul className="space-y-2">
        {projects.map((entry, index) => (
          <CollectionItem
            key={entry.id}
            noun="project"
            index={index}
            count={projects.length}
            removeLabel={`Remove project ${index + 1} from project list`}
            onMove={(offset) =>
              onChange({ ...block, projects: moveItem(projects, index, offset) })
            }
            onRemove={() =>
              onChange({
                ...block,
                projects: projects.filter((item) => item.id !== entry.id),
              })
            }
          >
            <ProjectRefFields
              idPrefix={`block-${block.id}-entry-${entry.id}`}
              project={entry.project}
              assets={assets}
              onChange={(project) =>
                onChange({
                  ...block,
                  projects: projects.map((item) =>
                    item.id === entry.id ? { ...item, project } : item,
                  ),
                })
              }
            />
          </CollectionItem>
        ))}
      </ul>
      <AddItemButton
        full={projects.length >= EDITOR_FIELD_LIMITS.collectionItems}
        label="Add another project to project list"
        onClick={() =>
          onChange({
            ...block,
            projects: [
              ...projects,
              {
                id: nextId(),
                project: buildHamProjectRef(HAM_PROJECT_CHOICES[0]?.slug ?? ""),
              },
            ],
          })
        }
      >
        Add project
      </AddItemButton>
    </>
  );
}

function AdditionalLinksFields({
  block,
  onChange,
  nextId,
}: {
  block: AdditionalLinksBlock;
  onChange: OnBlockChange;
  nextId: MemberEditorIdGenerator;
}) {
  const { links } = block;
  const update = (
    linkId: string,
    patch: Partial<AdditionalLinksBlock["links"][number]>,
  ) =>
    onChange({
      ...block,
      links: links.map((item) =>
        item.id === linkId ? { ...item, ...patch } : item,
      ),
    });

  return (
    <>
      <ul className="space-y-2">
        {links.map((link, index) => (
          <CollectionItem
            key={link.id}
            noun="link"
            index={index}
            count={links.length}
            removeLabel={`Remove link ${index + 1} from additional links`}
            onMove={(offset) =>
              onChange({ ...block, links: moveItem(links, index, offset) })
            }
            onRemove={() =>
              onChange({
                ...block,
                links: links.filter((item) => item.id !== link.id),
              })
            }
          >
            <TextField
              id={`block-${block.id}-link-${link.id}-label`}
              label="Label"
              value={link.label}
              maxLength={EDITOR_FIELD_LIMITS.linkLabel}
              error={link.label.trim() === "" ? "Add a label." : undefined}
              onChange={(label) => update(link.id, { label })}
            />
            <TextField
              id={`block-${block.id}-link-${link.id}-url`}
              label="Address"
              type="url"
              inputMode="url"
              value={link.url}
              maxLength={EDITOR_FIELD_LIMITS.url}
              error={
                isLikelyHttpsUrl(link.url)
                  ? undefined
                  : "Use a full https:// address."
              }
              onChange={(url) => update(link.id, { url })}
            />
            <TextField
              id={`block-${block.id}-link-${link.id}-description`}
              label="Description"
              optional
              value={link.description ?? ""}
              maxLength={EDITOR_FIELD_LIMITS.linkDescription}
              onChange={(description) =>
                update(link.id, {
                  description: description === "" ? null : description,
                })
              }
            />
          </CollectionItem>
        ))}
      </ul>
      <AddItemButton
        full={links.length >= EDITOR_FIELD_LIMITS.collectionItems}
        label="Add another link to additional links"
        onClick={() =>
          onChange({
            ...block,
            links: [
              ...links,
              { id: nextId(), label: "", url: "", description: null },
            ],
          })
        }
      >
        Add link
      </AddItemButton>
    </>
  );
}

function FactsFields({
  block,
  onChange,
  nextId,
}: {
  block: FactsBlock;
  onChange: OnBlockChange;
  nextId: MemberEditorIdGenerator;
}) {
  const { items } = block;
  const update = (
    itemId: string,
    patch: Partial<FactsBlock["items"][number]>,
  ) =>
    onChange({
      ...block,
      items: items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item,
      ),
    });

  return (
    <>
      <ul className="space-y-2">
        {items.map((item, index) => (
          <CollectionItem
            key={item.id}
            noun="fact"
            index={index}
            count={items.length}
            onMove={(offset) =>
              onChange({ ...block, items: moveItem(items, index, offset) })
            }
            onRemove={() =>
              onChange({
                ...block,
                items: items.filter((entry) => entry.id !== item.id),
              })
            }
          >
            <TextField
              id={`block-${block.id}-item-${item.id}-label`}
              label="Name"
              value={item.label}
              placeholder={FACT_EXAMPLES[index % FACT_EXAMPLES.length].label}
              maxLength={EDITOR_FIELD_LIMITS.factLabel}
              error={item.label.trim() === "" ? "Add a few words." : undefined}
              onChange={(label) => update(item.id, { label })}
            />
            <TextField
              id={`block-${block.id}-item-${item.id}-value`}
              label="Detail"
              optional
              value={item.value ?? ""}
              placeholder={FACT_EXAMPLES[index % FACT_EXAMPLES.length].value}
              maxLength={EDITOR_FIELD_LIMITS.factValue}
              onChange={(value) =>
                update(item.id, { value: value === "" ? null : value })
              }
            />
          </CollectionItem>
        ))}
      </ul>
      <AddItemButton
        full={items.length >= EDITOR_FIELD_LIMITS.collectionItems}
        label="Add another fact"
        onClick={() =>
          onChange({
            ...block,
            items: [...items, { id: nextId(), label: "", value: null }],
          })
        }
      >
        Add fact
      </AddItemButton>
    </>
  );
}

export const FACT_EXAMPLES = [
  { label: "Playing right now", value: "The same puzzle game as last year" },
  { label: "Favorite snack", value: "Salted mango" },
  { label: "Best at", value: "Losing board games gracefully" },
] as const;

function PuffFields({
  block,
  onChange,
}: {
  block: PuffBlock;
  onChange: OnBlockChange;
}) {
  return (
    <TextAreaField
      id={`block-${block.id}-text`}
      label="What Puff says"
      optional
      rows={3}
      value={block.text ?? ""}
      maxLength={EDITOR_FIELD_LIMITS.puffText}
      onChange={(text) => onChange({ ...block, text: text === "" ? null : text })}
    />
  );
}

function ImageBlockFields({
  block,
  assets,
  onChange,
}: {
  block: ImageBlock;
  assets: readonly EditorAsset[];
  onChange: OnBlockChange;
}) {
  return (
    <>
      <ImageReferenceFields
        idPrefix={`block-${block.id}-image`}
        image={block.image}
        assets={assets}
        onChange={(image) => onChange({ ...block, image })}
      />
      <TextField
        id={`block-${block.id}-caption`}
        label="Caption"
        optional
        value={block.caption ?? ""}
        maxLength={MAX_CAPTION_CHARS}
        onChange={(caption) =>
          onChange({ ...block, caption: caption === "" ? null : caption })
        }
      />
    </>
  );
}

function GalleryBlockFields({
  block,
  assets,
  nextId,
  onChange,
}: {
  block: GalleryBlock;
  assets: readonly EditorAsset[];
  nextId: MemberEditorIdGenerator;
  onChange: OnBlockChange;
}) {
  const [adding, setAdding] = useState<{
    image: ImageUseDraft;
    caption: string;
  } | null>(null);
  const { items } = block;
  const newImage = adding ? buildReadyImageRef(adding.image, assets) : null;
  const update = (
    itemId: string,
    patch: Partial<GalleryBlock["items"][number]>,
  ) =>
    onChange({
      ...block,
      items: items.map((entry) =>
        entry.id === itemId ? { ...entry, ...patch } : entry,
      ),
    });

  return (
    <>
      <ul className="space-y-2">
        {items.map((item, index) => (
          <CollectionItem
            key={item.id}
            noun="gallery image"
            index={index}
            count={items.length}
            minimum={MIN_GALLERY_ITEMS}
            onMove={(offset) =>
              onChange({ ...block, items: moveItem(items, index, offset) })
            }
            onRemove={() =>
              onChange({
                ...block,
                items: items.filter((entry) => entry.id !== item.id),
              })
            }
          >
            <ImageReferenceFields
              idPrefix={`block-${block.id}-item-${item.id}`}
              image={item.image}
              assets={assets}
              onChange={(image) => update(item.id, { image })}
            />
            <TextField
              id={`block-${block.id}-item-${item.id}-caption`}
              label="Caption"
              optional
              value={item.caption ?? ""}
              maxLength={MAX_CAPTION_CHARS}
              onChange={(caption) =>
                update(item.id, { caption: caption === "" ? null : caption })
              }
            />
          </CollectionItem>
        ))}
      </ul>

      {adding ? (
        <div className="border border-dashed border-ink/55 p-4">
          <div className="space-y-5">
            <ImageDraftFields
              idPrefix={`block-${block.id}-new-gallery-image`}
              draft={adding.image}
              assets={assets}
              onChange={(image) => setAdding({ ...adding, image })}
            />
            <TextField
              id={`block-${block.id}-new-gallery-caption`}
              label="Caption"
              optional
              value={adding.caption}
              maxLength={MAX_CAPTION_CHARS}
              onChange={(caption) => setAdding({ ...adding, caption })}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className={EDITOR_PRIMARY_CONTROL}
              disabled={!newImage}
              onClick={() => {
                if (!newImage) return;
                const caption = adding.caption.trim();
                onChange({
                  ...block,
                  items: [
                    ...items,
                    {
                      id: nextId(),
                      image: newImage,
                      caption: caption === "" ? null : caption,
                    },
                  ],
                });
                setAdding(null);
              }}
            >
              Add to gallery
            </button>
            <button
              type="button"
              className={EDITOR_CONTROL}
              onClick={() => setAdding(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <AddItemButton
          full={items.length >= MAX_COLLECTION_ITEMS}
          onClick={() => setAdding({ image: emptyImageUseDraft(), caption: "" })}
        >
          Add gallery image
        </AddItemButton>
      )}
    </>
  );
}

function CalloutQuoteFields({
  block,
  onChange,
}: {
  block: CalloutQuoteBlock;
  onChange: OnBlockChange;
}) {
  const quoted = calloutTakesAttribution(block.variant);

  return (
    <>
      <TextAreaField
        id={`block-${block.id}-text`}
        label={quoted ? "Quote" : "Note"}
        rows={4}
        value={block.text}
        maxLength={EDITOR_FIELD_LIMITS.callout}
        error={block.text.trim() === "" ? "Add the text to show." : undefined}
        onChange={(text) => onChange({ ...block, text })}
      />
      {quoted ? (
        <TextField
          id={`block-${block.id}-attribution`}
          label="Who said it"
          optional
          value={block.attribution ?? ""}
          maxLength={EDITOR_FIELD_LIMITS.linkLabel}
          onChange={(value) =>
            onChange({ ...block, attribution: value === "" ? null : value })
          }
        />
      ) : null}
    </>
  );
}

function EmbedFields({
  block,
  onChange,
}: {
  block: EmbedBlock;
  onChange: OnBlockChange;
}) {
  return (
    <>
      <TextAreaField
        id={`block-${block.id}-url`}
        label="Link or embed code"
        rows={4}
        value={block.url}
        maxLength={EDITOR_FIELD_LIMITS.embedInput}
        hint="Paste another link or embed code to replace this one."
        error={
          parseEmbedInput(block.url)
            ? undefined
            : "Paste a full https:// link, or the embed code from Share."
        }
        onChange={(input) => {
          const parsed = parseEmbedInput(input);
          onChange({
            ...block,
            url: parsed?.url ?? input,
            ...(parsed
              ? {
                  variant: parsed.variant,
                  title: parsed.title
                    ? parsed.title.slice(0, EDITOR_FIELD_LIMITS.embedTitle)
                    : block.title,
                }
              : {}),
          });
        }}
      />
      <TextField
        id={`block-${block.id}-title`}
        label="Accessible title"
        value={block.title}
        maxLength={EDITOR_FIELD_LIMITS.embedTitle}
        hint="Says what this is to people using a screen reader."
        error={block.title.trim() === "" ? "Add a short title." : undefined}
        onChange={(title) => onChange({ ...block, title })}
      />
      <CheckboxField
        id={`block-${block.id}-show-frame`}
        label="Show HAM frame"
        checked={block.showFrame}
        hint="Turn this off to show only the provider's embed."
        onChange={(showFrame) => onChange({ ...block, showFrame })}
      />
      <EmbedNotice />
    </>
  );
}

export function EmbedNotice() {
  return (
    <p className={EDITOR_HINT}>
      Embeds connect visitors to a third-party service. Use code from a provider
      you trust.
    </p>
  );
}

function AddItemButton({
  full,
  label,
  onClick,
  children,
}: {
  full: boolean;
  /** Only where the visible words need the context spelled out. */
  label?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`${EDITOR_CONTROL} w-full`}
      disabled={full}
      aria-label={label}
      onClick={onClick}
    >
      <PlusIcon />
      {children}
    </button>
  );
}
