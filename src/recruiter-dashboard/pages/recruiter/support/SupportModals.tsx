// src/pages/recruiter/support/SupportModals.tsx — 9 deep-linkable modals & wizards for R-8 Support
import { useEffect, useState } from "react";
import { ESCALATION_TIERS, SUPPORT_TOPICS } from "../../../data/mockSupport";
import { KENYA_BANKS, KIT_MATERIALS } from "../../../data/mockRecruiter";
import { maskAccount, maskPhone } from "../../../data/format";
import {
  callbackRequestSchema,
  createTicketSchema,
  escalateSupportSchema,
  supportChangeRequestSchema,
  supportZodToMap,
  type SupportErrorMap,
} from "../../../schemas/supportSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  OnboardingDraft,
  RecruiterRoute,
  SupportTicket,
  SupportTopic,
  TicketPriority,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { OTPInput, PhoneInput } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function SupportModals({
  activeModal,
  targetTicket,
  prefillTopic,
  draft,
  onClose,
  onAddChangeRequest,
  onTicketChanged,
  onOpenTicket,
  onNavigate,
}: {
  activeModal: string;
  targetTicket: SupportTicket | null;
  prefillTopic?: SupportTopic;
  draft: OnboardingDraft;
  onClose: () => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
  onTicketChanged: () => void;
  onOpenTicket: (id: string) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  /* 1. 3-Step Payment-Details Change Request Wizard */
  const [crStep, setCrStep] = useState<1 | 2 | 3>(1);
  const [crField, setCrField] = useState<ChangeRequestRecord["field"]>("mpesaPhone");
  const [crValue, setCrValue] = useState("");
  const [crReason, setCrReason] = useState("");
  const [crOtp, setCrOtp] = useState("");
  const [crOtpRef, setCrOtpRef] = useState("");
  const [crErrors, setCrErrors] = useState<SupportErrorMap>({});
  const [crReceipt, setCrReceipt] = useState<ChangeRequestRecord | null>(null);

  /* 2. Quick New Ticket Modal */
  const [ntTopic, setNtTopic] = useState<SupportTopic>(prefillTopic ?? "recruits-status");
  const [ntPriority, setNtPriority] = useState<TicketPriority>("normal");
  const [ntSubject, setNtSubject] = useState("");
  const [ntDesc, setNtDesc] = useState("");
  const [ntRef, setNtRef] = useState("");
  const [ntErrors, setNtErrors] = useState<SupportErrorMap>({});

  /* 3. Escalate Modal */
  const [escTier, setEscTier] = useState<"tier-1" | "tier-2" | "tier-3" | "sos">("tier-2");
  const [escReason, setEscReason] = useState("");
  const [escErrors, setEscErrors] = useState<SupportErrorMap>({});

  /* 4. Callback Modal */
  const [cbPhone, setCbPhone] = useState(draft.phone || "+254712849201");
  const [cbSlot, setCbSlot] = useState("Today · 14:00–16:00 EAT");
  const [cbReason, setCbReason] = useState("");
  const [cbErrors, setCbErrors] = useState<SupportErrorMap>({});

  /* 5. Live Chat Handoff */
  const [chatMsg, setChatMsg] = useState("Habari Support! I need quick assistance with my recruiter account.");

  useEffect(() => {
    if (activeModal === "change-request") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setCrStep(1);
      setCrValue("");
      setCrReason("");
      setCrOtp("");
      setCrOtpRef("");
      setCrErrors({});
      setCrReceipt(null);
    }
    if (activeModal === "new-ticket") {
      setNtTopic(prefillTopic ?? "recruits-status");
      setNtPriority("normal");
      setNtSubject("");
      setNtDesc("");
      setNtRef("");
      setNtErrors({});
    }
    if (activeModal === "escalate") {
      setEscTier(targetTicket?.topic === "earnings-payouts" ? "tier-2" : targetTicket?.topic === "payment-change" ? "tier-3" : "tier-1");
      setEscReason("");
      setEscErrors({});
    }
    if (activeModal === "callback") {
      setCbPhone(draft.phone || "+254712849201");
      setCbSlot("Today · 14:00–16:00 EAT");
      setCbReason("");
      setCbErrors({});
    }
  }, [activeModal, prefillTopic, targetTicket, draft.phone]);

  return (
    <div className="page-recr-support">
      {/* 1. 3-Step Payment-Details Change Request Wizard */}
      <ModalShell
        open={activeModal === "change-request"}
        onClose={onClose}
        size="lg"
        title="Request Admin Payment-Details Change"
        subtitle="Locked since R-1: Reason → 6-Digit SMS OTP → Admin Review Queue (AD-12)."
        headerBadge={<SimulatedBadge label={`Step ${crStep} of 3`} />}
        footer={
          crStep === 3 ? (
            <>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => onNavigate("/recruiter/wallet")}>
                Open R-4 Wallet →
              </button>
              <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
                Done
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-ghost"
                disabled={busy}
                onClick={() => (crStep === 1 ? onClose() : setCrStep(1))}
              >
                {crStep === 1 ? "Cancel" : "← Back"}
              </button>
              {crStep === 1 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={() => {
                    const parsed = supportChangeRequestSchema.safeParse({
                      field: crField,
                      requestedValue: crValue,
                      reason: crReason,
                    });
                    if (!parsed.success) {
                      setCrErrors(supportZodToMap(parsed.error));
                      return;
                    }
                    setCrErrors({});
                    setCrStep(2);
                  }}
                >
                  Next: Verify OTP →
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-navy"
                  disabled={crOtp.length < 6 || busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const currentMasked =
                        crField === "mpesaPhone"
                          ? maskPhone(draft.mpesaPhone || "+254712849201")
                          : crField === "bankAccount"
                          ? `${bank.name} ${maskAccount(draft.bankAccountNumber || "128492044821")}`
                          : crField === "payoutForm"
                          ? draft.payoutForm
                          : "••••";
                      const receipt = await recruiterService.submitChangeRequest({
                        field: crField,
                        currentValueMasked: currentMasked,
                        requestedValue: crValue.trim(),
                        reason: crReason.trim(),
                        otpVerified: true,
                      });
                      setCrReceipt(receipt);
                      onAddChangeRequest(receipt);
                      recruiterService.logSupportChangeRequest(receipt.id, crField, crReason);
                      onTicketChanged();
                      setCrStep(3);
                      pushToast("success", `Change Request ${receipt.id} queued`, "Old payment details remain active until Admin approves.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy && <span className="spinner-border spinner-border-sm" />}
                  Submit to Admin Queue
                </button>
              )}
            </>
          )
        }
      >
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {["1. Field & Reason", "2. 6-Digit OTP", "3. Receipt"].map((lbl, idx) => (
            <span
              key={lbl}
              className="wm-chip"
              style={{
                background: crStep === idx + 1 ? "var(--brand-primary)" : "var(--surface-2)",
                color: crStep === idx + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
              }}
            >
              {lbl}
            </span>
          ))}
        </div>

        {crStep === 1 && (
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="wm-form-label" htmlFor="scr-field">Locked Field</label>
              <select id="scr-field" className="wm-select" value={crField} onChange={(e) => setCrField(e.target.value as ChangeRequestRecord["field"])}>
                <option value="mpesaPhone">M-Pesa B2C Phone Line</option>
                <option value="bankAccount">Settlement Bank Account</option>
                <option value="payoutForm">Payout Form (Instant / Monthly)</option>
                <option value="walletPin">Wallet PIN Reset</option>
              </select>
            </div>
            <div className="col-12 col-md-7">
              <label className="wm-form-label" htmlFor="scr-val">Proposed New Value</label>
              <input
                id="scr-val"
                type="text"
                className={`wm-input ${crErrors.requestedValue ? "is-invalid" : ""}`}
                placeholder="e.g. +254799112233 or Equity 01234567890"
                value={crValue}
                onChange={(e) => setCrValue(e.target.value)}
              />
              {crErrors.requestedValue && <div className="wm-form-error">{crErrors.requestedValue}</div>}
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="scr-reason">Reason for Change (Admin Audited)</label>
              <textarea
                id="scr-reason"
                rows={3}
                className={`wm-textarea ${crErrors.reason ? "is-invalid" : ""}`}
                placeholder="Explain why you are requesting this edit (e.g. lost phone / Safaricom SIM swap / bank account closure)…"
                value={crReason}
                onChange={(e) => setCrReason(e.target.value)}
              />
              {crErrors.reason && <div className="wm-form-error">{crErrors.reason}</div>}
            </div>
          </div>
        )}

        {crStep === 2 && (
          <div className="text-center py-2">
            <p className="small text-secondary mb-2">
              Confirm ownership of your active line (<strong>{maskPhone(draft.phone || "+254712849201")}</strong>).
            </p>
            <button
              type="button"
              className="wm-btn wm-btn-secondary wm-btn-sm mb-3"
              onClick={async () => {
                const res = await recruiterService.sendOtpSimulated(draft.phone || "+254712849201");
                setCrOtpRef(res.ref);
                pushToast("info", "SIMULATED OTP sent", res.note);
              }}
            >
              <i className="bi bi-send" />
              {crOtpRef ? `Resend (${crOtpRef})` : "Send SIMULATED SMS OTP"}
            </button>
            <OTPInput value={crOtp} onChange={setCrOtp} />
            <div className="text-secondary small mt-3">Enter <code>482910</code> or any 6 digits to simulate OTP verification.</div>
          </div>
        )}

        {crStep === 3 && crReceipt && (
          <div className="text-center py-3">
            <i className="bi bi-check-circle-fill text-success display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">Queued in Admin Queue (SIMULATED)</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">
              {crReceipt.id}
            </code>
            <p className="small text-secondary mx-auto mb-0" style={{ maxWidth: 440 }}>
              Old settlement details stay active until Finance &amp; Compliance approve. Track all submitted requests across R-1, R-4, R-8, and R-9.
            </p>
          </div>
        )}
      </ModalShell>

      {/* 2. Quick New Ticket Modal */}
      <ModalShell
        open={activeModal === "new-ticket"}
        onClose={onClose}
        size="lg"
        title="Open a Support Ticket"
        subtitle="Routed automatically to the right WORKMO desk with an EAT SLA timer."
        headerBadge={<SimulatedBadge label="Ticket · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                const parsed = createTicketSchema.safeParse({
                  topic: ntTopic,
                  priority: ntPriority,
                  subject: ntSubject,
                  description: ntDesc,
                  linkedRef: ntRef,
                });
                if (!parsed.success) {
                  setNtErrors(supportZodToMap(parsed.error));
                  return;
                }
                setNtErrors({});
                setBusy(true);
                try {
                  const res = await recruiterService.createSupportTicketSimulated({
                    topic: ntTopic,
                    priority: ntPriority,
                    subject: ntSubject,
                    description: ntDesc,
                    linkedRef: ntRef,
                    recruiterName: draft.fullName || "Recruiter",
                  });
                  onTicketChanged();
                  pushToast("success", `Ticket ${res.ticket.id} created`, `Assigned to ${res.ticket.assignedDesk} · SLA ≤ ${res.slaHours}h EAT.`);
                  onClose();
                  onOpenTicket(res.ticket.id);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Submit Ticket
            </button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 col-sm-6">
            <label className="wm-form-label" htmlFor="nt-topic">Topic</label>
            <select id="nt-topic" className="wm-select" value={ntTopic} onChange={(e) => setNtTopic(e.target.value as SupportTopic)}>
              {SUPPORT_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>{t.label} (SLA ≤ {t.slaHours}h)</option>
              ))}
              <option value="account-safety">Account &amp; Safety / Fraud Report</option>
            </select>
          </div>
          <div className="col-12 col-sm-6">
            <label className="wm-form-label" htmlFor="nt-prio">Priority</label>
            <select id="nt-prio" className="wm-select" value={ntPriority} onChange={(e) => setNtPriority(e.target.value as TicketPriority)}>
              <option value="normal">Normal (standard SLA)</option>
              <option value="high">High (≤ 8h EAT)</option>
              <option value="urgent">Urgent (≤ 4h EAT)</option>
            </select>
          </div>
          <div className="col-12 col-md-8">
            <label className="wm-form-label" htmlFor="nt-subj">Subject <span className="text-danger">*</span></label>
            <input
              id="nt-subj"
              type="text"
              className={`wm-input ${ntErrors.subject ? "is-invalid" : ""}`}
              placeholder="Short summary of the issue"
              value={ntSubject}
              onChange={(e) => setNtSubject(e.target.value)}
            />
            {ntErrors.subject && <div className="wm-form-error">{ntErrors.subject}</div>}
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="nt-ref">Linked Ref (optional)</label>
            <input
              id="nt-ref"
              type="text"
              className="wm-input wm-tabular"
              placeholder="WM-LEAD-0007 / UAT..."
              value={ntRef}
              onChange={(e) => setNtRef(e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="wm-form-label" htmlFor="nt-desc">Description <span className="text-danger">*</span></label>
            <textarea
              id="nt-desc"
              rows={4}
              className={`wm-textarea ${ntErrors.description ? "is-invalid" : ""}`}
              placeholder="Include exact names, M-Pesa/ref numbers, or timestamps (EAT) so the desk can act fast…"
              value={ntDesc}
              onChange={(e) => setNtDesc(e.target.value)}
            />
            {ntErrors.description && <div className="wm-form-error">{ntErrors.description}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 3. Escalation Modal */}
      <ModalShell
        open={activeModal === "escalate"}
        onClose={onClose}
        size="md"
        title="Escalate Issue to Higher Tier"
        subtitle={targetTicket ? `${targetTicket.id} · ${targetTicket.subject}` : "Route directly to Finance, Compliance (AD-12), or SOS Ops."}
        headerBadge={<SimulatedBadge label="Escalation · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-danger"
              disabled={busy}
              onClick={async () => {
                const parsed = escalateSupportSchema.safeParse({ tier: escTier, reason: escReason });
                if (!parsed.success) {
                  setEscErrors(supportZodToMap(parsed.error));
                  return;
                }
                setEscErrors({});
                setBusy(true);
                try {
                  const res = await recruiterService.escalateSupportSimulated({
                    tier: escTier,
                    ticketId: targetTicket?.id,
                    reason: escReason,
                  });
                  onTicketChanged();
                  pushToast("warning", `Escalated to ${res.desk} (${res.ref})`, "Audit event recorded (SIMULATED).");
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Submit Escalation
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            {ESCALATION_TIERS.map((tier) => (
              <div key={tier.id} className="col-6">
                <button
                  type="button"
                  className={`wm-pick-tile ${escTier === tier.id ? "is-selected" : ""}`}
                  onClick={() => setEscTier(tier.id)}
                >
                  <div className="fw-bold small">{tier.badge}</div>
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{tier.title}</div>
                </button>
              </div>
            ))}
          </div>
          <div>
            <label className="wm-form-label" htmlFor="esc-reason">Escalation Reason (required)</label>
            <textarea
              id="esc-reason"
              rows={3}
              className={`wm-textarea ${escErrors.reason ? "is-invalid" : ""}`}
              placeholder="Explain the urgency and what has already been tried…"
              value={escReason}
              onChange={(e) => setEscReason(e.target.value)}
            />
            {escErrors.reason && <div className="wm-form-error">{escErrors.reason}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 4. Close / Resolve Ticket Confirm */}
      <ConfirmDialog
        open={activeModal === "close-ticket"}
        onClose={onClose}
        title={targetTicket ? `Resolve ${targetTicket.id}?` : "Resolve Ticket"}
        description="Marks the ticket resolved and writes your note to the audit trail. You can reopen it later if the issue returns."
        confirmLabel="Mark Resolved"
        confirmTone="success"
        requireReason
        busy={busy}
        reasonLabel="Resolution summary"
        reasonPlaceholder="e.g. Payout reference confirmed inside R-4 Wallet…"
        onConfirm={async (note) => {
          if (!targetTicket) return;
          setBusy(true);
          try {
            await recruiterService.closeSupportTicketSimulated(targetTicket.id, note);
            onTicketChanged();
            pushToast("success", `${targetTicket.id} resolved`, "Logged to ticket timeline.");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 5. Reopen Ticket Confirm */}
      <ConfirmDialog
        open={activeModal === "reopen-ticket"}
        onClose={onClose}
        title={targetTicket ? `Reopen ${targetTicket.id}?` : "Reopen Ticket"}
        description="Moves this ticket back to Open so the assigned desk resumes review."
        confirmLabel="Reopen Ticket"
        confirmTone="primary"
        requireReason
        busy={busy}
        reasonLabel="Why reopen this ticket?"
        reasonPlaceholder="e.g. Issue reoccurred during the new monthly batch…"
        onConfirm={async (reason) => {
          if (!targetTicket) return;
          setBusy(true);
          try {
            await recruiterService.reopenSupportTicketSimulated(targetTicket.id, reason);
            onTicketChanged();
            pushToast("info", `${targetTicket.id} reopened`, "Desk notified (SIMULATED).");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 6. Live Chat Handoff Modal → R-7 */}
      <ModalShell
        open={activeModal === "live-chat-handoff"}
        onClose={onClose}
        size="md"
        title="Start Live Chat in R-7 Communications"
        subtitle="Connects directly to your pinned WORKMO Support Desk thread."
        headerBadge={<SimulatedBadge label="Live Desk · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await recruiterService.sendThreadMessageSimulated({
                    threadId: "WM-THR-0006",
                    body: chatMsg.trim() || "Habari Support! Starting a live chat session.",
                    channel: "inapp",
                  });
                  pushToast("info", `Connected to Support Desk (${res.ref})`, "Opening R-7 thread WM-THR-0006.");
                  onClose();
                  onNavigate("/recruiter/communications", { thread: "WM-THR-0006" });
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              <i className="bi bi-chat-dots-fill" />
              Open Thread in R-7 →
            </button>
          </>
        }
      >
        <div className="wm-card-muted p-3 rounded-3 small mb-3 d-flex align-items-center gap-2">
          <span className="wm-livechat-dot wm-pulse" />
          <span><strong>Nairobi HQ Desk:</strong> Simulated online · typical wait ~4 min (Mon–Sat 08:00–18:00 EAT)</span>
        </div>
        <label className="wm-form-label" htmlFor="lc-msg">Opening Message</label>
        <textarea
          id="lc-msg"
          rows={3}
          className="wm-textarea"
          value={chatMsg}
          onChange={(e) => setChatMsg(e.target.value)}
        />
      </ModalShell>

      {/* 7. Recruitment Materials Quick Kit Modal */}
      <ModalShell
        open={activeModal === "materials-kit"}
        onClose={onClose}
        size="lg"
        title="Recruitment Materials Kit"
        subtitle={`Stamped with your live invite code: ${draft.referralCode}`}
        headerBadge={<SimulatedBadge label="Print & Pitch" />}
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Done
          </button>
        }
      >
        <div className="row g-3">
          {KIT_MATERIALS.map((kit) => (
            <div key={kit.id} className="col-12 col-md-6">
              <div className="wm-card-muted p-3 rounded-3 h-100 d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="badge text-bg-light text-uppercase" style={{ fontSize: "0.64rem" }}>{kit.category}</span>
                  <span className="text-secondary">{kit.fileSize}</span>
                </div>
                <div className="fw-bold">{kit.title}</div>
                <p className="text-secondary mb-0 flex-grow-1">{kit.summary}</p>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm flex-grow-1"
                    onClick={() => {
                      const stamped = kit.previewContent.replace(/\{\{REF_CODE\}\}/g, draft.referralCode);
                      navigator.clipboard?.writeText(stamped).catch(() => {});
                      pushToast("success", "Stamped text copied", kit.title);
                    }}
                  >
                    <i className="bi bi-clipboard" />
                    Copy
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-primary wm-btn-sm"
                    onClick={() => pushToast("info", `SIMULATED download: ${kit.title}`, `Stamped with ${draft.referralCode}.`)}
                  >
                    <i className="bi bi-download" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ModalShell>

      {/* 8. Request Phone Callback Modal */}
      <ModalShell
        open={activeModal === "callback"}
        onClose={onClose}
        size="sm"
        title="Request Phone Callback"
        subtitle="An agent calls your Kenyan mobile during your chosen EAT window."
        headerBadge={<SimulatedBadge label="Callback · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                const parsed = callbackRequestSchema.safeParse({ phone: cbPhone, slot: cbSlot, reason: cbReason });
                if (!parsed.success) {
                  setCbErrors(supportZodToMap(parsed.error));
                  return;
                }
                setCbErrors({});
                setBusy(true);
                try {
                  const res = await recruiterService.requestCallbackSimulated(cbPhone, cbSlot, cbReason);
                  onTicketChanged();
                  pushToast("success", `Callback booked (${res.ref})`, `${cbSlot} to ${maskPhone(cbPhone)} (SIMULATED).`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Book Callback
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <PhoneInput id="cb-phone" label="Kenyan Phone (+254)" required value={cbPhone} onChange={setCbPhone} error={cbErrors.phone} />
          <div>
            <label className="wm-form-label" htmlFor="cb-slot">Preferred Window (EAT)</label>
            <select id="cb-slot" className="wm-select" value={cbSlot} onChange={(e) => setCbSlot(e.target.value)}>
              <option value="Today · 14:00–16:00 EAT">Today · 14:00–16:00 EAT</option>
              <option value="Today · 16:00–18:00 EAT">Today · 16:00–18:00 EAT</option>
              <option value="Tomorrow · 09:00–11:00 EAT">Tomorrow · 09:00–11:00 EAT</option>
              <option value="Tomorrow · 11:00–13:00 EAT">Tomorrow · 11:00–13:00 EAT</option>
            </select>
          </div>
          <div>
            <label className="wm-form-label" htmlFor="cb-reason">What do you want to discuss?</label>
            <textarea
              id="cb-reason"
              rows={2}
              className={`wm-textarea ${cbErrors.reason ? "is-invalid" : ""}`}
              placeholder="e.g. Organizing a briefing at Eldoret polytechnic…"
              value={cbReason}
              onChange={(e) => setCbReason(e.target.value)}
            />
            {cbErrors.reason && <div className="wm-form-error">{cbErrors.reason}</div>}
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
