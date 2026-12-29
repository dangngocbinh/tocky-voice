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
import { formatAccelerator } from "../lib/format-accelerator";
import { useFilterName } from "../lib/use-filter-name";

export { useFilterName };
import { useT } from "../lib/i18n";
import type { AppSettings, Mode } from "../lib/types";
import { PassIcon, SparkleIcon } from "../components/icons";
import { GearIcon } from "./gear-icon";

const FULL_CARDS = 2;
/** Pixels the pointer must travel before a press starts to look like a drag. */
const DRAG_THRESHOLD = 8;

function filterAt(e: React.PointerEvent): string | null {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-mode-id]");
  return el?.dataset.modeId ?? null;
}

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onSelect: (modeId: string) => void;
  /** The filter the current take runs through, while one is running. */
  liveModeId: string | null;
  onConfigure: (modeId: string) => void;
  onConfigureAi: () => void;
  onAdd: () => void;
  registerNode: (modeId: string, el: HTMLElement | null) => void;
}

/** Factory "Raw" is shown under the name people understand. */
export function FiltersColumn(props: Props) {
  const { settings, onSettingsChange, onSelect, liveModeId, onConfigure, onConfigureAi, onAdd, registerNode } = props;
  const t = useT();
  const nameOf = useFilterName();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const press = useRef<{ id: string; x: number; y: number; dragging: boolean } | null>(null);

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
    setOverId(filterAt(e));
  };

  const endPress = () => {
    press.current = null;
    setDragId(null);
    setOverId(null);
  };

  // Only a drop on another filter reorders. A press that wandered and came back is still
  // a click: it used to do nothing at all, so a filter clicked with a moving hand looked
  // picked to the user and was not.
  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    if (p) {
      const over = p.dragging ? filterAt(e) : p.id;
      if (over === p.id) onSelect(p.id);
      else if (over) move(p.id, over);
    }
    endPress();
  };

  const item = (mode: Mode, full: boolean) => {
    const active = settings.active_mode_id === mode.id;
    const key = formatAccelerator(mode.hotkey);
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
        onPointerCancel={endPress}
        role="button"
        tabIndex={0}
        aria-pressed={active}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
          e.preventDefault();
          onSelect(mode.id);
        }}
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
