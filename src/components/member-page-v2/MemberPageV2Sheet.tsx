import type { ReactNode } from "react";

import type { ResolvedMemberLook } from "@/lib/members/v2/look";

import { MemberSticker } from "./MemberSticker";
import styles from "./MemberPageV2View.module.css";

/** Class names for the list of entries, whichever element a surface uses. */
export const MEMBER_PAGE_ENTRIES_CLASS = styles.entries;
export const MEMBER_PAGE_ENTRY_CLASS = styles.entry;

/**
 * The one arrangement of a member page: profile, entries, closing sticker.
 *
 * The published page and the editor's canvas both render through it, so the
 * six header layouts exist once. `children` is the list of entries; the first
 * of them moves up beside the profile when `profileShowcase` is set.
 */
export function MemberPageV2Sheet({
  look,
  profileShowcase,
  profile,
  children,
}: Readonly<{
  look: ResolvedMemberLook;
  profileShowcase: boolean;
  profile: ReactNode;
  children?: ReactNode;
}>) {
  return (
    <div className={styles.sheet} data-cards={look.cards}>
      <div
        className={styles.layout}
        data-header={look.header}
        data-profile-showcase={profileShowcase ? "true" : undefined}
      >
        <div className={styles.profile}>
          <div className={styles.pinned}>{profile}</div>
        </div>
        {children}
      </div>
      {look.stickers.end ? (
        <div className={styles.farewell}>
          <MemberSticker id={look.stickers.end} />
        </div>
      ) : null}
    </div>
  );
}
