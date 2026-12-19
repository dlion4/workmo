// src/pages/recruiter/recruits/RecruitDetailDrawer.tsx — S5: 5-Tab Recruit Detail Drawer (?lead=WM-LEAD-0007)
import { useEffect, useState } from "react";
import {
  CONTRACT_INTEREST_OPTIONS,
  STATUS_LEGEND_META,
} from "../../../data/mockRecruiter";
import {
  buildInviteUrl,
  fmtDate,
  kes,
  leadStateColorVar,
  maskPhone,
  relativeTime,
} from "../../../data/format";
import { commMessageSchema } from "../../../schemas/recruitsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  CommissionEntry,
  CommissionModel,
  LeadStatus,
  RecruitAuditEntry,
  RecruitCommMessage,
  RecruitLead,
  RecruiterRoute,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { ActionsMenu } from "../../../components/shared/DataTable";
import {
  LeadStatusChip,
  MoneyBadge,
  ProgressRing,
  RegionBadge,
  SectorBadge,
  SimulatedBadge,
} from "../../../components/shared/ChipsAndBadges";

const DRAWER_TABS = [
  { id: "profile", label: "Profile", icon: "bi-person" },
  { id: "trail", label: "Status Trail", icon: "bi-diagram-3" },
  { id: "commission", label: "Commission", icon: "bi-cash-coin" },
  { id: "comms", label: "Comms", icon: "bi-chat-dots" },
  { id: "audit", label: "Audit", icon: "bi-journal-check" },
] as const;

const MAIN_FLOW: LeadStatus[] = ["new", "pending", "active", "onboarded", "solid"];

const QUICK_TEMPLATES = [
  {
    id: "nudge-signup",
    label: "Finish signup",
    text: (name: string, role: string, url: string) =>
      `Habari ${name}! Quick reminder to finish your free WORKMO signup for ${role} using your invite link: ${url}. Reply here if you need help.`,
  },
  {
    id: "docs-check",
    label: "Missing docs",
    text: (name: string, role: string) =>
      `Hi ${name}, our verification team is waiting on your remaining documents for ${role}. Upload directly inside your WORKMO app (never send cash fees).`,
  },
  {
    id: "reengage",
    label: "Re-engage",
    text: (name: string, role: string) =>
      `Habari ${name}, checking in! Are you still interested in ${role}? WORKMO covers upfront visa & travel via Total Cover, and you have 24/7 SOS protection abroad.`,
  },
  {
    id: "solid-thanks",
    label: "Congratulate solid",
    text: (name: string, role: string) =>
      `Congratulations ${name} on securing ${role}! Wishing you a safe, successful journey. If you know a trusted friend looking for work, share my WORKMO code.`,
  },
];

