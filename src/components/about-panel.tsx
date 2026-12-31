/**
 * About: what to know before using the app, where to send feedback, and who made it.
 *
 * Kept short on purpose: each block answers one question under its own heading, so
 * it can be scanned rather than read.
 */

import * as api from "../lib/api";
import { useT } from "../lib/i18n";
import type { UseUpdateCheck } from "../lib/use-update-check";
import { UpdateStatusSection } from "./update-status-section";
import mecodeLogo from "../assets/brand/mecode-logo.png";
import donateQr from "../assets/brand/donate-qr.png";

const REPO_URL = "https://github.com/dangngocbinh/tocky-voice";
const TINYASR_URL = "https://github.com/dkaraush/tinyasr";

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
      <p className="view__lede">{t.about.lede}</p>

      <UpdateStatusSection version={version} update={update} />

      <section className="section">
        <h2 className="section__title">{t.about.beforeSection}</h2>
        <div className="row row--stack">
          <dl className="facts-list">
            {t.about.before.map((item) => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">{t.about.sourceTitle}</h2>
        <div className="row">
          <div>
            <div className="row__label">Zalo 0965095174</div>
            <span className="row__hint">{t.about.feedbackBody}</span>
          </div>
          <div className="row__control">
            <button onClick={() => open("https://zalo.me/0965095174")}>{t.about.feedbackLink} ↗</button>
          </div>
        </div>
        <div className="row">
          <div>
            <div className="row__label">github.com/dangngocbinh/tocky-voice</div>
            <span className="row__hint">{t.about.sourceBody}</span>
          </div>
          <div className="row__control">
            <button onClick={() => open(REPO_URL)}>{t.about.sourceLink} ↗</button>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">{t.about.madeBy}</h2>
        <div className="author">
          <img className="author__logo" src={mecodeLogo} alt="ME Code" width={64} height={64} />
          <div>
            <div className="author__name">ME Code</div>
            <p className="author__tag">{t.about.makerTag}</p>
            <div className="author__links">
              <button className="btn-quiet" onClick={() => open("https://mecode.pro")}>
                mecode.pro ↗
              </button>
              <button className="btn-quiet" onClick={() => open("https://mecode.pro/khoa-hoc")}>
                {t.about.coursesLink} ↗
              </button>
              <span className="muted">binh@mecode.pro</span>
            </div>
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
        <p className="row__hint">
          {t.about.credits}{" "}
          <button className="btn-quiet" onClick={() => open(TINYASR_URL)}>
            github.com/dkaraush/tinyasr ↗
          </button>
        </p>
      </section>
    </>
  );
}
