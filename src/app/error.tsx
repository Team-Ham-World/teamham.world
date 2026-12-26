"use client";

import Link from "next/link";
import { useEffect } from "react";

import { SiteFooter } from "@/components/site-footer";

/**
 * Shown when a page fails on our side, instead of the framework's blank one.
 * The header above it keeps working, so a visitor always has a way out.
 */
export default function ErrorPage({
  error,
  retry,
}: Readonly<{ error: Error & { digest?: string }; retry: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <main
        id="main"
        className="page-shell flex flex-1 flex-col justify-center py-16"
      >
        <h1 className="font-display max-w-[14ch] text-hero">
          Something broke on our side.
        </h1>
        <p className="mt-7 max-w-[46ch] text-lead text-muted">
          This page didn&#8217;t load. Trying again usually helps; if it
          doesn&#8217;t, give it a few minutes.
        </p>
        <div className="mt-9 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => retry()}
            className="btn btn-solid btn-lg"
          >
            Try again
          </button>
          <Link href="/" className="btn btn-lg">
            Back to the shelf
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
