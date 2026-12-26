"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { MemberCard } from "@/components/member-card";
import { Squiggle } from "@/components/squiggle";
import type { MemberDirectoryItem } from "@/lib/members/model";

/** Five members and the way to the rest fill a grid of two or three columns. */
const PREVIEW_SIZE = 5;

/**
 * The closing tile takes whatever the last row has left, so no number of
 * members leaves a hole in the grid. Keyed by how many cards are already on
 * that row, at two and at three columns.
 */
const TILE_SPAN_TWO = ["sm:col-span-2", ""] as const;
const TILE_SPAN_THREE = [
  "lg:col-span-3",
  "lg:col-span-2",
  "lg:col-span-1",
] as const;

const PALETTE_KEYS = [
  "paper",
  "ink",
  "border",
  "muted",
  "surface",
  "decorativeRed",
  "interactiveBlue",
] as const;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Null keeps the card in HAM's colours; only plain hex ever becomes a style. */
function parsePalette(data: unknown): MemberDirectoryItem["palette"] {
  if (typeof data !== "object" || data === null) return null;
  const values = data as Record<string, unknown>;
  const parsed: Partial<NonNullable<MemberDirectoryItem["palette"]>> = {};
  for (const key of PALETTE_KEYS) {
    const value = values[key];
    if (typeof value !== "string" || !HEX_COLOR.test(value)) return null;
    Object.assign(parsed, { [key]: value });
  }
  return parsed as NonNullable<MemberDirectoryItem["palette"]>;
}

function parseDirectory(data: unknown): MemberDirectoryItem[] | null {
  if (typeof data !== "object" || data === null) return null;
  const members = (data as Record<string, unknown>).members;
  if (!Array.isArray(members)) return null;
  const parsed: MemberDirectoryItem[] = [];
  for (const member of members) {
    if (typeof member !== "object" || member === null) return null;
    const row = member as Record<string, unknown>;
    if (
      typeof row.slug !== "string" ||
      typeof row.displayName !== "string" ||
      (row.blurb !== null && typeof row.blurb !== "string")
    ) {
      return null;
    }
    parsed.push({
      slug: row.slug,
      displayName: row.displayName,
      blurb: row.blurb as string | null,
      palette: parsePalette(row.palette),
      portraitAssetId:
        typeof row.portraitAssetId === "string" ? row.portraitAssetId : null,
    });
  }
  return parsed;
}

/** Keeps the homepage static while progressively loading its public preview. */
export function MemberDirectory() {
  const [members, setMembers] = useState<MemberDirectoryItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadMembers() {
      try {
        const response = await fetch("/api/members", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const parsed = parseDirectory(await response.json());
        if (parsed) setMembers(parsed);
      } catch {
        // The public homepage remains complete without a member preview.
      }
    }
    loadMembers();
    return () => controller.abort();
  }, []);

  if (members.length === 0) return null;
  const preview = members.slice(0, PREVIEW_SIZE);

  return (
    <section
      id="who"
      aria-labelledby="who-heading"
      className="mt-28 scroll-mt-10 sm:mt-40"
    >
      <h2
        id="who-heading"
        className="font-display relative w-fit text-title"
      >
        Who
        <Squiggle />
      </h2>

      <ul className="mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3">
        {preview.map((member) => (
          <li key={member.slug}>
            <MemberCard member={member} layout="row" />
          </li>
        ))}
        <li
          className={`${TILE_SPAN_TWO[preview.length % 2]} ${TILE_SPAN_THREE[preview.length % 3]}`}
        >
          <Link
            href="/members"
            className="member-card group flex h-full min-h-32 items-end justify-between gap-4 border-2 border-ink bg-ink p-5 text-paper"
          >
            <span className="font-display text-heading">Meet everyone</span>
            <ArrowRightIcon className="mb-1 size-9 transition-transform duration-300 ease-paper group-hover:translate-x-1.5" />
          </Link>
        </li>
      </ul>
    </section>
  );
}
