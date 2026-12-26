"use client";

import { useState, type Dispatch, type SetStateAction } from "react";

import { WarningIcon } from "@/components/icons";
import { MAX_READY_ASSETS } from "@/lib/members/v2/limits";

import {
  MemberAssetApiError,
  deleteMemberPageAsset,
  finalizeMemberPageAsset,
  listMemberPageAssets,
  type EditorAsset,
} from "./asset-api";
import {
  canUploadReadyAsset,
  finalizedAssetToEditorAsset,
  readyAssetCount,
  upsertEditorAsset,
} from "./asset-model";
import {
  assetErrorMessage,
  newUploadJob,
  uploadMemberImage,
  type MemberUploadInterrupted,
  type MemberUploadJob,
} from "./asset-upload";
import {
  EDITOR_CONTROL,
  EDITOR_HINT,
  EDITOR_ICON_CONTROL,
} from "./editor-controls";
import { TrashIcon } from "./editor-icons";
import { Thumbnail, UploadButton } from "./image-fields";

/** Every picture that belongs to this page, whether or not it is on it. */
export function AssetLibrary({
  slug,
  assets,
  referencedAssetIds,
  onAssetsChange,
  confirmDelete = defaultConfirmDelete,
}: {
  slug: string;
  assets: readonly EditorAsset[];
  referencedAssetIds: ReadonlySet<string>;
  onAssetsChange: Dispatch<SetStateAction<EditorAsset[]>>;
  confirmDelete?: (message: string) => boolean;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyAssetId, setBusyAssetId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failedUpload, setFailedUpload] = useState<MemberUploadJob | null>(null);
  const readyCount = readyAssetCount(assets);
  const pendingCount = assets.length - readyCount;
  const atQuota = !canUploadReadyAsset(assets);

  async function refresh(): Promise<void> {
    setRefreshing(true);
    setError(null);
    try {
      const latest = await listMemberPageAssets(slug);
      onAssetsChange(latest);
      const ready = readyAssetCount(latest);
      setMessage(
        latest.length === 0
          ? "The library is empty."
          : `Library refreshed. ${ready} ready, ${latest.length - ready} pending.`,
      );
    } catch (refreshError) {
      setError(assetErrorMessage(refreshError));
      setMessage("The library could not be refreshed.");
    } finally {
      setRefreshing(false);
    }
  }

  async function runUpload(job: MemberUploadJob): Promise<void> {
    if (atQuota) {
      setError(
        `This page already has ${MAX_READY_ASSETS} ready images. Delete an unused image before uploading another.`,
      );
      return;
    }

    setUploading(true);
    setError(null);
    setFailedUpload(null);
    try {
      const ready = await uploadMemberImage(job, {
        slug,
        onAssetsChange,
        onProgress: setMessage,
      });
      setMessage(`${job.fileName} is ready at ${ready.width} × ${ready.height}.`);
    } catch (reason) {
      const stopped = reason as MemberUploadInterrupted;
      setFailedUpload(stopped.job);
      setError(stopped.message);
      setMessage(`${job.fileName} is not ready yet.`);
      if (stopped.reservationLost) void refresh();
    } finally {
      setUploading(false);
    }
  }

  async function retryPending(assetId: string): Promise<void> {
    setBusyAssetId(assetId);
    setError(null);
    setMessage("Checking the pending upload again…");
    try {
      const finalized = await finalizeMemberPageAsset(slug, assetId);
      onAssetsChange((currentAssets) => {
        const previous = currentAssets.find(
          (asset) => asset.assetId === finalized.assetId,
        );
        return upsertEditorAsset(
          currentAssets,
          finalizedAssetToEditorAsset(finalized, previous),
        );
      });
      setMessage(
        `The image is ready at ${finalized.width} × ${finalized.height}.`,
      );
    } catch (pendingError) {
      setError(assetErrorMessage(pendingError));
      setMessage("The pending upload could not become ready.");
      if (
        pendingError instanceof MemberAssetApiError &&
        (pendingError.code === "invalid_asset" || pendingError.code === "not_found")
      ) {
        void refresh();
      }
    } finally {
      setBusyAssetId(null);
    }
  }

  async function removeAsset(asset: EditorAsset): Promise<void> {
    const warning = referencedAssetIds.has(asset.assetId)
      ? "This image appears in the current draft. The server checks both the saved draft and the last published snapshot, and refuses deletion while either one still references it. Check anyway?"
      : "Delete this stored image? The server will still refuse if the saved draft or the last published snapshot references it.";
    if (!confirmDelete(warning)) return;

    setBusyAssetId(asset.assetId);
    setError(null);
    setMessage("Checking whether the image is safe to delete…");
    try {
      await deleteMemberPageAsset(slug, asset.assetId);
      onAssetsChange((currentAssets) =>
        currentAssets.filter((entry) => entry.assetId !== asset.assetId),
      );
      setMessage("Stored image deleted. The page document was not changed.");
    } catch (deleteError) {
      // MemberAssetApiError builds asset_referenced copy from the server's
      // reference classification (draft / published / both), so the plain
      // message already names the last published snapshot when relevant.
      setError(assetErrorMessage(deleteError));
      setMessage("The stored image was not deleted.");
    } finally {
      setBusyAssetId(null);
    }
  }

  return (
    <section aria-labelledby="asset-library-heading" className="min-w-0 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id="asset-library-heading" className="text-base font-bold">
          Your pictures
        </h3>
        <p className="text-sm text-muted">
          {readyCount} of {MAX_READY_ASSETS}
          {pendingCount > 0 ? `, ${pendingCount} pending` : ""}
        </p>
      </div>
      <p className={EDITOR_HINT}>
        JPEG, PNG, WebP or AVIF, up to 5 MB. Large pictures are made smaller and
        hidden data such as the place they were taken is removed before they
        leave this device.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <UploadButton
          id="asset-library-upload"
          disabled={uploading || refreshing || atQuota}
          className="flex-1"
          onFile={(file) => void runUpload(newUploadJob(file))}
        >
          Upload an image
        </UploadButton>
        <button
          type="button"
          className={EDITOR_CONTROL}
          disabled={refreshing || uploading}
          onClick={() => void refresh()}
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <p aria-live="polite" role="status" className="text-sm text-ink">
        {message ? <span className="mt-3 block">{message}</span> : null}
      </p>
      {error ? (
        <p
          role="alert"
          className="mt-2 flex items-start gap-2 text-sm font-bold text-ink"
        >
          <WarningIcon className="mt-px size-5 text-decorative-red" />
          <span>{error}</span>
        </p>
      ) : null}
      {failedUpload ? (
        <button
          type="button"
          className={`${EDITOR_CONTROL} mt-3 w-full`}
          disabled={uploading}
          onClick={() => void runUpload(failedUpload)}
        >
          Retry upload of {failedUpload.fileName}
        </button>
      ) : null}

      {assets.length === 0 ? (
        <p className="mt-5 border border-dashed border-ink/55 p-4 text-sm leading-relaxed text-muted">
          Nothing here yet. Pictures you upload can be your portrait, your
          cover, artwork for a project, or part of a gallery.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
          {assets.map((asset, index) => (
            <li key={asset.assetId} className="min-w-0">
              <div className="relative">
                {asset.status === "ready" ? (
                  <Thumbnail
                    asset={asset}
                    className="aspect-[4/3] w-full border border-ink/45"
                  />
                ) : (
                  <p className="grid aspect-[4/3] w-full place-items-center border border-dashed border-ink/55 p-2 text-center text-xs leading-snug text-muted">
                    Not checked yet
                  </p>
                )}
                {/* A picture in use cannot be deleted, so it says so instead. */}
                {referencedAssetIds.has(asset.assetId) ? (
                  <span className="absolute bottom-0 left-0 bg-ink px-1.5 py-0.5 text-xs font-bold text-paper">
                    On your page
                  </span>
                ) : null}
              </div>
              <div className="mt-1 flex items-center justify-between gap-1">
                <span className="min-w-0 truncate text-xs text-muted">
                  {asset.status === "ready"
                    ? `${asset.width} × ${asset.height}`
                    : "Pending"}
                </span>
                <button
                  type="button"
                  aria-label={`Delete stored image ${index + 1}`}
                  className={`${EDITOR_ICON_CONTROL} border-transparent bg-transparent`}
                  disabled={busyAssetId !== null}
                  onClick={() => void removeAsset(asset)}
                >
                  <TrashIcon />
                </button>
              </div>
              {asset.status === "pending" ? (
                <button
                  type="button"
                  className={`${EDITOR_CONTROL} w-full`}
                  disabled={busyAssetId !== null}
                  onClick={() => void retryPending(asset.assetId)}
                >
                  {busyAssetId === asset.assetId ? "Checking…" : "Retry check"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function defaultConfirmDelete(message: string): boolean {
  return typeof window !== "undefined" && window.confirm(message);
}
