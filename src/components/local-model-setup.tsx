/**
 * On-device recognition has no key: what it needs is a language and that language's
 * model file, downloaded once. Shared by onboarding and the service sheet.
 */

import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { AppSettings } from "../lib/types";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  /** Told whether the chosen language can be dictated right now. */
  onInstalledChange?: (installed: boolean) => void;
}

/** The language's own name, so it can be found whatever the interface language is. */
function nameOf(code: string): string {
  try {
    const name = new Intl.DisplayNames([code], { type: "language" }).of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}

export function LocalModelSetup({ settings, onSettingsChange, onInstalledChange }: Props) {
  const t = useT();
  const language = settings.stt.language;
  const [status, setStatus] = useState<api.LocalModelStatus | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // A download takes a while and other settings stay editable meanwhile, so the
  // re-save at its end must not put back the settings from when it started.
  const latest = useRef(settings);
  latest.current = settings;

  const refresh = () => api.localModelStatus(language).then(setStatus).catch(() => undefined);

  useEffect(() => {
    setStatus(null);
    setError(null);
    refresh();
  }, [language]);

  useEffect(() => onInstalledChange?.(Boolean(status?.installed)), [status?.installed]);

  const download = async () => {
    setError(null);
    setPercent(0);
    const unlisten = await listen<number>(api.EVENTS.localModelProgress, (e) => setPercent(e.payload));
    try {
      await api.downloadLocalModel(language);
      // Saving again tells the main screen to re-read what is ready.
      onSettingsChange({ ...latest.current });
    } catch (e) {
      setError(String(e));
    } finally {
      unlisten();
      setPercent(null);
      refresh();
    }
  };

  const covered = status === null || status.size_bytes > 0;
  const size = Math.round((status?.size_bytes ?? 0) / 1_000_000);

  return (
    <div className="local-model">
      <label className="local-model__row">
        <span className="row__label">{t.localModel.language}</span>
        <select
          value={language}
          disabled={percent !== null}
          onChange={(e) =>
            onSettingsChange({ ...settings, stt: { ...settings.stt, language: e.target.value } })
          }
        >
          {!status?.languages.includes(language) && <option value={language}>{nameOf(language)}</option>}
          {status?.languages.map((code) => (
            <option key={code} value={code}>
              {nameOf(code)}
            </option>
          ))}
        </select>
      </label>

      <div className="local-model__row">
        {!covered ? (
          <span className="muted">{t.localModel.unsupported}</span>
        ) : status?.installed ? (
          <span className="chip chip--ok">{t.localModel.ready}</span>
        ) : (
          <button className="btn-primary" onClick={download} disabled={percent !== null || !status}>
            {percent === null
              ? t.localModel.download.replace("{size}", String(size))
              : t.localModel.downloading.replace("{percent}", String(percent))}
          </button>
        )}
      </div>

      {error && <p className="local-model__error">{error}</p>}
      <p className="row__hint">{t.localModel.credit}</p>
    </div>
  );
}
