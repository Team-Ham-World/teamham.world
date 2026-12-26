import type { Dispatch, SetStateAction } from "react";

import {
  MemberAssetApiError,
  allocateMemberPageAsset,
  finalizeMemberPageAsset,
  putMemberPageAsset,
  type EditorAsset,
  type FinalizedEditorAsset,
  type MemberAssetAllocation,
} from "./asset-api";
import { finalizedAssetToEditorAsset, upsertEditorAsset } from "./asset-model";
import {
  MemberImageNormalizationError,
  normalizeMemberImage,
  type NormalizedMemberImage,
} from "./image-normalization";

/** One picture on its way in, and how far it got. */
export interface MemberUploadJob {
  source: Blob;
  fileName: string;
  normalized?: NormalizedMemberImage;
  allocation?: MemberAssetAllocation;
  resumeAt: "normalize" | "allocate" | "put" | "finalize";
}

/** Stopped halfway. `job` picks up from the last step that worked. */
export class MemberUploadInterrupted extends Error {
  constructor(
    readonly job: MemberUploadJob,
    readonly reason: unknown,
    /** The server no longer knows the reserved place, so the list is stale. */
    readonly reservationLost: boolean,
  ) {
    super(assetErrorMessage(reason));
    this.name = "MemberUploadInterrupted";
  }
}

export function newUploadJob(file: File): MemberUploadJob {
  return {
    source: file,
    fileName: file.name || "Selected image",
    resumeAt: "normalize",
  };
}

/**
 * Prepares, uploads and verifies one picture.
 *
 * The page's list of pictures is updated on the way: the picture shows up as
 * pending once it has a place, and as ready once the server has checked it.
 */
export async function uploadMemberImage(
  job: MemberUploadJob,
  {
    slug,
    onAssetsChange,
    onProgress,
  }: {
    slug: string;
    onAssetsChange: Dispatch<SetStateAction<EditorAsset[]>>;
    onProgress?: (message: string) => void;
  },
): Promise<FinalizedEditorAsset> {
  let current = job;
  try {
    let normalized = current.normalized;
    if (!normalized || current.resumeAt === "normalize") {
      onProgress?.(`Preparing ${current.fileName} in the browser…`);
      normalized = await normalizeMemberImage(current.source);
      current = {
        ...current,
        normalized,
        allocation: undefined,
        resumeAt: "allocate",
      };
    }

    let allocation = current.allocation;
    if (
      !allocation ||
      current.resumeAt === "allocate" ||
      Date.parse(allocation.expiresAt) <= Date.now()
    ) {
      onProgress?.(`Reserving storage for ${current.fileName}…`);
      allocation = await allocateMemberPageAsset({
        slug,
        mimeType: normalized.mimeType,
        byteSize: normalized.blob.size,
      });
      const pending: EditorAsset = {
        assetId: allocation.assetId,
        status: "pending",
        mimeType: null,
        width: null,
        height: null,
        createdAt: new Date().toISOString(),
        readyAt: null,
        verifiedAt: null,
        pendingExpiresAt: allocation.expiresAt,
      };
      onAssetsChange((assets) => upsertEditorAsset(assets, pending));
      current = { ...current, allocation, resumeAt: "put" };
    }

    if (current.resumeAt === "put") {
      onProgress?.(`Uploading the prepared copy of ${current.fileName}…`);
      await putMemberPageAsset(allocation, normalized.blob);
      current = { ...current, allocation, resumeAt: "finalize" };
    }

    onProgress?.(`Checking ${current.fileName} before it becomes ready…`);
    const finalized = await finalizeMemberPageAsset(slug, allocation.assetId);
    onAssetsChange((assets) =>
      upsertEditorAsset(
        assets,
        finalizedAssetToEditorAsset(
          finalized,
          assets.find((asset) => asset.assetId === finalized.assetId),
        ),
      ),
    );
    return finalized;
  } catch (reason) {
    const reservationLost =
      reason instanceof MemberAssetApiError &&
      (reason.code === "invalid_asset" || reason.code === "not_found");
    throw new MemberUploadInterrupted(
      reservationLost
        ? { ...current, allocation: undefined, resumeAt: "allocate" }
        : current,
      reason,
      reservationLost,
    );
  }
}

/** Known problems in their own words; anything else in general ones. */
export function assetErrorMessage(error: unknown): string {
  if (
    error instanceof MemberAssetApiError ||
    error instanceof MemberImageNormalizationError ||
    error instanceof MemberUploadInterrupted
  ) {
    return error.message;
  }
  return "The image operation did not finish. Your page is unchanged; try again.";
}
