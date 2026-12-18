/**
 * "Describe a new filter": the user says what they want done with their words, and the
 * AI writes the filter's name and instructions. For people who would rather use
 * ChatGPT or Claude on the web, the same instructions can be copied as a prompt.
 *
 * The request box is a plain textarea on purpose — focus it and press the dictation
 * key, and Tocky itself types the request in.
 */

import { useState } from "react";
import * as api from "../lib/api";
import { resolveLanguage, useT } from "../lib/i18n";
import type { AppSettings, Mode } from "../lib/types";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onCreated: (modeId: string) => void;
}

export function FilterBuilder({ settings, onSettingsChange, onCreated }: Props) {
  const t = useT();
  const [request, setRequest] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const lang = resolveLanguage(settings.ui_language);

  const addFilter = (name: string, prompt: string) => {
    const mode: Mode = {
      id: `mode-${Date.now()}`,
      name,
      hotkey: null,
      ai_cleanup: true,
      prompt,
      llm_override: null,
      output: "paste",
    };
    onSettingsChange({ ...settings, modes: [...settings.modes, mode] });
    onCreated(mode.id);
  };

  const generate = async () => {
    if (!request.trim()) {
      setMessage({ error: true, text: t.flow.builderEmpty });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const draft = await api.generateFilter(request.trim(), lang);
      addFilter(draft.name, draft.prompt);
    } catch (e) {
      setMessage({ error: true, text: String(e) });
    } finally {
      setBusy(false);
    }
  };

  const copyPrompt = async () => {
    try {
      const prompt = await api.filterBuilderPrompt(lang);
      // The prompt ends with a "My request: …" line for the user to complete.
      await api.copyText(request.trim() ? prompt.replace(/…\s*$/, request.trim()) : prompt);
      setMessage({ error: false, text: t.flow.builderCopied });
    } catch (e) {
      setMessage({ error: true, text: String(e) });
    }
  };

  return (
    <>
      <p className="view__lede">{t.flow.builderLede}</p>
      <textarea
        rows={5}
        autoFocus
        placeholder={t.flow.builderPlaceholder}
        value={request}
        onChange={(e) => {
          setRequest(e.target.value);
          setMessage(null);
        }}
      />
      {message && (
        <div className={`notice ${message.error ? "notice--error" : ""}`} style={{ marginTop: 10 }}>
          {message.text}
        </div>
      )}
      <div className="row row--tight" style={{ marginTop: 10 }}>
        <button className="btn-quiet" onClick={copyPrompt}>
          {t.flow.builderCopyPrompt}
        </button>
        <div className="row__control">
          <button className="btn-quiet" onClick={() => addFilter(t.modes.newModeName, request.trim() || t.modes.newModePrompt)}>
            {t.flow.builderSave}
          </button>
          <button className="btn-primary" onClick={generate} disabled={busy}>
            {busy ? t.flow.builderGenerating : t.flow.builderGenerate}
          </button>
        </div>
      </div>
    </>
  );
}
