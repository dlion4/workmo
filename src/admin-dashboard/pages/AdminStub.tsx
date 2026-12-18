/**
 * "Opens in a later step" stub — used for unbuilt admin routes so navigation
 * never 404s and never blanks. Links home + to the built page + external
 * dashboards with pre-filled credentials.
 */
import { Link } from "@/admin-dashboard/router";
import { EXTERNAL_DASHBOARDS } from "@/admin-dashboard/components/AdminShell";

interface StubProps {
  code: string;
  title: string;
  desc: string;
  icon: string;
}

export default function AdminStub({ code, title, desc, icon }: StubProps) {
  return (
    <div className="wm-reveal" style={{ maxWidth: 720, margin: "4vh auto 0" }}>
      <div className="wm-card">
        <div className="wm-card-body p-4 p-md-5 text-center">
          <div className="wm-kpi-icon wm-kpi-icon--navy mx-auto mb-3" style={{ width: 58, height: 58, fontSize: "1.5rem" }}>
            <i className={`bi ${icon}`} />
          </div>
          <span className="wm-badge wm-badge--navy mb-2">{code}</span>
          <h1 className="h3 fw-bold mb-2">{title}</h1>
          <p className="mx-auto mb-4" style={{ color: "var(--text-2)", maxWidth: 480 }}>
            {desc}
          </p>
          <div className="wm-lock-note mx-auto mb-4 text-start" style={{ maxWidth: 440 }}>
            <i className="bi bi-calendar2-week" />
            <span>
              Opens in a later step — the admin dashboard is built one page per turn.
              Nothing is a dead end: every link below resolves.
            </span>
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link to="/admin/settings" className="btn wm-btn-primary px-3">
              <i className="bi bi-gear me-1" /> Settings (AD-15)
            </Link>
            <Link to="/admin/reports" className="btn wm-btn-ghost px-3">
              <i className="bi bi-graph-up-arrow me-1" /> Reports (AD-14)
            </Link>
            <Link to="/admin/recruiters" className="btn wm-btn-ghost px-3">
              <i className="bi bi-person-badge me-1" /> Recruiters (AD-10)
            </Link>
            <Link to="/admin" className="btn wm-btn-ghost px-3">
              <i className="bi bi-speedometer2 me-1" /> Command Center
            </Link>
            <a className="btn wm-btn-ghost px-3" href={EXTERNAL_DASHBOARDS.finance} target="_blank" rel="noreferrer">
              <i className="bi bi-cash-stack me-1" /> Finance dashboard <i className="bi bi-box-arrow-up-right ms-1" style={{ fontSize: "0.7rem" }} />
            </a>
            <a className="btn wm-btn-ghost px-3" href={EXTERNAL_DASHBOARDS.jobs} target="_blank" rel="noreferrer">
              <i className="bi bi-briefcase me-1" /> Jobs dashboard <i className="bi bi-box-arrow-up-right ms-1" style={{ fontSize: "0.7rem" }} />
            </a>
          </div>
          <div className="mt-4 wm-section-sub">
            Pre-filled sign-in · <span className="wm-code">admin@workmo.co.ke</span> / <span className="wm-code">WM-Super@2025</span> · 2FA <span className="wm-code">493021</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StandaloneStub({ code, title, desc }: { code: string; title: string; desc: string }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface-0)", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="wm-card wm-reveal" style={{ maxWidth: 520, width: "100%" }}>
        <div className="wm-card-body p-4 p-md-5 text-center">
          <Link to="/admin/recruiters" className="wm-logo justify-content-center mb-3">
            <div className="wm-logo-mark"><span>W</span></div>
            <span className="wm-logo-text">WORKMO</span>
            <span className="wm-logo-tag">ADMIN</span>
          </Link>
          <span className="wm-badge wm-badge--navy mb-2">{code}</span>
          <h1 className="h4 fw-bold mb-2">{title}</h1>
          <p style={{ color: "var(--text-2)" }}>{desc}</p>
          <Link to="/admin/recruiters" className="btn wm-btn-primary px-4">
            <i className="bi bi-person-badge me-1" /> Go to Recruiters &amp; Ground Teams
          </Link>
          <div className="mt-3 wm-section-sub">
            Pre-filled · <span className="wm-code">admin@workmo.co.ke</span> / <span className="wm-code">WM-Super@2025</span>
          </div>
        </div>
      </div>
    </div>
  );
}
