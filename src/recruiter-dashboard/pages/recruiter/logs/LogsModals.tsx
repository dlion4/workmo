// src/pages/recruiter/logs/LogsModals.tsx — 10 deep-linkable modals & confirms for R-6 Records & Logs
import { useEffect, useState } from "react";
import { fmtDate, kes, relativeTime } from "../../../data/format";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ActivityLogItem,
  LogSyncState,
  RecruitLead,
  RecruiterRoute,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function LogsModals({
  activeModal,
  eventId,
  eventRef,
  events,
  leads,
  syncState,
  autoRefresh,
  density,
  recruiterName,
  walletId,
  onClose,
  setAutoRefresh,
  setDensity,
  onAnnotationsChanged,
  onEventsChanged,
  onSyncChanged,
  onNavigate,
}: {
  activeModal: string;
  eventId: string;
  eventRef: string;
  events: ActivityLogItem[];
  leads: RecruitLead[];
  syncState: LogSyncState;
  autoRefresh: boolean;
  density: "comfortable" | "compact";
  recruiterName: string;
  walletId: string;
  onClose: () => void;
  setAutoRefresh: (v: boolean) => void;
  setDensity: (v: "comfortable" | "compact") => void;
  onAnnotationsChanged: () => void;
  onEventsChanged: () => void;
  onSyncChanged: () => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  /* Export modal state */
  const [format, setFormat] = useState<"CSV" | "XLSX" | "JSON">("CSV");
  const [scope, setScope] = useState<"filtered" | "timeline" | "money">("filtered");
  const [maskLeads, setMaskLeads] = useState(true);
  const [includeHmac, setIncludeHmac] = useState(true);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [exportReceipt, setExportReceipt] = useState<{ ref: string; preview: string; rowCount: number } | null>(null);

  /* Chain verify state */
  const [chainResult, setChainResult] = useState<{ eventsChecked: number; drift: number; checkedAt: string; ref: string } | null>(null);

  /* Jump-to-recruit state */
  const [jumpLeadId, setJumpLeadId] = useState("");

  /* Stream settings saved locally */
  const [streamRefresh, setStreamRefresh] = useState(autoRefresh);
  const [streamDensity, setStreamDensity] = useState(density);

  const event = events.find((e) => e.id === eventId) ?? null;

  useEffect(() => {
    if (activeModal === "export") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setFormat("CSV");
      setScope("filtered");
      setMaskLeads(true);
      setIncludeHmac(true);
      setReason("");
      setReasonError("");
      setExportReceipt(null);
    }
    if (activeModal === "verify-chain") setChainResult(null);
    if (activeModal === "jump-lead") setJumpLeadId(leads[0]?.id ?? "");
    if (activeModal === "stream-settings") {
      setStreamRefresh(autoRefresh);
      setStreamDensity(density);
    }
  }, [activeModal, leads, autoRefresh, density]);

  return (
    <div className="page-recr-logs">
      {/* 1. Export Activity Logs (large modal → CSV/JSON preview) */}
      <ModalShell
        open={activeModal === "export"}
        onClose={onClose}
        size="lg"
        title={exportReceipt ? `Export Ready (${exportReceipt.ref})` : "Export Activity Log"}
        subtitle="Scope, mask and reason are logged to the R-6 audit trail (DPA 2019)."
        headerBadge={<SimulatedBadge label={`${format} · SIMULATED`} />}
        footer={
          exportReceipt ? (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(exportReceipt.preview).catch(() => {});
                  pushToast("success", "Export copied", `${exportReceipt.rowCount} rows copied to clipboard.`);
                }}
              >
                <i className="bi bi-clipboard" />
                Copy output
              </button>
              <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
                Done
              </button>
            </>
          ) : (
            <>
              <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-primary"
                disabled={busy}
                onClick={async () => {
                  if (reason.trim().length < 6) {
                    setReasonError("Provide a short audit reason (at least 6 characters).");
                    return;
                  }
                  setReasonError("");
                  setBusy(true);
                  try {
                    const res = await recruiterService.exportLogsSimulated({
                      rows: events,
                      format,
                      scope,
                      maskLeads,
                      includeHmac,
                      reason,
                      recruiterName,
                      walletId,
                    });
                    setExportReceipt(res);
                    onSyncChanged();
                    pushToast("success", `SIMULATED export ${res.ref}`, `${res.rowCount} activity rows prepared.`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Generate {format} (SIM)
              </button>
            </>
          )
        }
      >
        {exportReceipt ? (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card-muted p-3 rounded-3 small d-flex justify-content-between flex-wrap gap-2">
              <span><strong>Ref:</strong> <code>{exportReceipt.ref}</code></span>
              <span><strong>Rows:</strong> <span className="wm-tabular">{exportReceipt.rowCount}</span></span>
              <span><strong>Lead masking:</strong> {maskLeads ? "ON" : "OFF"}</span>
            </div>
            <div className="wm-code-preview">{exportReceipt.preview}</div>
          </div>
        ) : (
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="ex-format">Format</label>
              <select id="ex-format" className="wm-select" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                <option value="CSV">CSV (preview below)</option>
                <option value="XLSX">Excel (.xlsx · SIM)</option>
                <option value="JSON">JSON audit bundle</option>
              </select>
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="ex-scope">Scope</label>
              <select id="ex-scope" className="wm-select" value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
                <option value="filtered">All activity ({events.length})</option>
                <option value="timeline">Recruit & follow-up trail</option>
                <option value="money">Money events (commission + payout)</option>
              </select>
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label">Inclusions</label>
              <div className="d-flex flex-column gap-1 small">
                <div className="form-check form-switch">
                  <input id="ex-mask" type="checkbox" className="form-check-input" checked={maskLeads} onChange={(e) => setMaskLeads(e.target.checked)} />
                  <label className="form-check-label" htmlFor="ex-mask">Mask lead IDs</label>
                </div>
                <div className="form-check form-switch">
                  <input id="ex-hmac" type="checkbox" className="form-check-input" checked={includeHmac} onChange={(e) => setIncludeHmac(e.target.checked)} />
                  <label className="form-check-label" htmlFor="ex-hmac">Include HMAC column</label>
                </div>
              </div>
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="ex-reason">Audit reason</label>
              <input
                id="ex-reason"
                type="text"
                className={`wm-input ${reasonError ? "is-invalid" : ""}`}
                placeholder="e.g. Weekly field-team reconciliation & compliance request"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError("");
                }}
              />
              {reasonError && <div className="wm-form-error">{reasonError}</div>}
            </div>
          </div>
        )}
      </ModalShell>

      {/* 2. Annotate Event (ConfirmDialog, reason = note body) */}
      <ConfirmDialog
        open={activeModal === "annotate"}
        onClose={onClose}
        title="Add Annotation to Log Event"
        description={event ? `Event: “${event.title}”` : "Pinned to the selected audit event."}
        confirmLabel="Save annotation (SIM)"
        confirmTone="primary"
        requireReason
        reasonLabel="Annotation note (stored in audit trail)"
        reasonPlaceholder="e.g. Verified with Finance desk — payout landed, no action needed…"
        busy={busy}
        onConfirm={async (body) => {
          setBusy(true);
          try {
            await recruiterService.addLogAnnotation({
              eventId,
              ref: eventRef || undefined,
              type: "note",
              body,
              actor: "Recruiter Portal",
            });
            onAnnotationsChanged();
            onEventsChanged();
            pushToast("success", "Annotation saved", "Stored locally with an HMAC stamp.");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 3. Report Discrepancy (ConfirmDialog, reason required) */}
      <ConfirmDialog
        open={activeModal === "discrepancy"}
        onClose={onClose}
        title="Report Log Discrepancy"
        description="Raises a flagged discrepancy on this event for Compliance (AD-12) review. Source logs stay immutable."
        confirmLabel="Raise discrepancy"
        confirmTone="danger"
        requireReason
        reasonLabel="What looks wrong?"
        reasonPlaceholder="e.g. Timestamp shows 16:40 but employer feed email arrived 15:10 EAT…"
        busy={busy}
        onConfirm={async (body) => {
          setBusy(true);
          try {
            await recruiterService.addLogAnnotation({
              eventId,
              ref: eventRef || undefined,
              type: "discrepancy",
              body,
              actor: "Recruiter Portal",
            });
            onAnnotationsChanged();
            onEventsChanged();
            pushToast("warning", "Discrepancy raised", "Queued for Compliance review (SIMULATED).");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 4. HMAC Chain Verification */}
      <ModalShell
        open={activeModal === "verify-chain"}
        onClose={onClose}
        size="sm"
        title="Verify Log Chain Integrity"
        subtitle="Checks debits-style ordering & HMAC stamps across every aggregated source."
        headerBadge={<SimulatedBadge label="HMAC · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Close
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await recruiterService.verifyLogChainSimulated();
                  setChainResult({
                    eventsChecked: res.eventsChecked,
                    drift: res.drift,
                    checkedAt: res.state.checkedAt,
                    ref: res.state.checkedRef,
                  });
                  onSyncChanged();
                  pushToast("success", `Chain SYNCED (${res.state.checkedRef})`, `${res.eventsChecked} events checked · Δ 0 drift.`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Run verification
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-2 small">
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Last check</span>
            <span className="fw-semibold wm-tabular">{fmtDate(syncState.checkedAt, true)}</span>
          </div>
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Chain status</span>
            <span className="fw-semibold text-success">{syncState.chainStatus}</span>
          </div>
          {chainResult && (
            <div className="p-3 rounded-3 border border-success small text-success fw-semibold">
              <i className="bi bi-check-circle-fill me-1" />
              {chainResult.ref}: {chainResult.eventsChecked} events · Δ {chainResult.drift} · {fmtDate(chainResult.checkedAt, true)}
            </div>
          )}
        </div>
      </ModalShell>

      {/* 5. Resync / Re-aggregate sources */}
      <ConfirmDialog
        open={activeModal === "resync"}
        onClose={onClose}
        title="Re-aggregate Activity Sources?"
        description="Pulls the latest state from recruits, wallet, referrals and follow-up stores into this timeline (300–700ms simulated latency)."
        confirmLabel="Re-sync now (SIM)"
        confirmTone="primary"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            const res = await recruiterService.resyncLogsSimulated();
            onSyncChanged();
            onEventsChanged();
            pushToast("success", `Re-synced ${res.merged} events`, `Refreshed ${fmtDate(res.state.refreshedAt, true)}.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 6. Stream Settings (auto-refresh + density) */}
      <ModalShell
        open={activeModal === "stream-settings"}
        onClose={onClose}
        size="sm"
        title="Timeline Stream Settings"
        subtitle="Applies to this browser session only."
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              onClick={() => {
                setAutoRefresh(streamRefresh);
                setDensity(streamDensity);
                pushToast("success", "Stream settings saved", `${streamRefresh ? "Auto-refresh on" : "Auto-refresh off"} · ${streamDensity} density.`);
                onClose();
              }}
            >
              Save settings
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <div className="wm-form-label">Auto-refresh timeline</div>
            <div className="btn-group btn-group-sm w-100" role="group">
              <button type="button" className={`btn ${streamRefresh ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setStreamRefresh(true)}>
                Every 60s (SIM)
              </button>
              <button type="button" className={`btn ${!streamRefresh ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setStreamRefresh(false)}>
                Manual only
              </button>
            </div>
          </div>
          <div>
            <div className="wm-form-label">Timeline density</div>
            <div className="btn-group btn-group-sm w-100" role="group">
              <button type="button" className={`btn ${streamDensity === "comfortable" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setStreamDensity("comfortable")}>
                Comfortable
              </button>
              <button type="button" className={`btn ${streamDensity === "compact" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setStreamDensity("compact")}>
                Compact
              </button>
            </div>
          </div>
          <div className="text-secondary small">
            Auto-refresh re-runs the local aggregation only — no network traffic is generated.
          </div>
        </div>
      </ModalShell>

      {/* 7. Jump to Recruit Trail */}
      <ModalShell
        open={activeModal === "jump-lead"}
        onClose={onClose}
        size="sm"
        title="Jump to Recruit Status Trail"
        subtitle="Opens the recruit's 5-tab drawer in R-3 Recruits."
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={!jumpLeadId}
              onClick={() => {
                const id = jumpLeadId;
                onClose();
                onNavigate("/recruiter/recruits", { lead: id });
              }}
            >
              Open in R-3 →
            </button>
          </>
        }
      >
        <label className="wm-form-label" htmlFor="jump-lead">Recruit</label>
        <select id="jump-lead" className="wm-select" value={jumpLeadId} onChange={(e) => setJumpLeadId(e.target.value)}>
          {leads.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.id}) — {l.status.toUpperCase()}
            </option>
          ))}
        </select>
      </ModalShell>

      {/* 8. DPA 2019 Retention & Audit Policy */}
      <ModalShell
        open={activeModal === "retention"}
        onClose={onClose}
        size="md"
        title="Log Retention & Audit Policy (DPA 2019)"
        subtitle="How WORKMO handles recruiter activity trails."
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() =>
                pushToast("info", "SIMULATED DPA summary generated", "Regulator-ready PDF queued for R-8 Support.")
              }
            >
              <i className="bi bi-file-earmark-pdf" />
              DPA summary (SIM)
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Understood
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3 small" style={{ lineHeight: 1.7 }}>
          <div className="wm-card-muted p-3 rounded-3">
            <strong className="d-block mb-1">Retention windows</strong>
            Activity, commission and payout events: <strong>7 years</strong> (Kenyan tax & audit alignment). Follow-up and comms metadata: <strong>24 months</strong>. Raw SMS/WhatsApp bodies: <strong>90 days</strong>.
          </div>
          <div className="wm-card-muted p-3 rounded-3">
            <strong className="d-block mb-1">Integrity</strong>
            Every event carries an HMAC stamp and an immutable actor field. Discrepancies raise a flagged annotation rather than editing history.
          </div>
          <div className="wm-card-muted p-3 rounded-3 mb-0">
            <strong className="d-block mb-1">Your rights</strong>
            Request an export, correction, or erasure via <strong>R-8 Support</strong>. Local annotations clear freely — source logs never do.
          </div>
        </div>
      </ModalShell>

      {/* 9. Purge local annotation cache (reason required) */}
      <ConfirmDialog
        open={activeModal === "purge"}
        onClose={onClose}
        title="Clear Local Annotation Cache?"
        description="Removes your notes/review/discrepancy stamps from this browser. Source logs (recruits, commissions, payouts, comms) are immutable and stay intact."
        confirmLabel="Clear annotations"
        confirmTone="danger"
        requireReason
        reasonLabel="Reason for clearing annotations"
        reasonPlaceholder="e.g. Rebuilding my personal review notes from scratch…"
        busy={busy}
        onConfirm={async (why) => {
          setBusy(true);
          try {
            const res = await recruiterService.clearLogCacheSimulated(why);
            onAnnotationsChanged();
            onEventsChanged();
            pushToast("warning", "Annotation cache cleared", `${res.preserved} source records preserved.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 10. EAT time & clock reference */}
      <ModalShell
        open={activeModal === "eat-info"}
        onClose={onClose}
        size="sm"
        title="All Timestamps Are EAT (UTC+3)"
        subtitle="WORKMO logs Africa/Nairobi natively — no conversion surprises."
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Got it
          </button>
          }
      >
        <div className="d-flex flex-column gap-2 small">
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Timezone</span>
            <span className="fw-semibold">Africa/Nairobi (EAT, UTC+3)</span>
          </div>
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Server now</span>
            <span className="fw-semibold wm-tabular">{fmtDate(new Date().toISOString(), true)}</span>
          </div>
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Last log refresh</span>
            <span className="fw-semibold wm-tabular">{relativeTime(syncState.refreshedAt)}</span>
          </div>
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Events in view</span>
            <span className="fw-semibold wm-tabular">{events.length}</span>
          </div>
          <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
            <span className="text-secondary">Money in scope</span>
            <span className="fw-semibold wm-tabular">
              {kes(events.reduce((s, e) => s + (e.amountKes ?? 0), 0))}
            </span>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
