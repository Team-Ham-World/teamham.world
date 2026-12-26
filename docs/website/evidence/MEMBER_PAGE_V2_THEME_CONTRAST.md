# Member Page V2 theme contrast evidence

Calculated from the reviewed sRGB hex tokens with the WCAG 2.x relative-luminance formula. Ratios are rounded to two decimals. Automated coverage in `tests/unit/member-v2-themes-assets.test.ts` recalculates every ratio below and fails if a table drifts, if a pair is missing, or if a pair that no longer exists still has a row.

- Normal text threshold: **4.5:1**. Checked for ink and muted text on paper/surface, links on paper/surface, paper text on interactive accent buttons, paper text on ink primary buttons, and ink error copy on paper.
- Structural threshold: **3:1**. Checked for semantic borders, muted disabled borders, focus indicators, and decorative-red error indicators on paper/surface.
- Paper's fixed `decorativeRed` is **4.14:1** on Paper paper. It is therefore used as a non-text error border/icon alongside ink error copy, not as normal-sized error text.
- Ten themes are light and four are dark. A theme's `tone` has to match its colours: `paper` and `surface` both lie above 0.5 relative luminance on a light theme and below 0.1 on a dark one, and `surface` is always the lighter of the two.
- A dark page is dark because its owner chose that paper. No theme follows the visitor's own light or dark setting.

