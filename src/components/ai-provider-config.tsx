/**
 * The AI that runs the filters: provider, model, key and a connection test. One
 * setting for every filter; a single filter can still override the model.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { AppSettings, LlmPreset } from "../lib/types";
import { KeyField, ModelPicker } from "./provider-fields";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export function AiProviderConfig({ settings, onSettingsChange }: Props) {
  const t = useT();
  const [presets, setPresets] = useState<LlmPreset[]>([]);
  const [keys, setKeys] = useState<Record<string, boolean>>({});
  const [test, setTest] = useState<{ busy: boolean; result: string | null }>({
    busy: false,
    result: null,
  });
  const refreshKeys = () => api.keyStatus().then(setKeys).catch(() => undefined);

  useEffect(() => {
    api.listLlmPresets().then(setPresets).catch(() => setPresets([]));
    refreshKeys();
  }, []);

  const active = presets.find((p) => p.id === settings.llm.preset);

  const selectPreset = (id: string) => {
    const preset = presets.find((p) => p.id === id);
    onSettingsChange({
      ...settings,
      llm: {
        ...settings.llm,
        preset: id,
        model: preset?.default_model || settings.llm.model,
        base_url: id === "custom" ? settings.llm.base_url : null,
      },
    });
  };

  const runTest = async () => {
    setTest({ busy: true, result: null });
    try {
      const reply = await api.testLlm();
      setTest({ busy: false, result: `OK — replied “${reply.slice(0, 60)}”` });
    } catch (e) {
      setTest({ busy: false, result: `Failed: ${e}` });
    }
  };

  return (
      <section className="section">
        <h2 className="section__title">{t.providers.aiSection}</h2>

        <div className="row">
          <div>
            <div className="row__label">{t.providers.provider}</div>
<span className="row__hint">{t.providers.providerHint}</span>
          </div>
          <div className="row__control">
            <select value={settings.llm.preset} onChange={(e) => selectPreset(e.target.value)}>
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="row">
          <div>
            <div className="row__label">{t.providers.model}</div>
<span className="row__hint">{t.providers.modelHint}</span>
          </div>
          <div className="row__control">
            <ModelPicker
              fallback={active?.models ?? []}
              preset={settings.llm.preset}
              value={settings.llm.model}
              onChange={(model) =>
                onSettingsChange({ ...settings, llm: { ...settings.llm, model } })
              }
            />
          </div>
        </div>

        {settings.llm.preset === "custom" && (
          <div className="row row--stack">
            <div className="row__label">
              {t.providers.baseUrl}
              <span className="row__hint">{t.providers.baseUrlHint}</span>
            </div>
            <input
              placeholder="https://your-endpoint/v1"
              value={settings.llm.base_url ?? ""}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  llm: { ...settings.llm, base_url: e.target.value || null },
                })
              }
            />
          </div>
        )}

        {active?.needs_key && (
          <div className="row row--stack">
            <div className="row__label">
              {t.providers.apiKey}
              <span className="row__hint">
                {t.providers.apiKeyHint}{" "}
                {active.signup_url && (
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      api.openUrl(active.signup_url).catch(() => undefined);
                    }}
                  >
                    {t.providers.getKeyFrom} {active.label} ↗
                  </a>
                )}
              </span>
            </div>
            <KeyField
              account={active.secret_key}
              configured={keys[active.secret_key]}
              onSaved={refreshKeys}
            />
          </div>
        )}

        <div className="row row--tight">
          <div className="row__label">{t.providers.testSection}</div>
          <div className="row__control">
            {test.result && <span className="muted" style={{ fontSize: 11.5 }}>{test.result}</span>}
            <button onClick={runTest} disabled={test.busy}>
              {test.busy ? t.providers.testing : t.providers.test}
            </button>
          </div>
        </div>
      </section>
  );
}
