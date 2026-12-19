// src/pages/recruiter/support/SupportDrawers.tsx — 5 deep-linkable tabbed drawers for R-8 Support
import { useEffect, useState } from "react";
import { ESCALATION_TIERS, SUPPORT_TOPICS } from "../../../data/mockSupport";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { fmtDate, maskAccount, maskPhone, relativeTime } from "../../../data/format";
import { ticketReplySchema } from "../../../schemas/supportSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  OnboardingDraft,
  RecruiterRoute,
  SupportAuditEntry,
  SupportGuide,
  SupportTicket,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { EmptyState, ProgressRing, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function SupportDrawers({
  activeTicket,
  activeGuide,
  activeDrawer,
  activeTab,
  onTabChange,
  onCloseTicket,
  onCloseGuide,
  onCloseDrawer,
  guideChecks,
  onToggleGuideCheck,
  changeRequests,
  auditEntries,
  draft,
  onOpenModal,
  onTicketUpdated,
  onNavigate,
}: {
  activeTicket: SupportTicket | null;
  activeGuide: SupportGuide | null;
  activeDrawer: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCloseTicket: () => void;
  onCloseGuide: () => void;
  onCloseDrawer: () => void;
  guideChecks: Record<string, number[]>;
  onToggleGuideCheck: (guideId: string, idx: number) => void;
  changeRequests: ChangeRequestRecord[];
  auditEntries: SupportAuditEntry[];
  draft: OnboardingDraft;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onTicketUpdated: () => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const [replyBody, setReplyBody] = useState("");
  const [replyError, setReplyError] = useState("");
  const [busy, setBusy] = useState(false);
  const [crTab, setCrTab] = useState<"queue" | "policy">("queue");
  const [auditCat, setAuditCat] = useState("all");

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  const ticketTab = ["thread", "timeline", "details"].includes(activeTab) ? activeTab : "thread";
  const guideTab = ["steps", "checklist", "links"].includes(activeTab) ? activeTab : "steps";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    setReplyBody("");
    setReplyError("");
  }, [activeTicket?.id]);

  const handleReply = async () => {
    if (!activeTicket) return;
    const parsed = ticketReplySchema.safeParse({ body: replyBody });
    if (!parsed.success) {
      setReplyError(parsed.error.issues[0]?.message ?? "Write a reply");
      return;
    }
    setReplyError("");
    setBusy(true);
    try {
      await recruiterService.replySupportTicketSimulated({
        ticketId: activeTicket.id,
        body: replyBody,
        recruiterName: draft.fullName || "Recruiter",
      });
      setReplyBody("");
      onTicketUpdated();
      pushToast("info", "SIMULATED reply posted", `Added to ${activeTicket.id}.`);
    } finally {
      setBusy(false);
    }
  };

  const checkedForGuide = activeGuide ? guideChecks[activeGuide.id] ?? [] : [];
  const guidePct = activeGuide && activeGuide.checklist.length > 0
    ? Math.round((checkedForGuide.length / activeGuide.checklist.length) * 100)
    : 0;

  const filteredAudit = auditEntries.filter((a) => auditCat === "all" || a.category === auditCat);

  const statusPillClass = (st: SupportTicket["status"]) => `wm-tkt-pill wm-tkt-pill--${st}`;

  return (
    <div className="page-recr-support">
      {/* 1. Ticket Detail Drawer (?ticket=WM-TKT-2026-5120) */}
      <Drawer
        open={Boolean(activeTicket)}
        onClose={onCloseTicket}
        wide
        title={activeTicket ? activeTicket.id : "Support Ticket"}
        subtitle={activeTicket ? activeTicket.subject : undefined}
        headerBadge={
          activeTicket && (
            <span className={`${statusPillClass(activeTicket.status)} text-capitalize`}>
              {activeTicket.status.replace("-", " ")}
            </span>
          )
        }
        footer={
          activeTicket && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                onClick={() => onOpenModal("escalate", { target: activeTicket.id })}
              >
                <i className="bi bi-arrow-up-right-circle" />
                Escalate
              </button>
              <div className="d-flex gap-2 flex-wrap">
                {activeTicket.status === "resolved" || activeTicket.status === "closed" ? (
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    onClick={() => onOpenModal("reopen-ticket", { target: activeTicket.id })}
                  >
                    <i className="bi bi-arrow-counterclockwise" />
                    Reopen
                  </button>
                ) : (
                  <button
                    type="button"
                    className="wm-btn wm-btn-success wm-btn-sm"
                    onClick={() => onOpenModal("close-ticket", { target: activeTicket.id })}
                  >
                    <i className="bi bi-check2-circle" />
                    Mark Resolved
                  </button>
                )}
                <button
                  type="button"
                  className="wm-btn wm-btn-primary wm-btn-sm"
                  onClick={() => onNavigate("/recruiter/communications", { thread: "WM-THR-0006" })}
                >
                  <i className="bi bi-chat-dots" />
                  Open in R-7 →
                </button>
              </div>
            </div>
          )
        }
      >
        {activeTicket && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "thread", label: `Thread (${activeTicket.messages.length})` },
                { id: "timeline", label: "Timeline & SLA" },
                { id: "details", label: "Details" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={ticketTab === t.id}
                  className={`wm-tab-btn ${ticketTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {ticketTab === "thread" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="d-flex flex-column gap-2">
                  {activeTicket.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`wm-ticket-msg ${
                        m.sender === "recruiter"
                          ? "wm-ticket-msg--recruiter"
                          : m.sender === "system"
                          ? "wm-ticket-msg--system"
                          : "wm-ticket-msg--agent"
                      }`}
                    >
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-1 flex-wrap" style={{ fontSize: "0.72rem" }}>
                        <strong>{m.senderName}</strong>
                        <span className="text-secondary wm-tabular">{fmtDate(m.at, true)}</span>
                      </div>
                      <div>{m.body}</div>
                      {m.attachmentName && (
                        <div className="mt-2 small fw-semibold text-primary">
                          <i className="bi bi-paperclip me-1" />
                          {m.attachmentName} (SIM)
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {activeTicket.status !== "closed" && (
                  <div className="wm-card p-3">
                    <label className="wm-form-label" htmlFor="td-reply">Add Reply (SIMULATED)</label>
                    <textarea
                      id="td-reply"
                      rows={3}
                      className={`wm-textarea ${replyError ? "is-invalid" : ""}`}
                      placeholder="Add more context, a reference number, or follow-up question…"
                      value={replyBody}
                      onChange={(e) => {
                        setReplyBody(e.target.value);
                        if (replyError) setReplyError("");
                      }}
                    />
                    {replyError && <div className="wm-form-error">{replyError}</div>}
                    <div className="d-flex justify-content-end mt-2">
                      <button
                        type="button"
                        className="wm-btn wm-btn-primary wm-btn-sm"
                        disabled={busy}
                        onClick={handleReply}
                      >
                        {busy && <span className="spinner-border spinner-border-sm" />}
                        <i className="bi bi-send" />
                        Post Reply (SIM)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {ticketTab === "timeline" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="fw-bold mb-1">SLA Target</div>
                  <div className="text-secondary">
                    Assigned to <strong>{activeTicket.assignedDesk}</strong> · Target response ≤{" "}
                    <strong>{activeTicket.slaHours}h EAT</strong>
                  </div>
                </div>
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="d-flex justify-content-between">
                    <strong>Created</strong>
                    <span className="wm-tabular text-secondary">{fmtDate(activeTicket.createdAt, true)}</span>
                  </div>
                </div>
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="d-flex justify-content-between">
                    <strong>Last Updated</strong>
                    <span className="wm-tabular text-secondary">{fmtDate(activeTicket.updatedAt, true)}</span>
                  </div>
                  <div className="text-secondary mt-1">{relativeTime(activeTicket.updatedAt)}</div>
                </div>
                {activeTicket.escalatedTier && (
                  <div className="p-3 rounded-3 border border-danger">
                    <strong className="text-danger">Escalation Active:</strong>{" "}
                    <span className="text-uppercase">{activeTicket.escalatedTier}</span>
                  </div>
                )}
                {activeTicket.resolutionNote && (
                  <div className="p-3 rounded-3 border border-success">
                    <strong className="text-success">Resolution Note:</strong> {activeTicket.resolutionNote}
                  </div>
                )}
              </div>
            )}

            {ticketTab === "details" && (
              <div className="row g-2 small wm-reveal">
                <div className="col-6">
                  <div className="wm-locked-field">
                    <div className="wm-locked-field__label">Topic</div>
                    <div className="wm-locked-field__val">
                      {SUPPORT_TOPICS.find((t) => t.id === activeTicket.topic)?.label ?? activeTicket.topic}
                    </div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-locked-field">
                    <div className="wm-locked-field__label">Priority</div>
                    <div className="wm-locked-field__val text-capitalize">{activeTicket.priority}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-locked-field">
                    <div className="wm-locked-field__label">Assigned Desk</div>
                    <div className="wm-locked-field__val">{activeTicket.assignedDesk}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="wm-locked-field">
                    <div className="wm-locked-field__label">Linked Reference</div>
                    <div className="wm-locked-field__val wm-tabular">
                      <code>{activeTicket.linkedRef ?? "None"}</code>
                    </div>
                  </div>
                </div>
                <div className="col-12">
                  <div className="wm-card-muted p-3 rounded-3 mt-1">
                    <strong className="d-block mb-1">Original Description</strong>
                    <span className="text-secondary">{activeTicket.description}</span>
                  </div>
                </div>
                {activeTicket.linkedRef?.startsWith("WM-LEAD") && (
                  <div className="col-12 mt-1">
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      onClick={() => onNavigate("/recruiter/recruits", { lead: activeTicket.linkedRef! })}
                    >
                      Open {activeTicket.linkedRef} in R-3 Recruits →
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 2. Guide Reader Drawer (?guide=guide-recruit) */}
      <Drawer
        open={Boolean(activeGuide)}
        onClose={onCloseGuide}
        wide
        title={activeGuide ? activeGuide.title : "Field Guide"}
        subtitle={activeGuide ? `${activeGuide.readMinutes} min read · ${activeGuide.summary}` : undefined}
        headerBadge={
          activeGuide && (
            <span className="wm-chip" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
              {guidePct}% checklist
            </span>
          )
        }
        footer={
          activeGuide && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={() => {
                  const text = `${activeGuide.title}\n\n${activeGuide.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.body}`).join("\n")}`;
                  navigator.clipboard?.writeText(text).catch(() => {});
                  pushToast("success", "Guide copied", activeGuide.title);
                }}
              >
                <i className="bi bi-clipboard" />
                Copy Guide
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-primary wm-btn-sm"
                onClick={() => {
                  if (activeGuide.id === "guide-lock") {
                    onCloseGuide();
                    onOpenModal("change-request");
                  } else {
                    onNavigate(activeGuide.ctaRoute);
                  }
                }}
              >
                {activeGuide.ctaLabel}
              </button>
            </div>
          )
        }
      >
        {activeGuide && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "steps", label: `Steps (${activeGuide.steps.length})` },
                { id: "checklist", label: `Checklist (${checkedForGuide.length}/${activeGuide.checklist.length})` },
                { id: "links", label: "Quick Actions" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={guideTab === t.id}
                  className={`wm-tab-btn ${guideTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {guideTab === "steps" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                {activeGuide.steps.map((st, idx) => (
                  <div key={st.title} className="wm-card-muted p-3 rounded-3 d-flex align-items-start gap-3">
                    <span className="wm-guide-step-num">{idx + 1}</span>
                    <div>
                      <div className="fw-bold small mb-1">{st.title}</div>
                      <div className="text-secondary small" style={{ lineHeight: 1.6 }}>{st.body}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {guideTab === "checklist" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="d-flex align-items-center gap-3 wm-card-muted p-3 rounded-3">
                  <ProgressRing value={guidePct} size={56} stroke={5} color="var(--brand-secondary)" trackColor="var(--surface-3)" />
                  <div>
                    <div className="fw-bold small">Your Readiness Progress</div>
                    <div className="text-secondary small">Saved automatically in this browser.</div>
                  </div>
                </div>
                {activeGuide.checklist.map((item, idx) => {
                  const checked = checkedForGuide.includes(idx);
                  return (
                    <label
                      key={item}
                      className="wm-card p-3 d-flex align-items-start gap-2 small mb-0"
                      style={{ cursor: "pointer" }}
                    >
                      <input
                        type="checkbox"
                        className="form-check-input mt-1 flex-shrink-0"
                        checked={checked}
                        onChange={() => onToggleGuideCheck(activeGuide.id, idx)}
                      />
                      <span className={checked ? "text-decoration-line-through text-secondary" : "fw-medium"}>
                        {item}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {guideTab === "links" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                <button
                  type="button"
                  className="wm-pick-tile"
                  onClick={() => onNavigate(activeGuide.ctaRoute)}
                >
                  <div className="fw-semibold small text-primary">{activeGuide.ctaLabel}</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Go directly to the live workspace page.</div>
                </button>
                <button
                  type="button"
                  className="wm-pick-tile"
                  onClick={() => onOpenModal("materials-kit")}
                >
                  <div className="fw-semibold small">Open Recruitment Materials Kit</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Copy Kiswahili/English pitches and stamped posters.</div>
                </button>
                <button
                  type="button"
                  className="wm-pick-tile"
                  onClick={() => onOpenModal("new-ticket", { topic: activeGuide.topic })}
                >
                  <div className="fw-semibold small">Still stuck? Open a Support Ticket</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Prefills topic “{activeGuide.topic}”.</div>
                </button>
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 3. Change Request Queue Drawer (?drawer=change-requests) */}
      <Drawer
        open={activeDrawer === "change-requests"}
        onClose={onCloseDrawer}
        title="Payment Change Requests"
        subtitle="Admin-gated queue synced across R-1, R-4, R-8 & R-9."
        footer={
          <button
            type="button"
            className="wm-btn wm-btn-navy btn-sm"
            onClick={() => onOpenModal("change-request")}
          >
            <i className="bi bi-plus-circle" />
            New Change Request
          </button>
        }
      >
        <div className="wm-tabs mb-3">
          <button type="button" className={`wm-tab-btn ${crTab === "queue" ? "is-active" : ""}`} onClick={() => setCrTab("queue")}>
            Submitted ({changeRequests.length})
          </button>
          <button type="button" className={`wm-tab-btn ${crTab === "policy" ? "is-active" : ""}`} onClick={() => setCrTab("policy")}>
            Lock Policy
          </button>
        </div>

        {crTab === "queue" ? (
          changeRequests.length === 0 ? (
            <EmptyState
              icon="bi-shield-lock"
              title="No pending change requests"
              description="Your locked M-Pesa line and bank account have zero open modifications."
              actionLabel="Request Admin Change →"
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
                  <div className="text-secondary mt-1 wm-tabular" style={{ fontSize: "0.7rem" }}>
                    {fmtDate(req.submittedAt, true)} · OTP Verified: {req.otpVerified ? "Yes" : "No"}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="small text-secondary d-flex flex-column gap-2" style={{ lineHeight: 1.65 }}>
            <div className="wm-card-muted p-3 rounded-3">
              <strong className="text-primary d-block mb-1">Currently Active Locked Details</strong>
              M-Pesa: <strong>{maskPhone(draft.mpesaPhone || "+254712849201")}</strong>
              <br />
              Bank: <strong>{bank.name} · {maskAccount(draft.bankAccountNumber || "128492044821")}</strong>
              <br />
              Schedule: <strong>{draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Cycle"}</strong>
            </div>
            <p className="mb-0">
              Existing details stay active until Compliance (AD-12) approves your replacement request after OTP verification.
            </p>
          </div>
        )}
      </Drawer>

      {/* 4. SLA & Support Hours Drawer (?drawer=sla) */}
      <Drawer
        open={activeDrawer === "sla"}
        onClose={onCloseDrawer}
        title="SLA Targets & Support Hours"
        subtitle="All times in Africa/Nairobi (EAT, UTC+3)."
      >
        <div className="d-flex flex-column gap-3">
          {ESCALATION_TIERS.map((tier) => (
            <div key={tier.id} className={`wm-esc-card ${tier.cls}`}>
              <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <span className="fw-bold small">{tier.title}</span>
                <span className="badge rounded-pill text-bg-light">{tier.sla}</span>
              </div>
              <div className="text-secondary" style={{ fontSize: "0.75rem" }}>{tier.hours}</div>
              <div className="text-secondary small">{tier.scope}</div>
              <div className="small fw-semibold wm-tabular">{tier.contact}</div>
            </div>
          ))}
        </div>
      </Drawer>

      {/* 5. Support Audit Drawer (?drawer=audit) */}
      <Drawer
        open={activeDrawer === "audit"}
        onClose={onCloseDrawer}
        wide
        title="Support Activity Audit"
        subtitle="EAT-timestamped trail of tickets, replies, escalations, callbacks & change requests."
        headerBadge={<SimulatedBadge label="HMAC · SIM" />}
      >
        <div className="wm-tabs mb-3">
          {["all", "ticket", "reply", "escalate", "change-request", "callback"].map((c) => (
            <button
              key={c}
              type="button"
              className={`wm-tab-btn text-capitalize ${auditCat === c ? "is-active" : ""}`}
              onClick={() => setAuditCat(c)}
            >
              {c.replace("-", " ")}
            </button>
          ))}
        </div>
        <div className="d-flex flex-column gap-2">
          {filteredAudit.map((a) => (
            <div key={a.id} className="wm-card-muted p-3 rounded-3 small">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <span className="fw-semibold">{a.action}</span>
                <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.64rem" }}>
                  {a.category}
                </span>
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: "0.72rem" }}>
                {a.actor}{a.reason ? ` · Reason: “${a.reason}”` : ""}
              </div>
              <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.68rem" }}>
                {fmtDate(a.at, true)} · <code>{a.hmac}</code>
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