| Theme/accent ID | paper | ink | border | muted | surface | decorativeRed | interactiveBlue | ink/paper | ink/surface | muted/paper | muted/surface | border/paper | border/surface | link+focus/paper | link+focus/surface | accent button text | error text | error mark/paper | error mark/surface |
|---|---|---|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| paper/default | #f6f1e5 | #1c1a17 | #1c1a17 | #5c5648 | #fffdf6 | #d93625 | #1d4ed8 | 15.40 | 17.06 | 6.47 | 7.16 | 15.40 | 17.06 | 5.95 | 6.58 | 5.95 | 15.40 | 4.14 | 4.58 |
| paper/moss | #f6f1e5 | #1c1a17 | #1c1a17 | #5c5648 | #fffdf6 | #4b7a2b | #33621a | 15.40 | 17.06 | 6.47 | 7.16 | 15.40 | 17.06 | 6.42 | 7.11 | 6.42 | 15.40 | 4.52 | 5.01 |
| paper/plum | #f6f1e5 | #1c1a17 | #1c1a17 | #5c5648 | #fffdf6 | #93357f | #7a2869 | 15.40 | 17.06 | 6.47 | 7.16 | 15.40 | 17.06 | 7.98 | 8.84 | 7.98 | 15.40 | 6.10 | 6.75 |
| paper/tangerine | #f6f1e5 | #1c1a17 | #1c1a17 | #5c5648 | #fffdf6 | #c4560c | #994106 | 15.40 | 17.06 | 6.47 | 7.16 | 15.40 | 17.06 | 5.98 | 6.63 | 5.98 | 15.40 | 3.98 | 4.41 |
| paper/ink | #f6f1e5 | #1c1a17 | #1c1a17 | #5c5648 | #fffdf6 | #1c1a17 | #1c1a17 | 15.40 | 17.06 | 6.47 | 7.16 | 15.40 | 17.06 | 15.40 | 17.06 | 15.40 | 15.40 | 15.40 | 17.06 |
| newsprint/press-red | #f1efe8 | #161616 | #161616 | #55534e | #fbfaf4 | #a62b24 | #8f2f27 | 15.73 | 17.31 | 6.68 | 7.35 | 15.73 | 17.31 | 7.01 | 7.71 | 7.01 | 15.73 | 6.10 | 6.71 |
| newsprint/archive-blue | #f1efe8 | #161616 | #161616 | #55534e | #fbfaf4 | #245875 | #174f78 | 15.73 | 17.31 | 6.68 | 7.35 | 15.73 | 17.31 | 7.52 | 8.28 | 7.52 | 15.73 | 6.69 | 7.36 |
| newsprint/bottle-green | #f1efe8 | #161616 | #161616 | #55534e | #fbfaf4 | #2a6146 | #1d5338 | 15.73 | 17.31 | 6.68 | 7.35 | 15.73 | 17.31 | 7.78 | 8.56 | 7.78 | 15.73 | 6.30 | 6.93 |
| newsprint/all-black | #f1efe8 | #161616 | #161616 | #55534e | #fbfaf4 | #161616 | #161616 | 15.73 | 17.31 | 6.68 | 7.35 | 15.73 | 17.31 | 15.73 | 17.31 | 15.73 | 15.73 | 15.73 | 17.31 |
| blueprint/technical-blue | #edf5f3 | #102f39 | #1e5261 | #43636b | #f8fcfb | #0e5a70 | #0b4f75 | 12.74 | 13.65 | 5.86 | 6.28 | 7.79 | 8.34 | 7.93 | 8.50 | 7.93 | 12.74 | 6.98 | 7.48 |
| blueprint/survey-orange | #edf5f3 | #102f39 | #1e5261 | #43636b | #f8fcfb | #a34a1b | #873817 | 12.74 | 13.65 | 5.86 | 6.28 | 7.79 | 8.34 | 7.27 | 7.79 | 7.27 | 12.74 | 5.34 | 5.72 |
| blueprint/plotter-magenta | #edf5f3 | #102f39 | #1e5261 | #43636b | #f8fcfb | #a12a6b | #8a1e59 | 12.74 | 13.65 | 5.86 | 6.28 | 7.79 | 8.34 | 7.86 | 8.42 | 7.86 | 12.74 | 6.20 | 6.64 |
| riso/soy-red | #f6eedf | #251d1d | #251d1d | #665651 | #fff9ee | #ad2443 | #8b244b | 14.32 | 15.75 | 6.04 | 6.65 | 14.32 | 15.75 | 7.43 | 8.17 | 7.43 | 14.32 | 5.86 | 6.44 |
| riso/indigo | #f6eedf | #251d1d | #251d1d | #665651 | #fff9ee | #41529a | #33458a | 14.32 | 15.75 | 6.04 | 6.65 | 14.32 | 15.75 | 7.72 | 8.49 | 7.72 | 14.32 | 6.28 | 6.91 |
| riso/teal | #f6eedf | #251d1d | #251d1d | #665651 | #fff9ee | #0f7470 | #0b5f5c | 14.32 | 15.75 | 6.04 | 6.65 | 14.32 | 15.75 | 6.49 | 7.14 | 6.49 | 14.32 | 4.85 | 5.34 |
| riso/violet | #f6eedf | #251d1d | #251d1d | #665651 | #fff9ee | #7547a8 | #613592 | 14.32 | 15.75 | 6.04 | 6.65 | 14.32 | 15.75 | 7.49 | 8.24 | 7.49 | 14.32 | 5.65 | 6.22 |
| gallery/signal-red | #fafaf7 | #111111 | #111111 | #565656 | #ffffff | #d7261e | #b3190f | 18.06 | 18.88 | 7.02 | 7.34 | 18.06 | 18.88 | 6.56 | 6.86 | 6.56 | 18.06 | 4.80 | 5.02 |
| gallery/cobalt | #fafaf7 | #111111 | #111111 | #565656 | #ffffff | #2747d9 | #1d3bc4 | 18.06 | 18.88 | 7.02 | 7.34 | 18.06 | 18.88 | 8.11 | 8.49 | 8.11 | 18.06 | 6.72 | 7.02 |
| gallery/evergreen | #fafaf7 | #111111 | #111111 | #565656 | #ffffff | #1f7a4d | #17643e | 18.06 | 18.88 | 7.02 | 7.34 | 18.06 | 18.88 | 6.86 | 7.17 | 6.86 | 18.06 | 5.09 | 5.32 |
| gallery/violet | #fafaf7 | #111111 | #111111 | #565656 | #ffffff | #7a3cc7 | #6429b3 | 18.06 | 18.88 | 7.02 | 7.34 | 18.06 | 18.88 | 8.00 | 8.37 | 8.00 | 18.06 | 6.09 | 6.37 |
| postcard/cherry | #fbe6e1 | #2b1418 | #2b1418 | #6d484d | #fff6f3 | #c2203f | #a11533 | 14.40 | 16.22 | 6.52 | 7.35 | 14.40 | 16.22 | 6.56 | 7.39 | 6.56 | 14.40 | 4.90 | 5.52 |
| postcard/lagoon | #fbe6e1 | #2b1418 | #2b1418 | #6d484d | #fff6f3 | #0f6f78 | #0a5a63 | 14.40 | 16.22 | 6.52 | 7.35 | 14.40 | 16.22 | 6.59 | 7.43 | 6.59 | 14.40 | 4.91 | 5.53 |
| postcard/plum | #fbe6e1 | #2b1418 | #2b1418 | #6d484d | #fff6f3 | #87327c | #722768 | 14.40 | 16.22 | 6.52 | 7.35 | 14.40 | 16.22 | 7.94 | 8.94 | 7.94 | 14.40 | 6.30 | 7.10 |
| sunday/comic-red | #fdeeb5 | #1d1a12 | #1d1a12 | #5d532f | #fffae3 | #cf2a1d | #a51f15 | 14.95 | 16.58 | 6.59 | 7.30 | 14.95 | 16.58 | 6.44 | 7.14 | 6.44 | 14.95 | 4.52 | 5.01 |
| sunday/comic-blue | #fdeeb5 | #1d1a12 | #1d1a12 | #5d532f | #fffae3 | #1f4fbf | #1a43a6 | 14.95 | 16.58 | 6.59 | 7.30 | 14.95 | 16.58 | 7.54 | 8.36 | 7.54 | 14.95 | 6.17 | 6.84 |
| sunday/comic-green | #fdeeb5 | #1d1a12 | #1d1a12 | #5d532f | #fffae3 | #2f6f2f | #225c25 | 14.95 | 16.58 | 6.59 | 7.30 | 14.95 | 16.58 | 6.88 | 7.63 | 6.88 | 14.95 | 5.26 | 5.83 |
| ledger/ledger-green | #e6efdc | #16271b | #23422d | #445a43 | #f7fbf1 | #2b6b3f | #1f5a33 | 13.24 | 14.94 | 6.36 | 7.18 | 9.40 | 10.60 | 6.91 | 7.80 | 6.91 | 13.24 | 5.41 | 6.11 |
| ledger/correction-red | #e6efdc | #16271b | #23422d | #445a43 | #f7fbf1 | #b02a20 | #93211a | 13.24 | 14.94 | 6.36 | 7.18 | 9.40 | 10.60 | 7.18 | 8.10 | 7.18 | 13.24 | 5.55 | 6.26 |
| airmail/air-red | #e9f0fa | #14213d | #1d3057 | #465574 | #f9fbff | #c9302c | #a8231f | 13.93 | 15.42 | 6.51 | 7.21 | 11.35 | 12.57 | 6.26 | 6.93 | 6.26 | 13.93 | 4.64 | 5.14 |
| airmail/air-blue | #e9f0fa | #14213d | #1d3057 | #465574 | #f9fbff | #2456b8 | #1b479e | 13.93 | 15.42 | 6.51 | 7.21 | 11.35 | 12.57 | 7.50 | 8.30 | 7.50 | 13.93 | 5.91 | 6.54 |
| kraft/stamp-red | #dcc4a2 | #231a10 | #231a10 | #4f3f2b | #f1e4cd | #a3231b | #8a1a14 | 10.16 | 13.63 | 6.00 | 8.04 | 10.16 | 13.63 | 5.57 | 7.47 | 5.57 | 10.16 | 4.43 | 5.94 |
| kraft/parcel-blue | #dcc4a2 | #231a10 | #231a10 | #4f3f2b | #f1e4cd | #1f438f | #1a397d | 10.16 | 13.63 | 6.00 | 8.04 | 10.16 | 13.63 | 6.47 | 8.68 | 6.47 | 10.16 | 5.52 | 7.41 |
| kraft/twine-green | #dcc4a2 | #231a10 | #231a10 | #4f3f2b | #f1e4cd | #2f5a2c | #264c24 | 10.16 | 13.63 | 6.00 | 8.04 | 10.16 | 13.63 | 5.82 | 7.81 | 5.82 | 10.16 | 4.76 | 6.38 |
| carbon/toner-red | #17171a | #f3efe4 | #f3efe4 | #b5b0a4 | #232328 | #ff6b57 | #ff8f7f | 15.57 | 13.61 | 8.27 | 7.23 | 15.57 | 13.61 | 8.08 | 7.07 | 8.08 | 15.57 | 6.38 | 5.58 |
| carbon/highlighter | #17171a | #f3efe4 | #f3efe4 | #b5b0a4 | #232328 | #e6f24a | #dfee5c | 15.57 | 13.61 | 8.27 | 7.23 | 15.57 | 13.61 | 14.07 | 12.31 | 14.07 | 15.57 | 14.62 | 12.79 |
| carbon/cyan | #17171a | #f3efe4 | #f3efe4 | #b5b0a4 | #232328 | #57d3ff | #7cdcff | 15.57 | 13.61 | 8.27 | 7.23 | 15.57 | 13.61 | 11.53 | 10.08 | 11.53 | 15.57 | 10.36 | 9.06 |
| carbon/hot-pink | #17171a | #f3efe4 | #f3efe4 | #b5b0a4 | #232328 | #ff7ac6 | #ff9ad4 | 15.57 | 13.61 | 8.27 | 7.23 | 15.57 | 13.61 | 9.22 | 8.06 | 9.22 | 15.57 | 7.54 | 6.59 |
| chalkboard/chalk-yellow | #1d382f | #f4f1e4 | #f4f1e4 | #bccabd | #28473c | #ffd866 | #ffe08a | 11.18 | 9.02 | 7.43 | 5.99 | 11.18 | 9.02 | 9.81 | 7.92 | 9.81 | 11.18 | 9.20 | 7.42 |
| chalkboard/chalk-pink | #1d382f | #f4f1e4 | #f4f1e4 | #bccabd | #28473c | #ffa9b8 | #ffbcc8 | 11.18 | 9.02 | 7.43 | 5.99 | 11.18 | 9.02 | 8.00 | 6.46 | 8.00 | 11.18 | 7.00 | 5.65 |
| chalkboard/chalk-blue | #1d382f | #f4f1e4 | #f4f1e4 | #bccabd | #28473c | #a4d6ff | #b9e0ff | 11.18 | 9.02 | 7.43 | 5.99 | 11.18 | 9.02 | 9.14 | 7.38 | 9.14 | 11.18 | 8.22 | 6.63 |
| cyanotype/print-white | #123a6d | #f3f7ff | #f3f7ff | #bfd0ea | #1b4a86 | #d9e8ff | #dcebff | 10.56 | 8.25 | 7.25 | 5.66 | 10.56 | 8.25 | 9.38 | 7.33 | 9.38 | 10.56 | 9.15 | 7.15 |
| cyanotype/signal-yellow | #123a6d | #f3f7ff | #f3f7ff | #bfd0ea | #1b4a86 | #ffd447 | #ffdf73 | 10.56 | 8.25 | 7.25 | 5.66 | 10.56 | 8.25 | 8.67 | 6.77 | 8.67 | 10.56 | 7.97 | 6.23 |
| cyanotype/coral | #123a6d | #f3f7ff | #f3f7ff | #bfd0ea | #1b4a86 | #ffa593 | #ffb8aa | 10.56 | 8.25 | 7.25 | 5.66 | 10.56 | 8.25 | 6.85 | 5.35 | 6.85 | 10.56 | 5.97 | 4.66 |
| midnight/flamingo | #25173a | #fbf3ff | #fbf3ff | #c6b7d9 | #33224e | #ff7fb0 | #ff9cc3 | 15.34 | 13.09 | 8.85 | 7.55 | 15.34 | 13.09 | 8.55 | 7.30 | 8.55 | 15.34 | 7.06 | 6.03 |
| midnight/mint | #25173a | #fbf3ff | #fbf3ff | #c6b7d9 | #33224e | #6fe3b5 | #8cebc5 | 15.34 | 13.09 | 8.85 | 7.55 | 15.34 | 13.09 | 11.73 | 10.01 | 11.73 | 15.34 | 10.56 | 9.01 |
| midnight/ember | #25173a | #fbf3ff | #fbf3ff | #c6b7d9 | #33224e | #ffab57 | #ffbd7a | 15.34 | 13.09 | 8.85 | 7.55 | 15.34 | 13.09 | 10.15 | 8.66 | 10.15 | 15.34 | 8.88 | 7.58 |

