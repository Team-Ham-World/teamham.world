"use client";

import { useEffect, useState } from "react";

/**
 * Sign-in control for the home page.
 *
 * The home page is statically prerendered and deliberately excluded from the
 * auth proxy, so it cannot know who is visiting at render time. This component
 * asks `/api/auth/session` after hydration instead, which keeps `/` cacheable
 * and free of any `Vary: Cookie` response.
 *
 * Three outcomes, and only two of them are visible: a signed-in member, a
 * signed-out visitor, or nothing at all when the endpoint is unreachable or
 * auth is switched off entirely — an unknown session is never rendered as an
 * invitation to sign in. Until the answer is there, an unseen button holds the
 * room of the usual one, so the links beside it stay where they are.
 *
 * Both states link to `/account`: signed-in members land on their portal, and
 * signed-out visitors read the sign-in disclosure there before starting the
 * Discord flow themselves.
 */

interface SessionStatus {
  authenticated: boolean;
  username: string | null;
}

function parseSessionStatus(data: unknown): SessionStatus | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const { authenticated, username } = data as Record<string, unknown>;
  if (typeof authenticated !== "boolean") {
    return null;
  }
  return {
    authenticated,
    username: typeof username === "string" ? username : null,
  };
}

export function MemberBadge() {
  const [status, setStatus] = useState<SessionStatus | "asking" | "unknown">(
    "asking",
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadSessionStatus() {
      let answer: SessionStatus | null = null;
      try {
        const response = await fetch("/api/auth/session", {
          signal: controller.signal,
          credentials: "same-origin",
          headers: { Accept: "application/json" },
        });
        if (response.ok) {
          answer = parseSessionStatus(await response.json());
        }
      } catch {
        // Offline, aborted, or an unreadable body: stay hidden.
      }
      if (!controller.signal.aborted) {
        setStatus(answer ?? "unknown");
      }
    }

    loadSessionStatus();
    return () => controller.abort();
  }, []);

  // The row holds its height from the first paint, so resolving the session
  // swaps content in without shifting the wordmark beside it.
  return (
    <div className="flex min-h-11 min-w-0 items-center justify-end">
      {status === "unknown" ? null : status === "asking" ? (
        // The words are drawn by the stylesheet: they take up their room
        // without being on the page.
        <span
          aria-hidden="true"
          className="btn invisible px-3.5 text-sm whitespace-nowrap before:content-['Sign_in'] sm:px-4 sm:before:content-['Member_sign_in']"
        />
      ) : status.authenticated ? (
        <a href="/account" className="btn max-w-full gap-2 px-3 text-sm whitespace-nowrap">
          <span className="shrink-0 max-md:sr-only">Signed in</span>
          {/* Discord allows 32 characters, which outgrows a narrow phone. */}
          <span className="max-w-[34vw] truncate sm:max-w-56">
            {status.username ? `@${status.username}` : "Member"}
          </span>
        </a>
      ) : (
        <a href="/account" className="btn px-3.5 text-sm whitespace-nowrap sm:px-4">
          <span className="sm:hidden">Sign in</span>
          <span className="max-sm:hidden">Member sign in</span>
        </a>
      )}
    </div>
  );
}
