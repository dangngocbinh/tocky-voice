/**
 * The filter's name on the recording panel, which is also where it is changed: pick
 * another one mid-sentence and this take goes through it. On the slim bar there is no
 * room for a list, so a click moves on to the next filter instead.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import { formatAccelerator } from "../lib/format-accelerator";
import { useT } from "../lib/i18n";
import type { Mode } from "../lib/types";
import { useFilterName } from "../lib/use-filter-name";
import { ChevronDownIcon, PassIcon, SparkleIcon } from "./icons";

interface Props {
  modes: Mode[];
  modeId: string;
  /** What to show until the settings have loaded. */
  modeName: string;
  /** False once the words are on their way: too late to change what happens to them. */
  canSwitch: boolean;
  compact?: boolean;
}

export function OverlayFilterSwitch({ modes, modeId, modeName, canSwitch, compact = false }: Props) {
  const t = useT();
  const nameOf = useFilterName();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!canSwitch) setOpen(false);
  }, [canSwitch]);

  const index = modes.findIndex((m) => m.id === modeId);
  const name = nameOf(modes[index] ?? { id: modeId, name: modeName });
  if (!name) return null;
  if (!canSwitch || modes.length < 2) return <span className="overlay__mode">{name}</span>;

  const pick = (id: string) => {
    setOpen(false);
    api.setActiveMode(id).catch(() => undefined);
  };

  return (
    <>
      <button
        className={`overlay__mode overlay__mode--pick ${open ? "is-open" : ""}`}
        onClick={() => (compact ? pick(modes[(index + 1) % modes.length].id) : setOpen(!open))}
        title={compact ? t.overlay.nextFilter : t.overlay.changeFilter}
        aria-haspopup={compact ? undefined : "listbox"}
        aria-expanded={compact ? undefined : open}
      >
        <span>{name}</span>
        <ChevronDownIcon />
      </button>
      {open && (
        <div className="overlay__filters" role="listbox" aria-label={t.overlay.changeFilter}>
          {modes.map((m) => {
            const key = formatAccelerator(m.hotkey);
            return (
              <button
                key={m.id}
                role="option"
                aria-selected={m.id === modeId}
                className={m.id === modeId ? "is-on" : ""}
                onClick={() => pick(m.id)}
              >
                {m.ai_cleanup ? <SparkleIcon /> : <PassIcon />}
                <span>{nameOf(m)}</span>
                {key && <kbd>{key}</kbd>}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
