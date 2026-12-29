/**
 * The floating readout shown while dictating from another app.
 *
 * It must never take keyboard focus, or the paste keystroke lands here instead of in
 * the app the user was typing into — the window is made unfocusable (`overlay.rs`), and
 * on macOS the previously-frontmost app is reactivated before the keystroke
 * (`focus.rs`). Within that, the panel can be grabbed anywhere and dragged off
 * whatever it is covering, and shrunk to a one-line bar for when the screen behind it
 * is what is being talked about.
 */

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import * as api from "./lib/api";
import { formatAccelerator } from "./lib/format-accelerator";
import { useDictationEvents, useElapsed } from "./lib/use-dictation-events";
import { useT } from "./lib/i18n";
import { useLiveSettings } from "./lib/use-live-settings";
import { formatError } from "./lib/format-error";
import { CheckIcon, CopyIcon, GrowIcon, ShrinkIcon, StopIcon } from "./components/icons";
import { AiWorking } from "./components/ai-working";
import { OverlayFilterSwitch } from "./components/overlay-filter-switch";
import { Waveform } from "./components/waveform";
import type { AppSettings } from "./lib/types";

/** Remembered by the page so the choice survives the window being destroyed when idle. */
const COMPACT_KEY = "tocky.overlay.compact";

/**
 * Full panel or slim bar. The choice is sent to the backend, which resizes the window
 * around the panel's bottom-centre.
 */
function useCompact(): [boolean, () => void] {
  const [compact, setCompact] = useState(() => localStorage.getItem(COMPACT_KEY) === "1");
  useEffect(() => {
    api.setOverlayCompact(compact).catch(() => undefined);
  }, [compact]);
  const toggle = () =>
    setCompact((was) => {
      localStorage.setItem(COMPACT_KEY, was ? "0" : "1");
      return !was;
    });
  return [compact, toggle];
}

/**
 * Starts moving the window when the panel is pressed anywhere but a button. Done by
 * hand rather than with `data-tauri-drag-region`, whose double-click maximizes the
 * window — and a maximized recording panel would cover the whole screen.
 */
function startDrag(e: MouseEvent) {
  if (e.button !== 0 || e.detail > 1) return;
  if ((e.target as HTMLElement).closest("button")) return;
  e.preventDefault();
  api.overlayDragged().catch(() => undefined);
  getCurrentWindow()
    .startDragging()
    .catch(() => undefined);
}

