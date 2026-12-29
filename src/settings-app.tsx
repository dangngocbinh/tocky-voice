/**
 * Main window shell: a slim header over the flow screen, plus one side panel for
 * whichever block's settings are open.
 *
 * Edits save automatically on a short debounce. Everything here is small and
 * reversible, and a hotkey change should take effect the moment you finish setting it.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import { getCurrentWindow } from "@tauri-apps/api/window";
import * as api from "./lib/api";
import { useDictationEvents } from "./lib/use-dictation-events";
import { useUpdateCheck } from "./lib/use-update-check";
import { useT } from "./lib/i18n";
import { useTheme } from "./lib/theme";
import { OnboardingFlow } from "./onboarding/onboarding-flow";
import type { AppSettings } from "./lib/types";
import { UpdateBanner } from "./components/update-banner";
import { GearGlyph, InfoIcon, LogIcon, SpeakerIcon, WaveMark } from "./components/icons";
import { ConfigSheet, type Sheet } from "./flow/config-sheet";
import { FlowScreen } from "./flow/flow-screen";

const SAVE_DEBOUNCE_MS = 400;

/** Backoff for the settings load: 200ms, 400ms, 800ms, 1.6s, 3.2s, then give up and say so. */
const LOAD_RETRIES = 5;
const LOAD_RETRY_MS = 200;

