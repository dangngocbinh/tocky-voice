/**
 * Before and after: a sample of ordinary speech next to what a filter makes of it. The
 * sample can be edited, so people can try their own words before trusting a filter
 * with a real dictation.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import { AiWorking } from "./ai-working";
import "./filter-builder.css";

interface Props {
  prompt: string;
  onConfigureAi: () => void;
  /** Runs once by itself on mount: a new filter shows its effect without being asked. */
  autoRun?: boolean;
}

type Outcome = { text: string } | { error: string } | null;

export function FilterPreview({ prompt, onConfigureAi, autoRun = false }: Props) {
  const t = useT();
  const [sample, setSample] = useState(t.flow.previewSample);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  // Only the newest request may answer; an older one can come back later.
  const latest = useRef(0);

  const run = useCallback(async () => {
    const mine = ++latest.current;
    setBusy(true);
    setOutcome(null);
    let next: Outcome;
    try {
      next = { text: await api.previewFilter(prompt, sample) };
    } catch (e) {
      next = { error: String(e) };
    }
    if (mine !== latest.current) return;
    setOutcome(next);
    setBusy(false);
  }, [prompt, sample]);

  const started = useRef(false);
  useEffect(() => {
    if (!autoRun || started.current || !prompt.trim()) return;
    started.current = true;
    void run();
  }, [autoRun, prompt, run]);

  const noKey = outcome && "error" in outcome && outcome.error === "no_ai_key";

  return (
    <section className="fprev">
      <div className="fprev__head">
        <h3 className="fbuild__label">{t.flow.previewTitle}</h3>
        <button onClick={run} disabled={busy || !prompt.trim() || !sample.trim()}>
          {t.flow.previewRun}
        </button>
      </div>
      <div className="fprev__pair">
        <label className="fprev__side">
          <span className="fprev__tag">{t.flow.previewYou}</span>
          <textarea
            rows={6}
            value={sample}
            onChange={(e) => {
              setSample(e.target.value);
              setOutcome(null);
            }}
          />
        </label>
        <div className="fprev__side">
          <span className="fprev__tag fprev__tag--ai">{t.flow.previewAi}</span>
          <div className="fprev__out" aria-live="polite">
            {busy && <AiWorking />}
            {outcome && "text" in outcome && outcome.text}
            {noKey && (
              <>
                <p className="fprev__error">{t.flow.builderNoKey}</p>
                <button onClick={onConfigureAi}>{t.flow.addAiKey}</button>
              </>
            )}
            {outcome && "error" in outcome && !noKey && (
              <>
                <p className="fprev__error">{t.flow.previewFailed}</p>
                <p className="fprev__detail">{outcome.error}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
