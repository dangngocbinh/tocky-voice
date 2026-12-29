/**
 * "What's new": the notes of the version on offer, with the button that installs it, or
 * of the version already running when there is nothing newer.
 */

import { useT } from "../lib/i18n";
import { inLanguage, notesOf } from "../lib/release-notes-text";
import type { UseUpdateCheck } from "../lib/use-update-check";
import { ReleaseNotes } from "./release-notes";

interface Props {
  version: string | null;
  update: UseUpdateCheck;
  language: "en" | "vi";
}

export function WhatsNewPanel({ version, update, language }: Props) {
  const t = useT();
  const offered = update.update;
  const notes = offered ? offered.body : version && notesOf(version);

  return (
    <div className="whatsnew">
      <div className="whatsnew__head">
        <div>
          <div className="whatsnew__version">v{offered?.version ?? version ?? "…"}</div>
          <span className="row__hint">
            {offered ? `${t.update.youHave} v${version ?? "…"}` : t.update.runningThis}
          </span>
        </div>
        {offered && update.state === "available" && (
          <button className="btn-primary" onClick={update.install}>
            {update.canInstallInPlace ? t.update.updateNow : t.update.downloadButton}
          </button>
        )}
        {update.state === "downloading" && (
          <span className="mono">
            {t.update.downloading} {update.progress}%
          </span>
        )}
        {update.state === "installed" && <span>{t.update.installedRestarting}</span>}
      </div>
      {notes ? (
        <ReleaseNotes body={inLanguage(notes, language)} />
      ) : (
        <p className="row__hint">{t.update.noNotes}</p>
      )}
    </div>
  );
}
