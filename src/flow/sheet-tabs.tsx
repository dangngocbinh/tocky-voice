/**
 * Tabs inside a side panel: one short list of settings at a time instead of every
 * section stacked into one long scroll. The first tab holds what most people change.
 */

import { type ReactNode, useState } from "react";

export interface SheetTab {
  id: string;
  label: string;
  content: ReactNode;
}

export function SheetTabs({ tabs }: { tabs: SheetTab[] }) {
  const [current, setCurrent] = useState(tabs[0]?.id);
  const tab = tabs.find((t) => t.id === current) ?? tabs[0];

  return (
    <>
      <div className="stabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === tab.id}
            className={`stabs__tab ${t.id === tab.id ? "is-on" : ""}`}
            onClick={() => setCurrent(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="stabs__panel" role="tabpanel">
        {tab.content}
      </div>
    </>
  );
}
