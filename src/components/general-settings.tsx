/**
 * The general settings, split by how often they are wanted: everyday choices, history,
 * and the rarely touched rest. Each renders one tab of the settings panel. Hints are
 * kept to the few rows whose label alone would not say what they do.
 */

import type { ReactNode } from "react";
import { useT } from "../lib/i18n";
import type { AppSettings } from "../lib/types";
import { ConnectionAdvancedConfig } from "./connection-advanced-config";
import { Switch } from "./provider-fields";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

/** A label on the left, its control on the right, an optional one-line hint. */
export function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="row">
      <div>
        <div className="row__label">{label}</div>
        {hint && <span className="row__hint">{hint}</span>}
      </div>
      <div className="row__control">{children}</div>
    </div>
  );
}

export function GeneralSettings({ settings, onSettingsChange }: Props) {
  const t = useT();
  const set = (patch: Partial<AppSettings>) => onSettingsChange({ ...settings, ...patch });
  const audio = (patch: Partial<AppSettings["audio"]>) =>
    set({ audio: { ...settings.audio, ...patch } });

  return (
    <>
      <Row label={t.behaviour.uiLanguage}>
        <select
          value={settings.ui_language}
          onChange={(e) => set({ ui_language: e.target.value as AppSettings["ui_language"] })}
        >
          <option value="system">{t.behaviour.followSystem}</option>
          <option value="en">English</option>
          <option value="vi">Tiếng Việt</option>
        </select>
      </Row>
      <Row label={t.behaviour.theme}>
        <select value={settings.theme} onChange={(e) => set({ theme: e.target.value as AppSettings["theme"] })}>
          <option value="system">{t.behaviour.followSystem}</option>
          <option value="light">{t.behaviour.themeLight}</option>
          <option value="dark">{t.behaviour.themeDark}</option>
        </select>
      </Row>
      <Row label={t.behaviour.autostart}>
        <Switch checked={settings.autostart} onChange={(autostart) => set({ autostart })} />
      </Row>
      <Row label={t.behaviour.sounds}>
        <Switch
          checked={settings.audio.feedback_sounds}
          onChange={(feedback_sounds) => audio({ feedback_sounds })}
        />
      </Row>
      {settings.audio.feedback_sounds && (
        <Row label={`${t.behaviour.volume} · ${Math.round(settings.audio.feedback_volume * 100)}%`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.audio.feedback_volume}
            onChange={(e) => audio({ feedback_volume: Number(e.target.value) })}
          />
        </Row>
      )}
    </>
  );
}

export function HistorySettings({ settings, onSettingsChange }: Props) {
  const t = useT();
  const history = (patch: Partial<AppSettings["history"]>) =>
    onSettingsChange({ ...settings, history: { ...settings.history, ...patch } });

  return (
    <>
      <Row label={t.behaviour.keepHistory}>
        <Switch checked={settings.history.enabled} onChange={(enabled) => history({ enabled })} />
      </Row>
      {settings.history.enabled && (
        <>
          <Row label={t.behaviour.maxEntries}>
            <input
              type="number"
              min={10}
              max={5000}
              value={settings.history.max_entries}
              onChange={(e) => history({ max_entries: Number(e.target.value) })}
            />
          </Row>
          <Row label={t.behaviour.keepAudio} hint={t.behaviour.keepAudioHint}>
            <Switch checked={settings.history.keep_audio} onChange={(keep_audio) => history({ keep_audio })} />
          </Row>
          {settings.history.keep_audio && (
            <Row label={t.behaviour.retention}>
              <input
                type="number"
                min={0}
                max={365}
                value={settings.history.audio_retention_days}
                onChange={(e) => history({ audio_retention_days: Number(e.target.value) })}
              />
            </Row>
          )}
        </>
      )}
    </>
  );
}

export function AdvancedGeneralSettings({ settings, onSettingsChange }: Props) {
  const t = useT();
  return (
    <>
      <Row label={t.update.autoCheckLabel}>
        <Switch
          checked={settings.auto_check_updates}
          onChange={(auto_check_updates) => onSettingsChange({ ...settings, auto_check_updates })}
        />
      </Row>
      <Row label={t.onboarding.rerunTitle}>
        <button onClick={() => onSettingsChange({ ...settings, onboarding_completed: false })}>
          {t.onboarding.rerun}
        </button>
      </Row>
      <ConnectionAdvancedConfig settings={settings} onSettingsChange={onSettingsChange} />
    </>
  );
}
