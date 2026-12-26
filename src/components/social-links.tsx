import {
  getSocialPlatform,
  SOCIAL_PLATFORMS,
  type MemberSocialLinks,
  type SocialPlatform,
} from "@/lib/members/socials";

export function SocialIcon({
  platform,
  className = "size-5",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  const definition = getSocialPlatform(platform);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d={definition.iconPath} />
    </svg>
  );
}

export function MemberSocialLinks({
  displayName,
  links,
}: {
  displayName: string;
  links: MemberSocialLinks;
}) {
  const activeLinks = SOCIAL_PLATFORMS.flatMap((platform) => {
    const href = links[platform.id];
    return href ? [{ ...platform, href }] : [];
  });
  if (activeLinks.length === 0) return null;

  return (
    <nav aria-label={`${displayName}'s social links`}>
      <ul className="flex flex-wrap gap-3">
        {activeLinks.map((platform) => (
          <li key={platform.id}>
            <a
              href={platform.href}
              rel="noopener noreferrer"
              aria-label={`Visit ${displayName} on ${platform.label}`}
              title={platform.label}
              className="btn size-11 p-0"
            >
              <SocialIcon platform={platform.id} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
