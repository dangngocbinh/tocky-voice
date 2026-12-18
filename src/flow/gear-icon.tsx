/** The gear that opens a block's settings. Icon-only, so it carries its own label. */

import { GearGlyph } from "../components/icons";

export function GearIcon({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      className="fgear"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <GearGlyph className="fgear__icon" />
    </button>
  );
}
