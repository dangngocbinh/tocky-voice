/**
 * Settings for one speech-to-text service, opened from its gear on the main screen.
 *
 * Any service can be configured, not only the one in use, so a second key can be
 * saved ahead of switching. Model and language apply to whichever service is in use;
 * they live here because this is where people look for them.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import { LANGUAGES } from "../lib/languages";
import type { AppSettings, SttProviderKind } from "../lib/types";
import { STT_PROVIDERS } from "../lib/types";
import { LocalModelSetup } from "./local-model-setup";
import { KeyField, ModelPicker } from "./provider-fields";
import { ProviderLogo } from "./provider-logo";
import { SttBadge, useSttNote } from "./stt-provider-badges";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  provider: SttProviderKind;
}

export function SpeechServiceConfig({ settings, onSettingsChange, provider }: Props) {
  const t = useT();
  const info = STT_PROVIDERS.find((p) => p.id === provider) ?? STT_PROVIDERS[0];
  const note = useSttNote(info);
  const [keys, setKeys] = useState<Record<string, boolean>>({});
  const [test, setTest] = useState<{ busy: boolean; result: string | null }>({
    busy: false,
    result: null,
  });
  const refreshKeys = () => api.keyStatus().then(setKeys).catch(() => undefined);
  useEffect(() => void refreshKeys(), []);

  const inUse = settings.stt.provider === provider;
  const hasKey = Boolean(keys[info.secret]);
  // The test runs against this panel's service even when another one is in use.
  const stt = { ...settings.stt, provider };
  const model = provider === "soniox" ? settings.stt.soniox_model : settings.stt.deepgram_model;
  const setStt = (patch: Partial<AppSettings["stt"]>) =>
    onSettingsChange({ ...settings, stt: { ...settings.stt, ...patch } });

  const runTest = async () => {
    setTest({ busy: true, result: null });
    try {
      await api.testSttKey(stt);
      setTest({ busy: false, result: t.providers.sttTestOk });
    } catch (e) {
      setTest({ busy: false, result: `${t.providers.sttTestFailed} ${e}` });
    }
  };

  if (provider === "local") {
    return (
      <>
        <div className="pick__name" style={{ marginBottom: 6 }}>
          <ProviderLogo id={provider} size={28} />
          {info.label}
          <SttBadge provider={info} />
        </div>
        <p className="pick__note">{note}</p>
        <p className="pick__note">{t.stt.guide}</p>
        {!inUse && (
          <button className="btn-primary" onClick={() => setStt({ provider })}>
            {t.flow.service}: {info.label}
          </button>
        )}
        <LocalModelSetup settings={settings} onSettingsChange={onSettingsChange} />
      </>
    );
  }

  return (
    <>
      <div className="pick__name" style={{ marginBottom: 6 }}>
        <ProviderLogo id={provider} size={28} />
        {info.label}
        <SttBadge provider={info} />
        <span className={`chip ${hasKey ? "chip--ok" : "chip--todo"}`}>
          {hasKey ? t.providers.keySet : t.providers.noKey}
        </span>
      </div>
      <p className="pick__note">{note}</p>

      {!inUse && (
        <button className="btn-primary" onClick={() => setStt({ provider })}>
          {t.flow.service}: {info.label}
        </button>
      )}

      <div className="row row--stack">
        <div className="row__label">
          {t.providers.apiKey}
          {!hasKey && (
            <span className="row__hint">
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  api.openUrl(info.signupUrl).catch(() => undefined);
                }}
              >
                {t.providers.getKey}
              </a>
            </span>
          )}
        </div>
        <KeyField account={info.secret} configured={hasKey} onSaved={refreshKeys} />
      </div>

      {info.fallbackModels.length > 0 && (
        <div className="row">
          <div>
            <div className="row__label">{t.providers.model}</div>
            <span className="row__hint">{t.providers.sttModelHint}</span>
          </div>
          <div className="row__control">
            <ModelPicker
              fallback={info.fallbackModels}
              preset={`stt:${provider}:${hasKey ? "key" : "nokey"}`}
              value={model}
              fetcher={() => api.listSttModels(stt)}
              onChange={(m) =>
                setStt(provider === "soniox" ? { soniox_model: m } : { deepgram_model: m })
              }
            />
          </div>
        </div>
      )}

      <div className="row row--tight">
        <div>
          <div className="row__label">{t.providers.sttTestSection}</div>
          <span className="row__hint">{t.providers.sttTestHint}</span>
        </div>
        <div className="row__control">
          {test.result && <span className="muted" style={{ fontSize: 11.5 }}>{test.result}</span>}
          <button onClick={runTest} disabled={test.busy || !hasKey}>
            {test.busy ? t.providers.testing : t.providers.sttTest}
          </button>
        </div>
      </div>

      <div className="row">
        <div>
          <div className="row__label">{t.providers.language}</div>
          <span className="row__hint">{t.providers.languageHint}</span>
        </div>
        <div className="row__control">
          <select value={settings.stt.language} onChange={(e) => setStt({ language: e.target.value })}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row row--stack">
        <div className="row__label">
          {t.providers.hints}
          <span className="row__hint">{t.providers.hintsHint}</span>
        </div>
        <div className="tags">
          {LANGUAGES.map((l) => {
            const index = settings.stt.language_hints.indexOf(l.code);
            const on = index >= 0;
            return (
              <button
                key={l.code}
                className={`tag-toggle ${on ? "tag-toggle--on" : ""}`}
                onClick={() =>
                  setStt({
                    language_hints: on
                      ? settings.stt.language_hints.filter((c) => c !== l.code)
                      : [...settings.stt.language_hints, l.code],
                  })
                }
              >
                {on && <span className="tag-order">{index + 1}</span>}
                {l.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