## Patterns

Eight patterns, printed in the theme's own colours, and any of them may lie on any paper. Text can end up on top of a mark, so the ratios below are measured against the marks themselves: ink, muted text and links, on every one of the 46 pairs, with the worst case shown. Strengths are read from `MemberPageV2View.module.css`.

| Pattern | Printed in | Lowest text contrast on a mark | Where |
|---|---|---:|---|
| ruled | border 7% | 4.90 | interactiveBlue on kraft/stamp-red |
| grid | border 7%, interactiveBlue 11% | 4.68 | interactiveBlue on kraft/stamp-red |
| stripes | decorativeRed 7%, interactiveBlue 7% | 4.99 | interactiveBlue on kraft/stamp-red |
| checks | decorativeRed 5% | 5.19 | interactiveBlue on kraft/stamp-red |
| crosses | border 11% | 4.54 | interactiveBlue on kraft/stamp-red |
| confetti | decorativeRed 14%, interactiveBlue 13% | 4.54 | interactiveBlue on kraft/stamp-red |

- `plain` prints nothing.
- `dots` is the one exception to the measurement. Its marks are specks, less than two pixels across and fifteen apart, so they never form the ground a letter stands on.

Patterns are background-only, take no pointer input, hold still, stop at the edge of the surface they belong to, and leave the fixed HAM fonts, the DOM order and the spacing alone.