export function SettingsApp() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { phase } = useDictationEvents();
  const t = useT();
  // Never checks (and never shows a banner) until onboarding is done — a first-run
  // user should not see "a new version is out" mid-walkthrough.
  const updateCheck = useUpdateCheck(
    Boolean(settings?.auto_check_updates) && Boolean(settings?.onboarding_completed),
  );

  const saveTimer = useRef<number | undefined>(undefined);
  // Distinguishes local edits from settings pushed by the backend (e.g. a mode switched
  // by hotkey), so an inbound update is not echoed straight back.
  const dirty = useRef(false);
  /** The edit waiting to be saved, so a filter picked meanwhile can be put into it. */
  const pending = useRef<AppSettings | null>(null);

  // This one call gates the entire window — every other tab is behind `settings` being
  // non-null. Swallowing its rejection therefore cost the whole session: the app sat on
  // "Loading" forever and said nothing about why. Retry a few times (the failures worth
  // recovering from are transient), then show the error and offer the retry by hand.
  const loadSettings = useCallback(async () => {
    setLoadError(null);
    for (let attempt = 0; ; attempt++) {
      try {
        setSettings(await api.getSettings());
        return;
      } catch (e) {
        if (attempt >= LOAD_RETRIES) {
          setLoadError(String(e));
          return;
        }
        await new Promise((r) => window.setTimeout(r, LOAD_RETRY_MS << attempt));
      }
    }
  }, []);

  useEffect(() => {
    getVersion().then((v) => {
      setVersion(v);
      // The rail already shows the version in small type; the title bar is the
      // spot people actually glance at, so it carries the version too.
      getCurrentWindow().setTitle(`Tocky Voice v${v}`).catch(() => undefined);
    }).catch(() => undefined);
    void loadSettings();
    const off = listen(api.EVENTS.settingsChanged, () => {
      if (dirty.current) return;
      api
        .getSettings()
        // Edited while this was loading: the answer is already out of date.
        .then((s) => !dirty.current && setSettings(s))
        .catch(() => undefined);
    });
    return () => {
      off.then((fn) => fn()).catch(() => undefined);
    };
  }, [loadSettings]);

  const update = useCallback((next: AppSettings) => {
    dirty.current = true;
    pending.current = next;
    setSettings(next);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const saving = pending.current;
      if (!saving) return;
      api
        .saveSettings(saving)
        .then(() => setSaveError(null))
        .catch((e) => setSaveError(String(e)))
        .finally(() => {
          // A newer edit is waiting for its own save.
          if (pending.current !== saving) return;
          pending.current = null;
          dirty.current = false;
        });
    }, SAVE_DEBOUNCE_MS);
  }, []);

  // Not debounced like the edits: people pick a filter and start talking at once.
  const selectFilter = useCallback((id: string) => {
    setSettings((s) => s && { ...s, active_mode_id: id });
    if (pending.current) pending.current = { ...pending.current, active_mode_id: id };
    api
      .setActiveMode(id)
      .then(() => setSaveError(null))
      .catch((e) => {
        setSaveError(String(e));
        // Never leave a filter lit that the next take would not use.
        if (!dirty.current) api.getSettings().then(setSettings).catch(() => undefined);
      });
  }, []);

  // Saving is debounced, so waiting for the backend's settings-changed event would
  // leave a theme click hanging for half a second. This window applies its own copy
  // straight away; `AppRoot` still applies the saved one for the floating panels.
  useTheme(settings?.theme ?? "system");

  if (!settings) {
    return (
      <div className="loading">
        {loadError === null ? (
          t.nav.loading
        ) : (
          <div className="loading__failure">
            <p className="loading__headline">{t.nav.loadFailed}</p>
            <pre className="loading__detail">{loadError}</pre>
            <button className="btn-primary" type="button" onClick={() => void loadSettings()}>
              {t.nav.retry}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Shown over everything: on a fresh install none of the tabs behind it can do
  // anything useful until the walkthrough's steps are done anyway.
  if (!settings.onboarding_completed) {
    return (
      <OnboardingFlow
        settings={settings}
        onSettingsChange={update}
        onDone={() => setSheet(null)}
      />
    );
  }

  const pip =
    phase === "recording" ? "live" : phase === "idle" ? "idle" : "busy";

  // The badge stays put once a newer version is known, even after the banner is
  // dismissed: dismissing means "not now", not "stop telling me".
  const updateAvailable =
    Boolean(updateCheck.update) &&
    (updateCheck.state === "available" ||
      updateCheck.state === "downloading" ||
      updateCheck.state === "installed");

  return (
    <div className="app app--flow">
      <header className="topbar">
        <WaveMark className="rail__mark" />
        <span className="rail__name">Tocky Voice</span>
        {updateAvailable ? (
          <button
            className="rail__update"
            onClick={() => setSheet({ kind: "settings" })}
            title={`${t.update.newVersionAvailable} v${updateCheck.update?.version}`}
          >
            <span className="rail__sub">{version ? `v${version}` : ""}</span>
            <span className="rail__badge">{t.update.badgeNew}</span>
          </button>
        ) : (
          <span className="rail__sub">{version ? `v${version}` : ""}</span>
        )}
        <span className="topbar__status">
          <span className={`rail__pip rail__pip--${pip}`} />
          {phase === "idle" ? t.flow.ready : t.phase[phase]}
        </span>
        <span className="topbar__spacer" />
        <button className="topbar__btn" onClick={() => setSheet({ kind: "history" })}>
          <LogIcon />
          {t.flow.history}
        </button>
        <button className="topbar__btn" onClick={() => setSheet({ kind: "read" })}>
          <SpeakerIcon />
          {t.flow.readAloud}
        </button>
        <button className="topbar__btn" onClick={() => setSheet({ kind: "about" })}>
          <InfoIcon />
          {t.flow.about}
        </button>
        <button className="topbar__btn" onClick={() => setSheet({ kind: "settings" })}>
          <GearGlyph />
          {t.flow.settings}
        </button>
      </header>

      {(saveError || (updateAvailable && !bannerDismissed && updateCheck.update)) && (
        <div className="topbar__notices">
          {saveError && <div className="notice notice--error">{saveError}</div>}
          {updateAvailable && !bannerDismissed && updateCheck.update && (
            <UpdateBanner
              update={updateCheck}
              version={updateCheck.update.version}
              onSeeWhatsNew={() => setSheet({ kind: "settings" })}
              onDismiss={() => setBannerDismissed(true)}
            />
          )}
        </div>
      )}

      <div className="app__body">
        <FlowScreen
          settings={settings}
          onSettingsChange={update}
          onSelectFilter={selectFilter}
          onOpen={setSheet}
        />
        {sheet && (
          <ConfigSheet
            sheet={sheet}
            settings={settings}
            onSettingsChange={update}
            onSelectFilter={selectFilter}
            onOpen={setSheet}
            version={version}
            update={updateCheck}
          />
        )}
      </div>
    </div>
  );
}
