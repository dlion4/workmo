import { Link } from "@/finance-dashboard/router";
import { motion } from "framer-motion";

interface ModulePreviewPageProps {
  title: string;
  code: string;
  description: string;
}

export function ModulePreviewPage({ title, code, description }: ModulePreviewPageProps) {
  const isAdmin = code.startsWith("AD-");
  return (
    <div className="page-fin-withdrawals">
      <motion.section className="wm-module-preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="wm-module-preview__mark"><i className="bi bi-grid-1x2" aria-hidden="true" /></div>
        <span className="wm-section-kicker">{code} · WORKMO financial dashboard</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="wm-simulated-note"><i className="bi bi-info-circle" aria-hidden="true" /> Opens in a later step — navigation stays active across all WORKMO routes.</div>
        <div className="d-flex flex-wrap gap-2 mt-4">
          <Link className="btn btn-primary wm-btn-primary" to={isAdmin ? "/admin" : "/finance/sos-fund"}>
            <i className="bi bi-arrow-left me-2" />Back to {isAdmin ? "AD-1 Command" : "F-11 SOS Fund"}
          </Link>
          <Link className="btn btn-outline-secondary" to="/finance/communications">F-13 Comms</Link>
          <Link className="btn btn-outline-secondary" to="/finance/notifications">F-14 Notifications</Link>
          <Link className="btn btn-outline-secondary" to="/finance/support">F-16 Support</Link>
          <Link className="btn btn-outline-secondary" to="/finance/settings">F-15 Settings</Link>
          <Link className="btn btn-outline-secondary" to="/finance/statements">
            F-10 Statements
          </Link>
          <Link className="btn btn-outline-secondary" to="/auth/signin">
            Auth &amp; demo login
          </Link>
        </div>
      </motion.section>
    </div>
  );
}