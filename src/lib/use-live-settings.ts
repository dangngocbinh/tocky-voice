import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import * as api from "./api";
import type { AppSettings } from "./types";

/** The saved settings, kept current — for the floating panels, which never edit them. */
export function useLiveSettings(): AppSettings | null {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  useEffect(() => {
    const load = () => api.getSettings().then(setSettings).catch(() => undefined);
    load();
    const off = listen(api.EVENTS.settingsChanged, load);
    return () => {
      off.then((fn) => fn()).catch(() => undefined);
    };
  }, []);
  return settings;
}
