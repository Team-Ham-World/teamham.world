"use client";

import { useRef, type ReactNode } from "react";

export interface EditorTab<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly icon?: ReactNode;
}

/** One row of tabs. The arrow keys move between them, as in any tab list. */
export function EditorTabs<T extends string>({
  label,
  idPrefix,
  tabs,
  active,
  onChange,
  className = "flex",
}: {
  label: string;
  /** Tabs are `<prefix>-tab-<id>`, their panels `<prefix>-panel-<id>`. */
  idPrefix: string;
  tabs: readonly EditorTab<T>[];
  active: T;
  onChange: (tab: T) => void;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    const index = tabs.findIndex((tab) => tab.id === active);
    const target = {
      ArrowRight: tabs[(index + 1) % tabs.length],
      ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    }[event.key];
    if (!target) return;
    event.preventDefault();
    onChange(target.id);
    listRef.current
      ?.querySelector<HTMLButtonElement>(`#${idPrefix}-tab-${target.id}`)
      ?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={`shrink-0 border-b border-ink/25 bg-paper ${className}`}
      onKeyDown={onKeyDown}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`${idPrefix}-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          aria-controls={`${idPrefix}-panel-${tab.id}`}
          tabIndex={active === tab.id ? 0 : -1}
          className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 px-1 py-2 text-[0.8125rem] leading-none font-bold text-muted transition-colors hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-interactive-blue aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-[inset_0_-3px_0_0_var(--color-ink)] @min-[27rem]:flex-col @min-[27rem]:gap-1"
          onClick={() => onChange(tab.id)}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function EditorTabPanel({
  idPrefix,
  id,
  active,
  className = "",
  children,
}: {
  idPrefix: string;
  id: string;
  active: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={`${idPrefix}-panel-${id}`}
      role="tabpanel"
      aria-labelledby={`${idPrefix}-tab-${id}`}
      hidden={!active}
      className={className}
    >
      {children}
    </div>
  );
}
