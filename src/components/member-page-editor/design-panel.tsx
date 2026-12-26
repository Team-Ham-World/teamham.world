"use client";

import { useState, type ReactNode } from "react";

import {
  MemberCardSample,
  MemberNameSample,
  MemberPortraitSample,
  MemberSticker,
} from "@/components/member-page-v2";
import themeStyles from "@/components/member-page-v2/MemberPageV2View.module.css";
import { memberThemeStyle } from "@/components/member-page-v2/member-theme-presentation";
import type {
  MemberImageRef,
  MemberPageFrameV2,
} from "@/lib/members/v2/document";
import {
  MEMBER_CARD_STYLES,
  MEMBER_CARD_STYLE_OPTIONS,
  MEMBER_HEADER_LAYOUT_OPTIONS,
  MEMBER_NAME_STYLES,
  MEMBER_NAME_STYLE_OPTIONS,
  MEMBER_PATTERN_OPTIONS,
  MEMBER_PORTRAIT_STYLES,
  MEMBER_PORTRAIT_STYLE_OPTIONS,
  MEMBER_STICKER_IDS,
  MEMBER_STICKER_LABELS,
  MEMBER_STICKER_SLOTS,
  MEMBER_STICKER_SLOT_LABELS,
  MEMBER_THEME_PATTERNS,
  resolveMemberLook,
  type MemberStickerId,
  type MemberStickerSlot,
  type MemberThemePattern,
} from "@/lib/members/v2/look";
import {
  getRenderableMemberThemeDefinition,
  getSelectableMemberThemes,
  resolveRenderableThemeAccent,
  type ResolvedMemberThemeAccent,
} from "@/lib/members/v2/themes";

import type { EditorAsset } from "./asset-api";
import { isReadyAssetId } from "./asset-model";
import { HEADER_LOOKS } from "./block-looks";
import { ChoiceTiles, type Choice } from "./choice-tiles";
import {
  EDITOR_CONTROL,
  EDITOR_ICON_CONTROL,
  InspectorSection,
} from "./editor-controls";
import {
  CardsIcon,
  DiceIcon,
  LayoutIcon,
  LetteringIcon,
  PaperIcon,
  PersonIcon,
  StickerIcon,
  UndoIcon,
} from "./editor-icons";
import { EditorTabPanel, EditorTabs, type EditorTab } from "./editor-tabs";
import { OptionalImageFields } from "./image-fields";
import {
  changeLook,
  changeSticker,
  changeTheme,
  plainLook,
  shuffleLook,
  type LookPatch,
} from "./look-ops";

type DesignTab =
  | "paper"
  | "layout"
  | "name"
  | "portrait"
  | "cards"
  | "stickers";

const TAB_ICON = "size-5";
const DESIGN_TABS: readonly EditorTab<DesignTab>[] = [
  { id: "paper", label: "Paper", icon: <PaperIcon className={TAB_ICON} /> },
  { id: "layout", label: "Layout", icon: <LayoutIcon className={TAB_ICON} /> },
  { id: "name", label: "Name", icon: <LetteringIcon className={TAB_ICON} /> },
  {
    id: "portrait",
    label: "Portrait",
    icon: <PersonIcon className={TAB_ICON} />,
  },
  { id: "cards", label: "Cards", icon: <CardsIcon className={TAB_ICON} /> },
  {
    id: "stickers",
    label: "Stickers",
    icon: <StickerIcon className={TAB_ICON} />,
  },
];
const DESIGN_ID_PREFIX = "member-page-design";

export function designTabControlId(tab: DesignTab): string {
  return `${DESIGN_ID_PREFIX}-tab-${tab}`;
}

/** The part of the page a choice shows on, so the canvas can turn to it. */
export type DesignArea = "profile" | "portrait" | "cards" | "end";

const TAB_AREAS: Partial<Record<DesignTab, DesignArea>> = {
  layout: "profile",
  name: "profile",
  portrait: "portrait",
  cards: "cards",
  stickers: "profile",
};

/**
 * How the whole page looks, chosen from pictures of itself.
 *
 * Every sample is made with the page's own styles on the member's own paper,
 * with their own name and portrait, so a tile cannot promise something the
 * page then does differently.
 */
