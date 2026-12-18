/**
 * Connection settings few people touch: the speech proxy and where keys are stored.
 * Lives in the general settings sheet, away from the main screen.
 */

import { useEffect, useState } from "react";
import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { AppSettings } from "../lib/types";
import { KeyField, Switch } from "./provider-fields";

interface Props {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export function ConnectionAdvancedConfig({ settings, onSettingsChange }: Props) {
  const t = useT();
  const [keys, setKeys] = useState<Record<string, boolean>>({});
  const refreshKeys = () => api.keyStatus().then(setKeys).catch(() => undefined);
  useEffect(() => void refreshKeys(), []);

  return (
    <>
      <section className="section">
        <h2 className="section__title">{t.providers.proxySection}</h2>

        <div className="row">
          <div>
            <div className="row__label">{t.providers.proxyEnable}</div>
            <span className="row__hint">{t.providers.proxyHint}</span>
          </div>
          <div className="row__control">
            <Switch
              checked={settings.proxy.enabled}
              onChange={(enabled) =>
                onSettingsChange({ ...settings, proxy: { ...settings.proxy, enabled } })
              }
            />
          </div>
        </div>

        {settings.proxy.enabled && (
          <>
            <div className="row">
              <div>
                <div className="row__label">{t.providers.proxyAddress}</div>
                <span className="row__hint">{t.providers.proxyAddressHint}</span>
              </div>
              <div className="row__control">
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="10.0.0.1:3128"
                  value={settings.proxy.url}
                  onChange={(e) =>
                    onSettingsChange({
                      ...settings,
                      proxy: { ...settings.proxy, url: e.target.value },
                    })
                  }
                />
              </div>
            </div>

            <div className="row row--stack">
              <div className="row__label">
                {t.providers.proxyCredentials}
                <span className="row__hint">{t.providers.proxyCredentialsHint}</span>
              </div>
              <KeyField
                account="proxy"
                configured={keys.proxy}
                onSaved={refreshKeys}
                placeholder={t.providers.proxyCredentialsPlaceholder}
              />
            </div>

            <p className="row__hint">{t.providers.proxyTestHint}</p>
          </>
        )}
      </section>

      <section className="section">
        <h2 className="section__title">{t.providers.storageSection}</h2>
        <div className="row">
          <div>
            <div className="row__label">{t.providers.useKeychain}</div>
<span className="row__hint">{t.providers.useKeychainHint}</span>
          </div>
          <div className="row__control">
            <Switch
              checked={settings.use_os_keychain}
              onChange={(v) => onSettingsChange({ ...settings, use_os_keychain: v })}
            />
          </div>
        </div>
      </section>
    </>
  );
}
