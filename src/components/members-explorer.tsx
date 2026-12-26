"use client";

import { type ReactNode, useMemo, useState } from "react";

import { SearchIcon } from "@/components/icons";
import { MemberCard } from "@/components/member-card";
import type { MemberDirectoryItem } from "@/lib/members/model";

/** Below this many people a fourth column would only leave gaps. */
const FOUR_COLUMNS_FROM = 9;

/**
 * The directory: everyone, and a way to find one of them.
 *
 * The page's own heading comes in as children so that it stays server-rendered
 * and shares a row with the search on a wide screen.
 */
export function MembersExplorer({
  members,
  children,
}: Readonly<{ members: MemberDirectoryItem[]; children?: ReactNode }>) {
  const [query, setQuery] = useState("");
  const visibleMembers = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return members;
    return members.filter((member) =>
      `${member.displayName} ${member.blurb ?? ""}`
        .toLocaleLowerCase()
        .includes(normalized),
    );
  }, [members, query]);

  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>{children}</div>
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="member-search" className="font-bold">
              Find a member
            </label>
            <p className="text-muted tabular-nums" aria-live="polite">
              {visibleMembers.length}{" "}
              {visibleMembers.length === 1 ? "member" : "members"}
            </p>
          </div>
          <div className="relative mt-2.5">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
            <input
              id="member-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name or introduction"
              className="min-h-13 w-full border-2 border-ink bg-surface py-3 pr-4 pl-12 text-base shadow-[4px_4px_0_0_var(--color-ink)] transition-shadow placeholder:text-muted focus:shadow-[4px_4px_0_0_var(--color-interactive-blue)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {visibleMembers.length > 0 ? (
        <ul
          className={`mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 ${members.length >= FOUR_COLUMNS_FROM ? "xl:grid-cols-4" : ""}`}
        >
          {visibleMembers.map((member) => (
            <li key={member.slug}>
              <MemberCard member={member} layout="poster" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-12 max-w-xl border-2 border-dashed border-muted p-6 sm:mt-16 sm:p-8">
          <p className="font-display text-heading">No match in this pile.</p>
          <p className="mt-3 text-muted">
            Try a shorter name or clear the search.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="btn mt-6"
          >
            Clear the search
          </button>
        </div>
      )}
    </>
  );
}
