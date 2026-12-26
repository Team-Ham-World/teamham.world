import type { MemberBlockRowRatio } from "@/lib/members/v2/document";

import styles from "../MemberPageV2View.module.css";

/**
 * The one grid frame for a two-block row.
 *
 * Public body and editor canvas render rows through this component, so the
 * three ratios and the width at which a row falls apart into two blocks live
 * in a single place. Each cell carries `min-width: 0` so wide media and long
 * prose cannot force a column past the page. Once the cells become a
 * horizontal pair, they center against the row's taller block instead of both
 * hanging from the top edge.
 */
export function MemberPageV2EntryFrame({
  ratio,
  left,
  right,
}: {
  ratio: MemberBlockRowRatio;
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <div className={styles.row} data-member-row-ratio={ratio}>
      <div className={styles.cell}>{left}</div>
      <div className={styles.cell}>{right}</div>
    </div>
  );
}
