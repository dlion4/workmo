// src/pages/recruiter/referrals/ReferralsModals.tsx — 10 deep-linkable modals & confirms for R-5 Referrals
import { useEffect, useState } from "react";
import { REFERRAL_RULES_FAQ } from "../../../data/mockRecruiter";
import { buildInviteUrl, generateRefCode, kes, maskPhone } from "../../../data/format";
import {
  refZodToMap,
  shareInviteSchema,
  type ReferralErrorMap,
} from "../../../schemas/referralsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ReferralEntry,
  ReferralLedgerEntry,
  ReferralPayoutSweep,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { PhoneInput } from "../../../components/shared/SecurityInputs";
import { MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { InviteQrBox } from "../recruits/InviteQrBox";

export function ReferralsModals({
  activeModal,
  targetReferral,
  allReferrals,
  pendingCount,
  referralCode,
  fullName,
  homeCounty,
  onClose,
  onCodeRegenerated,
  onReferralUpdated,
  onClientSimulated,
  onSweepCompleted,
  onAuditChanged,
}: {
  activeModal: string;
  targetReferral: ReferralEntry | null;
  allReferrals: ReferralEntry[];
  pendingCount: number;
  referralCode: string;
  fullName: string;
  homeCounty: string;
  onClose: () => void;
  onCodeRegenerated: (nextCode: string) => void;
  onReferralUpdated: (ref: ReferralEntry) => void;
  onClientSimulated: (res: { referral: ReferralEntry; credit: ReferralLedgerEntry }) => void;
  onSweepCompleted: (res: { sweep: ReferralPayoutSweep; clearedCount: number }) => void;
  onAuditChanged: () => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  // Share composer
  const [shareChannel, setShareChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [sharePhone, setSharePhone] = useState("");
  const [shareLang, setShareLang] = useState<"en" | "sw">("sw");
  const [shareMsg, setShareMsg] = useState("");
  const [shareErrors, setShareErrors] = useState<ReferralErrorMap>({});

  // Nudge channel
  const [nudgeChannel, setNudgeChannel] = useState<"whatsapp" | "sms" | "call">("whatsapp");

  // Rules tab
  const [rulesTab, setRulesTab] = useState(REFERRAL_RULES_FAQ[0].id);

  // Export
  const [exportMask, setExportMask] = useState(true);
  const [exportReason, setExportReason] = useState("");
  const [exportError, setExportError] = useState("");
  const [exportReceipt, setExportReceipt] = useState<{ ref: string; csvPreview: string; rowCount: number } | null>(null);

  // Calculator
  const [calcAgents, setCalcAgents] = useState(10);
  const [calcClientsPerAgent, setCalcClientsPerAgent] = useState(4);
  const [calcMonths, setCalcMonths] = useState(6);

  const inviteUrl = buildInviteUrl(referralCode);

  useEffect(() => {
    if (activeModal === "share") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setShareErrors({});
      const base =
        shareLang === "sw"
          ? `Habari! Jiunge kama mwakilishi wa WORKMO ukitumia code yangu ${referralCode}. Unapata KES 500 kwa kila mtu anayepata kazi (solid). Jisajili bure hapa: ${inviteUrl}`
          : `Hello! Join WORKMO as a ground recruiter with my invite code ${referralCode}. Earn KES 500 per solid placement. Start free: ${inviteUrl}`;
      setShareMsg(base);
    }
    if (activeModal === "nudge") {
      setNudgeChannel("whatsapp");
    }
    if (activeModal === "export") {
      setExportMask(true);
      setExportReason("");
      setExportError("");
      setExportReceipt(null);
    }
  }, [activeModal, shareLang, referralCode, inviteUrl]);

  const monthlyRefKes = calcAgents * calcClientsPerAgent * 50;
  const horizonRefKes = monthlyRefKes * calcMonths;

  return (
    <div className="page-recr-referrals">
      {/* 1. QR Poster Modal (?modal=qr) */}
      <ModalShell
        open={activeModal === "qr"}
        onClose={onClose}
        size="md"
        title="Shareable Referral Code & QR Poster"
        subtitle="Print or share at county briefings, churches, and youth groups."
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(referralCode).catch(() => {});
                pushToast("success", "Code copied", referralCode);
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Code
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Done
            </button>
          </>
        }
      >
        <InviteQrBox referralCode={referralCode} leadName={fullName || "WORKMO Recruiter"} />
        <p className="text-secondary small text-center mt-3 mb-0">
          When another recruiter scans this code and completes <strong>R-1 Onboarding</strong>, they automatically attach to your network and earn you <strong>{kes(50)}</strong> per active client.
        </p>
      </ModalShell>

      {/* 2. WhatsApp / SMS Deep-Link Share Composer (?modal=share) */}
      <ModalShell
        open={activeModal === "share"}
        onClose={onClose}
        size="md"
        title="Share Referral Deep Link"
        subtitle="Compose an EN / Kiswahili invite message stamped with your WM-REF code."
        headerBadge={<SimulatedBadge label="WhatsApp / SMS · SIM" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(shareMsg).catch(() => {});
                pushToast("success", "Invite text copied", "Paste anywhere to invite recruiters.");
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Text
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-success"
              disabled={busy}
              onClick={async () => {
                const parsed = shareInviteSchema.safeParse({
                  channel: shareChannel,
                  recipientPhone: sharePhone,
                  message: shareMsg,
                });
                if (!parsed.success) {
                  setShareErrors(refZodToMap(parsed.error));
                  return;
                }
                setShareErrors({});
                setBusy(true);
                try {
                  const res = await recruiterService.shareWhatsAppSimulated(referralCode);
                  pushToast(
                    "info",
                    `SIMULATED ${shareChannel.toUpperCase()} share queued`,
                    `Ref ${res.ref} to ${maskPhone(sharePhone)} — connects live API in Phase 2.`
                  );
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              <i className={`bi ${shareChannel === "whatsapp" ? "bi-whatsapp" : "bi-chat-dots"}`} />
              Queue {shareChannel.toUpperCase()} (SIM)
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="btn-group btn-group-sm" role="group">
              <button type="button" className={`btn ${shareChannel === "whatsapp" ? "btn-success" : "btn-outline-secondary"}`} onClick={() => setShareChannel("whatsapp")}>
                WhatsApp
              </button>
              <button type="button" className={`btn ${shareChannel === "sms" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setShareChannel("sms")}>
                SMS
              </button>
            </div>
            <div className="btn-group btn-group-sm" role="group">
              <button type="button" className={`btn ${shareLang === "sw" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setShareLang("sw")}>
                Kiswahili
              </button>
              <button type="button" className={`btn ${shareLang === "en" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setShareLang("en")}>
                English
              </button>
            </div>
          </div>

          <PhoneInput
            id="sh-phone"
            label="Recipient Phone (+254)"
            required
            value={sharePhone}
            onChange={(val) => setSharePhone(val)}
            error={shareErrors.recipientPhone}
          />

          <div>
            <label className="wm-form-label" htmlFor="sh-msg">Message</label>
            <textarea
              id="sh-msg"
              rows={4}
              className={`wm-textarea ${shareErrors.message ? "is-invalid" : ""}`}
              value={shareMsg}
              onChange={(e) => setShareMsg(e.target.value)}
            />
            {shareErrors.message && <div className="wm-form-error">{shareErrors.message}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 3. Regenerate Referral Code Confirm (Reason Required!) */}
      <ConfirmDialog
        open={activeModal === "regenerate"}
        onClose={onClose}
        title="Regenerate WM-REF Code?"
        description="A new invite code will replace your active link. Previous printed flyers may stop attributing new referrals automatically."
        confirmLabel="Regenerate Code"
        confirmTone="accent"
        requireReason
        reasonLabel="Audit reason for rotating code"
        reasonPlaceholder="e.g. Old flyer code was leaked in a public spam group…"
        onConfirm={(reason) => {
          const next = generateRefCode(fullName, homeCounty);
          recruiterService.logReferralCodeRegen(referralCode, next, reason);
          onCodeRegenerated(next);
          onAuditChanged();
          pushToast("warning", "Referral code rotated", `New code: ${next}`);
          onClose();
        }}
      >
        <div className="wm-card-muted p-2 px-3 rounded-3 small">
          Current code: <code>{referralCode}</code>
        </div>
      </ConfirmDialog>

      {/* 4. Nudge Referred Recruiter Confirm (Reason Required!) */}
      <ConfirmDialog
        open={activeModal === "nudge"}
        onClose={onClose}
        title={targetReferral ? `Nudge ${targetReferral.referredName}` : "Nudge Referred Recruiter"}
        description="Send a simulated outreach nudge to help them complete onboarding or bring active clients."
        confirmLabel="Queue Nudge (SIM)"
        confirmTone="success"
        requireReason
        busy={busy}
        reasonLabel="Reason / message summary"
        reasonPlaceholder="e.g. Check whether they finished Step 4 payment details in R-1…"
        onConfirm={async (reason) => {
          if (!targetReferral) return;
          setBusy(true);
          try {
            const res = await recruiterService.nudgeReferralSimulated(targetReferral.id, nudgeChannel, reason);
            onAuditChanged();
            pushToast("info", `SIMULATED ${nudgeChannel.toUpperCase()} nudge (${res.ref})`, targetReferral.referredName);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="mb-3">
          <div className="btn-group btn-group-sm w-100" role="group">
            {(["whatsapp", "sms", "call"] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                className={`btn ${nudgeChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => setNudgeChannel(ch)}
              >
                {ch === "whatsapp" ? "WhatsApp" : ch === "sms" ? "SMS" : "Call Log"}
              </button>
            ))}
          </div>
        </div>
      </ConfirmDialog>

      {/* 5. Simulate Active Client Brought (+KES 50 credit!) */}
      <ConfirmDialog
        open={activeModal === "simulate-client"}
        onClose={onClose}
        title="Simulate Active Client (+KES 50)"
        description="Demonstrates what happens when a recruiter you referred brings an active client: adds KES 50 to their ledger row and posts the credit to your R-4 Wallet."
        confirmLabel="Credit +KES 50 (SIM)"
        confirmTone="accent"
        busy={busy}
        onConfirm={async () => {
          if (!targetReferral) return;
          setBusy(true);
          try {
            const res = await recruiterService.simulateReferralActiveClient(targetReferral.id);
            onClientSimulated(res);
            onAuditChanged();
            pushToast(
              "success",
              `SIMULATED +KES 50 credited`,
              `${res.credit.clientName} active via ${res.referral.referredName}. Synced to R-4 Wallet.`
            );
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        {targetReferral && (
          <div className="wm-card-muted p-3 rounded-3 small d-flex justify-content-between align-items-center">
            <div>
              <div className="fw-bold">{targetReferral.referredName}</div>
              <div className="text-secondary">{targetReferral.id} · {targetReferral.county}</div>
            </div>
            <MoneyBadge amount={50} tone="positive" />
          </div>
        )}
      </ConfirmDialog>

      {/* 6. Flag Fraud / Clawback Confirm (Reason Required!) */}
      <ConfirmDialog
        open={activeModal === "flag-fraud"}
        onClose={onClose}
        title={targetReferral ? `Flag ${targetReferral.referredName}?` : "Flag Potential Fraud"}
        description="Marks this referral account as flagged and queues a Compliance (AD-12) clawback review. No credits issue until cleared."
        confirmLabel="Submit Fraud Flag"
        confirmTone="danger"
        requireReason
        busy={busy}
        reasonLabel="Evidence / reason for flagging"
        reasonPlaceholder="e.g. Suspected duplicate phone line or self-referral under same National ID…"
        onConfirm={async (reason) => {
          if (!targetReferral) return;
          setBusy(true);
          try {
            const updated = await recruiterService.flagReferralFraudSimulated(targetReferral.id, reason);
            onReferralUpdated(updated);
            onAuditChanged();
            pushToast("warning", `${updated.referredName} flagged`, "Escalated to Compliance review queue (SIMULATED).");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 7. Full Referral Rules & Terms Modal (?modal=rules) */}
      <ModalShell
        open={activeModal === "rules"}
        onClose={onClose}
        size="lg"
        title="Referral Program Rules & Clawback Policy"
        subtitle="Plain-language guide to earning KES 50 per active client from referred recruiters."
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Understood
          </button>
        }
      >
        <div className="wm-tabs mb-3">
          {REFERRAL_RULES_FAQ.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`wm-tab-btn ${rulesTab === r.id ? "is-active" : ""}`}
              onClick={() => setRulesTab(r.id)}
            >
              {r.badge}
            </button>
          ))}
        </div>
        {REFERRAL_RULES_FAQ.filter((r) => r.id === rulesTab).map((rule) => (
          <div key={rule.id} className="wm-card-muted p-4 rounded-3">
            <h6 className="fw-bold mb-2">{rule.title}</h6>
            <p className="text-secondary small mb-0" style={{ lineHeight: 1.7 }}>
              {rule.body}
            </p>
          </div>
        ))}
      </ModalShell>

      {/* 8. Audited Export Modal (?modal=export) */}
      <ModalShell
        open={activeModal === "export"}
        onClose={onClose}
        size="lg"
        title={exportReceipt ? `Export Ready (${exportReceipt.ref})` : "Export Referred Recruiters CSV"}
        subtitle="Every export logs an HMAC audit event under Kenya DPA 2019."
        headerBadge={<SimulatedBadge label="CSV · SIMULATED" />}
        footer={
          exportReceipt ? (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(exportReceipt.csvPreview).catch(() => {});
                  pushToast("success", "CSV copied", `${exportReceipt.rowCount} rows copied.`);
                }}
              >
                <i className="bi bi-clipboard" />
                Copy CSV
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
                  if (exportReason.trim().length < 6) {
                    setExportError("Provide a short audit reason (at least 6 characters).");
                    return;
                  }
                  setExportError("");
                  setBusy(true);
                  try {
                    const res = await recruiterService.exportReferralsCsvSimulated(allReferrals, exportMask, exportReason);
                    setExportReceipt(res);
                    onAuditChanged();
                    pushToast("success", `SIMULATED export ${res.ref} logged`, `${res.rowCount} recruiters exported.`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Generate CSV (SIM)
              </button>
            </>
          )
        }
      >
        {exportReceipt ? (
          <div className="wm-csv-preview">{exportReceipt.csvPreview}</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div className="form-check form-switch">
              <input id="rx-mask" type="checkbox" className="form-check-input" checked={exportMask} onChange={(e) => setExportMask(e.target.checked)} />
              <label className="form-check-label small fw-medium" htmlFor="rx-mask">
                Mask phone numbers (+254721•••101) — DPA 2019 recommended
              </label>
            </div>
            <div>
              <label className="wm-form-label" htmlFor="rx-reason">Audit Reason</label>
              <input
                id="rx-reason"
                type="text"
                className={`wm-input ${exportError ? "is-invalid" : ""}`}
                placeholder="e.g. Monthly regional recruiter cohort reconciliation"
                value={exportReason}
                onChange={(e) => setExportReason(e.target.value)}
              />
              {exportError && <div className="wm-form-error">{exportError}</div>}
            </div>
          </div>
        )}
      </ModalShell>

      {/* 9. Sweep Pending Referral Credits to R-4 Wallet */}
      <ConfirmDialog
        open={activeModal === "sweep"}
        onClose={onClose}
        title="Sweep Referral Earnings → R-4 Wallet"
        description={`Transfers verified/pending referral credits (${pendingCount} pending line${pendingCount === 1 ? "" : "s"}) into Payment Wallet WM-WAL-0412.`}
        confirmLabel="Run Sweep (SIM)"
        confirmTone="primary"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            const res = await recruiterService.sweepReferralsToWalletSimulated();
            onSweepCompleted(res);
            onAuditChanged();
            pushToast("success", `SIMULATED sweep ${res.sweep.ref}`, `${kes(res.sweep.amountKes)} swept into WM-WAL-0412.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 10. Referral Network Estimator Calculator */}
      <ModalShell
        open={activeModal === "calculator"}
        onClose={onClose}
        size="md"
        title="Referral Income Estimator"
        subtitle="Project recurring KES 50 credits across your referred recruiter team."
        headerBadge={<SimulatedBadge label="Illustrative" />}
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Close
          </button>
        }
      >
        <div className="d-flex flex-column gap-3 small mb-3">
          <div>
            <label className="wm-form-label d-flex justify-content-between">
              <span>Referred recruiters</span>
              <strong className="wm-tabular text-primary">{calcAgents}</strong>
            </label>
            <input type="range" className="form-range" min={1} max={50} value={calcAgents} onChange={(e) => setCalcAgents(Number(e.target.value))} />
          </div>
          <div>
            <label className="wm-form-label d-flex justify-content-between">
              <span>Avg. active clients per recruiter</span>
              <strong className="wm-tabular text-primary">{calcClientsPerAgent}</strong>
            </label>
            <input type="range" className="form-range" min={1} max={15} value={calcClientsPerAgent} onChange={(e) => setCalcClientsPerAgent(Number(e.target.value))} />
          </div>
          <div>
            <label className="wm-form-label d-flex justify-content-between">
              <span>Months clients stay active</span>
              <strong className="wm-tabular text-primary">{calcMonths} mo</strong>
            </label>
            <input type="range" className="form-range" min={1} max={12} value={calcMonths} onChange={(e) => setCalcMonths(Number(e.target.value))} />
          </div>
        </div>
        <div className="row g-2 text-center">
          <div className="col-6">
            <div className="wm-card-muted p-3 rounded-3">
              <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Recurring / Month</div>
              <div className="fw-bold wm-font-display fs-4 text-primary wm-tabular">{kes(monthlyRefKes)}</div>
            </div>
          </div>
          <div className="col-6">
            <div className="wm-card-muted p-3 rounded-3" style={{ background: "var(--brand-accent-soft)" }}>
              <div className="small fw-semibold" style={{ color: "var(--text-on-accent)", fontSize: "0.7rem" }}>
                Total Over {calcMonths} Mo
              </div>
              <div className="fw-bold wm-font-display fs-4 wm-tabular" style={{ color: "var(--text-on-accent)" }}>
                {kes(horizonRefKes)}
              </div>
            </div>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
