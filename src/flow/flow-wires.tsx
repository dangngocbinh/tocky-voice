/**
 * The curved lines joining the blocks: mic → service, service → every filter, every
 * filter → output. The branch of the active filter is drawn in the accent colour; while
 * a take is running its wires carry moving dots, so you can see the words travel.
 *
 * Positions are measured from the DOM rather than laid out by hand, so the wires follow
 * the blocks through window resizes, a reorder or an opened service list.
 */

import { type RefObject, useEffect, useState } from "react";

interface Wire {
  d: string;
  kind: "trunk" | "branch";
  /** Filters this wire carries words for: one for a card, all of them for the tile bundle. */
  modeIds: string[];
}

interface Props {
  stage: RefObject<HTMLElement | null>;
  mic: RefObject<HTMLElement | null>;
  service: RefObject<HTMLElement | null>;
  output: RefObject<HTMLElement | null>;
  filters: RefObject<Map<string, HTMLElement>>;
  activeModeId: string;
  /** Set while a take runs: its branch animates. */
  liveModeId: string | null;
  /** Anything that moves the blocks around; a change triggers a re-measure. */
  layoutKey: string;
}

function curve(x1: number, y1: number, x2: number, y2: number): string {
  const m = (x2 - x1) / 2;
  return `M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`;
}

export function FlowWires({ stage, mic, service, output, filters, activeModeId, liveModeId, layoutKey }: Props) {
  const [wires, setWires] = useState<Wire[]>([]);

  // A passive effect, not a layout one: this component renders before the blocks it
  // measures, and their refs are attached only once the whole commit has run.
  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const measure = () => {
      const s = root.getBoundingClientRect();
      const ox = -s.left;
      const oy = -s.top;
      const box = (el: HTMLElement | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { l: r.left + ox, r: r.right + ox, y: r.top + oy + Math.min(r.height / 2, 28) };
      };
      const a = box(mic.current);
      const b = box(service.current);
      const c = box(output.current);
      if (!a || !b || !c) return;
      const next: Wire[] = [{ d: curve(a.r, a.y, b.l, b.y), kind: "trunk", modeIds: [] }];
      // Large cards get a wire each. The small tiles share one bundle into and out of
      // their grid: a wire per tile would weave between the tiles and read as a tangle.
      const bundle: string[] = [];
      // Bounds of the tiles themselves, not their grid: a row that is not full leaves
      // the grid's right edge out in empty space, and the outgoing wire would start
      // there, short of any tile.
      type Box = { l: number; r: number; y: number };
      let g = null as Box | null;
      filters.current?.forEach((el, modeId) => {
        if (el.closest(".ftiles")) {
          const t = box(el);
          if (!t) return;
          bundle.push(modeId);
          g = g ? { l: Math.min(g.l, t.l), r: Math.max(g.r, t.r), y: Math.min(g.y, t.y) } : t;
          return;
        }
        const f = box(el);
        if (!f) return;
        next.push({ d: curve(b.r, b.y, f.l, f.y), kind: "branch", modeIds: [modeId] });
        next.push({ d: curve(f.r, f.y, c.l, c.y), kind: "branch", modeIds: [modeId] });
      });
      if (g && bundle.length) {
        next.push({ d: curve(b.r, b.y, g.l, g.y), kind: "branch", modeIds: bundle });
        next.push({ d: curve(g.r, g.y, c.l, c.y), kind: "branch", modeIds: bundle });
      }
      setWires(next);
    };
    measure();
    // Text reflows when the web font arrives, moving blocks without resizing the canvas.
    document.fonts?.ready.then(measure).catch(() => undefined);
    const observer = new ResizeObserver(measure);
    // Each block too: opening the service list or a long transcript changes a block's
    // height without changing the canvas.
    observer.observe(root);
    [mic.current, service.current, output.current, ...(filters.current?.values() ?? [])].forEach(
      (el) => el && observer.observe(el),
    );
    return () => observer.disconnect();
  }, [stage, mic, service, output, filters, layoutKey]);

  return (
    <svg className="fwires" aria-hidden="true">
      {wires.map((w, i) => {
        const on = w.kind === "trunk" || w.modeIds.includes(activeModeId);
        const live = liveModeId !== null && (w.kind === "trunk" || w.modeIds.includes(liveModeId));
        return (
          <g key={i}>
            {live && <path d={w.d} className="fwire__glow" />}
            <path id={`fw${i}`} d={w.d} className={`fwire ${on ? "fwire--on" : ""} ${live ? "fwire--live" : ""}`} />
            {live && <path d={w.d} className="fwire__flow" />}
            {live && (
              <circle r="3" className="fwire__dot">
                <animateMotion dur="1.1s" begin={`${(i % 3) * 0.36}s`} repeatCount="indefinite">
                  <mpath href={`#fw${i}`} />
                </animateMotion>
              </circle>
            )}
          </g>
        );
      })}
    </svg>
  );
}
