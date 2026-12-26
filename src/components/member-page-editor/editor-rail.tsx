"use client";

import { EditorTabPanel, EditorTabs } from "./editor-tabs";

export type EditorRailTab = "outline" | "images";

const RAIL_ID_PREFIX = "member-page-rail";

/**
 * The two tools that belong to the whole page: its structure and its pictures.
 *
 * They take turns behind tabs, so both are one step away however long the page
 * is and however little room there is.
 */
export function EditorRail({
  activeTab,
  onTabChange,
  imageCount,
  outline,
  images,
}: {
  activeTab: EditorRailTab;
  onTabChange: (tab: EditorRailTab) => void;
  imageCount: number;
  outline: React.ReactNode;
  images: React.ReactNode;
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" data-editor-rail="true">
      <EditorTabs
        label="Page tools"
        idPrefix={RAIL_ID_PREFIX}
        tabs={[
          { id: "outline", label: "Outline" },
          { id: "images", label: `Images (${imageCount})` },
        ]}
        active={activeTab}
        onChange={onTabChange}
      />
      <EditorTabPanel
        idPrefix={RAIL_ID_PREFIX}
        id="outline"
        active={activeTab === "outline"}
        className="flex min-h-0 flex-1 flex-col"
      >
        {outline}
      </EditorTabPanel>
      <EditorTabPanel
        idPrefix={RAIL_ID_PREFIX}
        id="images"
        active={activeTab === "images"}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        {images}
      </EditorTabPanel>
    </div>
  );
}
