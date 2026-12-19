import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import {
  MemberAvatar,
  MemberStatusChip,
  VerificationChip,
  RegionBadge,
  ContractBadge,
  AppStatusChip,
  LoanStatusChip,
  SimulatedBadge,
} from "../shared/Badges";
import { kes, fmtDate, fmtShortDate, maskAccount } from "../../utils/format";

interface ClientDetailDrawerProps {
  memberId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type Tab = "profile" | "application" | "finance" | "documents" | "comms" | "audit";

export function ClientDetailDrawer({ memberId, onClose, onOpenOverlay }: ClientDetailDrawerProps) {
  const { members, applications, loans, auditEntries, can, addToast } = useAdminState();
  const [tab, setTab] = useState<Tab>("profile");
  const [msg, setMsg] = useState("");

  const m = members.find((x) => x.id === memberId) || members[0];
  if (!m) return null;

  const memberApps = applications.filter((a) => a.memberId === m.id);
  const memberLoans = loans.filter((l) => l.memberId === m.id);
  const memberAudit = auditEntries.filter((a) => a.entityId === m.id);

  const tabs: { key: Tab; label: string; hidden?: boolean }[] = [
    { key: "profile", label: "Profile" },
    { key: "application", label: `Application (${memberApps.length})` },
    { key: "finance", label: "Finance", hidden: !can("view:finance") },
    { key: "documents", label: "Documents" },
    { key: "comms", label: "Comms" },
    { key: "audit", label: `Audit (${memberAudit.length})` },
  ];

  const sendMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    addToast("info", "Message Queued (SIMULATED)", `WhatsApp/SMS sent to ${m.name} (${m.phone}).`);
    setMsg("");
  };

