/**
 * The main screen: the app drawn as what it does. Voice goes into the microphone, the
 * speech-to-text service turns it into words, the words run through one filter, and
 * the result is typed out. Every block has a gear for its own settings; nothing else
 * needs a separate screen.
 */

import { useCallback, useRef } from "react";
import { useT } from "../lib/i18n";
import { useFilterName } from "../lib/use-filter-name";
import { formatError } from "../lib/format-error";
import type { AppSettings } from "../lib/types";
import { useDictationEvents } from "../lib/use-dictation-events";
import type { Sheet } from "./config-sheet";
import { FiltersColumn } from "./filters-column";
import { FlowWires } from "./flow-wires";
import { OutputNode, ServiceNode } from "./flow-nodes";
import { MicNode } from "./mic-node";
import "./flow.css";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onSelectFilter: (modeId: string) => void;
  onOpen: (sheet: Sheet) => void;
}

export function FlowScreen({ settings, onSettingsChange, onSelectFilter, onOpen }: Props) {
  const t = useT();
  const nameOf = useFilterName();
  const { phase, modeId, transcript, partial, result, levels, error } = useDictationEvents();
  const stage = useRef<HTMLDivElement>(null);
  const mic = useRef<HTMLDivElement>(null);
  const service = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const filters = useRef(new Map<string, HTMLElement>());
  const registerNode = useCallback((id: string, el: HTMLElement | null) => {
    if (el) filters.current.set(id, el);
    else filters.current.delete(id);
  }, []);

  const recording = phase === "recording";
  const liveModeId = phase === "idle" ? null : modeId || settings.active_mode_id;
  // A take started from this window has nowhere to paste: that is expected here, and
  // the words are on screen anyway.
  const shownError = error && error.kind !== "no_paste_target" ? formatError(error, t) : null;
  // The filter shown on the output block: the one that made the text there, or the one
  // the next take will use.
  const shownId = liveModeId ?? (result && !result.note ? result.mode_id : settings.active_mode_id);
  const shownMode = settings.modes.find((m) => m.id === shownId);
  const layoutKey = [settings.modes.map((m) => m.id).join(","), settings.stt.provider].join("|");

  return (
    <div className="flow">
      {/* The wires are measured against this box, which scrolls with the blocks. */}
      <div className="flow__canvas" ref={stage}>
      <FlowWires
        stage={stage}
        mic={mic}
        service={service}
        output={output}
        filters={filters}
        activeModeId={settings.active_mode_id}
        liveModeId={liveModeId}
        layoutKey={layoutKey}
      />
      <div className="flow__grid">
        <MicNode
          ref={mic}
          settings={settings}
          onSettingsChange={onSettingsChange}
          live={recording}
          levels={levels}
          onConfigure={() => onOpen({ kind: "mic" })}
        />
        <ServiceNode
          ref={service}
          settings={settings}
          onSettingsChange={onSettingsChange}
          onConfigure={(provider) => onOpen({ kind: "service", provider })}
        />
        <FiltersColumn
          settings={settings}
          onSettingsChange={onSettingsChange}
          onSelect={onSelectFilter}
          liveModeId={liveModeId}
          onConfigure={(modeId) => onOpen({ kind: "filter", modeId })}
          onConfigureAi={() => onOpen({ kind: "ai" })}
          onAdd={() => onOpen({ kind: "builder" })}
          registerNode={registerNode}
        />
        <OutputNode
          ref={output}
          phase={phase}
          transcript={transcript}
          partial={partial}
          result={result}
          filterName={shownMode?.ai_cleanup ? nameOf(shownMode) : null}
          error={shownError}
          onFixAi={error?.kind === "no_llm_key" ? () => onOpen({ kind: "ai" }) : undefined}
        />
      </div>
      </div>
    </div>
  );
}
