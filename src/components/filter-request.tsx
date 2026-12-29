/**
 * Step one of the filter builder: the request, typed, spoken or started from an example.
 */

import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { TakeResult } from "../lib/types";
import { useDictationEvents } from "../lib/use-dictation-events";
import { filterIdeas } from "./filter-ideas";
import { MicIcon } from "./icons";

interface Props {
  lang: string;
  request: string;
  onRequestChange: (request: string) => void;
  busy: boolean;
  error: string | null;
  /** False once it is known that the AI has no key. */
  aiReady: boolean;
  onGenerate: () => void;
  onManual: () => void;
  onConfigureAi: () => void;
}

export function FilterRequest(props: Props) {
  const { lang, request, onRequestChange, busy, error, aiReady, onGenerate, onManual, onConfigureAi } = props;
  const t = useT();
  const box = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const { phase, transcript, partial } = useDictationEvents();
  const [speaking, setSpeaking] = useState(false);
  const recording = phase === "recording" || phase === "starting";

  // Read through a ref so the listener below is registered once: re-registering it per
  // keystroke would leave gaps in which a result could be missed.
  const add = useRef<(words: string) => void>(() => undefined);
  add.current = (words) => {
    const spoken = words.trim();
    if (spoken) onRequestChange(request.trim() ? `${request.trim()} ${spoken}` : spoken);
  };
  useEffect(() => {
    const off = listen<TakeResult>(api.EVENTS.result, ({ payload }) => {
      // The dictation key works in this box too, although such a take has nowhere to
      // paste: the app does not type into its own window.
      if (payload.note || document.activeElement === box.current) add.current(payload.raw);
      setSpeaking(false);
    });
    return () => {
      off.then((fn) => fn()).catch(() => undefined);
    };
  }, []);

  // A take that ends without a result (cancelled, or the microphone failed).
  useEffect(() => {
    if (phase === "idle") setSpeaking(false);
  }, [phase]);

  // Closing the panel mid-sentence must not leave the microphone open.
  const speakingNow = useRef(false);
  speakingNow.current = speaking;
  useEffect(
    () => () => {
      if (speakingNow.current) api.cancelRecording().catch(() => undefined);
    },
    [],
  );

  const speak = () => {
    if (speaking) {
      api.stopRecording().catch(() => undefined);
      return;
    }
    setSpeaking(true);
    api.startNoteRecording().catch(() => setSpeaking(false));
  };

  const copyPrompt = async () => {
    const prompt = await api.filterBuilderPrompt(lang);
    // The prompt ends with a "My request: …" line for the user to complete.
    await api.copyText(request.trim() ? prompt.replace(/…\s*$/, () => request.trim()) : prompt);
    setCopied(true);
  };

  const live = [transcript, partial].filter(Boolean).join(" ");

  return (
    <div className="fbuild">
      <div>
        <label className="fbuild__question" htmlFor="filter-request">
          {t.flow.builderQuestion}
        </label>
        <div className={`fbuild__box ${speaking ? "is-live" : ""}`}>
          <textarea
            id="filter-request"
            ref={box}
            rows={4}
            autoFocus
            placeholder={t.flow.builderPlaceholder}
            value={request}
            onChange={(e) => onRequestChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && request.trim() && !busy && aiReady) onGenerate();
            }}
          />
          <div className="fbuild__speak">
            <span className="fbuild__live">{speaking ? live || t.flow.builderListening : ""}</span>
            <button
              className={`fbuild__mic ${speaking ? "is-live" : ""}`}
              onClick={speak}
              disabled={busy || (speaking ? phase !== "recording" : recording || phase !== "idle")}
            >
              <MicIcon className="fbuild__mic-icon" />
              {speaking ? t.flow.builderSpeakStop : t.flow.builderSpeak}
            </button>
          </div>
        </div>
      </div>

      <div>
        <div className="fbuild__label">{t.flow.builderIdeas}</div>
        <div className="fbuild__ideas">
          {filterIdeas(lang).map((idea) => (
            <button
              key={idea.label}
              className={`fbuild__idea ${request === idea.request ? "is-on" : ""}`}
              aria-pressed={request === idea.request}
              onClick={() => onRequestChange(idea.request)}
              disabled={busy || speaking}
            >
              {idea.label}
            </button>
          ))}
        </div>
      </div>

      {!aiReady && (
        <div className="notice notice--warn fbuild__notice">
          <span>{t.flow.builderNoKey}</span>
          <button onClick={onConfigureAi}>{t.flow.addAiKey}</button>
        </div>
      )}
      {error && aiReady && (
        <div className="notice notice--error fbuild__notice">
          <span>
            {t.flow.builderFailed}
            <span className="fprev__detail">{error}</span>
          </span>
        </div>
      )}

      <button
        className="btn-primary fbuild__go fbuild__go--wide"
        onClick={onGenerate}
        disabled={busy || speaking || !request.trim() || !aiReady}
      >
        {busy ? t.flow.builderGenerating : t.flow.builderGenerate}
      </button>

      <details className="fbuild__more">
        <summary>{t.flow.builderOther}</summary>
        <div className="fbuild__others">
          <button onClick={onManual}>{t.flow.builderManual}</button>
          <button onClick={() => copyPrompt().catch(() => undefined)}>{t.flow.builderCopyPrompt}</button>
        </div>
        {copied && <p className="fbuild__copied">{t.flow.builderCopied}</p>}
      </details>
    </div>
  );
}
