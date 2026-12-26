import Link from "next/link";
import type { ComponentType } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { StatusStamp } from "@/components/project-visuals";
import {
  FlappyPuffScene,
  PrintRunScene,
  PuffdleScene,
  SuipuffScene,
} from "@/components/puffcade-scenes";

/**
 * The Puffcade catalog. One metadata entry per real game; the card markup is
 * shared so listings cannot drift apart in treatment. Nothing on this page
 * imports game code — each card is a plain link to the owning route.
 */
interface PuffcadeGameListing {
  title: string;
  href: string;
  detail: string;
  description: string;
  /** What the game looks like, at a glance. Decorative. */
  Scene: ComponentType;
}

const GAME_LISTINGS: PuffcadeGameListing[] = [
  {
    title: "Flappy Puff",
    href: "/puffcade/flappy-puff",
    detail: "Arcade · 1 player",
    description:
      "Flap through toner-stack openings and keep the print run going.",
    Scene: FlappyPuffScene,
  },
  {
    title: "Puff Print Run",
    href: "/puffcade/puff-print-run",
    detail: "Arcade · 1 player",
    description:
      "Collect each letter in order. Finish the word to pull the proof and shorten your trail.",
    Scene: PrintRunScene,
  },
  {
    title: "Suipuff",
    href: "/puffcade/suipuff",
    detail: "Arcade · 1 player",
    description:
      "Drop Puffs into the tray. Matching pairs merge into bigger Puffs — just keep the pile under the line.",
    Scene: SuipuffScene,
  },
  {
    title: "Puffdle",
    href: "/puffcade/puffdle",
    detail: "Word puzzle · Daily + unlimited",
    description:
      "Decode a five-letter word in six guesses. Solve the daily puzzle or keep playing in unlimited mode.",
    Scene: PuffdleScene,
  },
];

function PuffcadeGameCard({ listing }: Readonly<{ listing: PuffcadeGameListing }>) {
  const { Scene } = listing;

  return (
    <Link
      href={listing.href}
      prefetch={false}
      aria-label={`Play ${listing.title}`}
      className="member-card group grid h-full w-full grid-rows-[auto_1fr] border-2 border-ink bg-surface text-left"
    >
      <span
        aria-hidden="true"
        className="block overflow-hidden border-b-2 border-ink bg-paper"
      >
        <Scene />
      </span>

      <span className="flex min-w-0 flex-col p-5 sm:p-7">
        <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 pb-1">
          <span className="font-display text-heading">{listing.title}</span>
          <StatusStamp status="playable" />
        </span>

        <span className="mt-2 block font-bold text-muted">
          {listing.detail}
        </span>

        <span className="mt-4 block max-w-prose leading-relaxed text-muted">
          {listing.description}
        </span>

        <span className="mt-auto inline-flex items-center gap-2 pt-6 font-bold text-interactive-blue">
          Play
          <ArrowRightIcon className="size-5 transition-transform duration-300 ease-paper group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}

export function PuffcadeGamePicker() {
  return (
    <div className="mt-14 grid gap-7 sm:mt-20 md:grid-cols-2 lg:gap-9">
      {GAME_LISTINGS.map((listing) => (
        <PuffcadeGameCard key={listing.href} listing={listing} />
      ))}
    </div>
  );
}