  return (
    <WmDrawer
      wide
      ariaLabel={`Client 360 ${m.name}`}
      onClose={onClose}
      header={
        <div className="d-flex align-items-start gap-3">
          <MemberAvatar initials={m.avatarInitials} size="lg" tone={m.status === "locked" ? "danger" : m.status === "loan-free" ? "success" : "navy"} />
          <div className="min-w-0">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{m.id}</span>
              <MemberStatusChip status={m.status} />
              <VerificationChip state={m.verificationState} />
            </div>
            <h3 className="wm-font-display fw-bold fs-6 m-0">{m.name}</h3>
            <div className="wm-fs-xs wm-text-secondary mt-1">
              {m.county}, Kenya · {m.jobTitle || "Awaiting match"} ({m.country})
            </div>
          </div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {tabs.filter((t) => !t.hidden).map((t) => (
            <button key={t.key} type="button" className={`wm-tab ${tab === t.key ? "wm-tab--active" : ""}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <div className="d-flex gap-2 flex-wrap">
            {can("edit:clients") && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("edit-client", { id: m.id })}>
                <i className="bi bi-pencil" /> Edit
              </button>
            )}
            {can("rectify:records") && (
              <button type="button" className="wm-btn wm-btn--soft-warning wm-btn--sm" onClick={() => onOpenOverlay("rectify-record", { id: m.id })}>
                <i className="bi bi-wrench-adjustable" /> Rectify
              </button>
            )}
            {can("status:clients") && (
              <button
                type="button"
                className="wm-btn wm-btn--outline-danger wm-btn--sm"
                onClick={() => onOpenOverlay("confirm-action", { kind: m.status === "locked" ? "member-active" : "member-locked", id: m.id })}
              >
                <i className={`bi ${m.status === "locked" ? "bi-unlock" : "bi-lock"}`} />
                {m.status === "locked" ? "Reinstate" : "Lock"}
              </button>
            )}
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      {tab === "profile" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Identity &amp; Contact</div>
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">Phone (E.164)</span><span className="wm-kv-value wm-mono">{m.phone}</span></div>
              <div><span className="wm-kv-label">Email</span><span className="wm-kv-value">{m.email}</span></div>
              <div><span className="wm-kv-label">National ID</span><span className="wm-kv-value wm-mono">{m.nationalId}</span></div>
              <div><span className="wm-kv-label">Passport No.</span><span className="wm-kv-value wm-mono">{m.passportNo || "Pending"}</span></div>
              <div><span className="wm-kv-label">Home County</span><span className="wm-kv-value">{m.county}</span></div>
              <div><span className="wm-kv-label">Recruiter</span><span className="wm-kv-value">{m.recruiterName || "Direct"}</span></div>
              <div><span className="wm-kv-label">Next of Kin</span><span className="wm-kv-value">{m.nextOfKin}</span></div>
              <div><span className="wm-kv-label">Kin Phone</span><span className="wm-kv-value wm-mono">{m.nextOfKinPhone}</span></div>
            </div>
          </div>

          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Placement &amp; Contract</div>
            <div className="d-flex flex-wrap gap-2 mb-2">
              <RegionBadge region={m.region} />
              <ContractBadge contract={m.contractType} />
              <AppStatusChip state={m.applicationState} />
            </div>
            <div className="wm-fs-xs wm-text-secondary">
              Employer: <strong className="wm-text-primary">{m.employerName || "—"}</strong> · Joined {fmtShortDate(m.createdAt)}
            </div>
            {m.notes && <p className="wm-fs-xs wm-text-secondary mt-2 mb-0">{m.notes}</p>}
          </div>

          {(can("status:clients") || can("mark:loan-free") || can("change:figures")) && (
            <div className="wm-callout wm-callout--warning flex-column">
              <div className="fw-bold wm-fs-xs text-uppercase">Contextual Super-Admin Controls</div>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {can("status:clients") && (
                  <>
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("confirm-action", { kind: m.status === "frozen" ? "member-active" : "member-frozen", id: m.id })}>
                      <i className="bi bi-snow" /> {m.status === "frozen" ? "Unfreeze" : "Freeze Wallet"}
                    </button>
                    <button type="button" className="wm-btn wm-btn--soft-primary wm-btn--xs" onClick={() => onOpenOverlay("confirm-action", { kind: "member-completed", id: m.id })}>
                      <i className="bi bi-patch-check" /> Mark Complete
                    </button>
                  </>
                )}
                {can("mark:loan-free") && (
                  <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => onOpenOverlay("confirm-action", { kind: "member-loan-free", id: m.id })}>
                    <i className="bi bi-award" /> Mark Loan-Free
                  </button>
                )}
                {can("change:figures") && (
                  <button type="button" className="wm-btn wm-btn--purple wm-btn--xs" onClick={() => onOpenOverlay("change-figure", { memberId: m.id })}>
                    <i className="bi bi-sliders2" /> Change Figure
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "application" && (
        <div className="d-flex flex-column gap-2">
          {memberApps.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-file-earmark" /><span className="wm-fs-xs">No applications submitted yet.</span></div>
          ) : (
            memberApps.map((a) => (
              <div key={a.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{a.id}</span>
                    <AppStatusChip state={a.state} />
                  </div>
                  <div className="fw-semibold wm-fs-sm">{a.jobTitle} · {a.country}</div>
                  <div className="wm-fs-xs wm-text-tertiary">Financed: <strong className="wm-mono">{kes(a.workmoFinancedKes)}</strong> · {fmtShortDate(a.createdAt)}</div>
                </div>
                <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("app-detail", { id: a.id })}>
                  Inspect <i className="bi bi-arrow-right" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "finance" && can("view:finance") && (
        <div className="d-flex flex-column gap-3">
          <div className="row row-cols-1 row-cols-sm-3 g-2">
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Wallet</span><span className="wm-kv-value wm-mono">{kes(m.walletBalanceKes)}</span></div></div>
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Financed</span><span className="wm-kv-value wm-mono">{kes(m.totalFinancedKes)}</span></div></div>
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Repaid</span><span className="wm-kv-value wm-mono wm-text-success">{kes(m.totalRepaidKes)}</span></div></div>
          </div>
          <div className="wm-card--nested">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="wm-fs-label wm-text-tertiary">Money-Routing (Admin-Gated)</span>
              <SimulatedBadge note="Virtual Acct" />
            </div>
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">M-Pesa Line</span><span className="wm-kv-value wm-mono">{m.mpesaPhone}</span></div>
              <div><span className="wm-kv-label">Bank</span><span className="wm-kv-value">{m.bankName}</span></div>
              <div><span className="wm-kv-label">Account No.</span><span className="wm-kv-value wm-mono">{maskAccount(m.bankAccount)}</span></div>
              <div><span className="wm-kv-label">Loan Status</span><LoanStatusChip status={m.loanStatus} /></div>
            </div>
          </div>
          {memberLoans.map((l) => (
            <div key={l.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div>
                <div className="d-flex align-items-center gap-2">
                  <span className="wm-mono fw-bold wm-fs-xs">{l.id}</span>
                  <LoanStatusChip status={l.status} />
                </div>
                <div className="wm-fs-xs wm-text-secondary mt-1">
                  Principal <strong className="wm-mono">{kes(l.principalKes)}</strong> · Balance <strong className="wm-mono">{kes(l.balanceKes)}</strong> · {l.model.toUpperCase()} {l.termMonths}m
                </div>
              </div>
              {can("change:figures") && (
                <button type="button" className="wm-btn wm-btn--soft-purple wm-btn--xs" onClick={() => onOpenOverlay("change-figure", { loanId: l.id })}>
                  Adjust Figure
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "documents" && (
        <div className="d-flex flex-column gap-2">
          {[
            { name: "National ID (Front & Back)", status: "verified", ref: `ID-${m.nationalId}` },
            { name: "Passport Bio-Data Page", status: m.passportNo && m.passportNo !== "Pending" ? "verified" : "missing", ref: m.passportNo || "—" },
            { name: "DCI Police Clearance", status: m.verificationState === "verified" ? "verified" : "pending", ref: "DCI-2026" },
            { name: "Repayment & Financing Contract", status: m.loanStatus !== "none" ? "signed" : "pending", ref: "E-SIGN" },
          ].map((d) => (
            <div key={d.name} className="wm-card--nested d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-file-earmark-lock2 wm-text-brand fs-5" />
                <div>
                  <div className="fw-semibold wm-fs-xs">{d.name}</div>
                  <div className="wm-mono wm-fs-xs wm-text-tertiary">{d.ref}</div>
                </div>
              </div>
              <span className={`wm-chip ${d.status === "verified" || d.status === "signed" ? "wm-chip--success" : d.status === "pending" ? "wm-chip--warning" : "wm-chip--danger"}`}>
                {d.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "comms" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex justify-content-between align-items-center">
            <span className="wm-fs-label wm-text-tertiary">Direct WhatsApp / SMS Thread</span>
            <SimulatedBadge />
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-xs wm-text-tertiary mb-1">System · {fmtShortDate(m.lastActive)}</div>
            <div className="wm-fs-xs">Welcome to WORKMO, {m.name.split(" ")[0]}. Your profile {m.id} is synced with {m.county} hub.</div>
          </div>
          <form onSubmit={sendMsg} className="d-flex flex-column gap-2">
            <label className="wm-label" htmlFor="wm-client-msg">Send Message to {m.phone}</label>
            <textarea id="wm-client-msg" className="wm-textarea" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write update, doc reminder, or repayment note…" />
            <div className="d-flex justify-content-end">
              <button type="submit" className="wm-btn wm-btn--primary wm-btn--sm"><i className="bi bi-send" /> Send (SIMULATED)</button>
            </div>
          </form>
        </div>
      )}

      {tab === "audit" && (
        <div className="wm-timeline">
          {memberAudit.length === 0 ? (
            <div className="wm-fs-xs wm-text-tertiary">No recent audit entries for {m.id}.</div>
          ) : (
            memberAudit.map((a) => (
              <div key={a.id} className="wm-timeline-item">
                <span className="wm-timeline-dot" />
                <div className="fw-bold wm-fs-xs">{a.action} <span className="wm-mono wm-text-tertiary">({a.id})</span></div>
                <div className="wm-fs-xs wm-text-secondary">{a.reason}</div>
                <div className="wm-fs-xs wm-text-tertiary mt-1">{a.actor} · {fmtDate(a.timestamp)}</div>
              </div>
            ))
          )}
        </div>
      )}
    </WmDrawer>
  );
}
