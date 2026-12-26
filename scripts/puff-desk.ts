import fs from "node:fs";

import {
  BODY,
  EAR,
  EYE,
  FLOOR,
  FOOT,
  MARKER_LINE,
  MARKER_WIDTH,
  PUFF_COLORS,
} from "@/lib/puff/model";
import { PUFF_STILLS } from "@/lib/puff/poses";
import { puffSvg } from "@/lib/puff/svg";

/**
 * Puff's rendering desk: one page that shows her in every pose, at several
 * sizes, on several grounds, and with her construction laid open. It belongs to
 * the brand documents, next to `brand/puff.md` in organization-docs.
 *
 *     npx tsx scripts/puff-desk.ts ../organization-docs/brand/puff-previews.html
 *
 * Everything on it is drawn by the code that draws her on the site, so running
 * it again after a change to her is all it takes to bring the page up to date.
 */

const REST = { bob: 0, squash: 0, blink: 1 };
const FRONT = { yaw: -0.12, pitch: 0 };

const poses = Object.entries(PUFF_STILLS);

// ---- The drawings, each stored once on the page and used by name.

function symbol(id: string, svg: string): string {
  const drawing = svg.replace(/^<svg[^>]*>/u, "").replace("</svg>", "");
  return `<symbol id="puff-${id}" viewBox="0 0 1000 1000">${drawing}</symbol>`;
}

/** Her loop in ink and her fur left as paper, for a print in a single color. */
function inOneInk(svg: string): string {
  const { ink, coat, marker, markerCrossing, eyeGlow } = PUFF_COLORS;
  const inked = [marker, markerCrossing, eyeGlow].reduce(
    (drawing, color) => drawing.replaceAll(color, ink),
    svg,
  );
  return coat.reduce<string>(
    (drawing, tone) => drawing.replaceAll(tone, "#f6f1e5"),
    inked,
  );
}

const symbols = [
  ...poses.map(([id, { pose, view }]) => symbol(id, puffSvg(pose, view, 200))),
  symbol("large", puffSvg(REST, FRONT, 460)),
  symbol("88", puffSvg(REST, FRONT, 88)),
  symbol("44", puffSvg(REST, FRONT, 44)),
  symbol("one", inOneInk(puffSvg(REST, FRONT, 200))),
];

function picture(id: string, label: string): string {
  return `<svg viewBox="0 0 1000 1000" role="img" aria-label="${label}"><use href="#puff-${id}" /></svg>`;
}

// ---- Her construction, straight from the numbers of the model.

/** Pixels to a body radius, and where the middle of her body lies. */
const RADIUS = 118;
const MIDDLE = { x: 365, y: 246 };

const round = (value: number) => Number(value.toFixed(1));
const long = (value: number) => round(value * RADIUS);
const atX = (x: number) => round(MIDDLE.x + x * RADIUS);
const atY = (y: number) => round(MIDDLE.y - y * RADIUS);
const bothSides = (part: (side: number) => string) =>
  [-1, 1].map(part).join("\n              ");

/** The marker as one smooth curve through all of its points. */
function markerPath(): string {
  const point = (index: number) =>
    MARKER_LINE[Math.max(0, Math.min(MARKER_LINE.length - 1, index))]!;
  const [startX, startY] = point(0);
  let path = `M${atX(startX)} ${atY(startY)}`;
  for (let index = 0; index < MARKER_LINE.length - 1; index++) {
    const [before, from, to, after] = [-1, 0, 1, 2].map((by) => point(index + by));
    const leave = [0, 1].map((axis) => from![axis]! + (to![axis]! - before![axis]!) / 6);
    const arrive = [0, 1].map((axis) => to![axis]! - (after![axis]! - from![axis]!) / 6);
    path += `C${atX(leave[0]!)} ${atY(leave[1]!)} ${atX(arrive[0]!)} ${atY(arrive[1]!)} ${atX(to![0])} ${atY(to![1])}`;
  }
  return path;
}

/** Two lines of text beside the drawing. */
function note(x: number, y: number, first: string, second: string): string {
  return `<text x="${x}" y="${round(y - 4)}">${first}</text><text x="${x}" y="${round(y + 12)}">${second}</text>`;
}

