import type { PuffStillId } from "@/lib/puff/poses";

/**
 * One still picture of Puff, drawn from the same model as the live mascot.
 * Give it a width; it is always square.
 *
 * Decorative by default. Give it a label where the picture itself says
 * something the page does not, and priority where she is in view from the
 * start. Everywhere else she is fetched as the reader gets near her.
 */
export function PuffPrint({
  pose,
  label = "",
  priority = false,
  className = "w-40",
}: Readonly<{
  pose: PuffStillId;
  label?: string;
  priority?: boolean;
  className?: string;
}>) {
  return (
    // A vector picture of a dozen kilobytes: there is nothing for the image
    // optimizer to do.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/puff/${pose}.svg`}
      alt={label}
      width={320}
      height={320}
      loading={priority ? undefined : "lazy"}
      decoding="async"
      draggable={false}
      className={`aspect-square h-auto max-w-none select-none ${className}`}
    />
  );
}
