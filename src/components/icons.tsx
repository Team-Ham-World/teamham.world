import type { ReactNode } from "react";

/**
 * The site's own icon set, drawn with one pen.
 *
 * Every icon sits on a 24px grid with the same stroke, round ends and slightly
 * uneven lines as the red underline, so an arrow in a button and the squiggle
 * under a heading look like the same hand made them. They are decoration: the
 * control around an icon always carries its own words.
 */
function Icon({
  className = "size-[1.15em]",
  children,
}: Readonly<{ className?: string; children: ReactNode }>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

type IconProps = Readonly<{ className?: string }>;

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3.6 12.3C8.6 11.7 14.2 12.3 20 12" />
      <path d="M13.9 5.6C15.4 8.1 17.6 10.4 20.4 12C17.7 13.3 15.3 15.6 13.6 18.4" />
    </Icon>
  );
}

export function ArrowDownIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12.2 3.8C11.7 8.8 12.3 14.3 12 20" />
      <path d="M5.7 13.8C8.2 15.3 10.5 17.5 12 20.3C13.4 17.6 15.6 15.2 18.4 13.6" />
    </Icon>
  );
}

/** Leaves the site: opens on somebody else's address. */
export function ArrowUpRightIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M5.8 18.4C9.6 14.4 13.4 10.5 17.6 6.5" />
      <path d="M8.3 5.9C11.6 6.5 14.9 6.5 18.3 5.8C17.6 9.2 17.6 12.5 18.2 15.8" />
    </Icon>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M10.6 4C6.8 3.9 4 6.9 4.1 10.5C4.2 14.1 7 16.9 10.7 16.8C14.3 16.7 17 14 16.9 10.4C16.8 6.7 14.1 4.1 10.6 4Z" />
      <path d="M15.6 15.7L20.4 20.4" />
    </Icon>
  );
}

export function WarningIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12.1 3.9C9.4 8.7 6.3 14.1 3.6 19.3C9.1 19.7 15.1 19.6 20.5 19.4C17.9 14.2 14.9 8.8 12.1 3.9Z" />
      <path d="M12 9.6L12.1 13.6" />
      <path d="M12.1 16.6L12.1 16.7" />
    </Icon>
  );
}
