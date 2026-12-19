// src/pages/recruiter/settings/SettingsDrawers.tsx — 4 deep-linkable tabbed drawers for R-9 Settings
import { useState } from "react";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { fmtDate, maskAccount, maskPhone, relativeTime } from "../../../data/format";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  CommissionModelChangeRequest,
  ConsentRecord,
  LoginAlertEvent,
  OnboardingDraft,
  RecruiterSession,
  SettingsAuditEntry,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { EmptyState, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function SettingsDrawers({
  activeDrawer,
  onClose,
  sessions,
  loginAlerts,
  changeRequests,
  modelRequests,
  consents,
  auditEntries,
  draft,
  onChanged,
  onOpenModal,
}: {
  activeDrawer: string;
  onClose: () => void;
  sessions: RecruiterSession[];
  loginAlerts: LoginAlertEvent[];
  changeRequests: ChangeRequestRecord[];
  modelRequests: CommissionModelChangeRequest[];
  consents: ConsentRecord[];
  auditEntries: SettingsAuditEntry[];
  draft: OnboardingDraft;
  onChanged: () => void;
  onOpenModal: (modal: string) => void;
}) {
  const { pushToast } = useToast();
  const [sessTab, setSessTab] = useState<"active" | "alerts">("active");
  const [crTab, setCrTab] = useState<"payment" | "model" | "policy">("payment");
  const [dpaTab, setDpaTab] = useState<"rights" | "retention" | "consents">("rights");
  const [auditCat, setAuditCat] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];
  const activeSessions = sessions.filter((s) => !s.revoked);
  const filteredAudit = auditEntries.filter((a) => auditCat === "all" || a.category === auditCat);

  return (
    <div className="page-recr-settings">
      {/* 1. Active Sessions & Login History Drawer (?drawer=sessions) */}
      <Drawer
        open={activeDrawer === "sessions"}
        onClose={onClose}
        wide
        title="Devices & Login Security History"
        subtitle="Revoke unfamiliar devices immediately. All times in EAT."
        footer={
          <button
            type="button"
            className="wm-btn wm-btn-danger wm-btn-sm"
            disabled={activeSessions.filter((s) => !s.current).length === 0}
            onClick={() => onOpenModal("revoke-all")}
          >
            <i className="bi bi-box-arrow-right" />
            Sign Out Other Devices
          </button>
        }
      >
        <div className="wm-tabs mb-3" role="tablist">
          <button type="button" className={`wm-tab-btn ${sessTab === "active" ? "is-active" : ""}`} onClick={() => setSessTab("active")}>
            Active Sessions ({activeSessions.length})
          </button>
          <button type="button" className={`wm-tab-btn ${sessTab === "alerts" ? "is-active" : ""}`} onClick={() => setSessTab("alerts")}>
            Login Events ({loginAlerts.length})
          </button>
        </div>

        {sessTab === "active" ? (
          <div className="d-flex flex-column gap-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={`wm-session-row ${s.current ? "wm-session-row--current" : ""} ${s.revoked ? "opacity-50" : ""}`}
              >
                <div className="min-w-0">
                  <div className="fw-bold small d-flex align-items-center gap-2 flex-wrap">
                    <i className={`bi ${s.device.includes("Samsung") || s.device.includes("Tecno") ? "bi-phone" : "bi-laptop"} text-primary`} />
                    <span>{s.device}</span>
                    {s.current && <span className="wm-sec-pill wm-sec-pill--ok">This device</span>}
                    {s.revoked && <span className="wm-sec-pill wm-sec-pill--danger">Revoked</span>}
                  </div>
                  <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                    {s.browser} · {s.location} · IP {s.ipMasked}
                  </div>
                  <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>
                    Last active {fmtDate(s.lastActiveAt, true)} ({relativeTime(s.lastActiveAt)})
                  </div>
                </div>
                {!s.current && !s.revoked && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    disabled={busyId === s.id}
                    onClick={async () => {
                      setBusyId(s.id);
                      try {
                        await recruiterService.revokeSessionSimulated(s.id);
                        onChanged();
                        pushToast("warning", "Session revoked", `${s.device} signed out (SIMULATED).`);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {busyId === s.id && <span className="spinner-border spinner-border-sm" />}
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {loginAlerts.map((ev) => (
              <div key={ev.id} className="wm-session-row small">
                <div>
                  <div className="fw-semibold text-capitalize">
                    {ev.type.replace("-", " ")} · {ev.device}
                  </div>
                  <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                    {ev.location} · {fmtDate(ev.at, true)} · via {ev.channel.toUpperCase()}
                  </div>
                </div>
                <span
                  className={`wm-sec-pill ${
                    ev.status === "verified"
                      ? "wm-sec-pill--ok"
                      : ev.status === "blocked"
                      ? "wm-sec-pill--danger"
                      : "wm-sec-pill--warn"
                  } text-capitalize`}
                >
                  {ev.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      {/* 2. Change Requests Queue Drawer (?drawer=change-requests) */}
      <Drawer
        open={activeDrawer === "change-requests"}
        onClose={onClose}
        wide
        title="Admin Change Requests Queue"
        subtitle="Payment-detail edits (shared across R-1/R-4/R-8/R-9) & commission model requests."
      >
        <div className="wm-tabs mb-3">
          <button type="button" className={`wm-tab-btn ${crTab === "payment" ? "is-active" : ""}`} onClick={() => setCrTab("payment")}>
            Payment Details ({changeRequests.length})
          </button>
          <button type="button" className={`wm-tab-btn ${crTab === "model" ? "is-active" : ""}`} onClick={() => setCrTab("model")}>
            Commission Model ({modelRequests.length})
          </button>
          <button type="button" className={`wm-tab-btn ${crTab === "policy" ? "is-active" : ""}`} onClick={() => setCrTab("policy")}>
            Lock Policy
          </button>
        </div>

        {crTab === "payment" && (
          changeRequests.length === 0 ? (
            <EmptyState
              icon="bi-shield-lock"
              title="No payment change requests"
              description="Your locked M-Pesa line and bank account have no open edits."
              actionLabel="Request Payment Change →"
              onAction={() => onOpenModal("change-request")}
            />
          ) : (
            <div className="d-flex flex-column gap-2">
              {changeRequests.map((req) => (
                <div key={req.id} className="wm-card-muted p-3 rounded-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                    <code className="fw-bold">{req.id}</code>
                    <SimulatedBadge label="Admin Queue" />
                  </div>
                  <div><strong>{req.field}:</strong> {req.currentValueMasked} → <strong>{req.requestedValue}</strong></div>
                  <div className="text-secondary mt-1">{req.reason}</div>
                  <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.7rem" }}>
                    {fmtDate(req.submittedAt, true)} · OTP verified
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {crTab === "model" && (
          modelRequests.length === 0 ? (
            <EmptyState
              icon="bi-cash-coin"
              title="No commission model requests"
              description={`You are currently on ${draft.commissionModel === "per-head" ? "Per-Head (KES 500)" : "Monthly Recurring (KES 350/mo)"}.`}
              actionLabel="Request Model Change →"
              onAction={() => onOpenModal("model-change")}
            />
          ) : (
            <div className="d-flex flex-column gap-2">
              {modelRequests.map((m) => (
                <div key={m.id} className="wm-card-muted p-3 rounded-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                    <code className="fw-bold">{m.id}</code>
                    <SimulatedBadge label="Next Cycle" />
                  </div>
                  <div>
                    <strong>{m.fromModel}</strong> → <strong>{m.toModel}</strong> ({m.effectiveCycle})
                  </div>
                  <div className="text-secondary mt-1">{m.reason}</div>
                  <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.7rem" }}>
                    {fmtDate(m.submittedAt, true)} · OTP verified
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {crTab === "policy" && (
          <div className="small text-secondary d-flex flex-column gap-2" style={{ lineHeight: 1.65 }}>
            <div className="wm-card-muted p-3 rounded-3">
              <strong className="text-primary d-block mb-1">Currently Active Locked Details</strong>
              M-Pesa: <strong>{maskPhone(draft.mpesaPhone || "+254712849201")}</strong>
              <br />
              Bank: <strong>{bank.name} · {maskAccount(draft.bankAccountNumber || "128492044821")}</strong>
              <br />
              Schedule: <strong>{draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch"}</strong>
            </div>
            <p className="mb-0">
              Existing rails stay active until Compliance (AD-12) approves replacement requests after OTP verification.
            </p>
          </div>
        )}
      </Drawer>

      {/* 3. DPA 2019 Policy & Rights Drawer (?drawer=dpa) */}
      <Drawer
        open={activeDrawer === "dpa"}
        onClose={onClose}
        wide
        title="Kenya Data Protection Act (DPA 2019)"
        subtitle="Your privacy rights, retention windows & signed consent history."
      >
        <div className="wm-tabs mb-3">
          <button type="button" className={`wm-tab-btn ${dpaTab === "rights" ? "is-active" : ""}`} onClick={() => setDpaTab("rights")}>Your Rights</button>
          <button type="button" className={`wm-tab-btn ${dpaTab === "retention" ? "is-active" : ""}`} onClick={() => setDpaTab("retention")}>Retention</button>
          <button type="button" className={`wm-tab-btn ${dpaTab === "consents" ? "is-active" : ""}`} onClick={() => setDpaTab("consents")}>Consents ({consents.length})</button>
        </div>

        {dpaTab === "rights" && (
          <div className="d-flex flex-column gap-2 small text-secondary" style={{ lineHeight: 1.65 }}>
            <div className="wm-card-muted p-3 rounded-3"><strong className="text-primary">Right of Access:</strong> Export a machine-readable JSON/CSV copy of your recruiter profile, recruits, payouts &amp; audit trail at any time.</div>
            <div className="wm-card-muted p-3 rounded-3"><strong className="text-primary">Right of Rectification:</strong> Update profile details directly in S1; locked KYC/payment fields update via Admin Change Request.</div>
            <div className="wm-card-muted p-3 rounded-3"><strong className="text-primary">Right to Erasure:</strong> Initiate the 4-step Delete Account flow (14-day cooling-off grace period), subject to 7-year Kenyan statutory financial retention.</div>
            <div className="wm-card-muted p-3 rounded-3"><strong className="text-primary">Data Protection Officer:</strong> dpo@workmo.co.ke · Nairobi HQ (SIMULATED Phase 1).</div>
          </div>
        )}

        {dpaTab === "retention" && (
          <div className="d-flex flex-column gap-2 small">
            {[
              { cat: "Double-entry ledger, payouts & tax stubs", period: "7 years (KRA / CBK statutory)" },
              { cat: "KYC identity & AML screening audit", period: "7 years post-closure" },
              { cat: "Signed recruiter agreements & e-sign hashes", period: "7 years" },
              { cat: "Follow-up & message metadata", period: "24 months" },
              { cat: "Raw WhatsApp / SMS outbound bodies", period: "90 days" },
            ].map((row) => (
              <div key={row.cat} className="wm-session-row">
                <span className="fw-medium">{row.cat}</span>
                <span className="badge text-bg-light">{row.period}</span>
              </div>
            ))}
          </div>
        )}

        {dpaTab === "consents" && (
          <div className="d-flex flex-column gap-2 small">
            {consents.map((c) => (
              <div key={c.id} className="wm-card-muted p-3 rounded-3">
                <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                  <strong>{c.title}</strong>
                  <span className={`wm-sec-pill ${c.granted ? "wm-sec-pill--ok" : "wm-sec-pill--warn"}`}>
                    {c.granted ? "Granted" : "Withdrawn"}
                  </span>
                </div>
                <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.7rem" }}>
                  {c.version} · {fmtDate(c.updatedAt, true)} · <code>{c.hash}</code>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      {/* 4. Full Settings Audit Log Drawer (?drawer=audit) */}
      <Drawer
        open={activeDrawer === "audit"}
        onClose={onClose}
        wide
        title="Account & Settings Audit Log"
        subtitle="EAT-timestamped record of profile, security, payment, model & privacy actions."
        headerBadge={<SimulatedBadge label="HMAC · SIM" />}
      >
        <div className="wm-tabs mb-3">
          {["all", "profile", "security", "payment", "model", "prefs", "privacy", "danger"].map((c) => (
            <button key={c} type="button" className={`wm-tab-btn text-capitalize ${auditCat === c ? "is-active" : ""}`} onClick={() => setAuditCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="d-flex flex-column gap-2">
          {filteredAudit.map((a) => (
            <div key={a.id} className="wm-card-muted p-3 rounded-3 small">
              <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <span className="fw-semibold">{a.action}</span>
                <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.64rem" }}>{a.category}</span>
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: "0.72rem" }}>
                {a.actor}{a.reason ? ` · Reason: “${a.reason}”` : ""}
              </div>
              <div className="d-flex justify-content-between align-items-center text-secondary wm-tabular mt-1" style={{ fontSize: "0.68rem" }}>
                <span>{fmtDate(a.at, true)}</span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
                  style={{ fontSize: "0.68rem" }}
                  onClick={() => {
                    navigator.clipboard?.writeText(a.hmac).catch(() => {});
                    pushToast("info", "HMAC copied", a.hmac);
                  }}
                >
                  <code>{a.hmac}</code>
                </button>
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
