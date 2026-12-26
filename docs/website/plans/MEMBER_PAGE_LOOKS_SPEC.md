# Member Page Looks Specification

**Document Status**: IMPLEMENTED IN CODE / NOT YET DEPLOYED
**Last Updated**: 2026-12-25
**Route**: `teamham.world/m/<slug>`
**Extends**: [Member Page Personalization V2 Specification](MEMBER_PAGE_PERSONALIZATION_V2_SPEC.md)

## 1. Goal and scope

Members can make their page look like their own. Every page still reads as HAM: same paper, same ink, same two typefaces, same hand-made marks.

This document replaces the V2 specification only for:

- the themes and accents (§6.3) and what a member may style (§6.4);
- the frame fields `tag`, `cover` and `look` (§7.1, §7.2);
- block titles, new block looks, new blocks and the block limit (§7.6, §8);
- the editor's modes and its layout on small screens (§9.2, §9.3);
- the sizes a member picture is delivered in (§11.4); and
- what the member directory shows (§16.3).

Everything else in V2 stays in force. Fonts, custom colors, custom CSS, spacing and motion remain out of members' hands.

## 2. The rule behind every choice

A page stores the ID of a reviewed look and nothing else. What an ID looks like belongs to the application. Members get thousands of combinations without a single style of their own, and a look can be improved later on every page that uses it.

- Every choice has a default. A page never stores the default: an absent key means "not chosen". Pages saved before a choice existed stay exactly as they were.
- An unknown ID, an unknown key or a default written out loud is refused.
- The registry is [`src/lib/members/v2/look.ts`](../../../src/lib/members/v2/look.ts); themes are in [`themes.ts`](../../../src/lib/members/v2/themes.ts).

## 3. What a member can choose

| Choice | Options (default first) |
|---|---|
| Header | Side by side, poster, banner, centered, member card, sidebar |
| Name | Underlined, marker, label, cut out, stamp, plain |
| Portrait | Print, instant photo, taped, postage stamp, round |
| Cards | Cut paper, flat, taped, stitched, open |
| Pattern | The paper's own; or plain, ruled, grid, dots, stripes, checks, crosses, confetti |
| Stickers | One of 20 drawn stickers on the portrait, next to the name and at the end of the page |
| Stamp text | Up to 32 characters above the name; "HAM member" when left empty |
| Cover | One wide picture, only with the banner header |

A cover without the banner header is refused. Publishing makes every referenced picture public, and a cover that no layout shows would be public without its owner seeing it.

Only the side-by-side header puts the first block next to the profile. A row or a divider never takes that place.

### Papers

14 themes with 46 reviewed paper and accent pairs. The measured contrast of every pair is in [the evidence document](../evidence/MEMBER_PAGE_V2_THEME_CONTRAST.md).

| Light | Dark |
|---|---|
| Paper (default), Newsprint, Blueprint, Riso, Gallery, Postcard, Sunday comics, Ledger, Airmail, Kraft | Carbon copy, Chalkboard, Cyanotype, Midnight |

## 4. Blocks

A page holds up to 24 blocks. Blocks inside a two-block row count one by one. One featured project per page, as before.

| Block | Looks |
|---|---|
| Rich text | plain, card, columns, notebook |
| Featured project | card, artwork-first, spread |
| Project list | stacked, compact, grid |
| Additional links | list, buttons, cards |
| Image | framed, wide, polaroid, small |
| Gallery | grid, strip, collage, polaroids |
| Callout or quote | note, quote, sticky, banner, pull (only `quote` and `pull` name a source) |
| Embed | compact, standard, widescreen |
| **Facts** (new) | list, tickets, ranked; short pairs of a label and an optional value |
| **Divider** (new) | squiggle, cut, stars, rule; never carries a title |
| **Puff** (new) | a pose, with up to 140 characters to say |

Every block except the divider and Puff can carry its own title (60 characters). Without one it keeps the old default, such as "Gallery". `null` removes a default title.

### Embeds

Members paste the address they are looking at. YouTube, Vimeo and Spotify pages are translated to their players, and the "Open" link above a player leads back to the normal page. YouTube and Vimeo use the player that does not track visitors for ads or statistics. Any other HTTPS address is used as it is.

## 5. Every screen size

- Blocks answer to their own width, not the window's. A gallery works across a page, in half a row and in the editor.
- Two-block rows stand side by side from 42rem of page width, or 50rem when one block is a third. Below that they stack. The stored order is the reading order.
- Names are measured on the server and set as large as their longest word allows. A name never scrolls sideways and is never cut off.
- A grid gallery is cut into rows of equal height without cropping, once for wide and once for narrow containers ([`gallery-rows.ts`](../../../src/components/member-page-v2/blocks/gallery-rows.ts)). No picture is left alone beside an empty space if another way of dividing them fits.
- Nothing is turned below 400 px except the stamps. Reduced motion shows every page in its final state.

## 6. Editor

- Three modes: **Edit** (words and blocks), **Design** (everything in section 3) and **Preview** (phone, tablet or desktop width).
- Design shows live samples in the member's own colors. "Shuffle the look" picks a new paper and matching styles; stickers and the cover were picked by hand and are left alone. Every design change can be undone.
- From 80rem the outline and the inspector stand beside the page. Below that, on tablets and phones, they open as sheets. Every action works at 320 px.
- Pictures are chosen from thumbnails and can be uploaded from the same place.
- Visitors never download the editor. Next.js bundles all client parts of a route together, so the shell is loaded separately by [`editor-shell-lazy.tsx`](../../../src/components/member-page-editor/editor-shell-lazy.tsx); a test guards that boundary.

## 7. Pictures

`/member-assets/<assetId>` serves the original. `?w=` accepts 320, 640, 1080 and 1600 and returns a smaller WebP; any other value returns the original. Pages offer all sizes and the browser picks one.

A smaller picture is made for each request, after the same access check as the original, and is not stored or cached. A picture that is taken down is gone in every size at the same moment. The cost is some server time per picture view.

## 8. Directory

`/members`, the homepage preview and `/api/members` add two fields from the published page: `palette` (the reviewed colors of its theme and accent) and `portraitAssetId`. Cards wear the member's own colors and show the portrait, or their first letter. Everything else that §16.3 keeps out of the directory stays out.

## 9. Release and going back

- No database migration. The new fields live in the existing document columns.
- **Going back needs care.** The older validator refuses fields it does not know. If the application is rolled back after members have saved a new look, those pages answer "not found" until the newer version returns or the fields are removed from the stored documents.
- `sharp` is a direct dependency, pinned to one version, because the picture route needs it at runtime.

## 10. Checks

- Unit tests cover validation of every ID, the stored form of defaults, rendering of every look, gallery rows, name sizes, embed addresses and the editor boundary.
- Browser tests cover editing, designing, uploading, publishing and conflicts on phone, tablet and desktop sizes.
