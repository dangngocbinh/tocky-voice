/**
 * Read-aloud settings. The on/off switch heads the panel whether it is on or off, so it
 * always sits in the same place. Once on, the basics — the key and the voice — come
 * first; read styles and the voice-command key wait in the advanced tab.
 */

import { useT } from "../lib/i18n";
import type { AppSettings } from "../lib/types";
import { SheetTabs } from "../flow/sheet-tabs";
import { Row } from "./general-settings";
import { HotkeyRecorder } from "./hotkey-recorder";
import { ReadVoiceSection } from "./read-voice-section";
import { ReadModesSection } from "./read-modes-section";
import { Switch } from "./provider-fields";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export function ReadPanel({ settings, onSettingsChange }: Props) {
  const t = useT();
  const common = { settings, onSettingsChange };
  const hotkeys = (patch: Partial<AppSettings["hotkeys"]>) =>
    onSettingsChange({ ...settings, hotkeys: { ...settings.hotkeys, ...patch } });

  const header = (
    <div className="read-head">
      <div>
        <div className="read-head__title">{t.flow.readEnable}</div>
        <div className="row__hint">{t.flow.readOffHint}</div>
      </div>
      <Switch
        checked={settings.tts.enabled}
        onChange={(enabled) => onSettingsChange({ ...settings, tts: { ...settings.tts, enabled } })}
      />
    </div>
  );

  if (!settings.tts.enabled) return header;

  return (
    <>
      {header}
      <SheetTabs
        tabs={[
          {
            id: "basic",
            label: t.flow.readBasic,
            content: (
              <>
                <Row label={t.read.readHotkey}>
                  <HotkeyRecorder value={settings.hotkeys.read} onChange={(read) => hotkeys({ read })} />
                </Row>
                <ReadVoiceSection {...common} />
              </>
            ),
          },
          {
            id: "advanced",
            label: t.common.advanced,
            content: (
              <>
                <ReadModesSection {...common} />
                <Row label={t.read.voiceCommandHotkey} hint={t.read.voiceCommandSection}>
                  <HotkeyRecorder
                    value={settings.hotkeys.read_with_voice}
                    onChange={(read_with_voice) => hotkeys({ read_with_voice })}
                  />
                </Row>
                <p className="row__hint">{t.read.privacy}</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
