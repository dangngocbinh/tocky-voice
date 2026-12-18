/**
 * The AI filters, shown all at once: the first two as full cards, the rest as small
 * tiles. Drag any of them to reorder; dragging one to the top makes it a full card.
 * The order is `settings.modes`, so it is also the order "next filter" cycles through.
 *
 * Dragging is done with pointer events rather than HTML5 drag and drop: Tauri claims
 * native drag-drop on its windows for file drops, which swallows HTML5 drags on
 * Windows.
 */

import { useRef, useState } from "react";
import * as api from "../lib/api";
import { formatAccelerator } from "../lib/format-accelerator";
import { useFilterName } from "../lib/use-filter-name";

export { useFilterName };
import { useT } from "../lib/i18n";
import type { AppSettings, Mode } from "../lib/types";
import { PassIcon, SparkleIcon } from "../components/icons";
import { GearIcon } from "./gear-icon";

const FULL_CARDS = 2;
/** Pixels the pointer must travel before a press becomes a drag rather than a click. */
const DRAG_THRESHOLD = 5;

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  /** The filter the current take runs through, while one is running. */
  liveModeId: string | null;
  onConfigure: (modeId: string) => void;
  onConfigureAi: () => void;
  onAdd: () => void;
  registerNode: (modeId: string, el: HTMLElement | null) => void;
}

/** Factory "Raw" is shown under the name people understand. */
export function FiltersColumn(props: Props) {
  const { settings, onSettingsChange, liveModeId, onConfigure, onConfigureAi, onAdd, registerNode } = props;
  const t = useT();
  const nameOf = useFilterName();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const press = useRef<{ id: string; x: number; y: number; dragging: boolean } | null>(null);

  const select = (id: string) => {
    api.setActiveMode(id).catch(() => undefined);
    onSettingsChange({ ...settings, active_mode_id: id });
  };

  const move = (from: string, to: string) => {
    const modes = [...settings.modes];
    const i = modes.findIndex((m) => m.id === from);
    const j = modes.findIndex((m) => m.id === to);
    if (i < 0 || j < 0 || i === j) return;
    const [item] = modes.splice(i, 1);
    modes.splice(j, 0, item);
    onSettingsChange({ ...settings, modes });
  };

  const onPointerDown = (e: React.PointerEvent, id: string) => {
    if ((e.target as HTMLElement).closest(".fgear")) return;
    press.current = { id, x: e.clientX, y: e.clientY, dragging: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p) return;
    if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) > DRAG_THRESHOLD) {
      p.dragging = true;
      setDragId(p.id);
    }
    if (!p.dragging) return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-mode-id]");
    setOverId(under?.dataset.modeId ?? null);
  };

  const onPointerUp = () => {
    const p = press.current;
    press.current = null;
    if (p?.dragging) {
      if (overId) move(p.id, overId);
    } else if (p) {
      select(p.id);
    }
    setDragId(null);
    setOverId(null);
  };

  const item = (mode: Mode, full: boolean) => {
    const active = settings.active_mode_id === mode.id;
    const key = formatAccelerator(mode.hotkey);
    const mainKey = active ? formatAccelerator(settings.hotkeys.toggle) : null;
    const cls = [
      full ? "ffilter" : "ftile",
      active ? "is-active" : "",
      liveModeId === mode.id ? "is-live" : "",
      dragId === mode.id ? "is-dragging" : "",
      overId === mode.id && dragId !== mode.id ? "is-over" : "",
    ].join(" ");
    return (
      <div
        key={mode.id}
        ref={(el) => registerNode(mode.id, el)}
        data-mode-id={mode.id}
        className={cls}
        onPointerDown={(e) => onPointerDown(e, mode.id)}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title={full ? undefined : nameOf(mode)}
      >
        <div className="ffilter__head">
          <span className={`ffilter__icon ${mode.ai_cleanup ? "is-ai" : ""}`}>
            {mode.ai_cleanup ? <SparkleIcon className="ffilter__glyph" /> : <PassIcon className="ffilter__glyph" />}
          </span>
          <span className="ffilter__name">{nameOf(mode)}</span>
          <GearIcon label={nameOf(mode)} onClick={() => onConfigure(mode.id)} />
        </div>
        {full && (
          <div className="ffilter__foot">
            <span className="ffilter__hint">{mode.ai_cleanup ? t.flow.aiRewrite : t.flow.noFilterHint}</span>
            {mainKey && <kbd title={t.flow.mainKey}>{mainKey}</kbd>}
            {key && <kbd>{key}</kbd>}
          </div>
        )}
        {!full && key && <kbd className="ftile__key">{key}</kbd>}
      </div>
    );
  };

  // A single leftover filter gets a full card too: one tile alone in a grid row looks
  // like a mistake, and its wires would aim at the empty half of the grid.
  const fullCount = settings.modes.length <= FULL_CARDS + 1 ? settings.modes.length : FULL_CARDS;
  const full = settings.modes.slice(0, fullCount);
  const rest = settings.modes.slice(fullCount);

  return (
    <div className="fcol">
      <div className="fnode__head fcol__head">
        <span className="fnode__badge">
          <SparkleIcon className="fnode__badge-icon" />
        </span>
        <span className="fnode__title">{t.flow.filters}</span>
        <GearIcon label={t.flow.filtersAi} onClick={onConfigureAi} />
      </div>
      {full.map((m) => item(m, true))}
      {rest.length > 0 && <div className="ftiles">{rest.map((m) => item(m, false))}</div>}
      <button className="fadd" onClick={onAdd}>
        + {t.flow.addFilter}
      </button>
      {settings.modes.length > 1 && <p className="fcol__hint">{rest.length ? t.flow.dragHint : t.flow.dragHintAll}</p>}
    </div>
  );
}
