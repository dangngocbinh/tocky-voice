/**
 * Both windows load the same bundle; the window label decides what to render.
 * Keeping one entry point avoids a second Vite build target for a 200px panel.
 *
 * The language provider wraps both, so the overlay speaks the same language as the
 * settings window without each surface fetching and resolving it separately — and the
 * theme is applied the same way, so switching it repaints the floating panels too.
 */

import { lazy, Suspense, useEffect, useState } from "react";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { listen } from "@tauri-apps/api/event";
import * as api from "./lib/api";
import { dictionaryFor, resolveLanguage, TranslationContext } from "./lib/i18n";
import type { UiLanguage } from "./lib/i18n";
import { useTheme } from "./lib/theme";
import type { UiTheme } from "./lib/theme";

// Each window loads only the code for what it shows. The overlay is built at startup
// and sits in memory all session; it has no use for the settings screen, the
// onboarding flow and every editor behind them, which make up most of the bundle.
const OverlayPanel = lazy(() =>
  import("./overlay-panel").then((m) => ({ default: m.OverlayPanel })),
);
const PlayerPanel = lazy(() =>
  import("./player-panel").then((m) => ({ default: m.PlayerPanel })),
);
const SettingsApp = lazy(() =>
  import("./settings-app").then((m) => ({ default: m.SettingsApp })),
);

export function AppRoot() {
  const label = getCurrentWebviewWindow().label;
  const [preference, setPreference] = useState<UiLanguage>("system");
  const [theme, setTheme] = useState<UiTheme>("system");

  useEffect(() => {
    const load = () =>
      api
        .getSettings()
        .then((s) => {
          setPreference(s.ui_language ?? "system");
          setTheme(s.theme ?? "system");
        })
        .catch(() => undefined);
    load();
    // Picking a language in Settings must retitle the overlay too, not just this
    // window — and the same goes for the theme.
    const off = listen(api.EVENTS.settingsChanged, load);
    return () => {
      off.then((fn) => fn()).catch(() => undefined);
    };
  }, []);

  useTheme(theme);

  return (
    <TranslationContext.Provider value={dictionaryFor(resolveLanguage(preference))}>
      <Suspense fallback={null}>
        {label === "overlay" ? (
          <OverlayPanel />
        ) : label === "player" ? (
          <PlayerPanel />
        ) : (
          <SettingsApp />
        )}
      </Suspense>
    </TranslationContext.Provider>
  );
}
