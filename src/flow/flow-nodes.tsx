/**
 * The speech-to-text service block and the output text block. The microphone and the
 * filters column have files of their own.
 */

import { forwardRef, useEffect, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { AppSettings, Phase, SttProviderKind, TakeResult } from "../lib/types";
import { STT_PROVIDERS } from "../lib/types";
import { ChevronDownIcon, CopyIcon, KeyboardIcon, MicIcon, PlugIcon, SparkleIcon } from "../components/icons";
import { AiWorking } from "../components/ai-working";
import { ProviderLogo } from "../components/provider-logo";
import { GearIcon } from "./gear-icon";

export const ServiceNode = forwardRef<
  HTMLDivElement,
  {
    settings: AppSettings;
    onSettingsChange: (settings: AppSettings) => void;
    onConfigure: (provider: SttProviderKind) => void;
  }
>(function ServiceNode({ settings, onSettingsChange, onConfigure }, ref) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState<Record<string, boolean>>({});
  useEffect(() => {
    api.keyStatus().then(setKeys).catch(() => undefined);
  // The on-device model is ready per language, and a finished download re-saves
  // the settings, so any settings change is worth a re-read.
  }, [settings]);

  const current = STT_PROVIDERS.find((p) => p.id === settings.stt.provider) ?? STT_PROVIDERS[0];
  const model =
    current.id === "soniox" ? settings.stt.soniox_model : current.id === "deepgram" ? settings.stt.deepgram_model : "";
  const ready = Boolean(keys[current.secret]);

  return (
    <div ref={ref} className="fnode fnode--service">
      <div className="fnode__head">
        <span className="fnode__badge">
          <PlugIcon className="fnode__badge-icon" />
        </span>
        <span className="fnode__title">{t.flow.service}</span>
      </div>

      <button className={`svc ${open ? "is-open" : ""}`} onClick={() => setOpen(!open)} aria-expanded={open}>
        <ProviderLogo id={current.id} size={34} />
        <span className="svc__text">
          <span className="svc__name">{current.label}</span>
          {model && <span className="svc__meta">{model}</span>}
          <span className="svc__meta">{settings.stt.language}</span>
        </span>
        <ChevronDownIcon className="svc__chev" />
      </button>
      <div className={`svc__status ${ready ? "is-ok" : "is-todo"}`}>
        <span className="svc__dot" />
        <span className="svc__status-text">{current.id === "local"
            ? ready ? t.localModel.ready : t.localModel.missing
            : ready ? t.providers.keySet : t.providers.noKey}</span>
        <GearIcon label={`${current.label} ${t.flow.serviceConfig}`} onClick={() => onConfigure(current.id)} />
      </div>

      {open && (
        <div className="svc__list">
          {STT_PROVIDERS.map((p) => (
            <div key={p.id} className={`svc__option ${p.id === current.id ? "is-on" : ""}`}>
              <button
                onClick={() => {
                  onSettingsChange({ ...settings, stt: { ...settings.stt, provider: p.id } });
                  setOpen(false);
                }}
              >
                <ProviderLogo id={p.id} size={20} />
                <span>{p.label}</span>
                {keys[p.secret] && <span className="svc__dot svc__dot--ok" />}
              </button>
              <GearIcon label={`${p.label} ${t.flow.serviceConfig}`} onClick={() => onConfigure(p.id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

const BUSY: Phase[] = ["starting", "transcribing", "refining", "pasting"];

export const OutputNode = forwardRef<
  HTMLDivElement,
  {
    phase: Phase;
    transcript: string;
    partial: string;
    result: TakeResult | null;
    /** The AI filter in play; null for "no filter". */
    filterName: string | null;
    error: string | null;
    /** Offered next to an error that the AI settings would fix. */
    onFixAi?: () => void;
  }
>(function OutputNode({ phase, transcript, partial, result, filterName, error, onFixAi }, ref) {
  const t = useT();
  const recording = phase === "recording";
  const busy = BUSY.includes(phase);
  const [showRaw, setShowRaw] = useState(false);
  useEffect(() => setShowRaw(false), [result]);
  // Words spoken into another box of this window are not a dictation.
  const spoken = result?.note ? "" : [transcript, partial].filter(Boolean).join(" ");
  const done = result && !result.note ? result : null;
  const text = done ? (showRaw ? done.raw : done.text) : spoken;

  return (
    <div ref={ref} className={`fnode fnode--output ${recording ? "is-live" : ""}`}>
      <div className="fnode__head">
        <span className="fnode__badge">
          <KeyboardIcon className="fnode__badge-icon" />
        </span>
        <span className="fnode__title">{t.flow.output}</span>
        {/* While the AI works, the line below says so in more detail. */}
        {(busy || recording) && phase !== "refining" && (
          <span className={`fpill ${recording ? "fpill--live" : ""}`}>{t.phase[phase]}</span>
        )}
      </div>

      {phase === "refining" && <AiWorking filterName={filterName} />}
      {filterName && phase !== "refining" && (
        <div className="ofilter">
          <SparkleIcon className="ofilter__icon" />
          <span className="ofilter__name">
            {done?.ai ? t.flow.filteredBy : t.flow.filterInUse} <b>{filterName}</b>
          </span>
          {done?.ai && done.raw !== done.text && (
            <button className="ofilter__raw" onClick={() => setShowRaw(!showRaw)}>
              {showRaw ? t.flow.showFiltered : t.flow.showRaw}
            </button>
          )}
        </div>
      )}

      <div className="opaper">
        {done && text ? (
          text
        ) : text ? (
          <span className={phase === "refining" ? "is-refining" : undefined}>
            {transcript}
            {partial && <span className="transcript__partial"> {partial}</span>}
          </span>
        ) : (
          <span className="opaper__empty">{t.flow.outputEmpty}</span>
        )}
        {recording && <span className="opaper__caret" />}
      </div>
      {error && (
        <div className="fnode__error">
          {error}
          {onFixAi && (
            <button className="ofilter__raw" onClick={onFixAi}>
              {t.flow.addAiKey}
            </button>
          )}
        </div>
      )}

      <div className="fnode__actions">
        <button
          className={`orec ${recording ? "is-live" : ""}`}
          disabled={busy}
          onClick={() => api.toggleRecording().catch(() => undefined)}
        >
          <MicIcon className="orec__icon" />
          {recording ? t.flow.stop : t.flow.tryIt}
        </button>
        {(recording || busy) && (
          <button className="btn-quiet" onClick={() => api.cancelRecording().catch(() => undefined)}>
            {t.common.cancel}
          </button>
        )}
        {text && !recording && (
          <button className="ficon" aria-label={t.flow.copy} title={t.flow.copy} onClick={() => api.copyText(text).catch(() => undefined)}>
            <CopyIcon className="ficon__glyph" />
          </button>
        )}
      </div>
    </div>
  );
});
