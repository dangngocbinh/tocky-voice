/**
 * Small controls shared by every provider configuration panel: the live model picker,
 * the on/off switch and the write-only API key field.
 *
 * Keys are write-only from here: the UI can save one and ask whether one exists, but
 * there is no command that reads a key back across the IPC boundary.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";

/**
 * Model list fetched live from the provider, so a model released today is selectable
 * today. Falls back to the preset's built-in list when the fetch fails — no key saved
 * yet, offline, or a provider without a `/models` endpoint.
 */
export function ModelPicker({
  fallback,
  preset,
  value,
  onChange,
  fetcher = api.listModels,
}: {
  fallback: string[];
  /** Changes whenever the list must be re-fetched (provider or key switched). */
  preset: string;
  value: string;
  onChange: (model: string) => void;
  /** Where the live list comes from; defaults to the AI-cleanup provider's. */
  fetcher?: () => Promise<string[]>;
}) {
  const t = useT();
  const [models, setModels] = useState<string[]>(fallback);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [custom, setCustom] = useState(false);
  // The caller's closure changes with every settings edit; the ref keeps `load` stable
  // while still reading the provider the user has selected right now.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(() => {
    setLoading(true);
    fetcherRef
      .current()
      .then((list) => {
        setModels(list);
        setLive(true);
      })
      .catch(() => {
        setModels(fallback);
        setLive(false);
      })
      .finally(() => setLoading(false));
  }, [fallback]);

  // Re-fetch when the provider changes; its model list is completely different.
  useEffect(() => {
    setModels(fallback);
    setLive(false);
    load();
  }, [preset]); // eslint-disable-line react-hooks/exhaustive-deps

  if (custom) {
    return (
      <>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="model-id" />
        <button className="btn-quiet" onClick={() => setCustom(false)}>
          {t.common.list}
        </button>
      </>
    );
  }

  // The saved model may not be in the list (renamed, or set before a provider switch).
  const options = models.includes(value) ? models : [value, ...models].filter(Boolean);

  return (
    <>
      <select
        value={value}
        onChange={(e) =>
          e.target.value === "__custom__" ? setCustom(true) : onChange(e.target.value)
        }
      >
        {options.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
        <option value="__custom__">{t.common.other}</option>
      </select>
      <button
        className="btn-quiet"
        onClick={load}
        disabled={loading}
        title={live ? "Fetched from the provider" : "Built-in list — click to fetch live"}
      >
        {loading ? "…" : live ? "↻" : t.common.fetch}
      </button>
    </>
  );
}

export function Switch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" />
    </label>
  );
}

export function KeyField({
  account,
  configured,
  onSaved,
  placeholder,
}: {
  account: string;
  configured?: boolean;
  onSaved: () => void;
  /** Overrides the "Paste API key" prompt for secrets that are not API keys. */
  placeholder?: string;
}) {
  const t = useT();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.setApiKey(account, value);
      setValue("");
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="keyline" onClick={(e) => e.preventDefault()}>
      <input
        type="password"
        autoComplete="off"
        placeholder={
          configured ? t.providers.keySaved : (placeholder ?? t.providers.keyPlaceholder)
        }
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button onClick={save} disabled={saving || !value}>
        {t.common.save}
      </button>
      {configured && (
        <button className="btn-quiet btn-danger" onClick={() => api.deleteApiKey(account).then(onSaved)}>
          {t.common.remove}
        </button>
      )}
    </div>
  );
}
