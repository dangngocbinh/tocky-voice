/**
 * The global dictation shortcuts — start/stop, cancel, next filter — shown with the
 * microphone, where the take starts. Per-filter keys live on each filter. Anything
 * stopping a shortcut from firing is listed only when there is something to fix.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import type { AppSettings, BindingCheck, HotkeyDelivery } from "../lib/types";
import { useT } from "../lib/i18n";
import { HotkeyRecorder } from "./hotkey-recorder";
import { formatAccelerator } from "../lib/format-accelerator";
import { Row } from "./general-settings";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export function ShortcutSettings({ settings, onSettingsChange }: Props) {
  const t = useT();
  const [delivery, setDelivery] = useState<HotkeyDelivery | null>(null);

  // Re-read after every save: the bindings are re-applied on the Rust side, and on a
  // manual Wayland desktop the command lines below embed the accelerator.
  useEffect(() => {
    api.hotkeyDelivery().then(setDelivery).catch(() => setDelivery(null));
  }, [settings.hotkeys, settings.modes]);

  const patch = (p: Partial<AppSettings["hotkeys"]>) =>
    onSettingsChange({ ...settings, hotkeys: { ...settings.hotkeys, ...p } });

  return (
    <>
      <Row label={t.behaviour.toggle}>
        <HotkeyRecorder value={settings.hotkeys.toggle} onChange={(toggle) => patch({ toggle })} />
      </Row>
      <Row label={t.behaviour.cancel}>
        <HotkeyRecorder value={settings.hotkeys.cancel} onChange={(cancel) => patch({ cancel })} />
      </Row>
      <Row label={t.behaviour.nextMode}>
        <HotkeyRecorder value={settings.hotkeys.next_mode} onChange={(next_mode) => patch({ next_mode })} />
      </Row>
      {delivery && <ConflictList checks={delivery.checks} />}
      {delivery?.mechanism === "manual" && delivery.commands.length > 0 && (
        <>
          <p className="row__hint">{t.behaviour.deliveryManual}</p>
          {delivery.commands.map((c) => (
            <ManualCommandRow key={c.command} command={c} />
          ))}
        </>
      )}
    </>
  );
}

/** Strips the product prefix the desktop needs but a row inside the app does not. */
function shortLabel(label: string): string {
  return label.replace(/^.*?—\s*/, "");
}

/** Every configured shortcut that will not fire, and what is standing in its way.
 *
 *  The per-row warning in the recorder answers "is this key free?" while you are
 *  choosing one. This answers the question the bug report actually asked — "why does
 *  nothing happen when I press it?" — for shortcuts that were set long ago and have been
 *  quietly dead ever since, because a desktop shortcut was added on top of them. */
function ConflictList({ checks }: { checks: BindingCheck[] }) {
  const t = useT();
  const broken = checks.filter((c) => c.status !== "ok");
  if (broken.length === 0) return null;

  return (
    <div className="notice notice--warn hk-conflicts">
      <div>
        <div className="row__label">{t.behaviour.conflictsTitle}</div>
        <ul className="hk-conflicts__list">
          {broken.map((c) => (
            <li key={c.action}>
              <kbd>{formatAccelerator(c.accelerator)}</kbd> {shortLabel(c.label)}
              {c.owner
                ? ` — ${c.owner}`
                : c.status === "unsupported"
                  ? ` — ${t.recorder.unsupported}`
                  : ` — ${t.recorder.takenByOther}`}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** One shortcut a manual-Wayland desktop needs the user to bind themselves, with a
 *  copy button so the command line doesn't have to be retyped by hand into a dialog
 *  that will reject the smallest typo. */
function ManualCommandRow({ command }: { command: { label: string; accelerator: string; command: string } }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  return (
    <div className="row">
      <div>
        <div className="row__label">{command.label}</div>
        <span className="row__hint mono">{command.command}</span>
      </div>
      <div className="row__control">
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            api
              .copyText(command.command)
              .then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
              .catch(() => undefined);
          }}
        >
          {copied ? t.behaviour.deliveryManualCopied : t.behaviour.deliveryManualCopy}
        </button>
      </div>
    </div>
  );
}
