"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import { WarningIcon } from "@/components/icons";
import { memberAssetPath } from "@/lib/members/assets/widths";
import type { MemberImageRef } from "@/lib/members/v2/document";
import {
  MAX_IMAGE_ALT_CHARS,
  MAX_READY_ASSETS,
} from "@/lib/members/v2/limits";

import type { EditorAsset, ReadyEditorAsset } from "./asset-api";
import {
  buildReadyImageRef,
  canUploadReadyAsset,
  imageRefToDraft,
  isReadyAssetId,
  readyEditorAssets,
  type ImageUseDraft,
} from "./asset-model";
import {
  newUploadJob,
  uploadMemberImage,
  type MemberUploadInterrupted,
  type MemberUploadJob,
} from "./asset-upload";
import {
  CheckboxField,
  EDITOR_CONTROL,
  EDITOR_HINT,
  EDITOR_LABEL,
  EDITOR_PRIMARY_CONTROL,
  FieldError,
  TextAreaField,
} from "./editor-controls";
import { UploadIcon } from "./editor-icons";

/**
 * Where a picker may send a new picture. The editor provides it once; without
 * it a picker only offers what is already in the library.
 */
const ImageUploadContext = createContext<{
  slug: string;
  onAssetsChange: Dispatch<SetStateAction<EditorAsset[]>>;
} | null>(null);

export const ImageUploadProvider = ImageUploadContext.Provider;

export function emptyImageUseDraft(): ImageUseDraft {
  return { assetId: "", alt: "", decorative: false };
}

/** Edits a picture that is already on the page. */
export function ImageReferenceFields({
  idPrefix,
  image,
  assets,
  onChange,
}: {
  idPrefix: string;
  image: MemberImageRef;
  assets: readonly EditorAsset[];
  onChange: (image: MemberImageRef) => void;
}) {
  const controlledDraft = imageRefToDraft(image);
  const [transient, setTransient] = useState<{
    source: ImageUseDraft;
    draft: ImageUseDraft;
  } | null>(null);
  const draft =
    transient && imageUseDraftsEqual(transient.source, controlledDraft)
      ? transient.draft
      : controlledDraft;

  return (
    <ImageDraftFields
      idPrefix={idPrefix}
      draft={draft}
      assets={assets}
      onChange={(next) => {
        const committed = buildReadyImageRef(next, assets);
        if (committed) {
          setTransient(null);
          onChange(committed);
          return;
        }
        setTransient({ source: controlledDraft, draft: next });
      }}
    />
  );
}

function imageUseDraftsEqual(
  left: ImageUseDraft,
  right: ImageUseDraft,
): boolean {
  return (
    left.assetId === right.assetId &&
    left.alt === right.alt &&
    left.decorative === right.decorative
  );
}

/**
 * A place that holds one picture or none: the portrait, the cover, artwork.
 *
 * A new picture is put together here and only reaches the page once it is
 * complete, so the page never holds half of one.
 */
