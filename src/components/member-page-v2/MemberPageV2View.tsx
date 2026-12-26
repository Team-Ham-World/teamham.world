import type {
  MemberPageDocumentV2,
} from "@/lib/members/v2/document";
import { resolveMemberLook } from "@/lib/members/v2/look";
import type { ResolvedMemberThemeAccent } from "@/lib/members/v2/themes";

import { MemberPageV2Frame } from "./frame/MemberPageV2Frame";
import { MemberPageV2Body } from "./blocks/MemberPageV2Body";
import { MemberPageThemeStyle } from "./MemberPageThemeStyle";
import { MemberPageV2Sheet } from "./MemberPageV2Sheet";
import { memberThemeStyle } from "./member-theme-presentation";
import { composeMemberPageV2Layout } from "./page-composition";
import styles from "./MemberPageV2View.module.css";

export interface AssetMetadata {
  width: number;
  height: number;
  mimeType: string;
}

export interface MemberPageV2ViewProps {
  document: MemberPageDocumentV2;
  theme: ResolvedMemberThemeAccent;
  assetMetadata: ReadonlyMap<string, AssetMetadata>;
}

/**
 * Server-renderable V2 member page view.
 *
 * Renders only published documents; no editor, autosave, TipTap, dnd-kit,
 * upload, or auth dependencies. Member uploads use same-origin
 * `/member-assets/<assetId>` sources; HAM projects use the reviewed catalog.
 */
export function MemberPageV2View({
  document,
  theme,
  assetMetadata,
}: MemberPageV2ViewProps) {
  const { layout, headerSlotBlock } = composeMemberPageV2Layout(document);
  const look = resolveMemberLook(document.frame.look, theme.pattern);

  return (
    <div
      className={`${styles.container} ${styles.themeSurface}`}
      data-member-theme-surface="true"
      data-theme-scope="page"
      data-theme-id={theme.themeId}
      data-accent-id={theme.accentId}
      data-pattern={look.pattern}
      data-member-layout={layout}
      style={memberThemeStyle(theme)}
    >
      <MemberPageThemeStyle theme={theme} />
      <MemberPageV2Sheet
        look={look}
        profileShowcase={headerSlotBlock !== null}
        profile={
          <MemberPageV2Frame
            frame={document.frame}
            look={look}
            assetMetadata={assetMetadata}
          />
        }
      >
        {document.blocks.length > 0 ? (
          <MemberPageV2Body
            entries={document.blocks}
            assetMetadata={assetMetadata}
            headerSlot={headerSlotBlock !== null}
          />
        ) : null}
      </MemberPageV2Sheet>
    </div>
  );
}
