// src/pages/recruiter/command/CommandCenterDrawers.tsx — R-2 deep-linkable drawers (6 drawers, tabs + ActionsMenus)
import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  fmtDate,
  kes,
  maskPhone,
  relativeTime,
} from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import type {
  BonusTier,
  CommissionEntry,
  EarningsPoint,
  FollowUpTask,
  PayoutEntry,
  RecruitLead,
  RecruiterAlert,
  RecruiterTarget,
  ReferralEntry,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import {
  ActionsMenu,
  DataTable,
  type ActionMenuItem,
} from "../../../components/shared/DataTable";
import {
  LeadStatusChip,
  MoneyBadge,
  ProgressRing,
  RegionBadge,
  SimulatedBadge,
} from "../../../components/shared/ChipsAndBadges";
import { EarningsCurve, StatusBarRow } from "../../../components/shared/Charts";

export type DrawerName = "lead" | "alerts" | "followups" | "earnings" | "quota" | "referrals";

export interface CommandCenterDrawerProps {
  activeDrawer: string;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onClose: () => void;
  leads: RecruitLead[];
  alerts: RecruiterAlert[];
  followUps: FollowUpTask[];
  commissions: CommissionEntry[];
  payouts: PayoutEntry[];
  referrals: ReferralEntry[];
  curve: EarningsPoint[];
  target: RecruiterTarget;
  tiers: BonusTier[];
  onOpenModal: (name: string, extra?: Record<string, string>) => void;
  onNudge: (leadId: string, leadName: string, channel: "whatsapp" | "sms" | "call") => void;
  onCompleteFollowUp: (id: string) => void;
  doneFollowUps: string[];
}

const ALERT_TONES = [
  { id: "all", label: "All alerts" },
  { id: "credit", label: "Credits" },
  { id: "solid", label: "Solid events" },
  { id: "blocked", label: "Blocked" },
  { id: "info", label: "Info" },
] as const;

const LEAD_TABS = [
  { id: "profile", label: "Profile" },
  { id: "trail", label: "Status trail" },
  { id: "commission", label: "Commission" },
  { id: "comms", label: "Comms" },
  { id: "audit", label: "Audit" },
] as const;

const ALERT_STYLES: Record<
  RecruiterAlert["tone"],
  { className: string; icon: string; bg: string; fg: string }
> = {
  credit: { className: "wm-alert--credit", icon: "bi-cash-coin", bg: "var(--brand-accent-soft)", fg: "#8A5300" },
  solid: { className: "wm-alert--solid", icon: "bi-award-fill", bg: "var(--brand-success-soft)", fg: "var(--brand-success)" },
  blocked: { className: "wm-alert--blocked", icon: "bi-slash-circle-fill", bg: "var(--brand-danger-soft)", fg: "var(--brand-danger)" },
  info: { className: "wm-alert--info", icon: "bi-info-circle-fill", bg: "var(--brand-primary-soft)", fg: "var(--brand-primary)" },
};

export function CommandCenterDrawers(props: CommandCenterDrawerProps) {
  const { pushToast } = useToast();
  const {
    activeDrawer,
    urlParams,
    setUrlParams,
    onClose,
    leads,
    alerts,
    followUps,
    commissions,
    payouts,
    referrals,
    curve,
    target,
    tiers,
    onOpenModal,
    onNudge,
    onCompleteFollowUp,
    doneFollowUps,
  } = props;

  const activeLeadId = urlParams.lead ?? "";
  const lead = leads.find((l) => l.id === activeLeadId) ?? null;
  const leadTab = urlParams.tab ?? "profile";
  const alertTab = urlParams.tab ?? "all";
  const fuTab = urlParams.tab ?? "overdue";
  const earningsTab = urlParams.tab ?? "curve";
  const referralTab = urlParams.tab ?? "network";

  const openLead = (leadId: string) => {
    setUrlParams({ drawer: "lead", lead: leadId, tab: "profile" });
  };

  const setTab = (tab: string) => setUrlParams({ tab }, true);

  /* ─── Drawers ─── */

  const leadActions = (l: RecruitLead): ActionMenuItem[] => [
    {
      label: "Open detail drawer",
      icon: "bi-window-sidebar",
      tone: "primary",
      onClick: () => openLead(l.id),
    },
    {
      label: "Nudge via WhatsApp (SIM)",
      icon: "bi-whatsapp",
      onClick: () => onNudge(l.id, l.name, "whatsapp"),
    },
    {
      label: "Log a follow-up call (SIM)",
      icon: "bi-telephone",
      onClick: () => onNudge(l.id, l.name, "call"),
    },
    {
      label: "Copy follow-up pitch",
      icon: "bi-clipboard",
      onClick: () => {
        navigator.clipboard
          ?.writeText(
            `Habari ${l.name.split(" ")[0]}, this is your WORKMO recruiter. Your ${l.targetRole} application (${l.id}) is at the "${l.status}" stage. Reply here and I'll guide you step by step — zero upfront bribes.`
          )
          .catch(() => {});
        pushToast("success", "Follow-up pitch copied", `Personalised for ${l.name}.`);
      },
    },
    {
      label: "View payout rule",
      icon: "bi-cash-coin",
      note: l.commissioned ? "Commission already vested" : "Vests at 'solid'",
      onClick: () =>
        pushToast(
          "info",
          l.commissioned ? "Commission vested" : "Awaiting 'solid' status",
          l.commissioned
            ? `${l.name} earned ${kes(l.commissionKes)} — credited in R-4 Wallet.`
            : `${l.name} will earn ${kes(500)} once the Employer Feed marks them solid.`
        ),
    },
  ];

  const referralColumns = useMemo<
    (ColumnDef<ReferralEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "referredName",
        header: "Referred recruiter",
        meta: { label: "Referred" },
        cell: ({ row }) => (
          <div>
            <div className="fw-semibold">{row.original.referredName}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
              {row.original.id} · {row.original.county}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "joinedAt",
        header: "Joined",
        meta: { label: "Joined" },
        cell: ({ row }) => <span className="small wm-tabular">{fmtDate(row.original.joinedAt)}</span>,
      },
      {
        accessorKey: "activeClientsBrought",
        header: "Active clients",
        meta: { label: "Active", numeric: true },
        cell: ({ row }) => <span className="wm-tabular fw-semibold">{row.original.activeClientsBrought}</span>,
      },
      {
        accessorKey: "earningsKes",
        header: "KES 50 each",
        meta: { label: "Earned", numeric: true },
        cell: ({ row }) => <MoneyBadge amount={row.original.earningsKes} tone="projected" />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => (
          <ActionsMenu
            items={[
              {
                label: "Nudge via WhatsApp (SIM)",
                icon: "bi-whatsapp",
                onClick: () => onNudge(row.original.id, row.original.referredName, "whatsapp"),
              },
              {
                label: "Open R-5 Referrals",
                icon: "bi-share-fill",
                tone: "primary",
                onClick: () => onOpenModal("go-referrals"),
              },
            ]}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /* ─── Drawer: Lead detail (5 tabs) ─── */
  const leadCommission = lead ? commissions.filter((c) => c.recruitId === lead.id) : [];
  const leadVested = leadCommission.filter((c) => c.status === "credited");
  const leadProjected = lead ? lead.projectedKes : 0;

  return (
    <>
      <Drawer
        open={activeDrawer === "lead"}
        onClose={onClose}
        title={lead ? lead.name : "Recruit lead"}
        subtitle={
          lead
            ? `${lead.id} · ${lead.county} · ${lead.targetRole}`
            : "Pick a lead from the kanban or follow-up list."
        }
        wide
        headerBadge={lead ? <LeadStatusChip status={lead.status} /> : undefined}
        footer={
          lead && (
            <>
              <ActionsMenu ariaLabel="Lead row actions" items={leadActions(lead)} />
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openLead(lead.id)}>
                <i className="bi bi-arrow-clockwise" />
                Reset tabs
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-primary"
                onClick={() => onNudge(lead.id, lead.name, "whatsapp")}
              >
                <i className="bi bi-whatsapp" />
                Send follow-up (SIM)
              </button>
            </>
          )
        }
      >
        {!lead ? (
          <div className="wm-card-muted p-4 text-center">
            <i className="bi bi-person-x fs-2 text-secondary d-block mb-2" />
            <div className="fw-semibold small mb-1">No lead selected</div>
            <p className="text-secondary small mb-0">
              Click a card in the <strong>Recruits by status</strong> kanban to open this deep-linkable drawer.
            </p>
          </div>
        ) : (
          <>
            <div className="wm-tabs mb-3">
              {LEAD_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`wm-tab-btn ${leadTab === t.id ? "is-active" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {leadTab === "profile" && (
              <div className="d-flex flex-column gap-3">
                <div className="row g-2">
                  <div className="col-6">
                    <div className="wm-card-muted p-2 rounded">
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Phone</div>
                      <div className="fw-semibold wm-tabular small">{maskPhone(lead.phone)}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 rounded">
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>County</div>
                      <div className="fw-semibold small">{lead.county}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 rounded">
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Target region</div>
                      <div className="mt-1"><RegionBadge region={lead.targetRegion} /></div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 rounded">
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Member ID</div>
                      <div className="fw-semibold wm-tabular small">{lead.memberId ?? "Not yet onboarded"}</div>
                    </div>
                  </div>
                </div>

                <div className="wm-card p-3">
                  <div className="small fw-bold text-uppercase text-secondary mb-1">Target role</div>
                  <div className="fw-semibold small">{lead.targetRole}</div>
                  <div className="small text-secondary mt-2">{lead.notes}</div>
                </div>

                <div className="wm-card p-3">
                  <div className="small fw-bold text-uppercase text-secondary mb-2">Recruiter note trail</div>
                  <div className="d-flex flex-column gap-2 small">
                    <div className="d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary">Registered</span>
                      <span className="wm-tabular">{fmtDate(lead.recruitedAt, true)}</span>
                    </div>
                    <div className="d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary">Last follow-up</span>
                      <span className="wm-tabular">{fmtDate(lead.lastFollowUpAt, true)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-secondary">Status authority</span>
                      <span>Admin / Employer Feed only</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {leadTab === "trail" && (
              <div className="d-flex flex-column gap-2">
                {lead.statusTrail.map((ev, idx) => (
                  <div key={`${ev.at}-${idx}`} className="wm-card-muted p-3 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <LeadStatusChip status={ev.status} />
                      <span className="text-secondary small">{ev.actor}</span>
                    </div>
                    <span className="small wm-tabular text-secondary">{fmtDate(ev.at, true)}</span>
                  </div>
                ))}
                <div className="text-secondary small">
                  <i className="bi bi-info-circle me-1" />
                  Recruiters never edit status directly — advances are system events you can follow and nudge.
                </div>
              </div>
            )}

            {leadTab === "commission" && (
              <div className="d-flex flex-column gap-3">
                <div className="d-flex gap-3 flex-wrap">
                  <div className="wm-card-muted p-3 rounded-3 flex-grow-1" style={{ minWidth: 140 }}>
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Vested</div>
                    <MoneyBadge amount={leadVested.reduce((s, c) => s + c.amountKes, 0)} tone="positive" />
                  </div>
                  <div className="wm-card-muted p-3 rounded-3 flex-grow-1" style={{ minWidth: 140 }}>
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Projected on solid</div>
                    <MoneyBadge amount={leadProjected} tone="projected" />
                  </div>
                </div>
                {leadCommission.length === 0 ? (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    No commission entry yet. A {kes(500)} per-head credit is created the moment the lead turns{" "}
                    <strong>solid</strong>.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {leadCommission.map((c) => (
                      <div key={c.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div>
                          <div className="fw-semibold small">{c.trigger.toUpperCase()} · {c.ref}</div>
                          <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                            {fmtDate(c.date, true)}
                          </div>
                        </div>
                        <MoneyBadge amount={c.amountKes} tone={c.status === "credited" ? "positive" : "projected"} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {leadTab === "comms" && (
              <div className="d-flex flex-column gap-2">
                <div className="wm-card-muted p-3 rounded-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                    <span className="fw-semibold">
                      <i className="bi bi-whatsapp text-success me-1" /> WhatsApp · pitch kit delivered
                    </span>
                    <span className="wm-tabular text-secondary">{fmtDate(lead.recruitedAt)}</span>
                  </div>
                  <div className="text-secondary">
                    Sent the region pitch + contract explainer referencing invite code in your kit.
                  </div>
                </div>
                <div className="wm-card-muted p-3 rounded-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                    <span className="fw-semibold">
                      <i className="bi bi-chat-left-dots text-primary me-1" /> In-app · status update shared
                    </span>
                    <span className="wm-tabular text-secondary">{fmtDate(lead.lastFollowUpAt)}</span>
                  </div>
                  <div className="text-secondary">
                    Recruiter followed up on the &quot;{lead.status}&quot; stage. All replies are simulated in Phase 1.
                  </div>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <button type="button" className="wm-btn wm-btn-success wm-btn-sm" onClick={() => onNudge(lead.id, lead.name, "whatsapp")}>
                    <i className="bi bi-whatsapp" /> Nudge WhatsApp
                  </button>
                  <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => onNudge(lead.id, lead.name, "sms")}>
                    <i className="bi bi-chat-dots" /> Nudge SMS
                  </button>
                  <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => onNudge(lead.id, lead.name, "call")}>
                    <i className="bi bi-telephone" /> Log call
                  </button>
                </div>
              </div>
            )}

            {leadTab === "audit" && (
              <div className="d-flex flex-column gap-2 small">
                {[
                  { actor: "Recruiter Portal", event: "Lead created", before: "—", after: lead.status, at: lead.recruitedAt },
                  { actor: "Verification Team", event: "Document review", before: "new", after: "pending", at: lead.recruitedAt },
                  { actor: "Employer Feed", event: "Job confirmation", before: "onboarded", after: "solid", at: lead.lastFollowUpAt },
                ].map((row, idx) => (
                  <div key={idx} className="wm-card-muted p-3 rounded-3">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <span className="fw-semibold">{row.event}</span>
                      <span className="text-secondary wm-tabular">{fmtDate(row.at, true)}</span>
                    </div>
                    <div className="text-secondary mt-1">
                      Actor: <strong>{row.actor}</strong> · {row.before} → {row.after} · HMAC chain verified (SIMULATED)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* ─── Drawer: Alerts (tabs) ─── */}
      <Drawer
        open={activeDrawer === "alerts"}
        onClose={onClose}
        title="Alert Centre"
        subtitle="Solid events, commission credits, blocked requests and follow-up nudges."
        headerBadge={<span className="badge rounded-pill text-bg-light">{alerts.length}</span>}
        wide
      >
        <div className="wm-mini-tabs mb-3">
          {ALERT_TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-mini-tab ${alertTab === t.id ? "is-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="d-flex flex-column gap-2">
          {alerts
            .filter((a) => alertTab === "all" || a.tone === alertTab)
            .map((alert) => {
              const style = ALERT_STYLES[alert.tone];
              return (
                <button
                  key={alert.id}
                  type="button"
                  className={`wm-alert ${style.className}`}
                  onClick={() => {
                    if (alert.leadId) {
                      openLead(alert.leadId);
                    } else {
                      pushToast("info", alert.title, alert.detail);
                    }
                  }}
                >
                  <span className="wm-alert__icon" style={{ background: style.bg, color: style.fg }}>
                    <i className={`bi ${style.icon}`} />
                  </span>
                  <span className="flex-grow-1 min-w-0 text-start">
                    <span className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                      <span className="fw-semibold small">{alert.title}</span>
                      <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {relativeTime(alert.at)}
                      </span>
                    </span>
                    <span className="d-block text-secondary small mt-1">{alert.detail}</span>
                    {typeof alert.amountKes === "number" && (
                      <span className="d-block mt-1"><MoneyBadge amount={alert.amountKes} tone="positive" /></span>
                    )}
                  </span>
                </button>
              );
            })}
        </div>
      </Drawer>

      {/* ─── Drawer: Follow-ups (tabs) ─── */}
      <Drawer
        open={activeDrawer === "followups"}
        onClose={onClose}
        title="Follow-up Queue"
        subtitle="Today's outreach plan derived from the 12-recruit Kenyan pipeline."
        wide
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-secondary" onClick={onClose}>
              Close
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={() => onOpenModal("add-recruit")}>
              <i className="bi bi-person-plus-fill" />
              Add recruit
            </button>
          </>
        }
      >
        <div className="wm-mini-tabs mb-3">
          {[
            { id: "overdue", label: "Overdue" },
            { id: "today", label: "Today" },
            { id: "upcoming", label: "Upcoming" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-mini-tab ${fuTab === t.id ? "is-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="d-flex flex-column gap-2">
          {followUps
            .filter((f) => f.status === fuTab)
            .map((task) => {
              const done = doneFollowUps.includes(task.id);
              return (
                <div key={task.id} className={`wm-card p-3 ${done ? "opacity-50" : ""}`}>
                  <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="fw-semibold small">{task.leadName}</div>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                        {task.leadId} · {maskPhone(task.phone)} · due {fmtDate(task.dueAt, true)}
                      </div>
                      <div className="text-secondary small mt-1">{task.note}</div>
                    </div>
                    <span
                      className="wm-status-pill"
                      style={{
                        background:
                          task.status === "overdue"
                            ? "var(--brand-danger-soft)"
                            : task.status === "today"
                            ? "var(--brand-warning-soft)"
                            : "var(--brand-info-soft)",
                        color:
                          task.status === "overdue"
                            ? "var(--brand-danger)"
                            : task.status === "today"
                            ? "#92400E"
                            : "var(--brand-info)",
                      }}
                    >
                      <i className={`bi bi-${task.channel === "call" ? "telephone" : task.channel === "sms" ? "chat-dots" : "whatsapp"}`} />
                      {task.status}
                    </span>
                  </div>
                  <div className="d-flex gap-2 flex-wrap mt-2">
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      onClick={() => openLead(task.leadId)}
                    >
                      <i className="bi bi-window-sidebar" />
                      Open lead
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn-primary wm-btn-sm"
                      onClick={() => onNudge(task.leadId, task.leadName, task.channel)}
                    >
                      <i className="bi bi-send" />
                      Send nudge (SIM)
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm"
                      onClick={() => onCompleteFollowUp(task.id)}
                      disabled={done}
                    >
                      <i className="bi bi-check2" />
                      {done ? "Logged" : "Mark done"}
                    </button>
                  </div>
                </div>
              );
            })}
          {followUps.filter((f) => f.status === fuTab).length === 0 && (
            <div className="wm-card-muted p-4 text-center text-secondary small">
              No follow-ups in this bucket. Switch tabs to see the rest of the queue.
            </div>
          )}
        </div>
      </Drawer>

      {/* ─── Drawer: Earnings (tabs: curve / by status / payouts) ─── */}
      <Drawer
        open={activeDrawer === "earnings"}
        onClose={onClose}
        title="Earnings Deep-Dive"
        subtitle="Projected vs actual, split by recruit status, and payout history."
        wide
        headerBadge={<SimulatedBadge label="Ledger Projection" />}
      >
        <div className="wm-mini-tabs mb-3">
          {[
            { id: "curve", label: "Curve" },
            { id: "status", label: "By status" },
            { id: "payouts", label: "Payouts" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-mini-tab ${earningsTab === t.id ? "is-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {earningsTab === "curve" && (
          <div className="d-flex flex-column gap-3">
            <EarningsCurve points={curve} height={230} />
            <div className="wm-legend">
              <span className="d-inline-flex align-items-center gap-2">
                <span className="wm-legend__swatch" style={{ background: "var(--brand-accent)" }} /> Actual credited
              </span>
              <span className="d-inline-flex align-items-center gap-2">
                <span className="wm-legend__swatch wm-legend__swatch--dashed" /> Projected
              </span>
            </div>
          </div>
        )}

        {earningsTab === "status" && (
          <div className="d-flex flex-column gap-3">
            <StatusBarRow label="Solid (vested)" count={leads.filter((l) => l.status === "solid").length} total={leads.length} amountKes={leads.filter((l) => l.status === "solid").length * 500} color="var(--lead-solid)" />
            <StatusBarRow label="Onboarded (1 step away)" count={leads.filter((l) => l.status === "onboarded").length} total={leads.length} amountKes={leads.filter((l) => l.status === "onboarded").length * 500} color="var(--lead-onboarded)" />
            <StatusBarRow label="Active" count={leads.filter((l) => l.status === "active").length} total={leads.length} amountKes={leads.filter((l) => l.status === "active").length * 500} color="var(--lead-active)" />
            <StatusBarRow label="Pending" count={leads.filter((l) => l.status === "pending").length} total={leads.length} amountKes={leads.filter((l) => l.status === "pending").length * 500} color="var(--lead-pending)" />
            <StatusBarRow label="New" count={leads.filter((l) => l.status === "new").length} total={leads.length} amountKes={leads.filter((l) => l.status === "new").length * 500} color="var(--lead-new)" />
            <StatusBarRow label="Inactive" count={leads.filter((l) => l.status === "inactive").length} total={leads.length} amountKes={0} color="var(--lead-inactive)" />
          </div>
        )}

        {earningsTab === "payouts" && (
          <div className="d-flex flex-column gap-2">
            {payouts.slice(0, 8).map((p) => (
              <div key={p.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <div className="fw-semibold small wm-tabular">{p.ref}</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                    {fmtDate(p.date, true)} · {p.channel.toUpperCase()} · {p.destination}
                  </div>
                </div>
                <MoneyBadge amount={p.amountKes} tone="positive" />
              </div>
            ))}
            <button
              type="button"
              className="wm-btn wm-btn-secondary wm-btn-sm align-self-start"
              onClick={() => onOpenModal("go-wallet")}
            >
              Open R-4 Wallet →
            </button>
          </div>
        )}
      </Drawer>

      {/* ─── Drawer: Quota & bonus tiers ─── */}
      <Drawer
        open={activeDrawer === "quota"}
        onClose={onClose}
        title="Targets, Quota & Bonus Tiers"
        subtitle={`${target.monthLabel} cycle · EAT calendar month`}
        headerBadge={<span className="wm-rank">{target.rank}</span>}
        wide
      >
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-sm-auto d-flex justify-content-center">
            <ProgressRing
              value={Math.round((target.achievedRecruits / target.targetRecruits) * 100)}
              size={92}
              stroke={9}
              color="var(--brand-accent)"
              trackColor="var(--surface-3)"
              label={`${Math.round((target.achievedRecruits / target.targetRecruits) * 100)}%`}
            />
          </div>
          <div className="col-12 col-sm">
            <div className="fw-bold">{target.achievedRecruits} / {target.targetRecruits} solid recruits</div>
            <div className="text-secondary small">
              {target.targetRecruits - target.achievedRecruits} more solid recruits to hit quota
            </div>
            <div className="d-flex gap-3 flex-wrap mt-2 small">
              <span>Target: <MoneyBadge amount={target.targetKes} tone="neutral" /></span>
              <span>Actual: <MoneyBadge amount={target.actualKes} tone="positive" /></span>
              <span>Projected: <MoneyBadge amount={target.projectedKes} tone="projected" /></span>
            </div>
          </div>
        </div>

        <h6 className="fw-bold small text-uppercase text-secondary mb-2">Bonus tiers</h6>
        <div className="d-flex flex-column gap-2">
          {tiers.map((tier) => {
            const reached = target.achievedRecruits >= tier.recruits;
            const current = !reached && target.achievedRecruits + target.targetRecruits - target.achievedRecruits >= tier.recruits;
            return (
              <button
                key={tier.id}
                type="button"
                className={`wm-tier ${reached ? "is-reached" : ""} ${current ? "is-current" : ""}`}
                onClick={() => onOpenModal("tier", { tier: tier.id })}
              >
                <span className="fw-semibold">{tier.label}</span>
                <span className="d-flex align-items-center gap-2">
                  <MoneyBadge amount={tier.bonusKes} tone={reached ? "positive" : "projected"} />
                  {reached ? (
                    <i className="bi bi-check-circle-fill text-success" />
                  ) : (
                    <i className="bi bi-lock text-secondary" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="wm-card-muted p-3 rounded-3 mt-3 small">
          <div className="fw-semibold mb-1">Next payout</div>
          <div className="text-secondary wm-tabular">{fmtDate(target.nextPayoutDate, true)}</div>
          <div className="text-secondary mt-1">
            Instant-on-Solid commissions settle immediately to your locked M-Pesa line; recurring & monthly-cycle earnings aggregate into the last-Friday batch.
          </div>
        </div>
      </Drawer>

      {/* ─── Drawer: Referrals ─── */}
      <Drawer
        open={activeDrawer === "referrals"}
        onClose={onClose}
        title="Referral Network"
        subtitle="Every active client brought by a referred recruiter earns you KES 50."
        wide
        headerBadge={<SimulatedBadge label="50 KES / active client" />}
        footer={
          <button type="button" className="wm-btn wm-btn-accent" onClick={() => onOpenModal("refer")}>
            <i className="bi bi-share-fill" />
            Refer someone
          </button>
        }
      >
        <div className="wm-mini-tabs mb-3">
          {[
            { id: "network", label: "Referred recruiters" },
            { id: "chain", label: "Chain viz" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-mini-tab ${referralTab === t.id ? "is-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {referralTab === "network" ? (
          <DataTable
            data={referrals}
            columns={referralColumns}
            searchPlaceholder="Search referred recruiter…"
            filterKeys={["referredName", "county", "id"]}
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            <div className="wm-card-muted p-3 rounded-3 text-center">
              <div className="fw-bold small">YOU · WM-RCT-0412</div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                Gold rank · {referrals.length} referred recruiters
              </div>
            </div>
            {referrals.slice(0, 6).map((r) => (
              <div key={r.id} className="wm-card-muted p-2 rounded-3 d-flex align-items-center gap-2" style={{ marginLeft: 14, borderLeft: "2px solid var(--brand-primary)" }}>
                <i className="bi bi-arrow-return-right text-primary" />
                <div className="min-w-0">
                  <div className="fw-semibold small text-truncate">{r.referredName}</div>
                  <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                    {r.activeClientsBrought} active clients · {kes(r.earningsKes)} earned
                  </div>
                </div>
              </div>
            ))}
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={() => onOpenModal("go-referrals")}>
              Open R-5 Referrals →
            </button>
          </div>
        )}
      </Drawer>
    </>
  );
}
