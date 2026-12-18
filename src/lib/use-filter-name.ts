import { useT } from "./i18n";
import type { Mode } from "./types";

/**
 * Display name of a filter. Factory filters keep an English name in settings and are
 * shown in the UI language until the user renames them — everywhere a filter is named
 * (cards, recording panel, history), so the same filter never shows under two names.
 */
export function useFilterName() {
  const t = useT();
  const factory: Record<string, [string, string]> = {
    raw: ["Raw", t.flow.noFilter],
    clean: ["Clean", t.flow.filterClean],
    english: ["English", t.flow.filterEnglish],
  };
  return (mode: Pick<Mode, "id" | "name">) => {
    const f = factory[mode.id];
    return f && mode.name === f[0] ? f[1] : mode.name;
  };
}
