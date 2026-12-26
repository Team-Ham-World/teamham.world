import type { AssetMetadata } from "@/components/member-page-v2";
import {
  autosaveMemberPageV2Action,
  publishMemberPageV2Action,
  resetMemberPageV2Action,
  unpublishMemberPageV2Action,
} from "@/app/m/[member]/v2-actions";
import type { OwnedMemberPageDraftV2 } from "@/lib/members/v2/dal";
import type { ResolvedMemberThemeAccent } from "@/lib/members/v2/themes";

import type { EditorAsset } from "./asset-api";
import { MemberPageEditorLazy } from "./editor-shell-lazy";

/**
 * Server boundary between the owner route and the client editor.
 *
 * The route reaches this module through a dynamic import taken only on the
 * owner-and-editing branch, so a visitor's render never runs any of it.
 * `MemberPageEditorLazy` does the same for the browser: the editor's script and
 * styles are separate files that a visitor never downloads.
 */
export default function MemberPageEditorMount({
  draft,
  theme,
  assetMetadata,
  initialAssets,
}: {
  draft: OwnedMemberPageDraftV2;
  theme: ResolvedMemberThemeAccent;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
  initialAssets: readonly EditorAsset[];
}) {
  return (
    <MemberPageEditorLazy
      slug={draft.slug}
      initialDocument={draft.draft}
      initialDraftRev={draft.draftRev}
      initialIsPublished={draft.isPublished}
      initialModerationHold={draft.moderationHold}
      initialHasPublishedSnapshot={draft.hasPublishedSnapshot}
      theme={theme}
      assetMetadata={assetMetadata}
      initialAssets={initialAssets}
      actions={{
        autosave: autosaveMemberPageV2Action,
        publish: publishMemberPageV2Action,
        unpublish: unpublishMemberPageV2Action,
        reset: resetMemberPageV2Action,
        // The loaded publication generation; the unpublish guard compares
        // the presented token against the stored `published_at` boundary.
        initialPublishedAt: draft.publishedAt,
      }}
    />
  );
}