const plate = `
              <line class="guide" x1="${MIDDLE.x}" y1="24" x2="${MIDDLE.x}" y2="${atY(FLOOR) + 14}" />
              <line class="guide" x1="${atX(-1.4)}" y1="${MIDDLE.y}" x2="${atX(1.4)}" y2="${MIDDLE.y}" />
              <line class="floor" x1="${atX(-1.25)}" y1="${atY(FLOOR)}" x2="${atX(1.25)}" y2="${atY(FLOOR)}" />
              ${bothSides((side) => `<ellipse class="part" cx="${atX(side * EAR.center[0])}" cy="${atY(EAR.center[1])}" rx="${long(EAR.radii[0])}" ry="${long(EAR.radii[1])}" />`)}
              ${bothSides((side) => `<ellipse class="part" cx="${atX(side * FOOT.x)}" cy="${atY(FOOT.y)}" rx="${long(FOOT.width)}" ry="${long(FOOT.height)}" />`)}
              <ellipse class="part" cx="${MIDDLE.x}" cy="${MIDDLE.y}" rx="${long(BODY[0])}" ry="${long(BODY[1])}" />
              <ellipse class="guide" cx="${MIDDLE.x}" cy="${MIDDLE.y}" rx="${long(BODY[0])}" ry="${long(BODY[1] * 0.3)}" />
              ${bothSides((side) => `<circle class="eye" cx="${atX(side * EYE.x)}" cy="${atY(EYE.y)}" r="${long(EYE.radius * 0.95)}" /><circle class="light" cx="${atX(side * EYE.x - EYE.radius * 0.3)}" cy="${atY(EYE.y + EYE.radius * 0.42)}" r="${long(EYE.radius * 0.3)}" />`)}
              <path class="loop" d="${markerPath()}" stroke-width="${long(MARKER_WIDTH)}" />
              ${MARKER_LINE.map(([x, y]) => `<circle class="light" cx="${atX(x)}" cy="${atY(y)}" r="2.6" />`).join("")}
              <g class="leader">
                <path d="M${atX(-EAR.center[0])} ${atY(EAR.center[1] + EAR.radii[1])}V52H166" /><path d="M${atX(-BODY[0])} ${MIDDLE.y}H196" /><path d="M${atX(-FOOT.x)} ${atY(-1.05)}V404H166" />
                <path d="M${atX(0.58)} ${atY(1.42)}H556" /><path d="M${atX(0.56)} ${atY(EYE.y)}H556" /><path d="M${atX(1.1)} ${atY(FLOOR)}H556" />
              </g>
              <g class="label">
                ${note(20, 52, "Two ears, each", "with its own hair")}
                ${note(20, MIDDLE.y, `Body: ${BODY[0]} wide,`, `${BODY[1]} tall, ${BODY[2]} deep`)}
                ${note(20, 404, "Two feet, always", "flat on the floor")}
                ${note(564, atY(1.42), `One line of ${MARKER_LINE.length}`, "points, one width")}
                ${note(564, atY(EYE.y), "Eyes on the curve", "of her face, low")}
                ${note(564, atY(FLOOR), "The floor she", "is pressed to")}
              </g>`;

// ---- The page.

const [lit, second, third, fourth, folded] = PUFF_COLORS.coat;
const swatches = [
  ["Fur", lit],
  ["", second],
  ["", third],
  ["", fourth],
  ["Deepest fold", folded],
  ["Ink", PUFF_COLORS.ink],
  ["Glow in the eye", PUFF_COLORS.eyeGlow],
  ["Marker", PUFF_COLORS.marker],
  ["Marker, twice", PUFF_COLORS.markerCrossing],
] as const;

const today = new Date().toISOString().slice(0, 10);

