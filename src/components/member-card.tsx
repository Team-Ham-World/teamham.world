import Link from "next/link";
import type { CSSProperties } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { measureName } from "@/components/member-page-v2/frame/name-measure";
import { Squiggle } from "@/components/squiggle";
import { memberAssetPath } from "@/lib/members/assets/widths";
import type { MemberDirectoryItem } from "@/lib/members/model";
import { memberPath } from "@/lib/site";

/**
 * A member's colours as the site's own colour tokens, for everything inside one
 * card. The card's edge and shadow stay in the ink of the page it lies on. The
 * values come from the reviewed theme registry, never from a member.
 */
function paletteStyle(
  palette: MemberDirectoryItem["palette"],
): CSSProperties | undefined {
  if (!palette) return undefined;
  return {
    "--color-paper": palette.paper,
    "--color-ink": palette.ink,
    "--color-border": palette.border,
    "--color-muted": palette.muted,
    "--color-surface": palette.surface,
    "--color-decorative-red": palette.decorativeRed,
    "--color-interactive-blue": palette.interactiveBlue,
  } as CSSProperties;
}

/**
 * One member, dressed as their own page: a small cutting of it rather than a
 * uniform tile. The whole card is the link.
 *
 * `row` keeps the picture beside the words, for a short list; `poster` stacks
 * them, for the full directory. On a phone both are rows, so ten people are a
 * short scroll rather than ten screens.
 */
export function MemberCard({
  member,
  layout,
}: Readonly<{ member: MemberDirectoryItem; layout: "row" | "poster" }>) {
  const isPoster = layout === "poster";

  return (
    <Link
      href={memberPath(member.slug)}
      style={paletteStyle(member.palette)}
      className={`member-card group grid h-full grid-cols-[6.25rem_minmax(0,1fr)] bg-paper text-ink min-[24rem]:grid-cols-[7.5rem_minmax(0,1fr)] ${
        isPoster
          ? "sm:grid-cols-1 sm:grid-rows-[auto_minmax(0,1fr)]"
          : "sm:grid-cols-[minmax(7.5rem,38%)_minmax(0,1fr)]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative flex min-h-32 items-center justify-center overflow-hidden border-r-2 border-ink bg-surface ${
          isPoster
            ? "sm:aspect-square sm:border-r-0 sm:border-b-2"
            : "sm:min-h-44"
        }`}
      >
        {member.portraitAssetId ? (
          // Decorative here: the name beside it says who this is. Never
          // proxied through an image cache, so a removed portrait is gone.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={memberAssetPath(member.portraitAssetId, 640)}
            srcSet={`${memberAssetPath(member.portraitAssetId, 320)} 320w, ${memberAssetPath(member.portraitAssetId, 640)} 640w`}
            sizes={
              isPoster
                ? "(min-width: 80rem) 20rem, (min-width: 40rem) 45vw, 120px"
                : "(min-width: 64rem) 11rem, (min-width: 40rem) 18vw, 120px"
            }
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-paper group-hover:scale-[1.04]"
          />
        ) : (
          <span
            className={`font-display leading-none text-decorative-red ${isPoster ? "text-6xl sm:text-[9rem]" : "text-6xl sm:text-7xl"}`}
          >
            {[...member.displayName][0]?.toLocaleUpperCase()}
          </span>
        )}
      </span>

      <span className="@container flex min-w-0 flex-col p-4 sm:p-5">
        <span
          style={
            {
              "--name-ems": measureName(member.displayName, "plain").word,
            } as CSSProperties
          }
          className={`member-card-name font-display relative w-fit max-w-full wrap-anywhere ${isPoster ? "sm:[--name-max:var(--text-heading)]" : ""}`}
        >
          <span className="line-clamp-4">{member.displayName}</span>
          <Squiggle
            draw="never"
            className="absolute -bottom-1.5 left-0 h-1.5 w-full"
          />
        </span>
        {member.blurb ? (
          <span className="mt-3.5 line-clamp-2 leading-snug text-muted sm:line-clamp-3">
            {member.blurb}
          </span>
        ) : null}
        <span className="mt-auto flex justify-end pt-3 text-interactive-blue">
          <ArrowRightIcon className="size-6 transition-transform duration-300 ease-paper group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}
