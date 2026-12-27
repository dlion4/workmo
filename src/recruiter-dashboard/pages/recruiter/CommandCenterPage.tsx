// src/pages/recruiter/CommandCenterPage.tsx — Page R-2: Command Center (/recruiter)
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fmtDate,
  kes,
  leadStateColorVar,
  memberInitials,
  maskPhone,
  relativeTime,
} from "../../data/format";
import { useToast } from "../../hooks/useToast";
import { recruiterService } from "../../services/recruiterService";
import type {
  BonusTier,
  CommissionEntry,
  EarningsPoint,
  FollowUpTask,
  LeadStatus,
  OnboardingDraft,
  PayoutEntry,
  RecruitLead,
  RecruiterAlert,
  RecruiterRoute,
  RecruiterTarget,
  ReferralEntry,
} from "../../types/workmo";
import {
  LeadStatusChip,
  MoneyBadge,
  ProgressRing,
  SimulatedBadge,
} from "../../components/shared/ChipsAndBadges";
import { CommissionBreakdown, ActionsMenu } from "../../components/shared/DataTable";
import { EarningsCurve } from "../../components/shared/Charts";
import { CommandCenterDrawers, type DrawerName } from "./command/CommandCenterDrawers";
import { CommandCenterModals } from "./command/CommandCenterModals";
import { SosInfoModal } from "./command/sosModal";

const KANBAN_COLUMNS: { id: LeadStatus; label: string }[] = [
  { id: "new", label: "New" },
  { id: "inactive", label: "Inactive" },
  { id: "pending", label: "Pending" },
  { id: "active", label: "Active" },
  { id: "onboarded", label: "Onboarded" },
  { id: "solid", label: "Solid (job)" },
];

const ALERT_STYLE: Record<
  RecruiterAlert["tone"],
  { className: string; icon: string; bg: string; fg: string }
> = {
  credit: { className: "wm-alert--credit", icon: "bi-cash-coin", bg: "var(--brand-accent-soft)", fg: "#8A5300" },
  solid: { className: "wm-alert--solid", icon: "bi-award-fill", bg: "var(--brand-success-soft)", fg: "var(--brand-success)" },
  blocked: { className: "wm-alert--blocked", icon: "bi-slash-circle-fill", bg: "var(--brand-danger-soft)", fg: "var(--brand-danger)" },
  info: { className: "wm-alert--info", icon: "bi-info-circle-fill", bg: "var(--brand-primary-soft)", fg: "var(--brand-primary)" },
};

interface KpiProps {
  label: string;
  value: string;
  delta?: { text: string; tone: "up" | "down" | "flat" };
  icon: string;
  iconBg: string;
  iconFg: string;
  onClick: () => void;
  flash?: boolean;
}

function KpiTile({ label, value, delta, icon, iconBg, iconFg, onClick, flash }: KpiProps) {
  const deltaColor =
    delta?.tone === "up" ? "var(--brand-success)" : delta?.tone === "down" ? "var(--brand-danger)" : "var(--text-tertiary)";
  return (
    <div className="col">
      <button
        type="button"
        className={`wm-kpi border-0 w-100 text-start ${flash ? "wm-flash-received" : ""}`}
        onClick={onClick}
      >
        <div className="d-flex align-items-center justify-content-between gap-2">
          <span className="wm-kpi__label">{label}</span>
          <span className="wm-kpi__icon" style={{ background: iconBg, color: iconFg }}>
            <i className={`bi ${icon}`} />
          </span>
        </div>
        <div className="wm-kpi__value">{value}</div>
        {delta && (
          <div className="wm-kpi__delta" style={{ color: deltaColor }}>
            <i className={`bi ${delta.tone === "up" ? "bi-arrow-up-right" : delta.tone === "down" ? "bi-arrow-down-right" : "bi-dash"}`} />
            {delta.text}
          </div>
        )}
      </button>
    </div>
  );
}