export function OverlayPanel() {
  const { phase, modeId, modeName, transcript, partial, levels, startedAt, error } =
    useDictationEvents();
  const settings = useLiveSettings();
  const elapsed = useElapsed(startedAt);
  const t = useT();
  const textRef = useRef<HTMLDivElement>(null);
  const [compact, toggleCompact] = useCompact();

  // Keep the newest words in view. The panel is a fixed height, so on a long dictation
  // the beginning scrolls away rather than the end being clipped — what you just said
  // is the part you need to see.
  useEffect(() => {
    const node = textRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [transcript, partial]);

  const recording = phase === "recording";
  const refining = phase === "refining";
  // Exactly what is on screen, in the order it is read. Copying anything else would
  // be a button that quietly disagrees with the panel above it.
  const onScreen = [transcript, partial].filter(Boolean).join(" ");

  const filterSwitch = (
    <OverlayFilterSwitch
      modes={settings?.modes ?? []}
      modeId={modeId}
      modeName={modeName}
      canSwitch={recording || phase === "starting"}
      compact={compact}
      hasWords={Boolean(onScreen)}
    />
  );

  const sizeButton = (
    <button
      className="overlay__size"
      onClick={toggleCompact}
      title={compact ? t.overlay.full : t.overlay.compact}
      aria-label={compact ? t.overlay.full : t.overlay.compact}
    >
      {compact ? <GrowIcon /> : <ShrinkIcon />}
    </button>
  );

  if (compact) {
    return (
      <div className="overlay overlay--bar" onMouseDown={startDrag}>
        <span className={`overlay__dot overlay__dot--${phase}`} />
        <div className="overlay__barwave">
          <Waveform levels={levels.slice(-8)} active={recording} size="sm" />
        </div>
        <span
          className={`overlay__line${error ? " overlay__line--error" : ""}`}
          title={(error && formatError(error, t)) || undefined}
        >
          <span className={refining && !error ? "is-refining" : undefined}>
            {error ? formatError(error, t) : refining ? `${t.phase.refining}…` : onScreen || t.phase[phase]}
          </span>
        </span>
        {!error && filterSwitch}
        {elapsed && <span className="overlay__timer">{elapsed}</span>}
        {sizeButton}
        {recording && (
          <button
            className="btn-primary overlay__barstop"
            onClick={() => api.stopRecording()}
            title={t.dictate.stop}
            aria-label={t.dictate.stop}
          >
            <StopIcon />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overlay" onMouseDown={startDrag}>
      <div className="overlay__top">
        <span className={`overlay__dot overlay__dot--${phase}`} />
        <span className="overlay__phase">{t.phase[phase]}</span>
        {filterSwitch}
        {elapsed && <span className="overlay__timer">{elapsed}</span>}
        {onScreen && <CopyButton text={onScreen} />}
        {sizeButton}
      </div>

      <Waveform levels={levels} active={recording} size="sm" />

      {/* Outside the scrolling transcript on purpose: the text area follows the
          newest words to the bottom, which would carry a failure notice off the top
          of the panel exactly when it matters. */}
      {error && <div className="overlay__error">{formatError(error, t)}</div>}

      <div className="overlay__text" ref={textRef}>
        {onScreen ? (
          <span className={refining ? "is-refining" : undefined}>
            {transcript}
            {partial && (
              <span className="overlay__partial">
                {transcript ? " " : ""}
                {partial}
              </span>
            )}
          </span>
        ) : (
          !error && (
            <span className="overlay__hint">
              {phase === "starting" ? t.phase.starting : t.overlay.speak}
            </span>
          )
        )}
      </div>

      {recording && <Controls settings={settings} />}
      {refining && <AiWorking />}
    </div>
  );
}

/**
 * Takes the words off the panel and puts them on the clipboard.
 *
 * The panel is click-through and the text in it cannot be selected, so until this
 * existed the words on screen were only ever *about* to be delivered — and when a
 * take failed on its way to the target app, watching them disappear was the whole of
 * the experience. One button, present from the first word of every take.
 */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const t = useT();

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = () => {
    api
      .copyText(text)
      .then(() => setCopied(true))
      .catch(() => undefined);
  };

  return (
    <button
      className={`overlay__copy${copied ? " overlay__copy--done" : ""}`}
      onClick={copy}
      title={copied ? t.common.copied : t.common.copy}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span>{copied ? t.common.copied : t.common.copy}</span>
    </button>
  );
}

/**
 * Both a keyboard reminder and real buttons. The overlay is click-through, so without
 * the reminder there is no visible way to end a take; without the buttons, anyone who
 * reaches for the mouse is stuck.
 */
function Controls({ settings }: { settings: AppSettings | null }) {
  const t = useT();
  const stop = formatAccelerator(settings?.hotkeys.toggle ?? null);

  return (
    <div className="overlay__foot">
      {/* Named after what the key does, not just what it is called. This panel is on
          screen at the exact moment someone is wondering how to end a take. */}
      <div className="overlay__keys">
        {stop && (
          <span className="overlay__key">
            <kbd>{stop}</kbd>
            <span>{t.overlay.stop}</span>
          </span>
        )}
      </div>

      <div className="overlay__buttons">
        <button className="btn-quiet" onClick={() => api.cancelRecording()}>
          {t.common.cancel}
        </button>
        <button className="btn-primary" onClick={() => api.stopRecording()}>
          {t.dictate.stop}
        </button>
      </div>
    </div>
  );
}
