import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { getMemberPortalSummary } from "@/lib/members/dal";
import { memberPath } from "@/lib/site";

export const metadata: Metadata = {
  title: "Member Portal — HAM",
  description: "Member access and session management for HAM.",
};

export default async function AccountPage() {
  const headerList = await headers();
  const isAuthenticated = headerList.get("x-teamham-authenticated") === "1";
  const portal = isAuthenticated ? await getMemberPortalSummary() : null;

  return (
    <>
      <main
        id="main"
        className="page-shell grid flex-1 content-start items-start gap-x-16 gap-y-12 pt-12 sm:pt-20 lg:grid-cols-12"
      >
        <header className="lg:sticky lg:top-12 lg:col-span-5">
          <h1 className="font-display max-w-[8ch] text-hero">
            {isAuthenticated ? "Member Portal" : "Member Access"}
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-muted">
            {isAuthenticated
              ? "Your membership is active. You have access to HAM member features."
              : "HAM is a private group of friends. Community members can sign in with Discord to verify access."}
          </p>
        </header>

        <section
          aria-labelledby="account-status-heading"
          className="lg:col-span-7"
        >
          {isAuthenticated ? (
            <div className="border-2 border-ink bg-surface p-5 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-5">
                <h2
                  id="account-status-heading"
                  className="font-display text-heading"
                >
                  Access Active
                </h2>
                <span className="inline-flex -rotate-1 items-center border-2 border-ink bg-ink px-3 py-1 text-xs font-bold tracking-[0.14em] text-paper">
                  VERIFIED MEMBER
                </span>
              </div>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-muted">
                <p>
                  Your membership has been checked and verified against your role
                  in the HAM Discord server.
                </p>
                <p className="text-sm">
                  Sessions remain valid for up to 24 hours. To keep access secure,
                  each member has one active session at a time—signing in on
                  another browser or device will replace this session.
                </p>
              </div>

              {portal?.page || portal?.siteRole === "admin" ? (
                <nav aria-label="Member tools" className="mt-7 grid gap-3 border-t-2 border-ink pt-6 sm:grid-cols-2">
                  {portal.page ? (
                    <Link
                      href={memberPath(portal.page.slug)}
                      className="btn btn-lg justify-between"
                    >
                      {portal.page.isPublished ? "Open your page" : "Edit your draft"}
                      <ArrowRightIcon />
                    </Link>
                  ) : null}
                  {portal.siteRole === "admin" ? (
                    <Link
                      href="/admin/members"
                      className="btn btn-lg justify-between"
                    >
                      Manage member pages
                      <ArrowRightIcon />
                    </Link>
                  ) : null}
                </nav>
              ) : null}

              <div className="mt-8 flex flex-col gap-4 border-t-2 border-ink pt-6 sm:flex-row sm:items-center sm:justify-between">
                <form method="post" action="/api/auth/logout">
                  <button
                    type="submit"
                    className="btn"
                  >
                    Log out
                  </button>
                </form>

                <Link
                  href="/"
                  className="ink-link inline-flex min-h-11 items-center"
                >
                  Return to shelf
                </Link>
              </div>
            </div>
          ) : (
            <div className="border-2 border-ink bg-surface p-5 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-5">
                <h2
                  id="account-status-heading"
                  className="font-display text-heading"
                >
                  Sign In
                </h2>
                <span className="inline-flex -rotate-1 items-center border-2 border-dashed border-ink bg-paper px-3 py-1 text-xs font-bold tracking-[0.14em] text-ink">
                  MEMBER ACCESS
                </span>
              </div>

              <section
                aria-labelledby="privacy-disclosure-heading"
                className="mt-7"
              >
                <h3
                  id="privacy-disclosure-heading"
                  className="text-lg font-bold text-ink"
                >
                  Before you sign in
                </h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Signing in verifies your membership in the HAM community:
                </p>
                <ul className="mt-5 list-disc space-y-3 pl-5 leading-relaxed text-muted marker:text-decorative-red">
                  <li>
                    <strong className="text-ink">Membership check:</strong> TeamHam
                    will check your Discord identity and confirm you hold the
                    required member role in the HAM Discord server.
                  </li>
                  <li>
                    <strong className="text-ink">Data storage:</strong> We store
                    your Discord user ID, Discord username, membership and site
                    role flags, plus any member-page content you choose to save.
                    We do not store your email, avatar, or IP address.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> Stored data is
                    used for access control and to publish member pages you
                    explicitly maintain.
                  </li>
                  <li>
                    <strong className="text-ink">Sessions:</strong> We issue a
                    single session lasting up to 24 hours. A new login replaces any
                    existing session.
                  </li>
                  <li>
                    <strong className="text-ink">Requests &amp; deletion:</strong> Discord
                    and Vercel process request data to complete authentication. To
                    request deletion of your stored ID, contact CyR1en (@cyr1en on
                    Discord) or contact TeamHam.
                  </li>
                </ul>
                <p className="mt-6 leading-relaxed text-muted">
                  Read the full{" "}
                  <Link
                    href="/privacy"
                    className="ink-link"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/terms"
                    className="ink-link"
                  >
                    Terms of Service
                  </Link>
                  .
                </p>
              </section>

              <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <a
                  href="/api/auth/discord/login"
                  className="btn btn-solid btn-lg"
                >
                  Sign in with Discord
                </a>

                <Link
                  href="/"
                  className="ink-link inline-flex min-h-11 items-center"
                >
                  Return to shelf
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
