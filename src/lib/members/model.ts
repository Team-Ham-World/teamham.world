import { findProject, type Project, type ProjectStatus } from "@/data/projects";
import type { MemberSocialLinks } from "@/lib/members/socials";
import type { MemberThemeSemanticTokens } from "@/lib/members/v2/themes";

export type MemberShowcase =
  | { kind: "project"; projectSlug: string }
  | {
      kind: "external";
      name: string;
      shortDescription: string;
      type: string;
      status: ProjectStatus;
      url?: string;
      repository?: string;
      imageUrl?: string;
    };

export interface MemberPublicPage {
  slug: string;
  displayName: string;
  blurb: string | null;
  websiteUrl: string | null;
  socialLinks: MemberSocialLinks;
  showcase: MemberShowcase | null;
}

export interface MemberDirectoryItem {
  slug: string;
  displayName: string;
  blurb: string | null;
  /**
   * The colours the member's own page wears, straight from the reviewed theme
   * registry. Null when the page has none we recognise; the card then stays in
   * HAM's colours.
   */
  palette: MemberThemeSemanticTokens | null;
  /** The portrait on their published page, if it has one that can be shown. */
  portraitAssetId: string | null;
}

export interface ResolvedShowcase {
  name: string;
  shortDescription: string;
  type: string;
  status: ProjectStatus;
  publicUrl?: string;
  repository?: string;
  artwork?: { src: string; alt: string; remote?: boolean };
}

/**
 * Apex, auth, infrastructure, and game labels that cannot be delegated to a
 * member. Add a game OAuth client's host label here before registering it.
 */
export const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set([
  "account",
  "accounts",
  "auth",
  "id",
  "login",
  "oauth",
  "sso",
  "token",
  "arcade",
  "game",
  "games",
  "play",
  "puff",
  "pusoy",
  "quiz",
  "admin",
  "api",
  "app",
  "assets",
  "beta",
  "blog",
  "cdn",
  "demo",
  "dev",
  "docs",
  "files",
  "ftp",
  "git",
  "imap",
  "internal",
  "localhost",
  "mail",
  "media",
  "members",
  "mx",
  "ns",
  "ns1",
  "ns2",
  "pop",
  "preview",
  "sandbox",
  "smtp",
  "staging",
  "static",
  "status",
  "support",
  "teamham",
  "test",
  "webmail",
  "www",
]);

const MEMBER_SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isValidMemberSlug(slug: string): boolean {
  return MEMBER_SLUG_REGEX.test(slug) && !RESERVED_SUBDOMAINS.has(slug);
}

function resolveProjectShowcase(project: Project): ResolvedShowcase {
  return {
    name: project.name,
    shortDescription: project.shortDescription,
    type: project.type,
    status: project.status,
    publicUrl: project.links?.publicUrl,
    repository: project.links?.repository,
    artwork: project.artwork,
  };
}

export function resolveShowcase(
  showcase: MemberShowcase | null,
): ResolvedShowcase | null {
  if (!showcase) return null;

  if (showcase.kind === "project") {
    const project = findProject(showcase.projectSlug);
    return project ? resolveProjectShowcase(project) : null;
  }

  return {
    name: showcase.name,
    shortDescription: showcase.shortDescription,
    type: showcase.type,
    status: showcase.status,
    publicUrl: showcase.url,
    repository: showcase.repository,
    artwork: showcase.imageUrl
      ? {
          src: showcase.imageUrl,
          alt: `${showcase.name} showcase artwork`,
          remote: true,
        }
      : undefined,
  };
}
