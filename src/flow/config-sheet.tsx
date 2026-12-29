/**
 * The panel that slides in when a gear (or a header button) is clicked. One panel at a
 * time, so the main screen stays readable behind it.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import { resolveLanguage, useT } from "../lib/i18n";
import type { AppSettings, SttProviderKind } from "../lib/types";
import { STT_PROVIDERS } from "../lib/types";
import type { UseUpdateCheck } from "../lib/use-update-check";
import { useDictationEvents } from "../lib/use-dictation-events";
import { AboutPanel } from "../components/about-panel";
import { AiProviderConfig } from "../components/ai-provider-config";
import { AdvancedGeneralSettings, GeneralSettings, HistorySettings } from "../components/general-settings";
import { ShortcutSettings } from "../components/shortcut-settings";
import { FilterBuilder } from "../components/filter-builder";
import { FilterConfig } from "../components/filter-config";
import { HistoryList } from "../components/history-list";
import { ReadPanel } from "../components/read-panel";
import { SpeechServiceConfig } from "../components/speech-service-config";
import { Waveform } from "../components/waveform";
import { WhatsNewPanel } from "../components/whats-new-panel";
import { useFilterName } from "./filters-column";
import { SheetTabs } from "./sheet-tabs";

export type Sheet =
  | { kind: "mic" }
  | { kind: "service"; provider: SttProviderKind }
  | { kind: "ai" }
  | { kind: "filter"; modeId: string }
  | { kind: "builder" }
  | { kind: "settings" }
  | { kind: "about" }
  | { kind: "whatsNew" }
  | { kind: "history" }
  | { kind: "read" };

interface Props {
  sheet: Sheet;
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onSelectFilter: (modeId: string) => void;
  onOpen: (sheet: Sheet | null) => void;
  version: string | null;
  update: UseUpdateCheck;
}

export function ConfigSheet({ sheet, settings, onSettingsChange, onSelectFilter, onOpen, version, update }: Props) {
  const t = useT();
  const nameOf = useFilterName();
  const common = { settings, onSettingsChange };

  let title: string;
  let body: React.ReactNode;
  switch (sheet.kind) {
    case "mic":
      title = t.flow.micConfig;
      body = (
        <SheetTabs
          tabs={[
            { id: "mic", label: t.flow.mic, content: <MicConfig {...common} /> },
            { id: "keys", label: t.flow.shortcuts, content: <ShortcutSettings {...common} /> },
          ]}
        />
      );
      break;
    case "service":
      title = STT_PROVIDERS.find((p) => p.id === sheet.provider)?.label ?? t.flow.service;
      body = <SpeechServiceConfig key={sheet.provider} {...common} provider={sheet.provider} />;
      break;
    case "ai":
      title = t.flow.filtersAi;
      body = <AiProviderConfig {...common} />;
      break;
    case "filter": {
      const mode = settings.modes.find((m) => m.id === sheet.modeId);
      title = mode ? nameOf(mode) : t.flow.filters;
      body = (
        <FilterConfig
          key={sheet.modeId}
          {...common}
          modeId={sheet.modeId}
          onDeleted={() => onOpen(null)}
          onConfigureAi={() => onOpen({ kind: "ai" })}
          onTry={() => {
            // The words land in the output block, which this panel covers.
            onSelectFilter(sheet.modeId);
            onOpen(null);
            api.startRecording(sheet.modeId).catch(() => undefined);
          }}
        />
      );
      break;
    }
    case "builder":
      title = t.flow.builderTitle;
      body = (
        <FilterBuilder
          {...common}
          onCreated={() => onOpen(null)}
          onConfigureAi={() => onOpen({ kind: "ai" })}
        />
      );
      break;
    case "settings":
      title = t.flow.general;
      body = (
        <SheetTabs
          tabs={[
            { id: "general", label: t.flow.tabGeneral, content: <GeneralSettings {...common} /> },
            { id: "history", label: t.flow.history, content: <HistorySettings {...common} /> },
            { id: "advanced", label: t.common.advanced, content: <AdvancedGeneralSettings {...common} /> },
          ]}
        />
      );
      break;
    case "about":
      title = t.flow.about;
      body = <AboutPanel version={version} update={update} />;
      break;
    case "whatsNew":
      title = t.update.notesTitle;
      body = (
        <WhatsNewPanel
          version={version}
          update={update}
          language={resolveLanguage(settings.ui_language)}
        />
      );
      break;
    case "history":
      title = t.flow.history;
      body = <HistoryList />;
      break;
    case "read":
      title = t.flow.readAloud;
      body = <ReadPanel {...common} />;
      break;
  }

  return (
    <aside className="fsheet" role="dialog" aria-label={title}>
      <div className="fsheet__head">
        <h2 className="fsheet__title">{title}</h2>
        <button className="fsheet__close" aria-label={t.flow.close} title={t.flow.close} onClick={() => onOpen(null)}>
          ×
        </button>
      </div>
      <div className="fsheet__body">{body}</div>
    </aside>
  );
}

/** Microphone choice with a live level, so a dead input is obvious before a take. */
function MicConfig({ settings, onSettingsChange }: Pick<Props, "settings" | "onSettingsChange">) {
  const t = useT();
  const { levels } = useDictationEvents();
  const [devices, setDevices] = useState<string[]>([]);
  const device = settings.audio.input_device;

  useEffect(() => {
    api.listInputDevices().then(setDevices).catch(() => setDevices([]));
  }, []);
  // Preview runs only while this panel is open, and releases the device on close.
  useEffect(() => {
    api.startMicTest(device).catch(() => undefined);
    return () => void api.stopMicTest().catch(() => undefined);
  }, [device]);

  return (
    <>
      <div className="row">
        <div className="row__label">{t.dictate.microphone}</div>
        <div className="row__control">
          <select
            value={device ?? ""}
            onChange={(e) =>
              onSettingsChange({
                ...settings,
                audio: { ...settings.audio, input_device: e.target.value || null },
              })
            }
          >
            <option value="">{t.common.systemDefault}</option>
            {devices.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Waveform levels={levels} active />
    </>
  );
}