export function RecruitDetailDrawer({
  open,
  lead,
  activeTab,
  onTabChange,
  onClose,
  commissions,
  auditEntries,
  commissionModel,
  referralCode,
  onOpenModal,
  onLeadUpdated,
  onAuditChanged,
  onNavigate,
}: {
  open: boolean;
  lead: RecruitLead | null;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onClose: () => void;
  commissions: CommissionEntry[];
  auditEntries: RecruitAuditEntry[];
  commissionModel: CommissionModel;
  referralCode: string;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onLeadUpdated: (lead: RecruitLead) => void;
  onAuditChanged: () => void;
  onNavigate: (route: RecruiterRoute) => void;
}) {
  const { pushToast } = useToast();
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [commChannel, setCommChannel] = useState<RecruitCommMessage["channel"]>("whatsapp");
  const [commBody, setCommBody] = useState("");
  const [commError, setCommError] = useState("");
  const [sendingComm, setSendingComm] = useState(false);

  const tab = DRAWER_TABS.some((t) => t.id === activeTab) ? activeTab : "profile";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    setPhoneRevealed(false);
    setNotesDraft(lead?.notes ?? "");
    setCommBody("");
    setCommError("");
  }, [lead?.id, lead?.notes]);

  const handleToggleReveal = () => {
    if (!lead) return;
    if (!phoneRevealed) {
      recruiterService.logPhoneReveal(lead);
      onAuditChanged();
      pushToast("info", "Phone revealed (audited)", `DPA 2019 view event logged for ${lead.id}.`);
    }
    setPhoneRevealed((v) => !v);
  };

  const handleSaveNotes = async () => {
    if (!lead || notesDraft.trim() === lead.notes.trim()) return;
    setSavingNotes(true);
    try {
      const updated = await recruiterService.updateRecruit(lead.id, { notes: notesDraft.trim() });
      onLeadUpdated(updated);
      onAuditChanged();
      pushToast("success", "Recruiter notes saved", `${lead.id} updated.`);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendComm = async () => {
    if (!lead) return;
    const parsed = commMessageSchema.safeParse({ channel: commChannel, body: commBody });
    if (!parsed.success) {
      setCommError(parsed.error.issues[0]?.message ?? "Check message");
      return;
    }
    setCommError("");
    setSendingComm(true);
    try {
      const res = await recruiterService.sendLeadMessageSimulated(lead.id, commChannel, commBody);
      onLeadUpdated(res.lead);
      onAuditChanged();
      setCommBody("");
      pushToast(
        "info",
        commChannel === "call" ? "Call note logged" : `SIMULATED ${commChannel.toUpperCase()} queued`,
        `Ref ${res.ref} · ${lead.name}`
      );
    } finally {
      setSendingComm(false);
    }
  };

  const leadComms = lead?.comms ?? [];
  const leadCommissions = lead ? commissions.filter((c) => c.recruitId === lead.id) : [];
  const leadAudit = lead ? auditEntries.filter((a) => a.leadId === lead.id) : [];
  const stageMeta = lead ? STATUS_LEGEND_META.find((m) => m.status === lead.status) : null;
  const currentFlowIdx = lead ? MAIN_FLOW.indexOf(lead.status) : -1;
  const docsPct = lead && lead.docsTotal ? Math.round(((lead.docsReady ?? 0) / lead.docsTotal) * 100) : 0;
  const firstName = lead?.name.split(/\s+/)[0] ?? "";
  const inviteUrl = buildInviteUrl(referralCode, lead?.id);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide
      title={lead ? lead.name : "Recruit not found"}
      subtitle={
        lead
          ? `${lead.id} · ${lead.county}${lead.town ? `, ${lead.town}` : ""} · ${lead.targetRole}`
          : "The requested WM-LEAD ID is not in your current list."
      }
      headerBadge={
        lead ? (
          <div className="d-flex align-items-center gap-1 flex-wrap">
            <LeadStatusChip status={lead.status} />
            {lead.archived && (
              <span className="wm-chip" style={{ background: "var(--surface-2)", color: "var(--text-tertiary)" }}>
                Archived
              </span>
            )}
          </div>
        ) : undefined
      }
      footer={
        lead && (
          <div className="d-flex align-items-center justify-content-between w-100 flex-wrap gap-2">
            <ActionsMenu
              ariaLabel={`More actions for ${lead.name}`}
              items={[
                {
                  label: "Edit brief details",
                  icon: "bi-pencil-square",
                  onClick: () => onOpenModal("edit", { lead: lead.id }),
                },
                {
                  label: "Schedule follow-up",
                  icon: "bi-calendar-plus",
                  onClick: () => onOpenModal("schedule-fu", { lead: lead.id }),
                },
                ...(lead.status !== "solid"
                  ? [
                      {
                        label: "Simulate status advance",
                        icon: "bi-fast-forward-circle",
                        tone: "primary" as const,
                        note: "SIMULATED · Admin/system event",
                        onClick: () => onOpenModal("advance", { lead: lead.id }),
                      },
                    ]
                  : []),
                ...(lead.archived
                  ? [
                      {
                        label: "Restore from archive",
                        icon: "bi-arrow-counterclockwise",
                        onClick: async () => {
                          const restored = await recruiterService.restoreRecruit(lead.id);
                          onLeadUpdated(restored);
                          onAuditChanged();
                          pushToast("success", "Lead restored", `${lead.name} is back in the active table.`);
                        },
                      },
                    ]
                  : [
                      {
                        label: "Archive lead",
                        icon: "bi-archive",
                        tone: "danger" as const,
                        note: "Requires audit reason",
                        onClick: () => onOpenModal("archive", { lead: lead.id }),
                      },
                    ]),
              ]}
            />
            <div className="d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={() => onOpenModal("invite", { lead: lead.id })}
              >
                <i className="bi bi-qr-code" />
                Refer to Signup
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-primary wm-btn-sm"
                onClick={() => onOpenModal("followup", { lead: lead.id })}
              >
                <i className="bi bi-send" />
                Follow Up (SIM)
              </button>
            </div>
          </div>
        )
      }
    >
      {!lead ? (
        <div className="wm-card-muted p-4 text-center">
          <i className="bi bi-person-x fs-2 text-secondary d-block mb-2" />
          <div className="fw-semibold small mb-1">Lead record unavailable</div>
          <p className="text-secondary small mb-3">
            Select any recruit row from the table to open their profile, status trail, commission, comms, and audit log.
          </p>
          <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={onClose}>
            Back to Recruits
          </button>
        </div>
      ) : (
        <div className="page-recr-recruits">
          {/* 5 Tabs */}
          <div className="wm-tabs mb-3" role="tablist" aria-label="Recruit detail sections">
            {DRAWER_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`wm-tab-btn ${tab === t.id ? "is-active" : ""}`}
                onClick={() => onTabChange(t.id)}
              >
                <i className={`bi ${t.icon} me-1`} />
                {t.label}
                {t.id === "comms" && leadComms.length > 0 && (
                  <span className="ms-1 text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                    ({leadComms.length})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* ── Tab 1: Profile ── */}
          {tab === "profile" && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div className="d-flex flex-wrap gap-2">
                <RegionBadge region={lead.targetRegion} />
                <SectorBadge sector={lead.sector} />
                <span className="wm-chip" style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
                  <i className="bi bi-file-earmark-text" />
                  {CONTRACT_INTEREST_OPTIONS.find((c) => c.id === lead.contractInterest)?.label ?? "Undecided"}
                </span>
              </div>

              {/* Domain Spine Lock Notice */}
              <div className="wm-card-muted p-3 rounded-3 d-flex align-items-start gap-2 small">
                <i className="bi bi-lock-fill text-secondary mt-1" />
                <div className="flex-grow-1">
                  <strong>Status is system-managed:</strong> You see progress and follow up — never edit status directly. Advances are posted by Verification, Jobs Engine, E-Sign, or the Employer Feed.
                </div>
                {lead.status !== "solid" && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm flex-shrink-0"
                    onClick={() => onOpenModal("advance", { lead: lead.id })}
                  >
                    Demo advance →
                  </button>
                )}
              </div>

              <div className="row g-2 small">
                <div className="col-12 col-sm-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Phone (+254)</div>
                    <div className="d-flex align-items-center justify-content-between gap-2 mt-1">
                      <span className="fw-semibold wm-tabular">
                        {phoneRevealed ? lead.phone : maskPhone(lead.phone)}
                      </span>
                      <button type="button" className="wm-phone-btn" onClick={handleToggleReveal}>
                        <i className={`bi ${phoneRevealed ? "bi-eye-slash" : "bi-eye"}`} />
                        {phoneRevealed ? "Mask" : "Reveal"}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Email</div>
                    <div className="fw-semibold mt-1 text-truncate">{lead.email ?? "Not captured (optional)"}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>County / Town</div>
                    <div className="fw-semibold mt-1">
                      {lead.county}{lead.town ? ` · ${lead.town}` : ""}
                    </div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Member ID</div>
                    <div className="fw-semibold wm-tabular mt-1">{lead.memberId ?? "Awaiting signup"}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Recruited At (EAT)</div>
                    <div className="fw-semibold wm-tabular mt-1">{fmtDate(lead.recruitedAt, true)}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-card-muted p-2 px-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Source</div>
                    <div className="fw-semibold mt-1">{lead.source ?? "Recruiter Portal"}</div>
                  </div>
                </div>
              </div>

              {/* Document readiness indicator */}
              <div className="wm-card p-3 d-flex align-items-center gap-3">
                <ProgressRing
                  value={docsPct}
                  size={54}
                  stroke={5}
                  color={docsPct === 100 ? "var(--brand-secondary)" : "var(--brand-primary)"}
                  trackColor="var(--surface-3)"
                />
                <div className="min-w-0">
                  <div className="fw-bold small">
                    Documents Ready: {lead.docsReady ?? 0} of {lead.docsTotal ?? 5}
                  </div>
                  <div className="text-secondary" style={{ fontSize: "0.74rem" }}>
                    Target: {lead.targetRole}. Read-only count synced from worker&apos;s onboarding vault.
                  </div>
                </div>
              </div>

              {/* Inline notes editor */}
              <div className="wm-card p-3">
                <label className="wm-form-label" htmlFor="drawer-notes">
                  Field Notes
                </label>
                <textarea
                  id="drawer-notes"
                  rows={3}
                  className="wm-textarea"
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Record call outcomes, document gaps, or preferred contact hours…"
                />
                <div className="d-flex justify-content-between align-items-center mt-2">
                  <span className="text-secondary" style={{ fontSize: "0.72rem" }}>
                    Last follow-up: {fmtDate(lead.lastFollowUpAt, true)}
                  </span>
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    disabled={savingNotes || notesDraft.trim() === lead.notes.trim()}
                    onClick={handleSaveNotes}
                  >
                    {savingNotes && <span className="spinner-border spinner-border-sm" />}
                    Save Notes
                  </button>
                </div>
              </div>

              {lead.archived && lead.archiveReason && (
                <div className="p-3 rounded-3 border border-danger small">
                  <strong>Archive reason:</strong> {lead.archiveReason}
                </div>
              )}
            </div>
          )}

          {/* ── Tab 2: Status Trail ── */}
          {tab === "trail" && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div>
                <div className="small fw-bold text-uppercase text-secondary mb-2">Lifecycle Progress</div>
                <div className="wm-stage-rail">
                  {MAIN_FLOW.map((st, idx) => {
                    const isCurrent = lead.status === st;
                    const isDone = currentFlowIdx > idx;
                    return (
                      <div
                        key={st}
                        className={`wm-stage-node ${isCurrent ? "is-current" : isDone ? "is-done" : ""}`}
                      >
                        {isDone && <i className="bi bi-check-lg me-1" />}
                        {st.charAt(0).toUpperCase() + st.slice(1)}
                      </div>
                    );
                  })}
                </div>
                {lead.status === "inactive" && (
                  <div className="wm-card-muted p-2 px-3 rounded-3 mt-2 small text-secondary">
                    <i className="bi bi-pause-circle me-1" />
                    Currently on the <strong>inactive</strong> branch (no signup after 14d). One re-engagement nudge returns the client to <code>pending</code> once they open their link.
                  </div>
                )}
              </div>

              {stageMeta && (
                <div className="wm-card p-3 small">
                  <div className="fw-bold mb-1">Recommended Next Step ({stageMeta.title})</div>
                  <div className="text-secondary">{stageMeta.nextAction}</div>
                  <div className="text-secondary mt-1" style={{ fontSize: "0.74rem" }}>
                    <strong>Advanced by:</strong> {stageMeta.advancedBy}
                  </div>
                </div>
              )}

              <div>
                <div className="small fw-bold text-uppercase text-secondary mb-2">
                  Transition Timestamps (EAT)
                </div>
                <div className="wm-timeline">
                  {[...lead.statusTrail].reverse().map((ev, idx) => {
                    const color = leadStateColorVar(ev.status);
                    return (
                      <div key={`${ev.at}-${idx}`} className="wm-timeline-node">
                        <span className="wm-timeline-dot" style={{ background: color }}>
                          <i className="bi bi-check" />
                        </span>
                        <div className="wm-card-muted p-3 rounded-3">
                          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <LeadStatusChip status={ev.status} />
                            <span className="small wm-tabular text-secondary">
                              {fmtDate(ev.at, true)}
                            </span>
                          </div>
                          <div className="small fw-semibold mt-1">{ev.actor}</div>
                          {ev.note && <div className="text-secondary small mt-1">{ev.note}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Tab 3: Commission ── */}
          {tab === "commission" && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div className="row g-2">
                <div className="col-6">
                  <div className="wm-card-muted p-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Actual Vested</div>
                    <div className="fs-5 mt-1">
                      <MoneyBadge amount={lead.commissionKes} tone={lead.commissioned ? "positive" : "neutral"} />
                    </div>
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                      {lead.commissioned ? "Credited on solid" : "Not yet credited"}
                    </div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-card-muted p-3 rounded-3 h-100">
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Projected on Solid</div>
                    <div className="fs-5 mt-1">
                      <MoneyBadge amount={lead.projectedKes} tone="projected" />
                    </div>
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                      {lead.status === "inactive" ? "Paused while inactive" : "Per-head rate (500 KES)"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="wm-card p-3 small">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-bold">Your Elected Model</span>
                  <span className="wm-chip" style={{ background: "var(--brand-accent-soft)", color: "var(--text-on-accent)" }}>
                    {commissionModel === "per-head" ? "Per-Head · 500 KES" : "Recurring · 350 KES/mo"}
                  </span>
                </div>
                <p className="text-secondary mb-2">
                  {lead.targetRegion === "local"
                    ? `Because ${firstName} is applying for a Kenya local job, commission settles at a one-time ${kes(500)} once their placement turns solid.`
                    : `As an abroad placement (${lead.targetRegion.toUpperCase()}), ${firstName} earns ${kes(500)} on solid under Per-Head, or ${kes(350)}/month while actively working abroad under Recurring.`}
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onNavigate("/recruiter/wallet")}
                >
                  <i className="bi bi-wallet2" />
                  Open R-4 Payment Wallet →
                </button>
              </div>

              <div>
                <div className="small fw-bold text-uppercase text-secondary mb-2">Linked Commission Entries</div>
                {leadCommissions.length === 0 ? (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    No ledger entry posted yet. A credit entry appears automatically the moment the Employer Feed confirms <strong>solid</strong>.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {leadCommissions.map((c) => (
                      <div key={c.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div>
                          <div className="fw-semibold small">
                            {c.trigger.toUpperCase()} · <code className="small">{c.ref}</code>
                          </div>
                          <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                            {fmtDate(c.date, true)} · {c.status}
                          </div>
                        </div>
                        <MoneyBadge amount={c.amountKes} tone={c.status === "credited" ? "positive" : "projected"} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Tab 4: Comms ── */}
          {tab === "comms" && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div className="wm-card p-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                  <span className="fw-bold small">Quick Message / Log Call</span>
                  <SimulatedBadge label="SIMULATED · No Live Send" />
                </div>

                <div className="d-flex flex-wrap gap-1 mb-2">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm py-0 px-2"
                      style={{ fontSize: "0.7rem" }}
                      onClick={() => setCommBody(tpl.text(firstName, lead.targetRole, inviteUrl))}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  className={`wm-textarea ${commError ? "is-invalid" : ""}`}
                  placeholder={`Write a WhatsApp/SMS update or call note for ${firstName}…`}
                  value={commBody}
                  onChange={(e) => {
                    setCommBody(e.target.value);
                    if (commError) setCommError("");
                  }}
                />
                {commError && (
                  <div className="wm-form-error">
                    <i className="bi bi-exclamation-circle" />
                    {commError}
                  </div>
                )}

                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-2">
                  <div className="btn-group btn-group-sm" role="group" aria-label="Channel">
                    {([
                      { id: "whatsapp", label: "WhatsApp" },
                      { id: "sms", label: "SMS" },
                      { id: "call", label: "Call Log" },
                    ] as const).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`btn ${commChannel === c.id ? "btn-primary" : "btn-outline-secondary"}`}
                        onClick={() => setCommChannel(c.id)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="wm-btn wm-btn-primary wm-btn-sm"
                    disabled={sendingComm}
                    onClick={handleSendComm}
                  >
                    {sendingComm && <span className="spinner-border spinner-border-sm" />}
                    <i className="bi bi-send" />
                    {commChannel === "call" ? "Save Call Log" : "Queue (SIM)"}
                  </button>
                </div>
              </div>

              <div className="d-flex flex-column gap-2">
                {leadComms.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-3 small ${
                      m.direction === "inbound" ? "wm-card border-primary" : "wm-card-muted"
                    }`}
                  >
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                      <span className="fw-semibold">
                        <i
                          className={`bi ${
                            m.channel === "whatsapp"
                              ? "bi-whatsapp text-success"
                              : m.channel === "sms"
                              ? "bi-chat-dots text-primary"
                              : m.channel === "call"
                              ? "bi-telephone text-secondary"
                              : "bi-journal-text text-info"
                          } me-1`}
                        />
                        {m.direction === "inbound" ? lead.name : `You via ${m.channel.toUpperCase()}`}
                      </span>
                      <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {fmtDate(m.at, true)}
                      </span>
                    </div>
                    <div className="text-secondary" style={{ lineHeight: 1.55 }}>{m.body}</div>
                    {m.ref && (
                      <div className="mt-1 text-secondary" style={{ fontSize: "0.68rem" }}>
                        <code>{m.ref}</code> · {m.status === "simulated-queued" ? "SIMULATED queued" : m.status}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Tab 5: Audit ── */}
          {tab === "audit" && (
            <div className="d-flex flex-column gap-2 wm-reveal">
              <div className="d-flex align-items-center justify-content-between mb-1">
                <span className="small fw-bold text-uppercase text-secondary">
                  Immutable-Style Lead Audit ({leadAudit.length})
                </span>
                <SimulatedBadge label="HMAC Chain · SIM" />
              </div>
              {leadAudit.length === 0 ? (
                <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                  No additional audit rows logged for this lead yet.
                </div>
              ) : (
                leadAudit.map((entry) => (
                  <div key={entry.id} className="wm-card-muted p-3 rounded-3 small">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <span className="fw-semibold">{entry.action}</span>
                      <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {relativeTime(entry.at)}
                      </span>
                    </div>
                    <div className="text-secondary mt-1" style={{ fontSize: "0.74rem" }}>
                      Actor: <strong>{entry.actor}</strong>
                      {entry.before && entry.after ? ` · ${entry.before} → ${entry.after}` : ""}
                      {entry.reason ? ` · Reason: “${entry.reason}”` : ""}
                    </div>
                    <div className="text-secondary mt-1 wm-tabular" style={{ fontSize: "0.68rem" }}>
                      {fmtDate(entry.at, true)} · <code>{entry.hmac}</code>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
