# Member Page V2 Renderer

Server-renderable React components for V2 member pages. Zero client-side dependencies—no `use client`, TipTap, dnd-kit, upload, or editor code.

## Exports

```ts
import { MemberPageV2View } from "@/components/member-page-v2";
import type { MemberPageV2ViewProps, AssetMetadata } from "@/components/member-page-v2";
```

## Component API

```tsx
<MemberPageV2View
  document={validatedMemberPageDocumentV2}
  theme={resolvedThemeAccent}
  assetMetadata={assetMetadataMap}
/>
```

### Props

- **`document`**: `MemberPageDocumentV2` — A validated V2 document (frame + blocks).
- **`theme`**: `ResolvedMemberThemeAccent` — Resolved theme with semantic tokens.
- **`assetMetadata`**: `ReadonlyMap<string, AssetMetadata>` — Asset ID → verified width/height/mimeType.

### AssetMetadata

```ts
interface AssetMetadata {
  width: number;
  height: number;
  mimeType: string;
}
```

Member-uploaded asset sources are always same-origin `/member-assets/<assetId>`. HAM project artwork comes directly from the reviewed static project catalog. Documents never contain object keys, presigned URLs, or remote URLs.

Pages offer every picture in several sizes through `?w=` (see `src/lib/members/assets/widths.ts`); the browser picks one.

## Design Intent

- **One look, many pages**: A document stores IDs from the closed registry in `src/lib/members/v2/look.ts`. The renderer turns them into `data-` attributes, and the style sheets here decide what they mean. A page without a look renders with every default.
- **Blocks answer to their own width**: Layout uses container queries, so the same block works across a page, in half a row and in the editor.
- **Fail closed**: Missing general-image metadata omits the image; missing external-project artwork uses the shared art-pending tile; no remote leakage.
- **Accessibility**: Decorative images use `alt=""`, informative images require non-empty alt text. Stickers and patterns are hidden from assistive technology; a divider is a separator without words.
- **Semantic HTML**: Rich-text JSON renders to React elements; never `dangerouslySetInnerHTML`.
- **Safe links**: External links use `rel="noopener noreferrer"`.
- **Contained embeds**: Pasted iframe HTML is reduced to a validated HTTPS URL,
  title, and layout before storage. The renderer owns the iframe sandbox and
  permissions; member-authored HTML and attributes are never rendered. "Open"
  above a YouTube, Vimeo or Spotify player leads to the normal page.

## Where things are

| Path | What it holds |
|---|---|
| `MemberPageV2View.tsx` | The page: sheet, frame, body |
| `MemberPageV2Sheet.tsx` | How profile, blocks and the closing sticker are arranged; shared with the editor |
| `MemberPageThemeStyle.tsx` | The colors and the pattern of the chosen paper |
| `frame/` | The profile in its six header layouts; `name-measure.ts` sizes the name |
| `blocks/` | One file per block; `gallery-rows.ts` divides a gallery into rows |
| `MemberSticker.tsx` | The 20 drawn stickers |
| `page-composition.ts` | Which block stands beside the profile, and how rows degrade |

## Supported Blocks

| Block Type | Variants | Notes |
|---|---|---|
| `richText` | plain (not stored), `card`, `columns`, `notebook` | Paragraph, H2/H3, lists, blockquotes, bold/italic/link. |
| `featuredProject` | `card`, `artwork-first`, `spread` | HAM registry or external project. |
| `projectList` | `stacked`, `compact`, `grid` | One or more HAM/external projects. |
| `additionalLinks` | `list`, `buttons`, `cards` | Labeled HTTPS links with optional descriptions. |
| `image` | `framed`, `wide`, `polaroid`, `small` | Single image with optional caption. |
| `gallery` | `grid`, `strip`, `collage`, `polaroids` | Two or more images with optional captions. Only `polaroids` crops, to a square. |
| `calloutQuote` | `note`, `quote`, `sticky`, `banner`, `pull` | Plain text; `quote` and `pull` support attribution. |
| `embed` | `compact`, `standard`, `widescreen` | Sandboxed HTTPS iframe with a required accessible title and optional HAM frame. |
| `facts` | `list`, `tickets`, `ranked` | Short pairs of a label and an optional value. |
| `divider` | `squiggle`, `cut`, `stars`, `rule` | Decoration between two parts of a page. |
| `puff` | one per pose | Puff, with an optional line to say. |

Every block except `divider` and `puff` takes an optional title of its own.
What members may choose, and why, is in
[`MEMBER_PAGE_LOOKS_SPEC.md`](../../../docs/website/plans/MEMBER_PAGE_LOOKS_SPEC.md).

## Testing

Renderer tests verify:

- All frame fields and every block/variant render from canonical fixtures.
- Every header layout, lettering, portrait mount and sticker keeps the page's words and structure.
- Exactly one H1; H2/H3 rich-text semantics; React escaping; no dangerous HTML.
- HAM catalog artwork, external art-pending/member artwork states, safe link rels, same-origin upload paths, dimensions, and alt/decorative semantics.
- Missing asset metadata fails closed without remote/object-key leakage.
- Embed parsing drops provider HTML/attributes and rejects non-HTTPS sources;
  rendered iframes carry fixed sandbox, permissions, referrer policy, and lazy loading.
- Source-level assertion: no imports from editor, TipTap, dnd-kit, upload, or `use client`.

Run tests:

```sh
npx vitest run tests/unit/member-v2-renderer tests/unit/member-v2-dressed-page tests/unit/member-gallery-rows
```
