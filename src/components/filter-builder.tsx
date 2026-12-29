/**
 * "Add AI filter", in two steps on one panel: say what you want, then see what it does
 * to a sample before keeping it. The AI writes the instructions; they stay folded away
 * for anyone who wants to read or change them.
 */

import { useState } from "react";
import * as api from "../lib/api";
import { resolveLanguage, useT } from "../lib/i18n";
import type { AppSettings, GeneratedFilter, Mode } from "../lib/types";
import { useAiReady } from "../lib/use-ai-ready";
import { FilterPreview } from "./filter-preview";
import { FilterRequest } from "./filter-request";
import "./filter-builder.css";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onCreated: () => void;
  onConfigureAi: () => void;
}

/** The AI's draft, or an empty one when the user writes the instructions by hand. */
type Draft = GeneratedFilter & { manual: boolean };

/** Outlives the panel, so leaving to add the AI key does not lose what was typed. */
let unfinishedRequest = "";

/** ChatGPT answers the copied prompt with `{"name", "prompt"}`; anything else is null. */
function parseAnswer(text: string): GeneratedFilter | null {
  try {
    const answer = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return typeof answer.name === "string" && typeof answer.prompt === "string"
      ? { name: answer.name, prompt: answer.prompt }
      : null;
  } catch {
    return null;
  }
}

export function FilterBuilder({ settings, onSettingsChange, onCreated, onConfigureAi }: Props) {
  const t = useT();
  const lang = resolveLanguage(settings.ui_language);
  const aiReady = useAiReady(settings);
  const [request, setRequest] = useState(unfinishedRequest);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      setDraft({ ...(await api.generateFilter(request.trim(), lang)), manual: false });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!draft) return;
    const mode: Mode = {
      id: `mode-${Date.now()}`,
      name: draft.name.trim() || t.modes.newModeName,
      hotkey: null,
      ai_cleanup: true,
      prompt: draft.prompt.trim(),
      llm_override: null,
      output: "paste",
    };
    // In use straight away: a filter made a moment ago is the one to talk through next.
    onSettingsChange({ ...settings, modes: [...settings.modes, mode], active_mode_id: mode.id });
    unfinishedRequest = "";
    onCreated();
  };

  if (!draft) {
    return (
      <FilterRequest
        lang={lang}
        request={request}
        onRequestChange={(next) => {
          unfinishedRequest = next;
          setRequest(next);
          setError(null);
        }}
        busy={busy}
        error={error}
        aiReady={aiReady && error !== "no_ai_key"}
        onGenerate={generate}
        onManual={() => setDraft({ name: "", prompt: "", manual: true })}
        onConfigureAi={onConfigureAi}
      />
    );
  }

  return (
    <div className="fbuild">
      <label className="fbuild__field">
        <span className="fbuild__label">{t.modes.name}</span>
        <input
          value={draft.name}
          placeholder={t.modes.newModeName}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>

      {draft.manual ? (
        <Instructions draft={draft} onChange={setDraft} label={t.flow.builderInstructions} />
      ) : null}

      <FilterPreview prompt={draft.prompt} onConfigureAi={onConfigureAi} autoRun={!draft.manual} />

      {!draft.manual && (
        <details className="fbuild__more">
          <summary>{t.flow.builderInstructions}</summary>
          <Instructions draft={draft} onChange={setDraft} label={null} />
        </details>
      )}

      <div className="fbuild__actions">
        <button className="btn-quiet" onClick={() => setDraft(null)}>
          {t.flow.builderBack}
        </button>
        <button className="btn-primary fbuild__go" onClick={save} disabled={!draft.prompt.trim()}>
          {t.flow.builderSave}
        </button>
      </div>
    </div>
  );
}

function Instructions({
  draft,
  onChange,
  label,
}: {
  draft: Draft;
  onChange: (draft: Draft) => void;
  label: string | null;
}) {
  const t = useT();
  return (
    <label className="fbuild__field">
      {label && <span className="fbuild__label">{label}</span>}
      <textarea
        rows={8}
        aria-label={t.flow.builderInstructions}
        value={draft.prompt}
        onChange={(e) => onChange({ ...draft, prompt: e.target.value, ...parseAnswer(e.target.value) })}
      />
    </label>
  );
}
