/**
 * Settings for one filter, opened from its gear on the main screen.
 *
 * A filter is a dictation mode: what the AI should do with the transcript, and its own
 * shortcut. "No filter" is simply a mode with the AI pass switched off.
 */

import { useT } from "../lib/i18n";
import type { AppSettings, Mode } from "../lib/types";
import { FilterPreview } from "./filter-preview";
import { HotkeyRecorder } from "./hotkey-recorder";
import { PromptField } from "./prompt-field";
import { Switch } from "./provider-fields";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  modeId: string;
  onDeleted: () => void;
  onConfigureAi: () => void;
  /** Starts a real take through this filter, on the main screen. */
  onTry: () => void;
}

export function FilterConfig({ settings, onSettingsChange, modeId, onDeleted, onConfigureAi, onTry }: Props) {
  const t = useT();
  const mode = settings.modes.find((m) => m.id === modeId);
  if (!mode) return null;

  const updateMode = (patch: Partial<Mode>) =>
    onSettingsChange({
      ...settings,
      modes: settings.modes.map((m) => (m.id === mode.id ? { ...m, ...patch } : m)),
    });

  const remove = () => {
    // Dictation needs somewhere to go, so the last filter stays.
    if (settings.modes.length <= 1) return;
    const modes = settings.modes.filter((m) => m.id !== mode.id);
    onSettingsChange({
      ...settings,
      modes,
      active_mode_id: settings.active_mode_id === mode.id ? modes[0].id : settings.active_mode_id,
    });
    onDeleted();
  };

  return (
    <>
      <div className="row">
        <div className="row__label">{t.modes.name}</div>
        <div className="row__control">
          <input value={mode.name} onChange={(e) => updateMode({ name: e.target.value })} />
        </div>
      </div>

      <div className="row">
        <div>
          <div className="row__label">{t.modes.hotkey}</div>
          <span className="row__hint">{t.modes.hotkeyHint}</span>
        </div>
        <div className="row__control">
          <HotkeyRecorder
            value={mode.hotkey}
            onChange={(hotkey) => updateMode({ hotkey })}
            placeholder={t.modes.notSet}
          />
        </div>
      </div>

      <div className="row">
        <div>
          <div className="row__label">{t.modes.aiCleanup}</div>
          <span className="row__hint">{t.modes.aiCleanupHint}</span>
        </div>
        <div className="row__control">
          <Switch checked={mode.ai_cleanup} onChange={(ai_cleanup) => updateMode({ ai_cleanup })} />
        </div>
      </div>

      <div className="row">
        <div className="row__label">{t.modes.output}</div>
        <div className="row__control">
          <select
            value={mode.output}
            onChange={(e) => updateMode({ output: e.target.value as Mode["output"] })}
          >
            <option value="paste">{t.modes.outputPaste}</option>
            <option value="copy_only">{t.modes.outputCopy}</option>
          </select>
        </div>
      </div>

      {mode.ai_cleanup && (
        <PromptField
          label={t.modes.prompt}
          hint={t.modes.promptHint}
          value={mode.prompt}
          rows={9}
          onChange={(prompt) => updateMode({ prompt })}
        />
      )}
      {mode.ai_cleanup && <FilterPreview prompt={mode.prompt} onConfigureAi={onConfigureAi} />}

      <div className="row row--tight">
        <button className="btn-primary" onClick={onTry}>
          {t.flow.tryFilter}
        </button>
        <div className="row__control">
          <button
            className="btn-quiet btn-danger"
            onClick={remove}
            disabled={settings.modes.length <= 1}
            title={settings.modes.length <= 1 ? t.modes.lastMode : undefined}
          >
            {t.flow.deleteFilter}
          </button>
        </div>
      </div>
    </>
  );
}