export function DesignPanel({
  frame,
  assets,
  canUndo,
  onChange,
  onUndo,
  onShow,
  onEditProfile,
}: {
  frame: MemberPageFrameV2;
  assets: readonly EditorAsset[];
  canUndo: boolean;
  /** The message says out loud what a change made of several choices did. */
  onChange: (patch: LookPatch, message?: string) => void;
  onUndo: () => void;
  onShow: (area: DesignArea) => void;
  /** Leads to the fields that hold the name and the portrait. */
  onEditProfile: () => void;
}) {
  const [tab, setTab] = useState<DesignTab>("paper");
  /**
   * Only the banner holds a cover, so every other header takes it off the
   * page. It comes back with the banner, unless it was removed on purpose or
   * has left the library since.
   */
  const [rememberedCover, setRememberedCover] = useState<MemberImageRef>();
  const cover =
    frame.cover ??
    (rememberedCover && isReadyAssetId(assets, rememberedCover.assetId)
      ? rememberedCover
      : undefined);
  const paper = getRenderableMemberThemeDefinition(frame.theme.id);
  const theme = resolveRenderableThemeAccent(
    frame.theme.id,
    frame.theme.accentId,
  );
  if (!paper || !theme) {
    throw new Error("Design panel received an unavailable theme/accent pair.");
  }
  const look = resolveMemberLook(frame.look, paper.pattern);
  const change = (patch: LookPatch, message?: string) => {
    if (frame.cover) setRememberedCover(frame.cover);
    onChange(patch, message);
  };
  const onPaper = (children: ReactNode, pattern = look.pattern) => (
    <Paper theme={theme} pattern={pattern}>
      {children}
    </Paper>
  );

  const panels: Record<DesignTab, ReactNode> = {
    paper: (
      <>
        <InspectorSection>
          <ChoiceTiles
            id="frame-theme"
            label="Paper"
            hint={paper.description}
            value={frame.theme.id}
            choices={getSelectableMemberThemes().map((option) => ({
              value: option.id,
              label: option.label,
              art: (
                <Paper
                  theme={
                    resolveRenderableThemeAccent(
                      option.id,
                      option.defaultAccentId,
                    )!
                  }
                  pattern={option.pattern}
                >
                  <PaperSpecimen />
                </Paper>
              ),
            }))}
            onChange={(id) => {
              const next = getSelectableMemberThemes().find(
                (option) => option.id === id,
              );
              if (!next) return;
              change(changeTheme(frame, { id, accentId: next.defaultAccentId }));
            }}
          />
          <ChoiceTiles
            id="frame-accent"
            label="Colors"
            value={frame.theme.accentId}
            choices={Object.entries(paper.accents).map(([value, accent]) => ({
              value,
              label: accent.label,
              art: (
                <span className="absolute inset-0 grid grid-cols-[3fr_2fr]">
                  <span style={{ background: accent.tokens.decorativeRed }} />
                  <span style={{ background: accent.tokens.interactiveBlue }} />
                </span>
              ),
            }))}
            artClassName="h-8"
            onChange={(accentId) =>
              change({ theme: { id: frame.theme.id, accentId } })
            }
          />
          <ChoiceTiles
            id="frame-pattern"
            label="Pattern"
            hint={`${paper.label} comes with ${MEMBER_PATTERN_OPTIONS[paper.pattern].label.toLowerCase()}.`}
            value={look.pattern}
            choices={MEMBER_THEME_PATTERNS.map((value) => ({
              value,
              label: MEMBER_PATTERN_OPTIONS[value].label,
              art: onPaper(null, value),
            }))}
            onChange={(pattern) => change(changeLook(frame, { pattern }))}
          />
        </InspectorSection>
        {frame.look || frame.theme.id !== "paper" ? (
          <InspectorSection>
            <button
              type="button"
              className={EDITOR_CONTROL}
              onClick={() => change(plainLook(), "Back to the plain HAM look.")}
            >
              Back to the plain look
            </button>
          </InspectorSection>
        ) : null}
      </>
    ),

    layout: (
      <>
        <InspectorSection>
          <ChoiceTiles
            id="frame-header"
            label="Header"
            value={look.header}
            choices={HEADER_LOOKS}
            tileWidth="7.5rem"
            artClassName="h-20 px-3"
            onChange={(header) => change(changeLook(frame, { header }, cover))}
          />
        </InspectorSection>
        {look.header === "banner" ? (
          <InspectorSection
            title="Cover picture"
            description={
              frame.cover
                ? undefined
                : "Without one, the banner is a strip of printed paper."
            }
          >
            <OptionalImageFields
              id="frame-cover"
              newId="new-frame-cover"
              image={frame.cover ?? null}
              assets={assets}
              onChange={(next) => {
                setRememberedCover(undefined);
                onChange({ cover: next ?? undefined });
              }}
              labels={{
                add: "Add cover picture",
                use: "Use as cover",
                remove: "Remove cover picture",
              }}
            />
          </InspectorSection>
        ) : null}
      </>
    ),

    name: (
      <InspectorSection>
        <ChoiceTiles
          id="frame-name-style"
          label="Lettering"
          value={look.name}
          choices={MEMBER_NAME_STYLES.map((value) => ({
            value,
            ...MEMBER_NAME_STYLE_OPTIONS[value],
            art: onPaper(
              <MemberNameSample
                name={sampleWord(frame.displayName)}
                lettering={value}
              />,
            ),
          }))}
          tileWidth="7.5rem"
          artClassName="h-20"
          onChange={(name) => change(changeLook(frame, { name }))}
        />
      </InspectorSection>
    ),

    portrait: (
      <InspectorSection>
        <ChoiceTiles
          id="frame-portrait-style"
          label="Mount"
          value={look.portrait}
          choices={MEMBER_PORTRAIT_STYLES.map((value) => ({
            value,
            label: MEMBER_PORTRAIT_STYLE_OPTIONS[value].label,
            art: onPaper(
              <MemberPortraitSample
                assetId={frame.portrait?.assetId ?? null}
                mount={value}
              />,
            ),
          }))}
          tileWidth="5.6rem"
          artClassName="h-24"
          onChange={(portrait) => change(changeLook(frame, { portrait }))}
        />
        {frame.portrait ? null : (
          <div>
            <p className="text-sm leading-relaxed text-muted">
              You have no portrait yet. The mount shows once you add one.
            </p>
            <button
              type="button"
              className={`${EDITOR_CONTROL} mt-3`}
              onClick={onEditProfile}
            >
              Go to your portrait
            </button>
          </div>
        )}
      </InspectorSection>
    ),

    cards: (
      <InspectorSection>
        <ChoiceTiles
          id="frame-card-style"
          label="Every card on the page"
          value={look.cards}
          choices={MEMBER_CARD_STYLES.map((value) => ({
            value,
            label: MEMBER_CARD_STYLE_OPTIONS[value].label,
            art: onPaper(<MemberCardSample cards={value} />),
          }))}
          tileWidth="5.6rem"
          artClassName="h-20"
          onChange={(cards) => change(changeLook(frame, { cards }))}
        />
      </InspectorSection>
    ),

    stickers: (
      <StickerFields
        frame={frame}
        stickers={look.stickers}
        onChange={change}
        onShow={onShow}
      />
    ),
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col @container">
      <EditorTabs
        label="Design"
        idPrefix={DESIGN_ID_PREFIX}
        tabs={DESIGN_TABS}
        active={tab}
        onChange={(next) => {
          setTab(next);
          const area = TAB_AREAS[next];
          if (area) onShow(area);
        }}
        className="grid grid-cols-3 @min-[27rem]:grid-cols-6"
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {DESIGN_TABS.map(({ id }) => (
          <EditorTabPanel
            key={id}
            idPrefix={DESIGN_ID_PREFIX}
            id={id}
            active={tab === id}
            className="space-y-6"
          >
            {tab === id ? panels[id] : null}
          </EditorTabPanel>
        ))}
      </div>
      <div className="flex shrink-0 gap-2 border-t border-ink/25 px-4 py-2.5">
        <button
          type="button"
          className={`${EDITOR_CONTROL} flex-1`}
          onClick={() => {
            const patch = shuffleLook(frame, cover);
            change(patch, `Shuffled. ${describeLook({ ...frame, ...patch })}`);
          }}
        >
          <DiceIcon className="size-5" />
          Shuffle the look
        </button>
        <button
          type="button"
          aria-label="Undo the last design change"
          title="Undo"
          disabled={!canUndo}
          className={EDITOR_ICON_CONTROL}
          onClick={onUndo}
        >
          <UndoIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}

/** A piece of a member's paper: colours, pattern and whatever is printed on it. */
function Paper({
  theme,
  pattern,
  children,
}: {
  theme: ResolvedMemberThemeAccent;
  pattern: MemberThemePattern;
  children: ReactNode;
}) {
  return (
    <span
      data-theme-scope="panel"
      data-theme-id={theme.themeId}
      data-accent-id={theme.accentId}
      data-pattern={pattern}
      className={`${themeStyles.themeSurface} grid size-full place-items-center overflow-hidden px-2`}
      style={memberThemeStyle(theme)}
    >
      {children}
    </span>
  );
}

/** Type, accent and link colour, the three things that tell papers apart. */
function PaperSpecimen() {
  return (
    <span className="grid w-full gap-1 px-1">
      <span className="font-display text-xl leading-none text-ink">Aa</span>
      <span className="flex h-1.5 gap-1">
        <span className="flex-1 bg-decorative-red" />
        <span className="w-1/3 bg-interactive-blue" />
      </span>
    </span>
  );
}

function StickerFields({
  frame,
  stickers,
  onChange,
  onShow,
}: {
  frame: MemberPageFrameV2;
  stickers: Partial<Record<MemberStickerSlot, MemberStickerId>>;
  onChange: (patch: LookPatch) => void;
  onShow: (area: DesignArea) => void;
}) {
  const [slot, setSlot] = useState<MemberStickerSlot>("name");

  return (
    <InspectorSection>
      <ChoiceTiles
        id="frame-sticker-slot"
        label="Where"
        hint={
          slot === "portrait" && !frame.portrait
            ? "This one shows once you have a portrait."
            : undefined
        }
        value={slot}
        choices={MEMBER_STICKER_SLOTS.map((value) => ({
          value,
          label: MEMBER_STICKER_SLOT_LABELS[value],
          art: <StickerArt id={stickers[value]} />,
        }))}
        tileWidth="5.6rem"
        onChange={(next) => {
          setSlot(next);
          onShow(next === "name" ? "profile" : next);
        }}
      />
      <ChoiceTiles
        id="frame-sticker"
        label="Sticker"
        value={stickers[slot] ?? "none"}
        choices={STICKER_CHOICES}
        tileWidth="2.75rem"
        artClassName="h-12"
        iconsOnly
        onChange={(sticker) =>
          onChange(
            changeSticker(frame, slot, sticker === "none" ? null : sticker),
          )
        }
      />
    </InspectorSection>
  );
}

const STICKER_CHOICES: readonly Choice<MemberStickerId | "none">[] = [
  { value: "none", label: "No sticker", art: <StickerArt /> },
  ...MEMBER_STICKER_IDS.map((value) => ({
    value,
    label: MEMBER_STICKER_LABELS[value],
    art: <StickerArt id={value} />,
  })),
];

function StickerArt({ id }: { id?: MemberStickerId }) {
  return id ? (
    <MemberSticker id={id} className="w-9" />
  ) : (
    <span className="size-8 rounded-full border-2 border-dashed border-ink/45" />
  );
}

/** Enough of somebody's name to letter, or a stand-in where it is too long. */
export function sampleWord(displayName: string): string {
  const [first = ""] = displayName.trim().split(/\s+/u);
  return first.length > 0 && first.length <= 7 ? first : "Name";
}

function describeLook(frame: MemberPageFrameV2): string {
  const paper = getRenderableMemberThemeDefinition(frame.theme.id);
  if (!paper) return "";
  const look = resolveMemberLook(frame.look, paper.pattern);
  return [
    `Paper: ${paper.label}`,
    `header: ${MEMBER_HEADER_LAYOUT_OPTIONS[look.header].label}`,
    `lettering: ${MEMBER_NAME_STYLE_OPTIONS[look.name].label}`,
    `cards: ${MEMBER_CARD_STYLE_OPTIONS[look.cards].label}.`,
  ].join(", ");
}
