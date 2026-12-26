"use client";

import type {
  MemberPageFrameV2,
  SocialPlatformId,
} from "@/lib/members/v2/document";
import { MEMBER_DEFAULT_TAG } from "@/lib/members/v2/document";
import { SOCIAL_PLATFORMS } from "@/lib/members/socials";
import {
  MAX_DISPLAY_NAME_CHARS,
  MAX_SUMMARY_CHARS,
  MAX_TAG_CHARS,
  MAX_URL_CHARS,
} from "@/lib/members/v2/limits";

import { isLikelyHttpsUrl } from "./block-catalog";
import type { EditorAsset } from "./asset-api";
import {
  EDITOR_CONTROL,
  InspectorSection,
  TextAreaField,
  TextField,
} from "./editor-controls";
import { BrushIcon } from "./editor-icons";
import { OptionalImageFields } from "./image-fields";

const HTTPS_ERROR = "Use a full https:// address.";

/**
 * What the profile at the top of the page says. How it looks is chosen in
 * Design, for the whole page at once.
 *
 * Website and socials live here permanently: they are part of the fixed
 * profile, and an Additional links block never replaces them.
 */
export function FrameInspector({
  frame,
  assets,
  onChange,
  onOpenDesign,
}: {
  frame: MemberPageFrameV2;
  assets: readonly EditorAsset[];
  onChange: (patch: Partial<MemberPageFrameV2>) => void;
  onOpenDesign?: () => void;
}) {
  return (
    <div className="space-y-6">
      <InspectorSection>
        <TextField
          id="frame-display-name"
          label="Display name"
          value={frame.displayName}
          maxLength={MAX_DISPLAY_NAME_CHARS}
          onChange={(displayName) => onChange({ displayName })}
          error={
            frame.displayName.trim() === ""
              ? "Add the name for your page."
              : undefined
          }
        />
        <TextField
          id="frame-tag"
          label="Stamp above your name"
          optional
          value={frame.tag ?? ""}
          placeholder={MEMBER_DEFAULT_TAG}
          maxLength={MAX_TAG_CHARS}
          onChange={(tag) =>
            onChange({ tag: tag.trim() === "" ? undefined : tag })
          }
        />
        <TextAreaField
          id="frame-summary"
          label="Short introduction"
          optional
          rows={5}
          value={frame.summary ?? ""}
          maxLength={MAX_SUMMARY_CHARS}
          hint="Also shown on your card in the members directory."
          onChange={(value) =>
            onChange({ summary: value === "" ? null : value })
          }
        />
      </InspectorSection>

      <InspectorSection title="Portrait">
        <OptionalImageFields
          id="frame-portrait"
          newId="new-frame-portrait"
          image={frame.portrait}
          assets={assets}
          onChange={(portrait) => onChange({ portrait })}
          labels={{
            add: "Add portrait",
            use: "Use as portrait",
            remove: "Remove portrait from page",
          }}
        />
      </InspectorSection>

      {onOpenDesign ? (
        <InspectorSection
          title="Look"
          description="Paper, colors, header, lettering and stickers are all in Design."
        >
          <button
            type="button"
            className={EDITOR_CONTROL}
            onClick={onOpenDesign}
          >
            <BrushIcon />
            Open Design
          </button>
        </InspectorSection>
      ) : null}

      <InspectorSection title="Links">
        <TextField
          id="frame-website"
          label="Personal site"
          optional
          type="url"
          inputMode="url"
          value={frame.websiteUrl ?? ""}
          maxLength={MAX_URL_CHARS}
          error={
            frame.websiteUrl && !isLikelyHttpsUrl(frame.websiteUrl)
              ? HTTPS_ERROR
              : undefined
          }
          onChange={(value) =>
            onChange({ websiteUrl: value === "" ? null : value })
          }
        />
        {SOCIAL_PLATFORMS.map((platform) => {
          const id = platform.id as SocialPlatformId;
          const value = frame.socialLinks[id] ?? "";

          return (
            <TextField
              key={id}
              id={`frame-social-${id}`}
              label={platform.label}
              optional
              type="url"
              inputMode="url"
              value={value}
              maxLength={MAX_URL_CHARS}
              error={
                value !== "" && !isLikelyHttpsUrl(value)
                  ? HTTPS_ERROR
                  : undefined
              }
              onChange={(next) => {
                const socialLinks = { ...frame.socialLinks };
                if (next.trim() === "") delete socialLinks[id];
                else socialLinks[id] = next;
                onChange({ socialLinks });
              }}
            />
          );
        })}
      </InspectorSection>
    </div>
  );
}