export function OptionalImageFields({
  id,
  newId,
  image,
  assets,
  onChange,
  labels,
}: {
  id: string;
  newId: string;
  image: MemberImageRef | null;
  assets: readonly EditorAsset[];
  onChange: (image: MemberImageRef | null) => void;
  labels: { add: string; use: string; remove: string };
}) {
  const [draft, setDraft] = useState<ImageUseDraft | null>(null);

  if (image) {
    return (
      <div className="space-y-5">
        <ImageReferenceFields
          idPrefix={id}
          image={image}
          assets={assets}
          onChange={onChange}
        />
        <button
          type="button"
          className={EDITOR_CONTROL}
          onClick={() => onChange(null)}
        >
          {labels.remove}
        </button>
      </div>
    );
  }

  if (!draft) {
    return (
      <button
        id={`${newId}-add`}
        type="button"
        className={EDITOR_CONTROL}
        onClick={() => setDraft(emptyImageUseDraft())}
      >
        {labels.add}
      </button>
    );
  }

  const ready = buildReadyImageRef(draft, assets);
  return (
    <div className="border border-dashed border-ink/55 p-4">
      <ImageDraftFields
        idPrefix={newId}
        draft={draft}
        assets={assets}
        onChange={setDraft}
      />
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className={EDITOR_PRIMARY_CONTROL}
          disabled={!ready}
          onClick={() => {
            if (!ready) return;
            onChange(ready);
            setDraft(null);
          }}
        >
          {labels.use}
        </button>
        <button
          type="button"
          className={EDITOR_CONTROL}
          onClick={() => setDraft(null)}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * Which picture, and what it shows. The caller decides when to commit;
 * pending pictures and missing descriptions never escape through this API.
 */
export function ImageDraftFields({
  idPrefix,
  draft,
  assets,
  onChange,
}: {
  idPrefix: string;
  draft: ImageUseDraft;
  assets: readonly EditorAsset[];
  onChange: (draft: ImageUseDraft) => void;
}) {
  const chosen = draft.assetId !== "";

  return (
    <div className="space-y-5">
      <ImagePicker
        id={`${idPrefix}-asset`}
        assets={assets}
        assetId={draft.assetId}
        onPick={(assetId) => onChange({ ...draft, assetId })}
      />

      {!draft.decorative ? (
        <TextAreaField
          id={`${idPrefix}-alt`}
          label="Describe the picture"
          rows={2}
          value={draft.alt}
          maxLength={MAX_IMAGE_ALT_CHARS}
          hint="Read out to people who cannot see it. Say what matters, not every detail."
          error={
            chosen && draft.alt.trim() === ""
              ? "Describe the picture, or mark it as decoration."
              : undefined
          }
          onChange={(alt) => onChange({ ...draft, alt })}
        />
      ) : null}

      <CheckboxField
        id={`${idPrefix}-decorative`}
        label="Only decoration, nothing to describe"
        checked={draft.decorative}
        onChange={(decorative) =>
          onChange({
            ...draft,
            decorative,
            alt: decorative ? "" : draft.alt,
          })
        }
      />
    </div>
  );
}

/**
 * Shows the chosen picture, and the whole library only while choosing. A
 * gallery of twelve would otherwise print the library twelve times.
 */
function ImagePicker({
  id,
  assets,
  assetId,
  onPick,
}: {
  id: string;
  assets: readonly EditorAsset[];
  assetId: string;
  onPick: (assetId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [justPicked, setJustPicked] = useState(false);
  const ready = readyEditorAssets(assets);
  const selected = ready.find((asset) => asset.assetId === assetId) ?? null;

  function pick(next: string): void {
    onPick(next);
    setOpen(false);
    setJustPicked(true);
  }

  if (selected && !open) {
    return (
      <div className="flex min-w-0 items-center gap-4">
        <Thumbnail asset={selected} className="size-20 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {selected.width} × {selected.height}
          </p>
          <button
            id={id}
            type="button"
            // Picking takes the pressed button away, so focus follows here.
            autoFocus={justPicked}
            className={`${EDITOR_CONTROL} mt-2`}
            onClick={() => setOpen(true)}
          >
            Change picture
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id={id}
      role="group"
      aria-label="Choose a picture"
      tabIndex={-1}
      className="min-w-0"
    >
      <p aria-hidden="true" className={EDITOR_LABEL}>
        Choose a picture
      </p>
      {assetId !== "" && !selected ? (
        <FieldError message="This picture is no longer in your library. Choose another one." />
      ) : null}
      {ready.length > 0 ? (
        <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
          {ready.map((asset, index) => (
            <li key={asset.assetId}>
              <button
                id={`${id}-${asset.assetId}`}
                type="button"
                aria-pressed={asset.assetId === assetId}
                aria-label={`Image ${index + 1}, ${asset.width} × ${asset.height}`}
                className="block w-full border border-ink/25 bg-surface p-1 transition-colors hover:border-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-interactive-blue aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
                onClick={() => pick(asset.assetId)}
              >
                <Thumbnail asset={asset} className="aspect-square w-full" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={EDITOR_HINT}>Your library has no pictures yet.</p>
      )}
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <PictureUpload assets={assets} onReady={pick} />
        {selected ? (
          <button
            type="button"
            className={EDITOR_CONTROL}
            onClick={() => setOpen(false)}
          >
            Keep this one
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Takes a new picture into the library and hands it over once it is ready. */
function PictureUpload({
  assets,
  onReady,
}: {
  assets: readonly EditorAsset[];
  onReady: (assetId: string) => void;
}) {
  const library = useContext(ImageUploadContext);
  const [progress, setProgress] = useState<string | null>(null);
  const [stopped, setStopped] = useState<MemberUploadInterrupted | null>(null);
  const [uploadedId, setUploadedId] = useState<string | null>(null);
  const handedOverId = useRef<string | null>(null);

  // The library learns about the picture a render later than the upload does.
  useEffect(() => {
    if (!uploadedId || handedOverId.current === uploadedId) return;
    if (!isReadyAssetId(assets, uploadedId)) return;
    handedOverId.current = uploadedId;
    onReady(uploadedId);
  }, [assets, onReady, uploadedId]);

  if (!library) return null;
  if (!canUploadReadyAsset(assets)) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        Your library is full at {MAX_READY_ASSETS} pictures. Delete one under
        Images to make room.
      </p>
    );
  }

  async function run(job: MemberUploadJob): Promise<void> {
    if (!library) return;
    setStopped(null);
    setProgress(`Preparing ${job.fileName}…`);
    try {
      const picture = await uploadMemberImage(job, {
        ...library,
        onProgress: setProgress,
      });
      setUploadedId(picture.assetId);
    } catch (error) {
      setStopped(error as MemberUploadInterrupted);
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="min-w-0">
      <UploadButton
        disabled={progress !== null}
        onFile={(file) => void run(newUploadJob(file))}
      >
        Upload a picture
      </UploadButton>
      <p role="status" aria-live="polite" className="text-sm text-muted">
        {progress ? <span className="mt-2 block">{progress}</span> : null}
      </p>
      {stopped ? (
        <div role="alert" className="mt-2 text-sm font-bold">
          <p className="flex items-start gap-2">
            <WarningIcon className="mt-px size-5 text-decorative-red" />
            <span>{stopped.message}</span>
          </p>
          <button
            type="button"
            className={`${EDITOR_CONTROL} mt-2`}
            onClick={() => void run(stopped.job)}
          >
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** A file field that looks like every other button. */
export function UploadButton({
  id,
  disabled = false,
  onFile,
  className = "",
  children,
}: {
  id?: string;
  disabled?: boolean;
  onFile: (file: File) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`${EDITOR_CONTROL} relative cursor-pointer has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-interactive-blue ${className}`}
    >
      <UploadIcon />
      {children}
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        disabled={disabled}
        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file may be chosen twice in a row.
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

export function Thumbnail({
  asset,
  className = "",
}: {
  asset: ReadyEditorAsset;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={memberAssetPath(asset.assetId, 320)}
      alt=""
      width={asset.width}
      height={asset.height}
      loading="lazy"
      decoding="async"
      className={`block bg-surface object-cover ${className}`}
    />
  );
}
