/**
 * The microphone block. The orb is also the record button; while a take runs, rings
 * swell with the input level and a short level trace runs underneath, so it is obvious
 * at a glance that the app hears you — and how loudly.
 */

import { forwardRef, useEffect, useState } from "react";
import * as api from "../lib/api";
import { formatAccelerator } from "../lib/format-accelerator";
import { useT } from "../lib/i18n";
import type { AppSettings } from "../lib/types";
import { MicIcon } from "../components/icons";
import { GearIcon } from "./gear-icon";

/** Bars in the trace under the orb — the most recent slice of the level history. */
const TRACE_BARS = 24;

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  live: boolean;
  levels: number[];
  onConfigure: () => void;
}

/** Speech peaks sit low in 0..1; the square root spreads them over the visible range. */
const loud = (level: number) => Math.min(1, Math.sqrt(level) * 1.15);

export const MicNode = forwardRef<HTMLDivElement, Props>(function MicNode(
  { settings, onSettingsChange, live, levels, onConfigure },
  ref,
) {
  const t = useT();
  const [devices, setDevices] = useState<string[]>([]);
  useEffect(() => {
    api.listInputDevices().then(setDevices).catch(() => setDevices([]));
  }, []);

  const level = live ? loud(levels[levels.length - 1] ?? 0) : 0;
  const mainKey = formatAccelerator(settings.hotkeys.toggle);
  const trace = levels.slice(-TRACE_BARS);

  return (
    <div ref={ref} className={`fnode fnode--mic ${live ? "is-live" : ""}`}>
      <div className="fnode__head">
        <span className="fnode__badge">
          <MicIcon className="fnode__badge-icon" />
        </span>
        <span className="fnode__title">{t.flow.mic}</span>
        <GearIcon label={t.flow.micConfig} onClick={onConfigure} />
      </div>

      <button
        className="morb"
        aria-label={live ? t.flow.stop : t.flow.tryIt}
        onClick={() => api.toggleRecording().catch(() => undefined)}
        style={{ "--lvl": level } as React.CSSProperties}
      >
        <span className="morb__ring morb__ring--outer" />
        <span className="morb__ring" />
        <span className="morb__core">
          <MicIcon className="morb__icon" />
        </span>
      </button>

      {/* Here rather than on a filter: this key starts whichever filter is selected. */}
      {mainKey && (
        <kbd className="mic__key" title={t.flow.mainKey}>
          {mainKey}
        </kbd>
      )}

      <div className={`mtrace ${live ? "is-live" : ""}`} aria-hidden="true">
        {trace.map((l, i) => (
          <span key={i} style={{ height: `${live ? Math.max(12, loud(l) * 100) : 12}%` }} />
        ))}
      </div>

      <select
        className="fnode__select"
        aria-label={t.dictate.microphone}
        value={settings.audio.input_device ?? ""}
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
  );
});
