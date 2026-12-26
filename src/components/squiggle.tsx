/** Which class makes the pen move; see `globals.css`. */
const DRAWN = {
  scroll: "squiggle-draw ",
  once: "squiggle-draw-once ",
  never: "",
} as const;

/**
 * The hand-drawn red underline (BRAND.md §2: decorative, carries no meaning).
 *
 * It stretches to the width of whatever it underlines while the pen keeps one
 * thickness.
 */
export function Squiggle({
  className = "absolute -bottom-[0.2em] left-0 h-[0.18em] w-full",
  draw = "scroll",
}: Readonly<{
  className?: string;
  /**
   * When the line is drawn: as its heading scrolls into view, or `once`, right
   * away, for a title that is on screen from the start. Following the scroll
   * would leave that one half drawn until somebody scrolls. `never` is for
   * small repeated uses, where a page of lines would all be moving.
   */
  draw?: keyof typeof DRAWN;
}>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 8"
      preserveAspectRatio="none"
      className={`${DRAWN[draw]}pointer-events-none overflow-visible text-decorative-red ${className}`}
    >
      <path
        d="M1.5 5.2C22 1.2 40 7.6 62 4.2S98 1.8 118.5 5.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
