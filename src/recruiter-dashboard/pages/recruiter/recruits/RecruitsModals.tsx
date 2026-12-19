// src/pages/recruiter/recruits/RecruitsModals.tsx — 11 deep-linkable modals & confirms for R-3 Recruits
import { useEffect, useState } from "react";
import {
  CONTRACT_INTEREST_OPTIONS,
  KENYA_COUNTIES,
  REGION_OPTIONS,
  SECTOR_OPTIONS,
} from "../../../data/mockRecruiter";
import { buildInviteUrl, fmtDate, kes, maskPhone } from "../../../data/format";
import {
  bulkNudgeSchema,
  editRecruitSchema,
  rescheduleFollowUpSchema,
  scheduleFollowUpSchema,
  toErrorMap,
  type RecruitsErrorMap,
} from "../../../schemas/recruitsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  FollowUpTask,
  LeadStatus,
  RecruitLead,
  Region,
  Sector,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { PhoneInput } from "../../../components/shared/SecurityInputs";
import { LeadStatusChip, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { InviteQrBox } from "./InviteQrBox";

const NEXT_STATUS_PREVIEW: Record<LeadStatus, { next: LeadStatus; actor: string } | null> = {
  new: { next: "pending", actor: "Client Signup (SIM)" },
  inactive: { next: "pending", actor: "Client Signup (SIM)" },
  pending: { next: "active", actor: "Verification Team (SIM)" },
  active: { next: "onboarded", actor: "E-Sign Service (SIM)" },
  onboarded: { next: "solid", actor: "Employer Feed (SIM)" },
  solid: null,
};

function defaultDateTimeLocal(hoursAhead = 24): string {
  const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

export function RecruitsModals({
  activeModal,
  targetLead,
  targetFollowUp,
  allLeads,
  selectedLeads,
  filteredLeads,
  exportConfig,
  referralCode,
  onClose,
  onLeadUpdated,
  onStatusAdvanced,
  onFollowUpsChanged,
  onAuditChanged,
  onClearSelection,
}: {
  activeModal: string;
  targetLead: RecruitLead | null;
  targetFollowUp: FollowUpTask | null;
  allLeads: RecruitLead[];
  selectedLeads: RecruitLead[];
  filteredLeads: RecruitLead[];
  exportConfig: { format: "CSV" | "XLSX" | "PDF"; scope: "filtered" | "all" | "selected"; maskPhones: boolean; includeAudit: boolean };
  referralCode: string;
  onClose: () => void;
  onLeadUpdated: (lead: RecruitLead) => void;
  onStatusAdvanced: (lead: RecruitLead, nextStatus: LeadStatus) => void;
  onFollowUpsChanged: () => void;
  onAuditChanged: () => void;
  onClearSelection: () => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  /* ── Edit recruit ── */
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    county: "",
    town: "",
    sector: "hospitality" as Sector,
    targetRegion: "gulf" as Region,
    targetRole: "",
    contractInterest: "undecided",
    notes: "",
  });
  const [editErrors, setEditErrors] = useState<RecruitsErrorMap>({});

  /* ── Invite modal ── */
  const [inviteChannel, setInviteChannel] = useState<"whatsapp" | "sms" | "both">("whatsapp");
  const [inviteLang, setInviteLang] = useState<"en" | "sw">("sw");

  /* ── Follow-up nudge ── */
  const [fuChannel, setFuChannel] = useState<"whatsapp" | "sms" | "call">("whatsapp");

  /* ── Schedule follow-up ── */
  const [schedLeadId, setSchedLeadId] = useState("");
  const [schedChannel, setSchedChannel] = useState<"whatsapp" | "sms" | "call">("whatsapp");
  const [schedDue, setSchedDue] = useState(() => defaultDateTimeLocal(24));
  const [schedNote, setSchedNote] = useState("");
  const [schedErrors, setSchedErrors] = useState<RecruitsErrorMap>({});

  /* ── Reschedule follow-up ── */
  const [reschedDue, setReschedDue] = useState(() => defaultDateTimeLocal(48));
  const [reschedReason, setReschedReason] = useState("");
  const [reschedErrors, setReschedErrors] = useState<RecruitsErrorMap>({});

  /* ── Bulk nudge ── */
  const [bulkChannel, setBulkChannel] = useState<"whatsapp" | "sms" | "call">("whatsapp");
  const [bulkMsg, setBulkMsg] = useState(
    "Habari {{NAME}}! Quick check-in on your WORKMO application. Reply here if you need help uploading your documents — zero upfront bribes."
  );
  const [bulkReason, setBulkReason] = useState("");
  const [bulkErrors, setBulkErrors] = useState<RecruitsErrorMap>({});

  /* ── Export ── */
  const [exportReason, setExportReason] = useState("");
  const [exportError, setExportError] = useState("");
  const [exportReceipt, setExportReceipt] = useState<{ ref: string; csvPreview: string; rowCount: number } | null>(null);

  /* ── Import guide ── */
  const [importSampleValidated, setImportSampleValidated] = useState(false);

  useEffect(() => {
    if (activeModal === "edit" && targetLead) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setEditForm({
        name: targetLead.name,
        phone: targetLead.phone,
        email: targetLead.email ?? "",
        county: targetLead.county,
        town: targetLead.town ?? "",
        sector: targetLead.sector ?? "hospitality",
        targetRegion: targetLead.targetRegion,
        targetRole: targetLead.targetRole,
        contractInterest: targetLead.contractInterest ?? "undecided",
        notes: targetLead.notes,
      });
      setEditErrors({});
    }
    if (activeModal === "schedule-fu") {
      const priority = allLeads.find((l) => !l.archived && (l.status === "inactive" || l.status === "pending" || l.status === "new"));
      setSchedLeadId(targetLead?.id ?? priority?.id ?? allLeads[0]?.id ?? "");
      setSchedChannel("whatsapp");
      setSchedDue(defaultDateTimeLocal(24));
      setSchedNote("");
      setSchedErrors({});
    }
    if (activeModal === "reschedule" && targetFollowUp) {
      setReschedDue(defaultDateTimeLocal(48));
      setReschedReason("");
      setReschedErrors({});
    }
    if (activeModal === "bulk-nudge") {
      setBulkReason("");
      setBulkErrors({});
    }
    if (activeModal === "export") {
      setExportReason("");
      setExportError("");
      setExportReceipt(null);
    }
    if (activeModal === "import-guide") {
      setImportSampleValidated(false);
    }
  }, [activeModal, targetLead, targetFollowUp, allLeads]);

  const inviteFirst = targetLead?.name.split(/\s+/)[0] ?? "Friend";
  const inviteUrl = buildInviteUrl(referralCode, targetLead?.id);
  const inviteMessage =
    inviteLang === "sw"
      ? `Habari ${inviteFirst}! Endelea na usajili wako wa bure wa WORKMO kwa nafasi ya ${targetLead?.targetRole ?? "kazi"} kupitia link hii: ${inviteUrl} (Code: ${referralCode}). Hakuna malipo ya rushwa!`
      : `Hello ${inviteFirst}! Finish your free WORKMO signup for ${targetLead?.targetRole ?? "a placement"} using this link: ${inviteUrl} (Code: ${referralCode}). Zero upfront bribes.`;

  const advancePreview = targetLead ? NEXT_STATUS_PREVIEW[targetLead.status] : null;
  const exportRows =
    exportConfig.scope === "all"
      ? allLeads.filter((l) => !l.archived)
      : exportConfig.scope === "selected"
      ? selectedLeads
      : filteredLeads;

  const sampleCsvTemplate =
    "full_name,phone_e164,county,sector,target_region,target_role,dpa_consent\n" +
    "Rose Wanjala Wafula,+254722104455,Bungoma,hospitality,gulf,Hotel Steward (Dubai),yes\n" +
    "Daniel Kiprotich Kosgei,+254713998821,Kericho,driver,uk,Delivery Van Driver,yes";

  return (
    <>
      {/* 1. Edit Brief Recruit Details */}
      <ModalShell
        open={activeModal === "edit"}
        onClose={onClose}
        size="lg"
        title={targetLead ? `Edit ${targetLead.name}` : "Edit Recruit"}
        subtitle={targetLead ? `${targetLead.id} · Status stays locked (Admin / system-managed)` : undefined}
        headerBadge={targetLead ? <LeadStatusChip status={targetLead.status} /> : undefined}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy || !targetLead}
              onClick={async () => {
                if (!targetLead) return;
                const parsed = editRecruitSchema.safeParse(editForm);
                if (!parsed.success) {
                  setEditErrors(toErrorMap(parsed.error));
                  return;
                }
                setBusy(true);
                try {
                  const updated = await recruiterService.updateRecruit(targetLead.id, {
                    name: editForm.name,
                    phone: editForm.phone,
                    email: editForm.email,
                    county: editForm.county,
                    town: editForm.town,
                    sector: editForm.sector,
                    targetRegion: editForm.targetRegion,
                    targetRole: editForm.targetRole,
                    contractInterest: editForm.contractInterest,
                    notes: editForm.notes,
                  });
                  onLeadUpdated(updated);
                  onAuditChanged();
                  pushToast("success", "Recruit details saved", `${updated.name} (${updated.id}) updated.`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Save Changes
            </button>
          </>
        }
      >
        <div className="wm-card-muted p-2 px-3 rounded-3 mb-3 small text-secondary d-flex align-items-center gap-2">
          <i className="bi bi-lock-fill" />
          <span>Recruit status (<strong>{targetLead?.status}</strong>) cannot be edited directly here — it advances only via client signup or Admin verification.</span>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="wm-form-label" htmlFor="ed-name">Full Name</label>
            <input
              id="ed-name"
              type="text"
              className={`wm-input ${editErrors.name ? "is-invalid" : ""}`}
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
            />
            {editErrors.name && <div className="wm-form-error">{editErrors.name}</div>}
          </div>
          <div className="col-12 col-md-6">
            <PhoneInput
              id="ed-phone"
              label="Phone (+254)"
              required
              value={editForm.phone}
              onChange={(val) => setEditForm((p) => ({ ...p, phone: val }))}
              error={editErrors.phone}
            />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-county">County</label>
            <select
              id="ed-county"
              className="wm-select"
              value={editForm.county}
              onChange={(e) => setEditForm((p) => ({ ...p, county: e.target.value }))}
            >
              {KENYA_COUNTIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-town">Town / Ward</label>
            <input
              id="ed-town"
              type="text"
              className="wm-input"
              value={editForm.town}
              onChange={(e) => setEditForm((p) => ({ ...p, town: e.target.value }))}
            />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-email">Email</label>
            <input
              id="ed-email"
              type="email"
              className={`wm-input ${editErrors.email ? "is-invalid" : ""}`}
              value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
            />
            {editErrors.email && <div className="wm-form-error">{editErrors.email}</div>}
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-sector">Sector Interest</label>
            <select
              id="ed-sector"
              className="wm-select"
              value={editForm.sector}
              onChange={(e) => setEditForm((p) => ({ ...p, sector: e.target.value as Sector }))}
            >
              {SECTOR_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-region">Target Region</label>
            <select
              id="ed-region"
              className="wm-select"
              value={editForm.targetRegion}
              onChange={(e) => setEditForm((p) => ({ ...p, targetRegion: e.target.value as Region }))}
            >
              {REGION_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label" htmlFor="ed-contract">Contract Interest</label>
            <select
              id="ed-contract"
              className="wm-select"
              value={editForm.contractInterest}
              onChange={(e) => setEditForm((p) => ({ ...p, contractInterest: e.target.value }))}
            >
              {CONTRACT_INTEREST_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="col-12">
            <label className="wm-form-label" htmlFor="ed-role">Target Role</label>
            <input
              id="ed-role"
              type="text"
              className={`wm-input ${editErrors.targetRole ? "is-invalid" : ""}`}
              value={editForm.targetRole}
              onChange={(e) => setEditForm((p) => ({ ...p, targetRole: e.target.value }))}
            />
            {editErrors.targetRole && <div className="wm-form-error">{editErrors.targetRole}</div>}
          </div>
          <div className="col-12">
            <label className="wm-form-label" htmlFor="ed-notes">Field Notes</label>
            <textarea
              id="ed-notes"
              rows={2}
              className="wm-textarea"
              value={editForm.notes}
              onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
        </div>
      </ModalShell>

      {/* 2. Refer to Signup / Resend Invite Modal */}
      <ModalShell
        open={activeModal === "invite"}
        onClose={onClose}
        size="lg"
        title={targetLead ? `Refer ${targetLead.name} to Signup` : "Refer to Signup"}
        subtitle="Share a tracked signup link stamped with your WM-REF code and their WM-LEAD ID."
        headerBadge={<SimulatedBadge label="SMS / WhatsApp · SIM" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(inviteMessage).catch(() => {});
                pushToast("success", "Invite message copied", `Ready to paste for ${inviteFirst}.`);
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Message
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy || !targetLead}
              onClick={async () => {
                if (!targetLead) return;
                setBusy(true);
                try {
                  const res = await recruiterService.resendInviteSimulated(
                    targetLead.id,
                    inviteChannel,
                    inviteMessage
                  );
                  onLeadUpdated(res.lead);
                  onAuditChanged();
                  pushToast(
                    "info",
                    `SIMULATED invite queued (${res.ref})`,
                    `${inviteChannel.toUpperCase()} invite logged for ${targetLead.name}.`
                  );
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              <i className="bi bi-send" />
              Send Invite (SIMULATED)
            </button>
          </>
        }
      >
        <div className="row g-3 align-items-start">
          <div className="col-12 col-md-7 d-flex flex-column gap-3">
            <div className="d-flex gap-2 flex-wrap justify-content-between">
              <div className="btn-group btn-group-sm" role="group" aria-label="Delivery channel">
                {(["whatsapp", "sms", "both"] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`btn ${inviteChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                    onClick={() => setInviteChannel(ch)}
                  >
                    {ch === "whatsapp" ? "WhatsApp" : ch === "sms" ? "SMS" : "Both"}
                  </button>
                ))}
              </div>
              <div className="btn-group btn-group-sm" role="group" aria-label="Language">
                <button
                  type="button"
                  className={`btn ${inviteLang === "sw" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setInviteLang("sw")}
                >
                  Kiswahili
                </button>
                <button
                  type="button"
                  className={`btn ${inviteLang === "en" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setInviteLang("en")}
                >
                  English
                </button>
              </div>
            </div>

            <div className="wm-card-muted p-3 rounded-3 small" style={{ lineHeight: 1.65 }}>
              {inviteMessage}
            </div>

            {targetLead && (
              <div className="small text-secondary">
                Recipient: <strong>{targetLead.name}</strong> ({maskPhone(targetLead.phone)}) · Last invite:{" "}
                <span className="wm-tabular">{fmtDate(targetLead.inviteSentAt ?? targetLead.recruitedAt, true)}</span>
              </div>
            )}
          </div>
          <div className="col-12 col-md-5">
            <InviteQrBox
              referralCode={referralCode}
              leadId={targetLead?.id}
              leadName={targetLead?.name}
            />
          </div>
        </div>
      </ModalShell>

      {/* 3. Follow-up Nudge Confirm Modal */}
      <ConfirmDialog
        open={activeModal === "followup"}
        onClose={onClose}
        title={targetLead ? `Follow up ${targetLead.name}` : "Follow up Recruit"}
        description="Log a simulated outreach message or call note. No live SMS/WhatsApp is dispatched in Phase 1."
        confirmLabel="Queue Follow-up (SIM)"
        confirmTone="success"
        requireReason
        busy={busy}
        reasonLabel="Message / follow-up note (logged to Audit & Comms)"
        reasonPlaceholder="e.g. Reminded her to upload National ID & confirm passport expiry…"
        onConfirm={async (reason) => {
          if (!targetLead) return;
          setBusy(true);
          try {
            const res = await recruiterService.sendLeadMessageSimulated(
              targetLead.id,
              fuChannel,
              reason,
              reason
            );
            onLeadUpdated(res.lead);
            onAuditChanged();
            pushToast(
              "info",
              fuChannel === "call" ? "Call follow-up logged" : `SIMULATED ${fuChannel.toUpperCase()} queued`,
              `${targetLead.name} · ref ${res.ref}`
            );
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="mb-3">
          <label className="wm-form-label">Channel</label>
          <div className="btn-group btn-group-sm w-100" role="group">
            {(["whatsapp", "sms", "call"] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                className={`btn ${fuChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => setFuChannel(ch)}
              >
                {ch === "whatsapp" ? "WhatsApp" : ch === "sms" ? "SMS" : "Phone Call"}
              </button>
            ))}
          </div>
        </div>
        {targetLead && (
          <div className="wm-card-muted p-2 px-3 rounded-3 small d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span><strong>{targetLead.id}</strong> · {maskPhone(targetLead.phone)}</span>
            <LeadStatusChip status={targetLead.status} />
          </div>
        )}
      </ConfirmDialog>

      {/* 4. Schedule Follow-up Modal */}
      <ModalShell
        open={activeModal === "schedule-fu"}
        onClose={onClose}
        size="md"
        title="Schedule Follow-up Reminder"
        subtitle="Prioritise inactive, new, and pending recruits before they drop off (EAT)."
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
                const parsed = scheduleFollowUpSchema.safeParse({
                  leadId: schedLeadId,
                  channel: schedChannel,
                  dueAt: schedDue,
                  note: schedNote,
                });
                if (!parsed.success) {
                  setSchedErrors(toErrorMap(parsed.error));
                  return;
                }
                const lead = allLeads.find((l) => l.id === schedLeadId);
                if (!lead) return;
                setBusy(true);
                try {
                  const task = await recruiterService.scheduleFollowUp({
                    lead,
                    channel: schedChannel,
                    dueAt: schedDue,
                    note: schedNote,
                  });
                  onFollowUpsChanged();
                  onAuditChanged();
                  pushToast("success", `Reminder ${task.id} scheduled`, `${lead.name} · ${fmtDate(task.dueAt, true)}`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Save Reminder
            </button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <label className="wm-form-label" htmlFor="sf-lead">Recruit</label>
            <select
              id="sf-lead"
              className={`wm-select ${schedErrors.leadId ? "is-invalid" : ""}`}
              value={schedLeadId}
              onChange={(e) => setSchedLeadId(e.target.value)}
            >
              {allLeads
                .filter((l) => !l.archived)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.id}) — {l.status.toUpperCase()} · {l.county}
                  </option>
                ))}
            </select>
            {schedErrors.leadId && <div className="wm-form-error">{schedErrors.leadId}</div>}
          </div>
          <div className="col-12 col-sm-6">
            <label className="wm-form-label" htmlFor="sf-due">Date &amp; Time (EAT)</label>
            <input
              id="sf-due"
              type="datetime-local"
              className={`wm-input ${schedErrors.dueAt ? "is-invalid" : ""}`}
              value={schedDue}
              onChange={(e) => setSchedDue(e.target.value)}
            />
            {schedErrors.dueAt && <div className="wm-form-error">{schedErrors.dueAt}</div>}
          </div>
          <div className="col-12 col-sm-6">
            <label className="wm-form-label" htmlFor="sf-ch">Channel</label>
            <select
              id="sf-ch"
              className="wm-select"
              value={schedChannel}
              onChange={(e) => setSchedChannel(e.target.value as typeof schedChannel)}
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
              <option value="call">Phone Call</option>
            </select>
          </div>
          <div className="col-12">
            <label className="wm-form-label" htmlFor="sf-note">Reminder Note</label>
            <textarea
              id="sf-note"
              rows={3}
              className={`wm-textarea ${schedErrors.note ? "is-invalid" : ""}`}
              placeholder="e.g. Call to confirm whether she uploaded her passport & explained Total Cover to family…"
              value={schedNote}
              onChange={(e) => setSchedNote(e.target.value)}
            />
            {schedErrors.note && <div className="wm-form-error">{schedErrors.note}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 5. Reschedule Follow-up Modal */}
      <ModalShell
        open={activeModal === "reschedule"}
        onClose={onClose}
        size="sm"
        title="Reschedule Follow-up"
        subtitle={targetFollowUp ? `${targetFollowUp.leadName} · ${targetFollowUp.id}` : undefined}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy || !targetFollowUp}
              onClick={async () => {
                if (!targetFollowUp) return;
                const parsed = rescheduleFollowUpSchema.safeParse({
                  dueAt: reschedDue,
                  reason: reschedReason,
                });
                if (!parsed.success) {
                  setReschedErrors(toErrorMap(parsed.error));
                  return;
                }
                setBusy(true);
                try {
                  const updated = await recruiterService.rescheduleFollowUp(
                    targetFollowUp.id,
                    reschedDue,
                    reschedReason
                  );
                  onFollowUpsChanged();
                  onAuditChanged();
                  pushToast("success", "Follow-up rescheduled", `Moved to ${fmtDate(updated.dueAt, true)}`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Update Time
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-form-label" htmlFor="rs-due">New Date &amp; Time (EAT)</label>
            <input
              id="rs-due"
              type="datetime-local"
              className={`wm-input ${reschedErrors.dueAt ? "is-invalid" : ""}`}
              value={reschedDue}
              onChange={(e) => setReschedDue(e.target.value)}
            />
            {reschedErrors.dueAt && <div className="wm-form-error">{reschedErrors.dueAt}</div>}
          </div>
          <div>
            <label className="wm-form-label" htmlFor="rs-reason">Reason</label>
            <textarea
              id="rs-reason"
              rows={2}
              className={`wm-textarea ${reschedErrors.reason ? "is-invalid" : ""}`}
              placeholder="e.g. Candidate asked to call after 5 PM shift…"
              value={reschedReason}
              onChange={(e) => setReschedReason(e.target.value)}
            />
            {reschedErrors.reason && <div className="wm-form-error">{reschedErrors.reason}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 6. Simulate Status Advance (Admin / System Event Demo) */}
      <ConfirmDialog
        open={activeModal === "advance"}
        onClose={onClose}
        title="Simulate System Status Advance"
        description="In production, recruiters cannot edit status directly. This demo trigger simulates the next Admin/Employer Feed event so you can test the lifecycle and row flash."
        confirmLabel={advancePreview?.next === "solid" ? "Simulate SOLID (+KES 500)" : "Simulate Advance"}
        confirmTone={advancePreview?.next === "solid" ? "accent" : "primary"}
        busy={busy}
        onConfirm={async () => {
          if (!targetLead || !advancePreview) {
            onClose();
            return;
          }
          setBusy(true);
          try {
            const res = await recruiterService.simulateStatusAdvance(targetLead.id);
            onStatusAdvanced(res.lead, res.nextStatus);
            onAuditChanged();
            pushToast(
              res.nextStatus === "solid" ? "success" : "info",
              res.nextStatus === "solid"
                ? `${res.lead.name} turned SOLID (+${kes(500)})`
                : `SIMULATED advance: ${res.previous} → ${res.nextStatus}`,
              `${res.lead.id} updated by system event simulator.`
            );
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        {targetLead && advancePreview ? (
          <div className="wm-card-muted p-3 rounded-3 small">
            <div className="mb-2"><SimulatedBadge label={advancePreview.actor} /></div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <LeadStatusChip status={targetLead.status} />
              <i className="bi bi-arrow-right text-secondary" />
              <LeadStatusChip status={advancePreview.next} />
            </div>
            {advancePreview.next === "solid" && (
              <div className="mt-2 fw-semibold text-success">
                Triggers {kes(500)} commission credit &amp; gold flash!
              </div>
            )}
          </div>
        ) : (
          <div className="wm-card-muted p-3 rounded-3 small text-secondary">
            This recruit has already reached <strong>solid</strong>.
          </div>
        )}
      </ConfirmDialog>

      {/* 7. Archive Lead Confirm (Reason Required) */}
      <ConfirmDialog
        open={activeModal === "archive"}
        onClose={onClose}
        title={targetLead ? `Archive ${targetLead.name}?` : "Archive Lead"}
        description="Archived leads are hidden from the default table to keep your workspace clean, and remain fully recoverable via the 'Show archived' toggle."
        confirmLabel="Archive Lead"
        confirmTone="danger"
        requireReason
        busy={busy}
        reasonLabel="Audit reason for archiving"
        reasonPlaceholder="e.g. Candidate withdrew application after accepting a local contract elsewhere…"
        onConfirm={async (reason) => {
          if (!targetLead) return;
          setBusy(true);
          try {
            const updated = await recruiterService.archiveRecruit(targetLead.id, reason);
            onLeadUpdated(updated);
            onAuditChanged();
            pushToast("warning", `${updated.name} archived`, "Reason recorded in the R-3 audit trail.");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 8. Bulk Follow-up Nudge Modal */}
      <ModalShell
        open={activeModal === "bulk-nudge"}
        onClose={onClose}
        size="lg"
        title={`Bulk Follow-up Nudge (${selectedLeads.length} recruits)`}
        subtitle="Use {{NAME}} to personalise each message. Dispatches to the SIMULATED queue."
        headerBadge={<SimulatedBadge label="Batch · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy || selectedLeads.length === 0}
              onClick={async () => {
                const parsed = bulkNudgeSchema.safeParse({
                  channel: bulkChannel,
                  message: bulkMsg,
                  reason: bulkReason,
                });
                if (!parsed.success) {
                  setBulkErrors(toErrorMap(parsed.error));
                  return;
                }
                setBusy(true);
                try {
                  const res = await recruiterService.bulkNudgeSimulated(
                    selectedLeads,
                    bulkChannel,
                    bulkMsg,
                    bulkReason
                  );
                  onAuditChanged();
                  onClearSelection();
                  pushToast("info", `SIMULATED batch ${res.ref} queued`, `${res.count} recruits via ${bulkChannel.toUpperCase()}.`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Queue {selectedLeads.length} Messages (SIM)
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap gap-1">
            {selectedLeads.map((l) => (
              <span key={l.id} className="wm-chip" style={{ background: "var(--surface-2)", color: "var(--text-primary)" }}>
                {l.name}
              </span>
            ))}
          </div>
          <div>
            <label className="wm-form-label">Channel</label>
            <div className="btn-group btn-group-sm" role="group">
              {(["whatsapp", "sms", "call"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className={`btn ${bulkChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setBulkChannel(ch)}
                >
                  {ch === "whatsapp" ? "WhatsApp" : ch === "sms" ? "SMS" : "Log Calls"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="wm-form-label" htmlFor="bn-msg">Message Template</label>
            <textarea
              id="bn-msg"
              rows={3}
              className={`wm-textarea ${bulkErrors.message ? "is-invalid" : ""}`}
              value={bulkMsg}
              onChange={(e) => setBulkMsg(e.target.value)}
            />
            {bulkErrors.message && <div className="wm-form-error">{bulkErrors.message}</div>}
          </div>
          <div>
            <label className="wm-form-label" htmlFor="bn-reason">Audit Reason</label>
            <input
              id="bn-reason"
              type="text"
              className={`wm-input ${bulkErrors.reason ? "is-invalid" : ""}`}
              placeholder="e.g. End-of-month nudge for pending verification documents"
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
            />
            {bulkErrors.reason && <div className="wm-form-error">{bulkErrors.reason}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 9. Bulk Resend Invite Confirm */}
      <ConfirmDialog
        open={activeModal === "bulk-invite"}
        onClose={onClose}
        title={`Re-send Invite to ${selectedLeads.length} Recruits?`}
        description="Queues a SIMULATED signup link carrying your WM-REF code and each recruit's WM-LEAD ID."
        confirmLabel="Queue Invites (SIM)"
        confirmTone="accent"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            const res = await recruiterService.bulkNudgeSimulated(
              selectedLeads,
              "whatsapp",
              `Habari {{NAME}}! Re-sending your free WORKMO signup link: ${buildInviteUrl(referralCode)} (Code: ${referralCode}).`,
              "Bulk invite resend"
            );
            onAuditChanged();
            onClearSelection();
            pushToast("info", `SIMULATED bulk invite ${res.ref}`, `${res.count} signup links queued.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="d-flex flex-wrap gap-1">
          {selectedLeads.map((l) => (
            <span key={l.id} className="wm-chip" style={{ background: "var(--surface-2)", color: "var(--text-primary)" }}>
              {l.name}
            </span>
          ))}
        </div>
      </ConfirmDialog>

      {/* 10. Export Recruits Confirm + CSV Preview */}
      <ModalShell
        open={activeModal === "export"}
        onClose={onClose}
        size="lg"
        title={exportReceipt ? `Export Ready (${exportReceipt.ref})` : "Confirm Recruits Export"}
        subtitle="All exports are logged to the R-3 audit trail under Kenya DPA 2019."
        headerBadge={<SimulatedBadge label={`${exportConfig.format} · SIMULATED`} />}
        footer={
          exportReceipt ? (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(exportReceipt.csvPreview).catch(() => {});
                  pushToast("success", "CSV copied to clipboard", `${exportReceipt.rowCount} rows copied.`);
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
                disabled={busy || exportRows.length === 0}
                onClick={async () => {
                  if (exportReason.trim().length < 6) {
                    setExportError("Provide a short audit reason (at least 6 characters).");
                    return;
                  }
                  setExportError("");
                  setBusy(true);
                  try {
                    const res = await recruiterService.exportRecruitsSimulated(exportRows, {
                      format: exportConfig.format,
                      maskPhones: exportConfig.maskPhones,
                      includeAudit: exportConfig.includeAudit,
                      reason: exportReason,
                    });
                    setExportReceipt(res);
                    onAuditChanged();
                    pushToast("success", `SIMULATED export ${res.ref} logged`, `${res.rowCount} rows prepared.`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Generate {exportConfig.format} (SIM)
              </button>
            </>
          )
        }
      >
        {exportReceipt ? (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card-muted p-3 rounded-3 small d-flex justify-content-between flex-wrap gap-2">
              <span><strong>Reference:</strong> <code>{exportReceipt.ref}</code></span>
              <span><strong>Rows:</strong> <span className="wm-tabular">{exportReceipt.rowCount}</span></span>
              <span><strong>Phones:</strong> {exportConfig.maskPhones ? "Masked (DPA 2019)" : "Unmasked"}</span>
            </div>
            <div className="wm-csv-preview">{exportReceipt.csvPreview}</div>
            <div className="small text-secondary">
              In Phase 2, signed downloads include an HMAC checksum sidecar. Here you can inspect and copy the generated CSV preview directly.
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card-muted p-3 rounded-3 small d-flex flex-column gap-1">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Format</span>
                <span className="fw-semibold">{exportConfig.format}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Rows included ({exportConfig.scope})</span>
                <span className="fw-semibold wm-tabular">{exportRows.length}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Phone masking</span>
                <span className={`fw-semibold ${exportConfig.maskPhones ? "text-success" : "text-warning"}`}>
                  {exportConfig.maskPhones ? "Masked (+254712•••601)" : "Unmasked — extra care required"}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Include status trail &amp; audit</span>
                <span className="fw-semibold">{exportConfig.includeAudit ? "Yes" : "No"}</span>
              </div>
            </div>

            <div>
              <label className="wm-form-label" htmlFor="ex-reason">
                Audit Reason (required)
              </label>
              <textarea
                id="ex-reason"
                rows={2}
                className={`wm-textarea ${exportError ? "is-invalid" : ""}`}
                placeholder="e.g. Weekly Bungoma & Kakamega team follow-up call sheet…"
                value={exportReason}
                onChange={(e) => {
                  setExportReason(e.target.value);
                  if (exportError) setExportError("");
                }}
              />
              {exportError && <div className="wm-form-error">{exportError}</div>}
            </div>
          </div>
        )}
      </ModalShell>

      {/* 11. Batch Intake / CSV Guide Modal */}
      <ModalShell
        open={activeModal === "import-guide"}
        onClose={onClose}
        size="md"
        title="Batch Intake & CSV Rules"
        subtitle="For county briefings and polytechnic drives with 10+ leads."
        headerBadge={<SimulatedBadge label="Phase 2 Ingest" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(sampleCsvTemplate).catch(() => {});
                pushToast("success", "CSV header template copied", "2 sample Kenyan rows included.");
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Template
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              onClick={() => {
                setImportSampleValidated(true);
                pushToast("info", "SIMULATED validation passed", "2 of 2 sample rows passed E.164 & DPA checks.");
              }}
            >
              Test Sample Check (SIM)
            </button>
          </>
        }
      >
        <p className="small text-secondary mb-2">
          Every uploaded row must include a valid <code>+254</code> number, real Kenyan county, and a recorded <strong>DPA 2019</strong> consent flag (<code>yes</code>). Do not include ID scans or passport numbers in spreadsheets.
        </p>
        <div className="wm-csv-preview mb-3">{sampleCsvTemplate}</div>
        {importSampleValidated && (
          <div className="wm-card-muted p-2 px-3 rounded-3 small text-success fw-semibold">
            <i className="bi bi-patch-check-fill me-1" />
            2/2 sample rows valid · Zero duplicates · Ready for Phase 2 CSV worker queue.
          </div>
        )}
      </ModalShell>
    </>
  );
}
