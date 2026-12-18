/**
 * About: who made this, and where to get the API keys it needs.
 *
 * The signup list matters more than the credits: someone installing this has an app
 * that does nothing until they hold accounts at two separate vendors. Putting the
 * links here — with what each one actually costs — is the difference between the app
 * working on day one and being abandoned at the first empty key field.
 */

import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { UseUpdateCheck } from "../lib/use-update-check";
import { UpdateStatusSection } from "./update-status-section";
import mecodeLogo from "../assets/brand/mecode-logo.png";
import donateQr from "../assets/brand/donate-qr.png";

interface Props {
  version: string | null;
  update: UseUpdateCheck;
}

export function AboutPanel({ version, update }: Props) {
  const t = useT();
  const open = (url: string) => api.openUrl(url).catch(() => undefined);

  return (
    <>
      <h1 className="view__title">{t.about.title}</h1>
      <p className="view__tagline">{t.onboarding.tagline}</p>
      <p className="view__lede">
{t.about.lede}
      </p>

      <UpdateStatusSection version={version} update={update} />

      <section className="section">
        <h2 className="section__title">{t.about.madeBy}</h2>
        <div className="author">
          <img className="author__logo" src={mecodeLogo} alt="ME Code" width={64} height={64} />
          <div>
            <div className="author__name">ME Code</div>
            <p className="author__tag">
              AI Automation Academy &amp; Product Lab — dạy và xây sản phẩm ứng dụng AI,
              VibeCode, AI Agent và tự động hoá.
            </p>
            <div className="author__links">
              <button className="btn-quiet" onClick={() => open("https://mecode.pro")}>
                mecode.pro ↗
              </button>
              {/* Email only. A phone number in an open-source app ends up scraped from
                  the repository and screenshots long after it stops being wanted. */}
              <span className="muted">binh@mecode.pro</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">{t.about.coursesTitle}</h2>
        <div className="row">
          <div>
            <div className="row__label">ME Code</div>
            <span className="row__hint">{t.about.coursesBody}</span>
          </div>
          <div className="row__control">
            <button onClick={() => open("https://mecode.pro/khoa-hoc")}>
              {t.about.coursesLink} ↗
            </button>
          </div>
        </div>
      </section>

      {/* Asking comes last on purpose: someone reaches this only after the parts that
          make the app work, so the request lands after the value, not before it. */}
      <section className="section">
        <h2 className="section__title">{t.about.supportSection}</h2>
        <div className="donate">
          <img className="donate__qr" src={donateQr} alt="VietQR — MB Bank, Dang Ngoc Binh" />
          <p className="row__hint">{t.about.supportBody}</p>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">{t.about.beforeSection}</h2>
        <div className="row row--stack">
          <ul className="facts">
            {t.about.privacy.map((fact) => (
              <li key={fact.lead}>
                <strong>{fact.lead}</strong> {fact.body}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