const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="A rendering reference sheet for Puff, HAM's round furry mascot." />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='17' r='11' fill='%23f6f1e5' stroke='%231c1a17' stroke-width='3'/%3E%3C/svg%3E" />
    <title>Puff Rendering Desk — HAM</title>
    <style>
      :root {
        color-scheme: light;
        --paper: #f6f1e5;
        --surface: #fffdf6;
        --ink: #1c1a17;
        --muted: #5c5648;
        --red: #d93625;
        --blue: #1d4ed8;
        --display: "Bricolage Grotesque", "Arial Black", system-ui, sans-serif;
        --body: "Atkinson Hyperlegible", Verdana, system-ui, sans-serif;
        --gutter: clamp(1.25rem, 5vw, 4.5rem);
      }

      * { box-sizing: border-box; }
      body { margin: 0; color: var(--ink); background: var(--paper); font: 1.0625rem/1.6 var(--body); }
      a { color: var(--blue); text-underline-offset: 0.2em; }
      a:focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
      h1, h2 { margin: 0; font-family: var(--display); font-weight: 800; letter-spacing: -0.03em; line-height: 1; }
      h1 { font-size: clamp(4.5rem, 14vw, 11rem); }
      h2 { font-size: clamp(2rem, 4.4vw, 3.25rem); }
      p { max-width: 62ch; margin: 0; }
      svg { display: block; width: 100%; height: auto; }

      .cover { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); min-height: min(46rem, 92vh); overflow: hidden; }
      .cover-words { display: flex; flex-direction: column; justify-content: center; gap: 1.5rem; padding: 3rem var(--gutter); }
      .cover-words p { font-size: 1.25rem; }
      .cover-art { position: relative; display: grid; place-items: center; padding: 2rem; }
      .cover-art::before { position: absolute; z-index: -1; content: ""; inset: 0 0 11% 0; background: var(--ink); clip-path: polygon(9% 0, 100% 0, 100% 97%, 52% 100%, 3% 95%, 0 46%); }
      .cover-art svg { width: min(38rem, 100%); }
      .cover { position: relative; isolation: isolate; }

      section { padding: clamp(3rem, 8vw, 6.5rem) var(--gutter); }
      .head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 1.25rem 4rem; align-items: end; margin-bottom: clamp(2rem, 5vw, 3.5rem); }
      .head p { color: var(--muted); }

      .traits { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin: 0; padding: 1.5rem var(--gutter); gap: 0.5rem 2rem; color: var(--paper); background: var(--ink); font-weight: 700; list-style: none; }

      .poses { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(12.5rem, 42%), 1fr)); margin: 0; gap: 2rem 1.5rem; }
      figure { margin: 0; }
      figcaption { margin-top: 0.4rem; font-weight: 700; }
      figcaption small { display: block; color: var(--muted); font-weight: 400; font-size: 0.9375rem; }

      .sizes { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 2rem 3.5rem; }
      .sizes svg { width: var(--w); max-width: 100%; }

      .grounds { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
      .grounds figure { padding: 2rem 2rem 1.25rem; }
      .grounds svg { max-width: 17rem; margin-inline: auto; }

      .plate { border: 2px solid var(--ink); background: var(--surface); }
      .plate svg { min-width: 40rem; }
      .scroll { overflow-x: auto; }
      .scroll:focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
      .guide { fill: none; stroke: var(--blue); stroke-width: 1; stroke-dasharray: 5 5; opacity: 0.6; }
      .floor { stroke: var(--ink); stroke-width: 1.5; }
      .part { fill: rgb(28 26 23 / 6%); stroke: var(--ink); stroke-width: 2; }
      .eye { fill: var(--ink); }
      .light { fill: var(--surface); }
      .loop { fill: none; stroke: var(--red); stroke-linecap: round; stroke-linejoin: round; }
      .leader path { fill: none; stroke: var(--muted); stroke-width: 1; }
      .label { font: 700 13px var(--body); fill: var(--ink); }

      .colors { display: grid; grid-template-columns: repeat(auto-fit, minmax(5.6rem, 1fr)); margin: 0; padding: 0; gap: 1.5rem 1.25rem; list-style: none; }
      .colors li { font-weight: 700; line-height: 1.3; }
      .colors span { display: block; height: 4.5rem; margin-bottom: 0.4rem; border: 2px solid var(--ink); }
      .colors small { display: block; color: var(--muted); font-weight: 400; font-size: 0.9375rem; }

      footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem 3rem; padding: 2.5rem var(--gutter); border-top: 2px solid var(--ink); }

      @media (max-width: 72rem) {
        .traits { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }

      @media (max-width: 34rem) {
        .traits { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }

      @media (max-width: 52rem) {
        .cover, .head { grid-template-columns: 1fr; }
        .cover-art::before { inset: 12% 0 9% 0; clip-path: polygon(0 5%, 41% 0, 100% 6%, 100% 96%, 46% 100%, 0 95%); }
      }

      @media print {
        .cover, figure { break-inside: avoid; }
      }
    </style>
  </head>
  <body>
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      ${symbols.join("\n      ")}
    </svg>

    <header class="cover">
      <div class="cover-words">
        <h1>Puff</h1>
        <p>A small round creature, all pale fur and ink-dark eyes, finished by one unruly loop of red marker. She is HAM's welcome committee.</p>
        <p><strong>She / her.</strong> The words that belong to this sheet are in <a href="puff.md">Puff — HAM's Mascot</a>.</p>
      </div>
      <div class="cover-art">${picture("large", "Puff, HAM's round furry mascot, with two dark eyes and a red marker loop curling from her head.")}</div>
    </header>

    <ol class="traits" aria-label="Puff's six defining traits">
      <li>Round body, wider than tall</li>
      <li>Two fluffy ear tufts</li>
      <li>Two short, flat feet</li>
      <li>Two low-set eyes</li>
      <li>Catchlights on one side</li>
      <li>One red marker loop</li>
    </ol>

    <main>
      <section>
        <div class="head">
          <h2>Seven poses</h2>
          <p>Every picture on this sheet was drawn by the website's own code, last on ${today}. A pose is a set of numbers for one drawing, so none of these exists as separate artwork.</p>
        </div>
        <div class="poses">
          ${poses.map(([id, { label }]) => `<figure>${picture(id, `Puff, ${label.toLowerCase()}`)}<figcaption>${label}<small>/puff/${id}.svg</small></figcaption></figure>`).join("\n          ")}
        </div>
      </section>

      <section>
        <div class="head">
          <h2>Any size</h2>
          <p>The smaller she is drawn, the fewer and broader her tufts and the heavier the pen. Shrinking the large drawing instead would turn her coat to grey.</p>
        </div>
        <div class="sizes">
          <figure style="--w: 22rem">${picture("large", "Puff at 350 pixels")}<figcaption>350 px</figcaption></figure>
          <figure style="--w: 12.5rem">${picture("hello", "Puff at 200 pixels")}<figcaption>200 px</figcaption></figure>
          <figure style="--w: 5.5rem">${picture("88", "Puff at 88 pixels")}<figcaption>88 px</figcaption></figure>
          <figure style="--w: 2.75rem">${picture("44", "Puff at 44 pixels")}<figcaption>44 px</figcaption></figure>
        </div>
      </section>

      <section>
        <div class="head">
          <h2>Any ground</h2>
          <p>She keeps her own colors wherever she stands. In a single ink the loop loses its red, so use that only where one color is all there is, such as a rubber stamp.</p>
        </div>
        <div class="grounds">
          <figure style="background: var(--paper)">${picture("right", "Puff on paper")}<figcaption>Paper</figcaption></figure>
          <figure style="background: var(--ink); color: var(--paper)">${picture("left", "Puff on ink")}<figcaption>Ink</figcaption></figure>
          <figure style="background: #17324d; color: var(--paper)">${picture("up", "Puff on a dark blue page")}<figcaption>A member's page</figcaption></figure>
          <figure style="background: var(--paper)">${picture("one", "Puff printed in one color")}<figcaption>One ink</figcaption></figure>
        </div>
      </section>

      <section>
        <div class="head">
          <h2>Under the coat</h2>
          <p>Her anatomy as the drawing code has it, seen from the front, in body radii. Several hundred tufts of three locks grow on it, always the same ones.</p>
        </div>
        <div class="plate scroll" role="group" aria-label="Construction drawing" tabindex="0">
          <svg viewBox="0 0 720 440" role="img" aria-label="A labeled construction drawing of Puff's body, ears, feet, eyes, and marker loop.">${plate}
          </svg>
        </div>
      </section>

      <section>
        <div class="head">
          <h2>Her colors</h2>
          <p>The loop is the only red part of her. Blue is for links and buttons and never for Puff.</p>
        </div>
        <ul class="colors">
          ${swatches.map(([name, color]) => `<li><span style="background: ${color}"></span>${name || "&nbsp;"}<small>${color.toUpperCase()}</small></li>`).join("\n          ")}
        </ul>
      </section>
    </main>

    <footer>
      <p>The source of truth is the drawing code in the <code>teamham.world</code> repository.</p>
      <p><a href="../BRAND.md">Brand guide</a> · <a href="puff.md">Mascot documentation</a></p>
    </footer>
  </body>
</html>
`;

const file = process.argv[2];
if (!file) {
  console.error("Say where to write the page: npx tsx scripts/puff-desk.ts <file.html>");
  process.exit(1);
}
fs.writeFileSync(file, page);
