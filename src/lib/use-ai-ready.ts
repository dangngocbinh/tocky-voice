import { useEffect, useState } from "react";
import * as api from "./api";
import type { AppSettings } from "./types";

/**
 * Whether the AI behind the filters has the key it needs. True until known otherwise,
 * so the warning never flashes on a machine that is set up.
 */
export function useAiReady(settings: AppSettings): boolean {
  const [ready, setReady] = useState(true);
  const preset = settings.llm.preset;
  useEffect(() => {
    let current = true;
    Promise.all([api.listLlmPresets(), api.keyStatus()])
      .then(([presets, keys]) => {
        const p = presets.find((x) => x.id === preset);
        if (current) setReady(!p?.needs_key || Boolean(keys[p.secret_key]));
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [preset]);
  return ready;
}