export function CommandCenterPage({
  draft,
  urlParams,
  setUrlParams,
  onNavigate,
}: {
  draft: OnboardingDraft;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute) => void;
}) {
  const { pushToast } = useToast();

  const leadsQuery = useQuery({ queryKey: ["cc-leads"], queryFn: () => recruiterService.listRecruits() });
  const commissionsQuery = useQuery({ queryKey: ["cc-commissions"], queryFn: () => recruiterService.listCommissions() });
  const payoutsQuery = useQuery({ queryKey: ["cc-payouts"], queryFn: () => recruiterService.listPayouts() });
  const referralsQuery = useQuery({ queryKey: ["cc-referrals"], queryFn: () => recruiterService.listReferrals() });
  const curveQuery = useQuery({ queryKey: ["cc-curve"], queryFn: () => recruiterService.listEarningsCurve() });
  const targetQuery = useQuery({ queryKey: ["cc-target"], queryFn: () => recruiterService.getTarget() });
  const tiersQuery = useQuery({ queryKey: ["cc-tiers"], queryFn: () => recruiterService.listBonusTiers() });
  const alertsQuery = useQuery({ queryKey: ["cc-alerts"], queryFn: () => recruiterService.listAlerts() });
  const followUpsQuery = useQuery({ queryKey: ["cc-followups"], queryFn: () => recruiterService.listFollowUps() });

  const [extraLeads, setExtraLeads] = useState<RecruitLead[]>([]);
  const [doneFollowUps, setDoneFollowUps] = useState<string[]>([]);

  const leads = useMemo(() => [...extraLeads, ...(leadsQuery.data ?? [])], [extraLeads, leadsQuery.data]);
  const commissions: CommissionEntry[] = commissionsQuery.data ?? [];
  const payouts: PayoutEntry[] = payoutsQuery.data ?? [];
  const referrals: ReferralEntry[] = referralsQuery.data ?? [];
  const curve: EarningsPoint[] = curveQuery.data ?? [];
  const target: RecruiterTarget = targetQuery.data ?? {
    monthLabel: "February 2026",
    targetRecruits: 10,
    achievedRecruits: 7,
    targetKes: 8000,
    actualKes: 4950,
    projectedKes: 7000,
    nextPayoutDate: "2026-03-27T17:00:00+03:00",
    rank: "Gold",
    rankProgressPct: 62,
  };
  const tiers: BonusTier[] = tiersQuery.data ?? [];
  const alerts: RecruiterAlert[] = alertsQuery.data ?? [];
  const followUps: FollowUpTask[] = followUpsQuery.data ?? [];

  /* ── Derived metrics ── */
  const solidLeads = leads.filter((l) => l.status === "solid");
  const thisMonthLeads = leads.filter((l) => l.recruitedAt.startsWith("2026-02"));
  const actualKes = solidLeads.reduce((sum, l) => sum + l.commissionKes, 0) + 500;
  const projectedKes = leads.filter((l) => !l.commissioned).reduce((sum, l) => sum + l.projectedKes, 0);
  const referralActive = referrals.filter((r) => r.status === "active").length;
  const referralEarned = referrals.reduce((sum, r) => sum + r.earningsKes, 0);
  const pendingPayout = payouts.find((p) => p.status === "simulated");
  const loading = leadsQuery.isLoading;

  /* ── Deep-link helpers ── */
  const activeDrawer = urlParams.drawer ?? "";
  const activeModal = urlParams.modal ?? "";

  const openDrawer = (name: DrawerName, extra: Record<string, string> = {}) =>
    setUrlParams({ drawer: name, modal: null, ...extra });
  const openModal = (name: string, extra: Record<string, string> = {}) =>
    setUrlParams({ modal: name, drawer: null, ...extra });
  const closeOverlay = () => setUrlParams({ modal: null, drawer: null });
  const openLead = (leadId: string) => openDrawer("lead", { lead: leadId, tab: "profile" });

  const handleModalRequest = (name: string) => {
    if (name === "go-referrals") {
      onNavigate("/recruiter/referrals");
      return;
    }
    if (name === "go-wallet") {
      onNavigate("/recruiter/wallet");
      return;
    }
    openModal(name);
  };

  /* ── Actions ── */
  const handleNudge = (leadId: string) => openModal("nudge", { lead: leadId });

  const handleNudgeConfirm = async (
    leadId: string,
    leadName: string,
    channel: "whatsapp" | "sms" | "call",
    reason: string
  ) => {
    const res = await recruiterService.nudgeLeadSimulated(leadId, channel);
    pushToast(
      "info",
      `SIMULATED ${channel} follow-up queued`,
      `${leadName} · ref ${res.ref} · reason “${reason.slice(0, 48)}${reason.length > 48 ? "…" : ""}” logged to R-6 Logs.`
    );
  };

  const handleAddLead = (lead: RecruitLead) => {
    setExtraLeads((prev) => [lead, ...prev]);
  };

  const handleWithdraw = (amountKes: number) => {
    pushToast("info", "SIMULATED withdrawal recorded", `${kes(amountKes)} queued to your locked M-Pesa line.`);
  };

  const handleExport = (reason: string) => {
    pushToast("success", "SIMULATED statement generated", `Reason logged: ${reason.slice(0, 60)}…`);
  };

  const handleCompleteFollowUp = (id: string) => {
    setDoneFollowUps((prev) => [...prev, id]);
    pushToast("success", "Follow-up marked done", "Logged with an EAT timestamp (simulated).");
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(draft.referralCode).catch(() => {});
    pushToast("success", "Referral code copied", draft.referralCode);
  };

  return (
    <div className="page-recr-command-center">
      {/* ══ S1 — RECRUITER STATE ══ */}
      <section className="wm-cc-header mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                style={{
                  width: 54,
                  height: 54,
                  background: "rgba(255,176,32,0.18)",
                  color: "var(--brand-accent)",
                  border: "2px solid rgba(255,176,32,0.45)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {memberInitials(draft.fullName || "Recruiter")}
              </div>
              <div className="min-w-0">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span className="wm-rank">
                    <i className="bi bi-stars" />
                    {target.rank} rank
                  </span>
                  <span className="text-white-50 small wm-tabular">
                    {draft.recruiterId ?? "WM-RCT-0412"}
                  </span>
                </div>
                <h3 className="fw-bold mb-1 mt-1 text-white" style={{ fontSize: "1.3rem" }}>
                  {draft.fullName || "Prospective Recruiter"}
                </h3>
                <div className="d-flex align-items-center gap-2 flex-wrap text-white-50 small">
                  <span><i className="bi bi-geo-alt me-1" />{draft.homeCounty || "Nairobi"}</span>
                  <span>·</span>
                  <span>{draft.operatingCounties.slice(0, 3).join(", ") || "Nairobi, Kiambu, Machakos"}</span>
                  <span>·</span>
                  <span className="d-inline-flex align-items-center gap-1">
                    <i className="bi bi-cash-coin" />
                    {draft.commissionModel === "per-head" ? `${kes(500)} per solid head` : `${kes(350)}/mo abroad`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="d-flex align-items-center justify-content-lg-end gap-2 flex-wrap">
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={copyCode}
                title="Copy referral code"
              >
                <i className="bi bi-clipboard-check" />
                {draft.referralCode}
              </button>
              <button type="button" className="wm-btn wm-btn-accent wm-btn-sm" onClick={() => openModal("withdraw")}>
                <i className="bi bi-arrow-up-right-circle" />
                Withdraw
              </button>
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25" onClick={() => onNavigate("/recruiter/settings")}>
                <i className="bi bi-sliders" />
                Profile
              </button>
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25" onClick={() => openModal("rank")}>
                <i className="bi bi-trophy" />
                Ranks
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S2 — KPI ROW (6) ══ */}
      <section aria-labelledby="cc-kpi-heading" className="mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <h2 id="cc-kpi-heading" className="h6 fw-bold mb-0">Cockpit metrics</h2>
          <span className="text-secondary small wm-tabular">
            {target.monthLabel} · updated {relativeTime(draft.lastSavedAt)}
          </span>
        </div>
        {loading ? (
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="col">
                <div className="wm-kpi placeholder-glow">
                  <span className="placeholder col-7" />
                  <span className="placeholder col-5 mt-2 d-block" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
            <KpiTile
              label="Total recruits"
              value={String(leads.length)}
              delta={{ text: `+${thisMonthLeads.length} this month`, tone: "up" }}
              icon="bi-people-fill"
              iconBg="var(--brand-primary-soft)"
              iconFg="var(--brand-primary)"
              onClick={() => onNavigate("/recruiter/recruits")}
            />
            <KpiTile
              label="Solid clients"
              value={String(solidLeads.length)}
              delta={{ text: "job officially acquired", tone: "up" }}
              icon="bi-award-fill"
              iconBg="var(--brand-success-soft)"
              iconFg="var(--brand-success)"
              onClick={() => openDrawer("earnings", { tab: "status" })}
              flash
            />
            <KpiTile
              label="This-month recruits"
              value={String(thisMonthLeads.length)}
              delta={{ text: "Feb 2026 intake", tone: "up" }}
              icon="bi-calendar-plus"
              iconBg="var(--brand-info-soft)"
              iconFg="var(--brand-info)"
              onClick={() => openDrawer("followups")}
            />
            <KpiTile
              label="Projected earnings"
              value={kes(projectedKes)}
              delta={{ text: "pending + active pipeline", tone: "flat" }}
              icon="bi-graph-up-arrow"
              iconBg="var(--brand-primary-soft)"
              iconFg="var(--brand-primary)"
              onClick={() => openDrawer("earnings")}
            />
            <KpiTile
              label="Actual earnings"
              value={kes(actualKes)}
              delta={{ text: "+KES 500 latest vest", tone: "up" }}
              icon="bi-wallet2"
              iconBg="var(--brand-accent-soft)"
              iconFg="#8A5300"
              onClick={() => onNavigate("/recruiter/wallet")}
            />
            <KpiTile
              label="Active referrals"
              value={`${referralActive} / ${referrals.length}`}
              delta={{ text: `${kes(referralEarned)} earned`, tone: "up" }}
              icon="bi-diagram-3-fill"
              iconBg="var(--brand-success-soft)"
              iconFg="var(--brand-secondary)"
              onClick={() => openDrawer("referrals")}
            />
          </div>
        )}
      </section>

      {/* ══ S3 — RECRUITS BY STATUS (KANBAN) ══ */}
      <section aria-labelledby="cc-kanban-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="cc-kanban-heading" className="h6 fw-bold mb-0">Recruits by status</h2>
            <span className="text-secondary small">
              new → inactive → pending → active/onboarded → solid · click a card to open the lead drawer
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("add-recruit")}>
              <i className="bi bi-person-plus-fill" />
              Add recruit
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => onNavigate("/recruiter/recruits")}>
              View all in R-3 →
            </button>
          </div>
        </div>

        {loading ? (
          <div className="wm-kanban">
            {KANBAN_COLUMNS.map((c) => (
              <div key={c.id} className="wm-kanban__col">
                <div className="wm-kanban__head">
                  <span className="placeholder col-6" />
                </div>
                <div className="placeholder col-12" style={{ height: 40, borderRadius: 8 }} />
              </div>
            ))}
          </div>
        ) : (
          <div className="wm-kanban" tabIndex={0} role="region" aria-label="Recruits by status — scrolls sideways">
            {KANBAN_COLUMNS.map((col) => {
              const items = leads.filter((l) => l.status === col.id);
              const color = leadStateColorVar(col.id);
              return (
                <div key={col.id} className="wm-kanban__col">
                  <div className="wm-kanban__head" style={{ borderColor: color }}>
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className="rounded-circle" style={{ width: 8, height: 8, background: color, flex: "0 0 auto" }} />
                      <span className="small fw-semibold">{col.label}</span>
                    </span>
                    <span className="wm-kanban__count" style={{ color }}>{items.length}</span>
                  </div>

                  {items.slice(0, 3).map((lead) => (
                    <div key={lead.id} className="wm-kanban__card" style={{ borderLeftColor: color }}>
                      <div className="d-flex justify-content-between align-items-start gap-1">
                        <button
                          type="button"
                          className="border-0 bg-transparent p-0 text-start flex-grow-1 min-w-0"
                          onClick={() => openLead(lead.id)}
                        >
                          <div className="fw-semibold text-truncate" style={{ fontSize: "0.84rem" }}>{lead.name}</div>
                          <div className="text-secondary text-truncate" style={{ fontSize: "0.72rem" }}>
                            {lead.targetRole}
                          </div>
                        </button>
                        <ActionsMenu
                          ariaLabel={`Actions for ${lead.name}`}
                          items={[
                            { label: "Open lead drawer", icon: "bi-window-sidebar", tone: "primary", onClick: () => openLead(lead.id) },
                            {
                              label: "Nudge WhatsApp (SIM)",
                              icon: "bi-whatsapp",
                              onClick: () => handleNudge(lead.id),
                            },
                            {
                              label: "Copy follow-up pitch",
                              icon: "bi-clipboard",
                              onClick: () => {
                                navigator.clipboard
                                  ?.writeText(`Habari ${lead.name.split(" ")[0]}, quick check on your ${lead.targetRole} application (${lead.id}).`)
                                  .catch(() => {});
                                pushToast("success", "Pitch copied", `Personalised for ${lead.name}.`);
                              },
                            },
                          ]}
                        />
                      </div>
                      <div className="d-flex justify-content-between align-items-center mt-1 gap-2">
                        <span className="text-secondary wm-tabular text-nowrap" style={{ fontSize: "0.7rem" }}>{lead.county}</span>
                        {lead.commissioned ? (
                          <MoneyBadge amount={lead.commissionKes} tone="positive" />
                        ) : (
                          <span className="text-secondary wm-tabular text-nowrap" style={{ fontSize: "0.7rem" }}>
                            proj {kes(lead.projectedKes)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {items.length > 3 && (
                    <button
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm w-100"
                      onClick={() => onNavigate("/recruiter/recruits")}
                    >
                      +{items.length - 3} more →
                    </button>
                  )}
                  {items.length === 0 && (
                    <div className="text-secondary small text-center py-3">No leads in this stage</div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2 mt-3">
          {(["new", "inactive", "pending", "active", "onboarded", "solid"] as LeadStatus[]).map((s) => (
            <LeadStatusChip key={s} status={s} />
          ))}
        </div>
      </section>

      {/* ══ S4 — EARNINGS PANEL ══ */}
      <section aria-labelledby="cc-earnings-heading" className="mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <div>
            <h2 id="cc-earnings-heading" className="h6 fw-bold mb-0">Earnings: projected vs actual</h2>
            <span className="text-secondary small">os-draw curve · os-draw on mount · reduced-motion safe</span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("curve")}>
              <i className="bi bi-graph-up" />
              Expand curve
            </button>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("earnings")}>
              <i className="bi bi-window-sidebar" />
              Deep-dive drawer
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => onNavigate("/recruiter/wallet")}>
              R-4 Wallet →
            </button>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-xl-8">
            <div className="wm-card p-3 p-md-4 h-100">
              {curve.length === 0 ? (
                <div className="wm-card-muted p-4 text-center text-secondary small wm-tabular">
                  <span className="spinner-border spinner-border-sm text-primary me-2" />
                  Loading earnings curve (simulated 320–520ms latency)…
                </div>
              ) : (
                <EarningsCurve points={curve} height={220} />
              )}
              <div className="wm-legend mt-2">
                <span className="d-inline-flex align-items-center gap-2">
                  <span className="wm-legend__swatch" style={{ background: "var(--brand-accent)" }} /> Actual credited
                </span>
                <span className="d-inline-flex align-items-center gap-2">
                  <span className="wm-legend__swatch wm-legend__swatch--dashed" /> Projected
                </span>
                <span className="ms-auto wm-tabular small">
                  YTD actual <strong className="text-success">{kes(actualKes)}</strong> · projected{" "}
                  <strong className="text-primary">{kes(projectedKes)}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className="d-flex flex-column gap-3 h-100">
              <div className="wm-card p-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="fw-bold small text-uppercase text-secondary">Pending payouts</span>
                  <SimulatedBadge label="Cycle" />
                </div>
                {pendingPayout ? (
                  <div className="wm-card-muted p-2 rounded-3 d-flex justify-content-between align-items-center">
                    <div className="min-w-0">
                      <div className="fw-semibold small wm-tabular">{pendingPayout.ref}</div>
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                        {pendingPayout.channel.toUpperCase()} · {pendingPayout.destination}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm"
                      onClick={() => openModal("payout", { payout: pendingPayout.id })}
                    >
                      <MoneyBadge amount={pendingPayout.amountKes} tone="positive" />
                    </button>
                  </div>
                ) : (
                  <div className="text-secondary small">No pending payouts — all cycles settled.</div>
                )}
                <div className="d-flex justify-content-between align-items-center mt-2 small">
                  <span className="text-secondary">Next payout</span>
                  <span className="wm-tabular fw-semibold">{fmtDate(target.nextPayoutDate, true)}</span>
                </div>
              </div>

              <CommissionBreakdown
                selectedModel={draft.commissionModel}
                solidCount={solidLeads.length}
                abroadActiveCount={leads.filter((l) => l.targetRegion !== "local" && (l.status === "solid" || l.status === "onboarded")).length}
                referralActiveClients={referrals.filter((r) => r.status === "active").reduce((s, r) => s + r.activeClientsBrought, 0)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ══ S5 + S6 — REFERRALS & TARGETS ══ */}
      <div className="row g-3 mb-4">
        <section className="col-12 col-xl-7" aria-labelledby="cc-referrals-heading">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="cc-referrals-heading" className="h6 fw-bold mb-0">Referral network</h2>
                <span className="text-secondary small">KES 50 per active client brought by referred recruiters</span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn-accent wm-btn-sm" onClick={() => openModal("refer")}>
                  <i className="bi bi-share-fill" />
                  Refer someone
                </button>
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("referrals")}>
                  Network →
                </button>
              </div>
            </div>

            <div className="d-flex flex-column">
              {referrals.slice(0, 6).map((r) => (
                <div key={r.id} className="wm-ref-row">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <span
                      className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                      style={{
                        width: 30,
                        height: 30,
                        background: r.status === "active" ? "var(--brand-success-soft)" : "var(--surface-2)",
                        color: r.status === "active" ? "var(--brand-success)" : "var(--text-tertiary)",
                        fontSize: "0.7rem",
                      }}
                    >
                      {memberInitials(r.referredName)}
                    </span>
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{r.referredName}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.7rem" }}>
                        {r.id} · {r.county} · {maskPhone(r.phone)}
                      </div>
                    </div>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <MoneyBadge amount={r.earningsKes} tone={r.status === "active" ? "positive" : "projected"} />
                    <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>
                      {r.activeClientsBrought} active client{r.activeClientsBrought === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm mt-2" onClick={() => onNavigate("/recruiter/referrals")}>
              Open full R-5 Referrals page →
            </button>
          </div>
        </section>

        <section className="col-12 col-xl-5" aria-labelledby="cc-quota-heading">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="cc-quota-heading" className="h6 fw-bold mb-0">Targets & quota</h2>
                <span className="text-secondary small">{target.monthLabel} cycle · EAT</span>
              </div>
              <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("quota")}>
                <i className="bi bi-trophy" />
                Details
              </button>
            </div>

            <div className="d-flex align-items-center gap-3 mb-3">
              <ProgressRing
                value={Math.round((target.achievedRecruits / target.targetRecruits) * 100)}
                size={84}
                stroke={8}
                color="var(--brand-accent)"
                trackColor="var(--surface-3)"
              />
              <div className="min-w-0">
                <div className="fw-bold">
                  {target.achievedRecruits} / {target.targetRecruits} solid recruits
                </div>
                <div className="text-secondary small">
                  {Math.max(0, target.targetRecruits - target.achievedRecruits)} more to hit quota
                </div>
                <div className="d-flex gap-2 flex-wrap mt-1 small">
                  <span>Target <MoneyBadge amount={target.targetKes} /></span>
                  <span>Actual <MoneyBadge amount={target.actualKes} tone="positive" /></span>
                </div>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              {tiers.slice(0, 4).map((tier) => {
                const reached = target.achievedRecruits >= tier.recruits;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    className={`wm-tier ${reached ? "is-reached" : ""}`}
                    onClick={() => openModal("tier", { tier: tier.id })}
                  >
                    <span className="fw-semibold text-truncate">{tier.label}</span>
                    <span className="d-flex align-items-center gap-2 flex-shrink-0">
                      <MoneyBadge amount={tier.bonusKes} tone={reached ? "positive" : "projected"} />
                      <i className={`bi ${reached ? "bi-check-circle-fill text-success" : "bi-lock text-secondary"}`} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <div className="d-flex justify-content-between align-items-center mb-1 small">
                <span className="text-secondary">Rank progress</span>
                <span className="wm-tabular fw-semibold">{target.rankProgressPct}%</span>
              </div>
              <div className="progress" style={{ height: 7, background: "var(--surface-3)" }}>
                <div className="progress-bar" style={{ width: `${target.rankProgressPct}%`, background: "var(--brand-primary)" }} />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ══ S7 — ALERTS ══ */}
      <section aria-labelledby="cc-alerts-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="cc-alerts-heading" className="h6 fw-bold mb-0">Alerts</h2>
            <span className="text-secondary small">Commission credits, solid turns, blocked requests & follow-up nudges</span>
          </div>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("alerts")}>
            <i className="bi bi-bell" />
            View all ({alerts.length})
          </button>
        </div>

        {alertsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="wm-alert placeholder-glow" style={{ height: 58 }} />
            ))}
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {alerts.slice(0, 5).map((alert, idx) => {
              const style = ALERT_STYLE[alert.tone];
              return (
                <button
                  key={alert.id}
                  type="button"
                  className={`wm-alert ${style.className} ${idx === 0 ? "wm-flash-received" : ""}`}
                  onClick={() => {
                    if (alert.leadId) openLead(alert.leadId);
                    else pushToast("info", alert.title, alert.detail);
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
        )}
      </section>

      {/* ══ S8 — QUICK ACTIONS ══ */}
      <section aria-labelledby="cc-quick-heading">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <h2 id="cc-quick-heading" className="h6 fw-bold mb-0">Quick actions</h2>
          <span className="text-secondary small">Every control navigates to a real route or fires a visible, simulated action</span>
        </div>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-3">
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => openModal("add-recruit")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
                <i className="bi bi-person-plus-fill" />
              </span>
              <span className="fw-bold small">Add recruit (R-3 wizard)</span>
              <span className="text-secondary small">
                Open the 3-step ADD-RECRUIT wizard and register a Kenyan lead straight into the pipeline.
              </span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => openModal("refer")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-accent-soft)", color: "#8A5300" }}>
                <i className="bi bi-share-fill" />
              </span>
              <span className="fw-bold small">Refer someone</span>
              <span className="text-secondary small">
                Invite a new ground recruiter with your WM-REF code — KES 50 per active client they bring.
              </span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => onNavigate("/recruiter/wallet")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-success-soft)", color: "var(--brand-success)" }}>
                <i className="bi bi-wallet2" />
              </span>
              <span className="fw-bold small">View wallet (R-4)</span>
              <span className="text-secondary small">
                See projected vs actual KES, LOCKED settlement details, payouts and the withdraw wizard.
              </span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => openDrawer("followups")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-info-soft)", color: "var(--brand-info)" }}>
                <i className="bi bi-list-check" />
              </span>
              <span className="fw-bold small">Follow-up queue</span>
              <span className="text-secondary small">
                Work the overdue / today / upcoming buckets and queue simulated WhatsApp, SMS or call nudges.
              </span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => openModal("withdraw")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-navy)", color: "var(--brand-accent)" }}>
                <i className="bi bi-shield-lock" />
              </span>
              <span className="fw-bold small">Withdraw (PIN + 2FA)</span>
              <span className="text-secondary small">
                Authorise a simulated M-Pesa B2C payout with your 4-digit wallet PIN and a 6-digit OTP.
              </span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => openModal("export")}>
              <span className="wm-quick__icon" style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
                <i className="bi bi-file-earmark-arrow-down" />
              </span>
              <span className="fw-bold small">Export earnings statement</span>
              <span className="text-secondary small">
                Generate a KES-denominated cycle statement with an audited reason (SIMULATED file).
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ── Deep-linkable overlays ── */}
      <CommandCenterDrawers
        activeDrawer={activeDrawer}
        urlParams={urlParams}
        setUrlParams={setUrlParams}
        onClose={closeOverlay}
        leads={leads}
        alerts={alerts}
        followUps={followUps}
        commissions={commissions}
        payouts={payouts}
        referrals={referrals}
        curve={curve}
        target={target}
        tiers={tiers}
        onOpenModal={handleModalRequest}
        onNudge={handleNudge}
        onCompleteFollowUp={handleCompleteFollowUp}
        doneFollowUps={doneFollowUps}
      />

      <CommandCenterModals
        activeModal={activeModal}
        urlParams={urlParams}
        onClose={closeOverlay}
        leads={leads}
        payouts={payouts}
        tiers={tiers}
        target={target}
        curve={curve}
        availableKes={actualKes + 350}
        onAddLead={handleAddLead}
        onRefer={(payload) =>
          pushToast(
            "info",
            "SIMULATED referral invite queued",
            `${payload.name} · ${payload.channel} · KES 50 per active client they bring.`
          )
        }
        onNudgeConfirm={handleNudgeConfirm}
        onWithdraw={handleWithdraw}
        onExport={handleExport}
        onNavigate={(r) => onNavigate(r)}
      />

      <SosInfoModal open={activeModal === "sos-info"} onClose={closeOverlay} />
    </div>
  );
}
