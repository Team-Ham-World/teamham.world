import Link from "next/link";

import { WrittenMark, WrittenMarkCopy } from "@/components/ham-writing";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/icons";
import { PuffExperience } from "@/components/puff-experience";
import { PuffPrint } from "@/components/puff-print";

import styles from "./home-cover.module.css";

/**
 * The front cover.
 *
 * HAM's own drawing is the first word of the sentence, as big as the page takes
 * it. A sheet of ink is cut into the paper on the right: the mark runs on over
 * the edge and changes colour with it, and Puff stands in the opening with her
 * feet out on the page. The footer is the back cover, cut from the same sheet.
 *
 * On a wide window everything is measured in one unit, so the composition grows
 * and shrinks as a whole and always fits. On an upright one the sheet moves
 * below the words. `home-cover.module.css` has both.
 */
export function HomeCover() {
  return (
    <section data-cover className={styles.cover}>
      <div aria-hidden="true" className={styles.slip} />

      <h1 className={`font-display ${styles.headline}`}>
        {/* The mark spells the name: BRAND.md keeps the display face away from
            the word HAM, headline included. */}
        <span data-puff-launcher className={styles.mark}>
          <WrittenMark className={styles.drawing} />
        </span>
        <span className={styles.sentence}>
          is a group of friends who make things on the internet.
        </span>
      </h1>

      <div className={styles.actions}>
        <a href="#things" className="btn btn-solid btn-lg">
          See the shelf
          <ArrowDownIcon />
        </a>
        <Link href="/members" className="btn btn-lg">
          Meet everyone
          <ArrowRightIcon />
        </Link>
      </div>

      <div aria-hidden="true" className={styles.sheet}>
        <WrittenMarkCopy className={styles.over} />
        {/* Both halves are facts stated further down the page: a private group,
            whose shelf is the public part. */}
        <p className={styles.stamp}>
          Private group,
          <br />
          public shelf
        </p>
      </div>

      <div className={styles.stand}>
        <div className={styles.room}>
          <div id="home-puff-anchor" className={styles.puff}>
            {/* She is here from the first paint; the live one takes over. */}
            <PuffPrint pose="hello" priority className={styles.still} />
          </div>
        </div>
      </div>
      <PuffExperience anchorId="home-puff-anchor" className={styles.stage} />
    </section>
  );
}
