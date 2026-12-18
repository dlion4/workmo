/**
 * WORKMO · AD-10 overlay cluster — every drawer/wizard/confirm is
 * deep-linkable via search params (back closes, reload restores).
 * RBAC: unauthorized actions are hidden, never disabled.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearch } from "@/admin-dashboard/router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "@/admin-dashboard/router";
import type { AdSearch, PayChannel } from "@/admin-dashboard/lib/types";
import { fmtDate, fmtDateTime, kes, maskPhone, relativeTime } from "@/admin-dashboard/lib/format";
import { useOverlayNav } from "@/admin-dashboard/lib/hooks";
import { payableOf, queueOf, useData, useRole } from "@/admin-dashboard/state/store";
import { CHANNEL_META, COSIGNERS, COUNTIES, DEMO_2FA, REGIONS } from "@/admin-dashboard/data/mock";
import type { Commission, Recruiter } from "@/admin-dashboard/data/mock";
import {
  Avatar, COMMISSION_STATUS, ConfirmFlow, Drawer, Empty, LEAD_STATUS, Modal, PAYOUT_STATUS,
  RECRUITER_STATUS, StatusBadge, Steps, useToast,
} from "@/admin-dashboard/components/ui";
import { EngineChart } from "./AdminRecruiters";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";

function useAdSearch(): AdSearch {
  return useSearch({ strict: false }) as AdSearch;
}

function useSwap() {
  const navigate = useNavigate();
  return (patch: Partial<AdSearch>) =>
    void navigate({ to: "/admin/recruiters", search: () => ({ ...patch }) });
}

export default function OverlayHost() {
  const search = useAdSearch();
  return (
    <>
      <RecruiterDrawer />
      <RecruitDrawer />
      <PayoutDrawer />
      <CommissionDrawer />
      <OnboardWizard />
      <PayoutWizard />
      <ExportWizard />
      <EditRecruiterModal />
      <ModelChangeModal />
      <SinglePayModal />
      <ConfirmHost />
      {/* param presence markers (deep-link restore) */}
      <span className="d-none" data-overlay={JSON.stringify(search)} />
    </>
  );
}

/* ================= S3 · Recruiter detail drawer ================= */

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "recruits", label: "Recruits" },
  { id: "earnings", label: "Earnings" },
  { id: "referrals", label: "Referrals" },
  { id: "payouts", label: "Payouts" },
  { id: "audit", label: "Audit" },
] as const;

function RecruiterDrawer() {
  const search = useAdSearch();
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const swap = useSwap();
  const r = db.recruiters.find((x) => x.id === search.recruiter);
  const tab = (TABS.some((t) => t.id === search.tab) ? search.tab : "profile") as (typeof TABS)[number]["id"];
  const open = !!search.recruiter && !!r;
  if (!r) return <Drawer open={false} onClose={() => nav.close("recruiter")} label="Recruiter" />;

  const recruits = db.recruits.filter((l) => l.recruiterId === r.id);
  const commissions = db.commissions.filter((c) => c.recruiterId === r.id);
  const referrals = db.referrals.filter((f) => f.referrerId === r.id);
  const payouts = db.payouts.filter((p) => p.recipients.some((x) => x.recruiterId === r.id));
  const audit = db.audit.filter((a) => a.entityId === r.id || a.entity === r.name);
  const payable = payableOf(db, r.id);

  return (
    <Drawer open={open} onClose={() => nav.close("recruiter", "tab")} label={`Recruiter ${r.name}`} large>
      <div className="wm-drawer-head">
        <div className="d-flex align-items-center gap-3">
          <Avatar name={r.name} size="lg" />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="h5 fw-bold mb-0">{r.name}</h2>
              <StatusBadge meta={RECRUITER_STATUS[r.status]} />
            </div>
            <div className="wm-cell-sub">{r.id} · {r.region} ({r.county}) · {maskPhone(r.phone)}</div>
            <div className="wm-cell-sub">
              {r.model === "per-head"
                ? <span className="wm-badge wm-badge--outline-gold me-1">per-head · 500 KES</span>
                : <span className="wm-badge wm-badge--purple me-1">recurring · {kes(r.rateKes)}/mo</span>}
              <span className="wm-code">{r.referralCode}</span>
            </div>
          </div>
          <button className="btn-close" aria-label="Close drawer" onClick={() => nav.close("recruiter", "tab")} />
        </div>
        {r.statusNote && (
          <div className={`wm-drawer-note ${r.status === "pending" ? "wm-drawer-note--gold" : r.status === "frozen" ? "wm-drawer-note--blue" : "wm-drawer-note--red"}`}>
            <i className={`bi ${r.status === "pending" ? "bi-hourglass-split" : r.status === "frozen" ? "bi-snow2" : "bi-slash-circle"}`} />
            {r.statusNote}
          </div>
        )}
        <div className="wm-tabs mt-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`wm-tab ${tab === t.id ? "is-active" : ""}`}
              onClick={() => nav.replace({ tab: t.id })}
            >
              {t.label}
              {t.id === "recruits" && <span className="wm-badge wm-badge--slate">{recruits.length}</span>}
              {t.id === "audit" && <span className="wm-badge wm-badge--slate">{audit.length}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        {tab === "profile" && (
          <div className="d-grid" style={{ gap: 16 }}>
            <div className="wm-mini-kpis">
              <div><strong>{r.recruits}</strong><span>recruits</span></div>
              <div><strong>{r.solid}</strong><span>solid</span></div>
              <div><strong>{r.activeAbroad}</strong><span>abroad-active</span></div>
              <div><strong>{kes(payable)}</strong><span>payable</span></div>
              <div><strong>{kes(r.paidKes)}</strong><span>paid all-time</span></div>
            </div>
            <dl className="wm-def">
              <dt>Phone</dt><dd>{maskPhone(r.phone)}</dd>
              <dt>County</dt><dd>{r.county} · {r.region} region</dd>
              <dt>Joined</dt><dd>{fmtDate(r.joinedAt)}</dd>
              <dt>Last activity</dt><dd>{relativeTime(r.lastActivity)}</dd>
              <dt>Response time</dt><dd>{r.responseHrs > 0 ? `${r.responseHrs}h average` : "—"}</dd>
              <dt>Solid rate</dt><dd>{r.solidRate}% ({r.solid}/{r.recruits || 0})</dd>
              <dt>Payment form</dt><dd>{r.paymentForm === "instant" ? "Instant on solid" : "Monthly cycle"}</dd>
              <dt>Pay channel</dt><dd>{CHANNEL_META[r.payChannel].label}</dd>
              <dt>Pay detail</dt><dd>{r.payDetail}</dd>
              <dt>Referral code</dt><dd><span className="wm-code">{r.referralCode}</span></dd>
            </dl>
            <div className="wm-lock-note">
              <i className="bi bi-lock-fill" />
              <span>Payment details are locked. Changes run through a Change Request (reason + OTP + admin approval) — old channel stays active until approved.</span>
            </div>
          </div>
        )}
        {tab === "recruits" && (
          recruits.length === 0 ? (
            <Empty icon="bi-person-plus" title="No recruits yet" sub="Recruits appear here the moment the recruiter registers a lead." />
          ) : (
            <div className="d-grid" style={{ gap: 8 }}>
              {recruits.map((l) => (
                <button key={l.id} className="wm-list-row" onClick={() => swap({ recruit: l.id })}>
                  <Avatar name={l.name} size="sm" />
                  <span className="wm-list-main">
                    <span className="fw-semibold d-block" style={{ fontSize: "0.85rem" }}>{l.name}</span>
                    <span className="wm-cell-sub d-block">{l.targetJob} · {fmtDate(l.recruitedAt)}</span>
                  </span>
                  <StatusBadge meta={LEAD_STATUS[l.status]} />
                  {l.commissioned && <span className="wm-num fw-semibold" style={{ fontSize: "0.8rem" }}>{kes(l.commissionKes)}</span>}
                  <i className="bi bi-chevron-right wm-cell-sub" />
                </button>
              ))}
            </div>
          )
        )}
        {tab === "earnings" && (
          <div className="d-grid" style={{ gap: 14 }}>
            <div className="d-flex align-items-center gap-3">
              <span className="wm-legend"><span className="wm-legend-swatch wm-legend-swatch--gold" /> Projected</span>
              <span className="wm-legend"><span className="wm-legend-swatch wm-legend-swatch--blue" /> Actual</span>
              <span className="ms-auto wm-section-sub">last 7 weeks</span>
            </div>
            <EngineChart r={r} height={200} />
            <div className="wm-section-sub fw-semibold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Commission history
            </div>
            {commissions.length === 0 && <Empty icon="bi-cash-coin" title="No commissions yet" />}
            {commissions.map((c) => (
              <button key={c.id} className="wm-list-row" onClick={() => swap({ commission: c.id })}>
                <span className="wm-list-main">
                  <span className="fw-semibold d-block" style={{ fontSize: "0.83rem" }}>{c.id}</span>
                  <span className="wm-cell-sub d-block">{c.recruitName}</span>
                </span>
                <StatusBadge meta={COMMISSION_STATUS[c.status]} />
                <span className="wm-num fw-semibold" style={{ fontSize: "0.82rem" }}>{kes(c.amountKes)}</span>
              </button>
            ))}
          </div>
        )}
        {tab === "referrals" && (
          referrals.length === 0 ? (
            <Empty icon="bi-share" title="No referrals" sub="This recruiter hasn't referred another recruiter yet." />
          ) : (
            <div className="d-grid" style={{ gap: 8 }}>
              {referrals.map((f) => (
                <div key={f.id} className="wm-list-row">
                  <span className="wm-list-main">
                    <span className="fw-semibold d-block" style={{ fontSize: "0.85rem" }}>{f.referredName}</span>
                    <span className="wm-cell-sub d-block">{f.id} · since {fmtDate(f.since)} · {f.activeClients} active clients</span>
                  </span>
                  <span className="wm-num fw-semibold" style={{ fontSize: "0.82rem" }}>{f.earningsKes > 0 ? kes(f.earningsKes) : "—"}</span>
                  {f.status === "active" ? <span className="wm-badge wm-badge--green">Active</span> : <span className="wm-badge wm-badge--slate">Paused</span>}
                </div>
              ))}
              <div className="wm-lock-note"><i className="bi bi-info-circle" /><span>50 KES per active client · recurring while the client stays active · attribution locked at referral.</span></div>
            </div>
          )
        )}
        {tab === "payouts" && (
          payouts.length === 0 ? (
            <Empty icon="bi-send-check" title="No payouts yet" sub="Settled payout runs including this recruiter will appear here." />
          ) : (
            <div className="d-grid" style={{ gap: 8 }}>
              {payouts.map((p) => {
                const mine = p.recipients.find((x) => x.recruiterId === r.id);
                return (
                  <button key={p.id} className="wm-list-row" onClick={() => swap({ payout: p.id })}>
                    <span className="wm-list-main">
                      <span className="fw-semibold d-block" style={{ fontSize: "0.85rem" }}>{p.id}</span>
                      <span className="wm-cell-sub d-block">{fmtDateTime(p.date)} · {CHANNEL_META[p.channel].label.split("·")[0]}</span>
                    </span>
                    <StatusBadge meta={PAYOUT_STATUS[p.status]} />
                    <span className="wm-num fw-semibold" style={{ fontSize: "0.82rem" }}>{kes(mine?.amountKes ?? 0)}</span>
                  </button>
                );
              })}
            </div>
          )
        )}
        {tab === "audit" && (
          audit.length === 0 ? (
            <Empty icon="bi-shield-check" title="No audit entries" sub="Actions on this recruiter land here, immutable." />
          ) : (
            <ul className="wm-timeline">
              {audit.map((a) => (
                <li key={a.id} className={a.action.includes("claw") || a.action.includes("failed") ? "is-red" : a.action.includes("approved") || a.action.includes("settled") ? "is-green" : a.action.includes("model") ? "is-gold" : ""}>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <code className="wm-audit-action">{a.action}</code>
                    <span className="wm-cell-sub">{fmtDateTime(a.at)}</span>
                  </div>
                  {a.before && a.after && (
                    <div className="wm-audit-diff mt-1">
                      <span className="wm-diff-chip wm-diff-chip--before">{a.before}</span>
                      <i className="bi bi-arrow-right wm-cell-sub" />
                      <span className="wm-diff-chip wm-diff-chip--after">{a.after}</span>
                    </div>
                  )}
                  {a.reason && <div className="wm-cell-sub mt-1">{a.reason}</div>}
                  <div className="wm-cell-sub mt-1">{a.actor} · {a.role} · <span className="wm-code">{a.ip}</span></div>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
      <div className="wm-drawer-foot d-flex align-items-center gap-2 flex-wrap">
        {can("payout.run") && payable > 0 && r.status !== "frozen" && (
          <button className="btn wm-btn-accent btn-sm px-3" onClick={() => nav.open({ wizard: "payout", for: r.id })}>
            <i className="bi bi-cash-coin me-1" /> Pay {kes(payable)}
          </button>
        )}
        {can("recruiters.edit") && (
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ edit: r.id })}>
            <i className="bi bi-pencil-square me-1" /> Edit
          </button>
        )}
        {can("recruiters.model") && (
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ confirm: `model:${r.id}` })}>
            <i className="bi bi-arrow-left-right me-1" /> Model
          </button>
        )}
        {can("recruiters.approve") && r.status === "pending" && (
          <button className="btn wm-btn-primary btn-sm px-3" onClick={() => nav.open({ confirm: `approve:${r.id}` })}>
            <i className="bi bi-check2-circle me-1" /> Approve
          </button>
        )}
        {can("recruiters.freeze") && r.status === "active" && (
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ confirm: `freeze:${r.id}` })}>
            <i className="bi bi-snow2 me-1" /> Freeze
          </button>
        )}
        {can("recruiters.freeze") && (r.status === "frozen" || r.status === "suspended") && (
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ confirm: `unfreeze:${r.id}` })}>
            <i className="bi bi-sun me-1" /> Reinstate
          </button>
        )}
        {can("recruiters.remove") && r.status !== "pending" && (
          <button className="btn wm-btn-danger btn-sm px-3 ms-auto" onClick={() => nav.open({ confirm: `remove:${r.id}` })}>
            <i className="bi bi-trash3 me-1" /> Remove
          </button>
        )}
      </div>
    </Drawer>
  );
}

/* ================= Recruit drawer ================= */

const LEAD_STEPS = ["new", "pending", "active", "onboarded", "solid"] as const;

function RecruitDrawer() {
  const search = useAdSearch();
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const swap = useSwap();
  const toast = useToast();
  const l = db.recruits.find((x) => x.id === search.recruit);
  const open = !!search.recruit && !!l;
  if (!l) return <Drawer open={false} onClose={() => nav.close("recruit")} label="Recruit" />;
  const recruiter = db.recruiters.find((r) => r.id === l.recruiterId);
  const stepIdx = LEAD_STEPS.indexOf(l.status as (typeof LEAD_STEPS)[number]);

  return (
    <Drawer open={open} onClose={() => nav.close("recruit")} label={`Recruit ${l.name}`}>
      <div className="wm-drawer-head">
        <div className="d-flex align-items-center gap-3">
          <Avatar name={l.name} size="lg" />
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="h5 fw-bold mb-0">{l.name}</h2>
              <StatusBadge meta={LEAD_STATUS[l.status]} />
            </div>
            <div className="wm-cell-sub">{l.id} · {l.county} · {maskPhone(l.phone)}</div>
          </div>
          <button className="btn-close" aria-label="Close drawer" onClick={() => nav.close("recruit")} />
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <div className="wm-section-sub fw-semibold mb-2" style={{ fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Status machine
        </div>
        <div className="wm-states">
          {LEAD_STEPS.map((s, i) => (
            <div key={s} className={`wm-state ${i < stepIdx ? "is-done" : ""} ${i === stepIdx ? "is-current" : ""}`}>
              <span className="wm-state-dot">{i < stepIdx ? <i className="bi bi-check-lg" /> : i + 1}</span>
              <span className="wm-state-label">{LEAD_STATUS[s].label.split("·")[0]}</span>
            </div>
          ))}
        </div>
        <dl className="wm-def mt-4">
          <dt>Target job</dt><dd>{l.targetJob}</dd>
          <dt>Recruited</dt><dd>{fmtDate(l.recruitedAt)} · {relativeTime(l.recruitedAt)}</dd>
          <dt>Recruiter</dt>
          <dd>
            <button className="wm-link-cell" onClick={() => swap({ recruiter: l.recruiterId })}>
              {recruiter?.name ?? l.recruiterId}
            </button>
          </dd>
          <dt>Commission</dt>
          <dd>
            {l.commissioned
              ? <><span className="wm-num fw-semibold">{kes(l.commissionKes)}</span> <span className="wm-cell-sub">credited · pending settlement</span></>
              : <span className="wm-cell-sub">not yet — credits on solid ({recruiter?.model === "per-head" ? "500 KES" : `${kes(recruiter?.rateKes ?? 300)}/mo recurring`})</span>}
          </dd>
        </dl>
        {l.status === "solid" && (
          <div className="wm-lock-note mt-3" style={{ background: "rgba(22,163,74,0.07)", borderColor: "rgba(22,163,74,0.3)" }}>
            <i className="bi bi-award-fill" style={{ color: "var(--status-success)" }} />
            <span><strong>Solid</strong> — officially acquired the job. Commission engine has credited {recruiter?.name}.</span>
          </div>
        )}
      </div>
      <div className="wm-drawer-foot d-flex align-items-center gap-2 flex-wrap">
        {can("commissions.approve") && l.status !== "solid" && (
          <button className="btn wm-btn-accent btn-sm px-3" onClick={() => nav.open({ confirm: `solid:${l.id}` })}>
            <i className="bi bi-award me-1" /> Mark solid · credit commission
          </button>
        )}
        <button
          className="btn wm-btn-ghost btn-sm px-3"
          onClick={() => toast.push({ tone: "info", title: "WhatsApp thread opened", msg: `${l.name} · ${maskPhone(l.phone)} — outbound via WhatsApp Cloud API (SIMULATED)` })}
        >
          <i className="bi bi-whatsapp me-1" /> Message
        </button>
        <Link to="/admin/applications" className="btn wm-btn-ghost btn-sm px-3">
          <i className="bi bi-file-earmark-text me-1" /> Application (AD-4)
        </Link>
      </div>
    </Drawer>
  );
}

/* ================= Payout drawer ================= */

function PayoutDrawer() {
  const search = useAdSearch();
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const swap = useSwap();
  const p = db.payouts.find((x) => x.id === search.payout);
  const open = !!search.payout && !!p;
  if (!p) return <Drawer open={false} onClose={() => nav.close("payout")} label="Payout" />;

  return (
    <Drawer open={open} onClose={() => nav.close("payout")} label={`Payout ${p.id}`}>
      <div className="wm-drawer-head">
        <div className="d-flex align-items-center gap-3">
          <div className={`wm-history-icon ${p.status === "failed" ? "wm-history-icon--red" : p.status === "processing" ? "wm-history-icon--blue" : "wm-history-icon--green"}`} style={{ width: 44, height: 44, fontSize: "1.2rem" }}>
            <i className={`bi ${CHANNEL_META[p.channel].icon}`} />
          </div>
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="h5 fw-bold mb-0">{p.id}</h2>
              <StatusBadge meta={PAYOUT_STATUS[p.status]} />
            </div>
            <div className="wm-cell-sub">{fmtDateTime(p.date)} · {CHANNEL_META[p.channel].label}</div>
          </div>
          <button className="btn-close" aria-label="Close drawer" onClick={() => nav.close("payout")} />
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Total</dt><dd className="wm-num fw-semibold">{kes(p.totalKes)}</dd>
          <dt>Recipients</dt><dd>{p.recipients.length} recruiters · {p.items} commission items</dd>
          <dt>Reference</dt><dd><span className="wm-code">{p.ref}</span></dd>
          <dt>Channel</dt><dd>{CHANNEL_META[p.channel].label} · {CHANNEL_META[p.channel].eta}</dd>
          <dt>Ledger</dt><dd>debit Commissions Expense · credit {p.channel === "mpesa" ? "M-Pesa B2C float" : p.channel === "bank" ? "Bank settlement" : "Recruiter wallet pool"}</dd>
        </dl>
        {p.note && (
          <div className={`wm-drawer-note ${p.status === "failed" ? "wm-drawer-note--red" : "wm-drawer-note--blue"}`}>
            <i className={`bi ${p.status === "failed" ? "bi-exclamation-triangle" : "bi-info-circle"}`} /> {p.note}
          </div>
        )}
        <div className="wm-section-sub fw-semibold mt-4 mb-2" style={{ fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Recipients
        </div>
        <div className="d-grid" style={{ gap: 8 }}>
          {p.recipients.map((rec) => (
            <button key={rec.recruiterId} className="wm-list-row" onClick={() => swap({ recruiter: rec.recruiterId })}>
              <Avatar name={rec.name} size="sm" />
              <span className="wm-list-main">
                <span className="fw-semibold d-block" style={{ fontSize: "0.85rem" }}>{rec.name}</span>
                <span className="wm-cell-sub d-block">{CHANNEL_META[rec.channel].label.split("·")[0]} · {rec.detail}</span>
              </span>
              <span className="wm-num fw-semibold" style={{ fontSize: "0.83rem" }}>{kes(rec.amountKes)}</span>
            </button>
          ))}
        </div>
        {p.commissionIds.length > 0 && (
          <>
            <div className="wm-section-sub fw-semibold mt-4 mb-2" style={{ fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Commission items
            </div>
            <div className="d-flex flex-wrap gap-2">
              {p.commissionIds.map((cid) => {
                const c = db.commissions.find((x) => x.id === cid);
                return (
                  <button key={cid} className="wm-chip" onClick={() => c && swap({ commission: cid })}>
                    <i className="bi bi-receipt" /> {cid}{c ? ` · ${kes(c.amountKes)}` : ""}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      {p.status === "failed" && can("payout.run") && (
        <div className="wm-drawer-foot">
          <button className="btn wm-btn-danger btn-sm w-100" onClick={() => nav.open({ confirm: `retry:${p.id}` })}>
            <i className="bi bi-arrow-clockwise me-1" /> Retry payout run
          </button>
        </div>
      )}
    </Drawer>
  );
}

/* ================= Commission drawer ================= */

function CommissionDrawer() {
  const search = useAdSearch();
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const swap = useSwap();
  const c = db.commissions.find((x) => x.id === search.commission);
  const open = !!search.commission && !!c;
  if (!c) return <Drawer open={false} onClose={() => nav.close("commission")} label="Commission" />;
  const recruiter = db.recruiters.find((r) => r.id === c.recruiterId);

  return (
    <Drawer open={open} onClose={() => nav.close("commission")} label={`Commission ${c.id}`}>
      <div className="wm-drawer-head">
        <div className="d-flex align-items-center gap-3">
          <div className="wm-kpi-icon wm-kpi-icon--gold" style={{ width: 44, height: 44, fontSize: "1.2rem" }}>
            <i className="bi bi-cash-coin" />
          </div>
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h2 className="h5 fw-bold mb-0">{c.id}</h2>
              <StatusBadge meta={COMMISSION_STATUS[c.status]} />
            </div>
            <div className="wm-cell-sub">{fmtDateTime(c.date)} · {relativeTime(c.date)}</div>
          </div>
          <button className="btn-close" aria-label="Close drawer" onClick={() => nav.close("commission")} />
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <div className="wm-commission-amount">
          <span className="wm-num">{kes(c.amountKes)}</span>
          <span className="wm-cell-sub">
            {c.trigger === "solid" ? "per-head credit · recruit turned solid" : c.trigger === "recurring" ? "monthly recurring credit" : "referral credit · 50 KES / active client"}
          </span>
        </div>
        <dl className="wm-def mt-3">
          <dt>Recruiter</dt>
          <dd><button className="wm-link-cell" onClick={() => swap({ recruiter: c.recruiterId })}>{recruiter?.name ?? c.recruiterId}</button></dd>
          <dt>Detail</dt><dd>{c.recruitName}</dd>
          <dt>Trigger</dt>
          <dd>
            {c.trigger === "solid" ? <span className="wm-badge wm-badge--green"><i className="bi bi-award" /> Solid · head</span>
              : c.trigger === "recurring" ? <span className="wm-badge wm-badge--purple"><i className="bi bi-arrow-repeat" /> Recurring</span>
              : <span className="wm-badge wm-badge--blue"><i className="bi bi-share" /> Referral</span>}
          </dd>
          <dt>Source ref</dt><dd><span className="wm-code">{c.ref}</span></dd>
          {c.payoutId && (
            <>
              <dt>Payout</dt>
              <dd><button className="wm-link-cell" onClick={() => swap({ payout: c.payoutId! })}>{c.payoutId} · {c.ref !== c.payoutId ? <span className="wm-code">{c.ref}</span> : null}</button></dd>
            </>
          )}
        </dl>
        {c.note && <div className="wm-drawer-note wm-drawer-note--red mt-3"><i className="bi bi-arrow-counterclockwise" /> {c.note}</div>}
      </div>
      <div className="wm-drawer-foot d-flex gap-2">
        {can("commissions.approve") && c.status === "pending" && (
          <button className="btn wm-btn-primary btn-sm px-3" onClick={() => nav.open({ confirm: `approvecom:${c.id}` })}>
            <i className="bi bi-check2-circle me-1" /> Approve
          </button>
        )}
        {can("payout.run") && (c.status === "pending" || c.status === "approved") && (
          <button className="btn wm-btn-accent btn-sm px-3" onClick={() => nav.open({ pay: c.id })}>
            <i className="bi bi-send-check me-1" /> Pay now
          </button>
        )}
        {can("commissions.approve") && c.status === "paid" && (
          <button className="btn wm-btn-danger btn-sm px-3" onClick={() => nav.open({ confirm: `clawback:${c.id}` })}>
            <i className="bi bi-arrow-counterclockwise me-1" /> Claw back
          </button>
        )}
      </div>
    </Drawer>
  );
}

/* ================= Onboard wizard (3 steps, RHF + Zod) ================= */

const onboardSchema = z.object({
  name: z.string().min(3, "Full name required"),
  phone: z.string().regex(/^\+254 7\d{2} \d{3} \d{3}$/, "Format: +254 7XX XXX XXX"),
  county: z.string().min(2, "Select a county"),
  natId: z.string().regex(/^\d{7,8}$/, "National ID is 7–8 digits"),
  region: z.string().min(2, "Select a region"),
  model: z.enum(["per-head", "recurring"]),
  rate: z.number({ message: "Enter a number" }).min(50, "Min 50").max(5000, "Max 5,000"),
  paymentForm: z.enum(["instant", "monthly"]),
  channel: z.enum(["mpesa", "bank", "wallet"]),
  detail: z.string().min(4, "Payment detail required"),
  terms: z.boolean().refine((v) => v, "Accept the commission disclosure terms"),
});
type OnboardForm = z.infer<typeof onboardSchema>;

const STEP_FIELDS: (keyof OnboardForm)[][] = [
  ["name", "phone", "county", "natId"],
  ["region", "model", "rate", "paymentForm"],
  ["channel", "detail", "terms"],
];

function OnboardWizard() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const flash = useFlash();
  const [step, setStep] = useState(0);
  const open = search.wizard === "onboard" && can("recruiters.onboard");

  const form = useForm<OnboardForm>({
    resolver: zodResolver(onboardSchema),
    defaultValues: {
      name: "", phone: "+254 7", county: "", natId: "", region: "",
      model: "per-head", rate: 500, paymentForm: "instant", channel: "mpesa", detail: "", terms: false,
    },
    mode: "onBlur",
  });
  const { register, handleSubmit, trigger, watch, reset, formState: { errors } } = form;
  const model = watch("model");

  useEffect(() => { if (!open) { setStep(0); reset(); } }, [open, reset]);

  const next = async () => {
    const ok = await trigger(STEP_FIELDS[step] as (keyof OnboardForm)[]);
    if (ok) setStep((s) => Math.min(2, s + 1));
  };

  const onSubmit = (v: OnboardForm) => {
    const recruiter: Recruiter = act.onboardRecruiter({
      name: v.name.trim(),
      phone: v.phone.trim(),
      county: v.county,
      region: v.region,
      model: v.model,
      rateKes: v.model === "per-head" ? 500 : v.rate,
      paymentForm: v.paymentForm,
      payChannel: v.channel,
      payDetail: v.channel === "wallet" ? "Workmo wallet" : `${v.channel === "mpesa" ? "M-Pesa" : "Bank"} ${v.detail}`,
    });
    flash.emit(recruiter.id, "wm-flash-approved");
    toast.push({
      tone: "success",
      title: `Recruiter onboarded — ${recruiter.id}`,
      msg: `${recruiter.name} · ${recruiter.county}. Pending super-admin approval.`,
      action: { label: "Review now", onClick: () => nav.open({ recruiter: recruiter.id }) },
    });
    nav.close("wizard");
  };

  return (
    <Modal
      open={open}
      onClose={() => nav.close("wizard")}
      title="Onboard ground recruiter"
      subtitle="New recruiters start as Pending — activation needs an approval (2FA)."
      icon="bi-person-plus"
      tone="navy"
      size="lg"
      footer={
        step < 2 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.close("wizard")}>Cancel</button>
            {step > 0 && <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => setStep((s) => s - 1)}><i className="bi bi-arrow-left me-1" />Back</button>}
            <button className="btn wm-btn-primary btn-sm px-3" onClick={() => void next()}>Continue <i className="bi bi-arrow-right ms-1" /></button>
          </>
        ) : (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => setStep(1)}><i className="bi bi-arrow-left me-1" />Back</button>
            <button className="btn wm-btn-primary btn-sm px-3" onClick={() => void handleSubmit(onSubmit)()}>
              <i className="bi bi-check2-circle me-1" /> Onboard recruiter
            </button>
          </>
        )
      }
    >
      <Steps current={step} labels={["Identity", "Assignment", "Payment & review"]} />
      {step === 0 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Full name</label>
            <input className={`form-control ${errors.name ? "is-invalid" : ""}`} placeholder="e.g. Janet Auma" {...register("name")} />
            {errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label fw-semibold wm-flabel">Phone</label>
            <input className={`form-control ${errors.phone ? "is-invalid" : ""}`} placeholder="+254 7XX XXX XXX" {...register("phone")} />
            {errors.phone && <div className="invalid-feedback d-block">{errors.phone.message}</div>}
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label fw-semibold wm-flabel">National ID</label>
            <input className={`form-control ${errors.natId ? "is-invalid" : ""}`} placeholder="7–8 digits" inputMode="numeric" {...register("natId")} />
            {errors.natId && <div className="invalid-feedback d-block">{errors.natId.message}</div>}
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Home county</label>
            <select className={`form-select ${errors.county ? "is-invalid" : ""}`} {...register("county")}>
              <option value="">Select county…</option>
              {COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.county && <div className="invalid-feedback d-block">{errors.county.message}</div>}
          </div>
        </div>
      )}
      {step === 1 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Ground region</label>
            <select className={`form-select ${errors.region ? "is-invalid" : ""}`} {...register("region")}>
              <option value="">Select region…</option>
              {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            {errors.region && <div className="invalid-feedback d-block">{errors.region.message}</div>}
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Commission model</label>
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <label className={`wm-channel-card ${model === "per-head" ? "is-checked" : ""}`}>
                  <input type="radio" className="btn-check" value="per-head" {...register("model")} />
                  <i className="bi bi-person-check wm-channel-icon wm-channel-icon--gold" />
                  <span><strong>Per-head</strong> — 500 KES on every solid placement</span>
                  <span className="wm-cell-sub">Best for high-volume ground teams</span>
                </label>
              </div>
              <div className="col-12 col-md-6">
                <label className={`wm-channel-card ${model === "recurring" ? "is-checked" : ""}`}>
                  <input type="radio" className="btn-check" value="recurring" {...register("model")} />
                  <i className="bi bi-arrow-repeat wm-channel-icon wm-channel-icon--purple" />
                  <span><strong>Monthly recurring</strong> — KES per abroad-active client</span>
                  <span className="wm-cell-sub">Steady income from retained clients</span>
                </label>
              </div>
            </div>
          </div>
          {model === "recurring" && (
            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold wm-flabel">Monthly rate per active client (KES)</label>
              <input type="number" className={`form-control ${errors.rate ? "is-invalid" : ""}`} {...register("rate", { valueAsNumber: true })} min={50} max={5000} />
              {errors.rate && <div className="invalid-feedback d-block">{errors.rate.message}</div>}
            </div>
          )}
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Payout schedule</label>
            <div className="d-flex gap-2 flex-wrap">
              <label className={`wm-pill-radio ${watch("paymentForm") === "instant" ? "is-checked" : ""}`}>
                <input type="radio" className="btn-check" value="instant" {...register("paymentForm")} /> Instant on solid
              </label>
              <label className={`wm-pill-radio ${watch("paymentForm") === "monthly" ? "is-checked" : ""}`}>
                <input type="radio" className="btn-check" value="monthly" {...register("paymentForm")} /> Monthly cycle (28th, EAT)
              </label>
            </div>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label fw-semibold wm-flabel">Payout channel</label>
            <div className="d-grid" style={{ gap: 8 }}>
              {(Object.keys(CHANNEL_META) as PayChannel[]).map((ch) => (
                <label key={ch} className={`wm-channel-card wm-channel-card--row ${watch("channel") === ch ? "is-checked" : ""}`}>
                  <input type="radio" className="btn-check" value={ch} {...register("channel")} />
                  <i className={`bi ${CHANNEL_META[ch].icon} wm-channel-icon wm-channel-icon--blue`} />
                  <span><strong>{CHANNEL_META[ch].label}</strong></span>
                  <span className="ms-auto wm-cell-sub">{CHANNEL_META[ch].fee} · {CHANNEL_META[ch].eta}</span>
                </label>
              ))}
            </div>
          </div>
          {watch("channel") !== "wallet" && (
            <div className="col-12">
              <label className="form-label fw-semibold wm-flabel">
                {watch("channel") === "mpesa" ? "M-Pesa number" : "Bank account number"}
              </label>
              <input className={`form-control ${errors.detail ? "is-invalid" : ""}`} placeholder={watch("channel") === "mpesa" ? "07XX XXX XXX" : "Account number"} {...register("detail")} />
              {errors.detail && <div className="invalid-feedback d-block">{errors.detail.message}</div>}
            </div>
          )}
          <div className="col-12">
            <div className="wm-review">
              <div className="wm-review-row"><span>Name</span><strong>{watch("name") || "—"}</strong></div>
              <div className="wm-review-row"><span>Region</span><strong>{watch("region") || "—"} · {watch("county") || "—"}</strong></div>
              <div className="wm-review-row"><span>Model</span><strong>{model === "per-head" ? "Per-head · 500 KES" : `Recurring · ${kes(Number(watch("rate")) || 0)}/mo`}</strong></div>
              <div className="wm-review-row"><span>Schedule</span><strong>{watch("paymentForm") === "instant" ? "Instant on solid" : "Monthly cycle"}</strong></div>
              <div className="wm-review-row"><span>Status on submit</span><strong><span className="wm-badge wm-badge--gold">Pending approval</span></strong></div>
            </div>
          </div>
          <div className="col-12">
            <label className="form-check d-flex gap-2 align-items-start">
              <input type="checkbox" className="form-check-input mt-1" {...register("terms")} />
              <span style={{ fontSize: "0.8rem", color: "var(--text-2)" }}>
                Commission disclosure shared with the recruiter (rate, triggers, clawback policy) per WORKMO recruiter terms — DPA 2019 consent logged.
              </span>
            </label>
            {errors.terms && <div className="text-danger" style={{ fontSize: "0.78rem" }}>{errors.terms.message}</div>}
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ================= Payout wizard ================= */

function PayoutWizard() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const swap = useSwap();
  const { db, act } = useData();
  const toast = useToast();
  const flash = useFlash();
  const [step, setStep] = useState(0);
  const [channel, setChannel] = useState<PayChannel>("wallet");
  const [code, setCode] = useState("");
  const [cosigner, setCosigner] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; ref: string; total: number } | null>(null);

  const open = search.wizard === "payout";
  const items = useMemo(() => {
    if (!open) return [] as Commission[];
    const queue = queueOf(db);
    if (search.sel) {
      const ids = new Set(search.sel.split(","));
      return queue.filter((c) => ids.has(c.id));
    }
    if (search.for) return queue.filter((c) => c.recruiterId === search.for);
    return queue;
  }, [open, search.sel, search.for, db]);

  const total = items.reduce((s, c) => s + c.amountKes, 0);
  const needsCosign = total > 2000;
  const forRecruiter = search.for ? db.recruiters.find((r) => r.id === search.for) : undefined;

  useEffect(() => {
    if (!open) {
      setStep(0); setChannel("wallet"); setCode(""); setCosigner(""); setErr(null); setDone(null);
    }
  }, [open]);

  const settle = () => {
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo code is ${DEMO_2FA}.`); return; }
    if (needsCosign && !cosigner) { setErr("Select a co-signer — this run is above the KES 2,000 4-eyes threshold."); return; }
    const cosignerName = needsCosign ? COSIGNERS.find((c) => c.id === cosigner)?.name ?? null : null;
    const payout = act.settleCommissions(items.map((c) => c.id), channel, cosignerName);
    items.forEach((c) => flash.emit(c.id, "wm-flash-received"));
    flash.emit(payout.id, "wm-flash-received");
    setDone({ id: payout.id, ref: payout.ref, total: payout.totalKes });
    setStep(2);
    toast.push({
      tone: "gold",
      title: `Payout ${payout.id} ${payout.status === "settled" ? "settled" : "processing"}`,
      msg: `${items.length} commissions · ${kes(payout.totalKes)} · ${CHANNEL_META[channel].label.split("·")[0]} · ${payout.ref}`,
      action: { label: "View run", onClick: () => swap({ payout: payout.id }) },
    });
  };

  return (
    <Modal
      open={open}
      onClose={() => nav.close("wizard", "sel", "for")}
      title={forRecruiter ? `Pay ${forRecruiter.name} — outstanding commissions` : "Run payout"}
      subtitle="Batch-settle the commission queue — every settlement posts to the double-entry ledger."
      icon="bi-send-check"
      tone="gold"
      size="lg"
      footer={
        step === 0 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.close("wizard", "sel", "for")}>Cancel</button>
            <button className="btn wm-btn-accent btn-sm px-3" disabled={items.length === 0} onClick={() => setStep(1)}>
              Continue to authorize <i className="bi bi-arrow-right ms-1" />
            </button>
          </>
        ) : step === 1 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => { setStep(0); setErr(null); }}><i className="bi bi-arrow-left me-1" />Back</button>
            <button className="btn wm-btn-accent btn-sm px-3" onClick={settle}>
              <i className="bi bi-shield-lock me-1" /> Settle {kes(total)}
            </button>
          </>
        ) : (
          <button className="btn wm-btn-primary btn-sm px-3" onClick={() => nav.close("wizard", "sel", "for")}>Done</button>
        )
      }
    >
      <Steps current={step} labels={["Review & channel", "Authorize", "Settled"]} />
      {step === 0 && (
        <div className="d-grid" style={{ gap: 14 }}>
          {items.length === 0 ? (
            <Empty icon="bi-check2-all" title="Nothing to settle" sub="The queue is empty for this scope. New commissions land when recruits turn solid or a recurring cycle ticks.">
              <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.close("wizard", "sel", "for")}>Close</button>
            </Empty>
          ) : (
            <>
              <div className="wm-scroll" style={{ maxHeight: 220, overflowY: "auto" }}>
                <table className="wm-table">
                  <thead><tr><th>Commission</th><th>Recruiter</th><th>Trigger</th><th className="text-end">Amount</th></tr></thead>
                  <tbody>
                    {items.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div className="fw-semibold">{c.id}</div>
                          <div className="wm-cell-sub">{c.recruitName}</div>
                        </td>
                        <td>{db.recruiters.find((r) => r.id === c.recruiterId)?.name ?? c.recruiterId}</td>
                        <td>{c.trigger}</td>
                        <td className="text-end wm-num fw-semibold">{kes(c.amountKes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <label className="form-label fw-semibold wm-flabel">Payout channel</label>
                <div className="d-grid" style={{ gap: 8 }}>
                  {(Object.keys(CHANNEL_META) as PayChannel[]).map((ch) => (
                    <label key={ch} className={`wm-channel-card wm-channel-card--row ${channel === ch ? "is-checked" : ""}`} onClick={() => setChannel(ch)}>
                      <input type="radio" className="btn-check" checked={channel === ch} onChange={() => setChannel(ch)} />
                      <i className={`bi ${CHANNEL_META[ch].icon} wm-channel-icon wm-channel-icon--blue`} />
                      <span><strong>{CHANNEL_META[ch].label}</strong></span>
                      <span className="ms-auto wm-cell-sub">{CHANNEL_META[ch].fee} · {CHANNEL_META[ch].eta}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="wm-total-bar">
                <span>{items.length} items · {new Set(items.map((c) => c.recruiterId)).size} recruiters</span>
                <strong className="wm-num">{kes(total)}</strong>
                {needsCosign && <span className="wm-badge wm-badge--gold"><i className="bi bi-people-fill" /> 4-eyes co-sign ahead</span>}
              </div>
            </>
          )}
        </div>
      )}
      {step === 1 && (
        <div className="d-grid" style={{ gap: 14 }}>
          <div className="wm-total-bar">
            <span>Settling {items.length} commissions via {CHANNEL_META[channel].label.split("·")[0]}</span>
            <strong className="wm-num">{kes(total)}</strong>
          </div>
          <div>
            <label className="form-label fw-semibold wm-flabel">2FA code</label>
            <input className="form-control wm-2fa-input" inputMode="numeric" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="••••••" aria-label="2FA code" />
            <div className="wm-2fa-hint mt-2">Demo authenticator code: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button> — tap to fill</div>
          </div>
          {needsCosign && (
            <div>
              <label className="form-label fw-semibold wm-flabel">4-eyes co-signer</label>
              <select className="form-select" value={cosigner} onChange={(e) => setCosigner(e.target.value)}>
                <option value="">Select second approver…</option>
                {COSIGNERS.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
              </select>
              <div className="wm-section-sub mt-1">Runs above KES 2,000 require co-signature — both approvals are audit-logged.</div>
            </div>
          )}
          {err && <div className="text-danger" style={{ fontSize: "0.8rem" }}><i className="bi bi-exclamation-circle me-1" />{err}</div>}
        </div>
      )}
      {step === 2 && done && (
        <div className="text-center py-3">
          <div className="wm-done-icon"><i className="bi bi-check-lg" /></div>
          <h3 className="h5 fw-bold mt-3 mb-1">Payout {done.id} on its way</h3>
          <p className="wm-section-sub mb-3">
            {kes(done.total)} via {CHANNEL_META[channel].label.split("·")[0]} · ref <span className="wm-code">{done.ref}</span> · ledger posted (SIMULATED) · recruiters notified via SMS + in-app
          </p>
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => swap({ payout: done.id })}>
            <i className="bi bi-arrow-up-right me-1" /> View payout run
          </button>
        </div>
      )}
    </Modal>
  );
}

/* ================= Export wizard ================= */

function ExportWizard() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { db, act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const open = search.wizard === "export" && can("audit.export");
  const [scope, setScope] = useState("90");
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [result, setResult] = useState<{ hash: string; rows: number } | null>(null);

  const generate = () => {
    const cutoffDays = scope === "all" ? 1e9 : Number(scope);
    const cutoff = Date.now() - cutoffDays * 86400000;
    const rows = db.audit.filter((a) => new Date(a.at).getTime() >= cutoff);
    const body = format === "json"
      ? JSON.stringify({ exportedAt: new Date().toISOString(), scope, rows }, null, 2)
      : ["id,at,actor,role,action,entity,before,after,reason,ip",
        ...rows.map((a) => [a.id, a.at, a.actor, a.role, a.action, a.entity, a.before ?? "", a.after ?? "", a.reason ?? "", a.ip]
          .map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","))].join("\n");
    const hash = fnv(body);
    const url = URL.createObjectURL(new Blob([body], { type: format === "json" ? "application/json" : "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `workmo-audit-${scope}d.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    act.logExport(`HMAC ${hash.slice(0, 8)}… · ${rows.length} entries · ${format.toUpperCase()} · scope ${scope === "all" ? "full" : `${scope}d`}`);
    setResult({ hash, rows: rows.length });
    toast.push({ tone: "success", title: "Audit export generated", msg: `${rows.length} entries · ${format.toUpperCase()} · HMAC-sealed · downloaded` });
  };

  return (
    <Modal
      open={open}
      onClose={() => { nav.close("wizard"); setResult(null); }}
      title="HMAC audit export"
      subtitle="Regulator-ready, tamper-evident — DPA 2019 retention: 7 years."
      icon="bi-file-earmark-lock"
      tone="navy"
      size="md"
      footer={
        <>
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => { nav.close("wizard"); setResult(null); }}>Close</button>
          <button className="btn wm-btn-primary btn-sm px-3" onClick={generate}>
            <i className="bi bi-download me-1" /> Generate &amp; download
          </button>
        </>
      }
    >
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <label className="form-label fw-semibold wm-flabel">Scope</label>
          <select className="form-select" value={scope} onChange={(e) => { setScope(e.target.value); setResult(null); }}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">Full trail</option>
          </select>
        </div>
        <div className="col-12 col-md-6">
          <label className="form-label fw-semibold wm-flabel">Format</label>
          <select className="form-select" value={format} onChange={(e) => { setFormat(e.target.value as "json" | "csv"); setResult(null); }}>
            <option value="json">JSON (machine)</option>
            <option value="csv">CSV (regulator)</option>
          </select>
        </div>
        <div className="col-12">
          <div className="wm-lock-note">
            <i className="bi bi-shield-lock" />
            <span>Each export is sealed with an HMAC-SHA256 digest of its exact contents. Any later edit of the file breaks the seal — verifiable by the regulator.</span>
          </div>
        </div>
        {result && (
          <div className="col-12">
            <div className="wm-review">
              <div className="wm-review-row"><span>Entries</span><strong>{result.rows}</strong></div>
              <div className="wm-review-row"><span>HMAC-SHA256 (stub)</span><strong className="wm-code">{result.hash}</strong></div>
              <div className="wm-review-row"><span>File</span><strong className="wm-code">workmo-audit-{scope}d.{format}</strong></div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function fnv(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    h1 ^= str.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= str.charCodeAt(str.length - 1 - i) ^ i;
    h2 = Math.imul(h2, 0x811c9dc5);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0") + (Math.imul(h1, h2) >>> 0).toString(16).padStart(8, "0");
}

/* ================= Edit recruiter modal ================= */

const editSchema = z.object({
  region: z.string().min(2, "Select a region"),
  county: z.string().min(2, "Select a county"),
  paymentForm: z.enum(["instant", "monthly"]),
  reason: z.string().min(6, "Reason required — lands in the audit trail"),
});
type EditForm = z.infer<typeof editSchema>;

function EditRecruiterModal() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { db, act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const flash = useFlash();
  const r = db.recruiters.find((x) => x.id === search.edit);
  const open = !!search.edit && !!r && can("recruiters.edit");

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    values: r ? { region: r.region, county: r.county, paymentForm: r.paymentForm, reason: "" } : undefined,
  });

  useEffect(() => { if (!open) reset(); }, [open, reset]);
  if (!r) return null;

  const onSubmit = (v: EditForm) => {
    const changes: string[] = [];
    if (v.region !== r.region) changes.push(`region: ${r.region} → ${v.region}`);
    if (v.county !== r.county) changes.push(`county: ${r.county} → ${v.county}`);
    if (v.paymentForm !== r.paymentForm) changes.push(`payout: ${r.paymentForm} → ${v.paymentForm}`);
    act.editRecruiter(r.id, { region: v.region, county: v.county, paymentForm: v.paymentForm }, changes.length ? changes.join(" · ") : "record re-saved (no field change)", v.reason);
    flash.emit(r.id, "wm-flash-posted");
    toast.push({ tone: "success", title: `${r.name} updated`, msg: changes.length ? changes.join(" · ") : "Record saved — audit entry logged." });
    nav.close("edit");
  };

  return (
    <Modal
      open={open}
      onClose={() => nav.close("edit")}
      title={`Edit recruiter — ${r.name}`}
      subtitle="Profile fields only. Commission model, pay details and status run through their own guarded flows."
      icon="bi-pencil-square"
      tone="blue"
      size="md"
      footer={
        <>
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.close("edit")}>Cancel</button>
          <button className="btn wm-btn-primary btn-sm px-3" onClick={() => void handleSubmit(onSubmit)()}>
            <i className="bi bi-check2-circle me-1" /> Save changes
          </button>
        </>
      }
    >
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <label className="form-label fw-semibold wm-flabel">Region</label>
          <select className={`form-select ${errors.region ? "is-invalid" : ""}`} {...register("region")}>
            {REGIONS.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          {errors.region && <div className="invalid-feedback d-block">{errors.region.message}</div>}
        </div>
        <div className="col-12 col-md-6">
          <label className="form-label fw-semibold wm-flabel">County</label>
          <select className={`form-select ${errors.county ? "is-invalid" : ""}`} {...register("county")}>
            {COUNTIES.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          {errors.county && <div className="invalid-feedback d-block">{errors.county.message}</div>}
        </div>
        <div className="col-12">
          <label className="form-label fw-semibold wm-flabel">Payout schedule</label>
          <div className="d-flex gap-2 flex-wrap">
            <label className={`wm-pill-radio ${watchSafe(r.paymentForm) === "instant" ? "is-checked" : ""}`}>
              <input type="radio" className="btn-check" value="instant" {...register("paymentForm")} /> Instant on solid
            </label>
            <label className={`wm-pill-radio ${watchSafe(r.paymentForm) === "monthly" ? "is-checked" : ""}`}>
              <input type="radio" className="btn-check" value="monthly" {...register("paymentForm")} /> Monthly cycle
            </label>
          </div>
        </div>
        <div className="col-12">
          <label className="form-label fw-semibold wm-flabel">Reason</label>
          <textarea className={`form-control ${errors.reason ? "is-invalid" : ""}`} rows={2} placeholder="Why is this record being corrected?" {...register("reason")} />
          {errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}
        </div>
      </div>
    </Modal>
  );
}

/* radio highlight helper — RHF watch lives inside the component above */
function watchSafe(v: string) { return v; }

/* ================= Change commission model modal ================= */

function ModelChangeModal() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { db, act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const flash = useFlash();
  const [kind, id] = (search.confirm ?? "").split(":");
  const r = kind === "model" ? db.recruiters.find((x) => x.id === id) : undefined;
  const open = !!r && can("recruiters.model");
  const [model, setModel] = useState<"per-head" | "recurring">("per-head");
  const [rate, setRate] = useState(300);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [cosigner, setCosigner] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (r) {
      setModel(r.model === "recurring" ? "per-head" : "recurring");
      setRate(r.model === "recurring" ? 500 : 300);
      setReason(""); setCode(""); setCosigner(""); setErr(null);
    }
  }, [search.confirm]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return null;
  const before = r.model === "per-head" ? "per-head · KES 500" : `recurring · KES ${r.rateKes}/mo`;
  const after = model === "per-head" ? "per-head · KES 500" : `recurring · KES ${rate}/mo`;

  const submit = () => {
    if (reason.trim().length < 6) { setErr("Reason required (min 6 characters)."); return; }
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo code is ${DEMO_2FA}.`); return; }
    if (!cosigner) { setErr("Model changes touch the RBAC/commission matrix — select a co-signer."); return; }
    act.changeModel(r.id, model, model === "per-head" ? 500 : rate, `${reason.trim()} 4-eyes: ${COSIGNERS.find((c) => c.id === cosigner)?.name ?? cosigner}`);
    flash.emit(r.id, "wm-flash-posted");
    toast.push({ tone: "success", title: `Commission model changed — ${r.name}`, msg: `${before} → ${after}. Locked for the recruiter; audit + co-sign logged.` });
    nav.close("confirm");
  };

  return (
    <Modal open={open} onClose={() => nav.close("confirm")} title={`Change commission model — ${r.name}`}
      subtitle="Recruiter-elected and locked once set. Changing it needs reason + 2FA + 4-eyes." icon="bi-arrow-left-right" tone="gold" size="md"
      footer={
        <>
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.close("confirm")}>Cancel</button>
          <button className="btn wm-btn-primary btn-sm px-3" onClick={submit}><i className="bi bi-shield-lock me-1" /> Change model</button>
        </>
      }
    >
      <div className="d-grid" style={{ gap: 12 }}>
        <div className="wm-diff">
          <div className="wm-diff-cell wm-diff-before">{before}</div>
          <div className="wm-diff-arrow"><i className="bi bi-arrow-right" /></div>
          <div className="wm-diff-cell wm-diff-after">{after}</div>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <label className={`wm-pill-radio ${model === "per-head" ? "is-checked" : ""}`} onClick={() => setModel("per-head")}>
            <input type="radio" className="btn-check" checked={model === "per-head"} onChange={() => setModel("per-head")} /> Per-head · 500 KES
          </label>
          <label className={`wm-pill-radio ${model === "recurring" ? "is-checked" : ""}`} onClick={() => setModel("recurring")}>
            <input type="radio" className="btn-check" checked={model === "recurring"} onChange={() => setModel("recurring")} /> Recurring · monthly
          </label>
        </div>
        {model === "recurring" && (
          <div>
            <label className="form-label fw-semibold wm-flabel">Monthly rate per active abroad client (KES)</label>
            <input type="number" className="form-control" min={50} max={5000} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </div>
        )}
        <div>
          <label className="form-label fw-semibold wm-flabel">Reason</label>
          <textarea className="form-control" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Recruiter election — book of 10 active abroad clients favours recurring" />
        </div>
        <div>
          <label className="form-label fw-semibold wm-flabel">2FA code</label>
          <input className="form-control wm-2fa-input" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="••••••" aria-label="2FA code" />
          <div className="wm-2fa-hint mt-2">Demo authenticator code: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div>
        </div>
        <div>
          <label className="form-label fw-semibold wm-flabel">4-eyes co-signer</label>
          <select className="form-select" value={cosigner} onChange={(e) => setCosigner(e.target.value)}>
            <option value="">Select second approver…</option>
            {COSIGNERS.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
          </select>
        </div>
        {err && <div className="text-danger" style={{ fontSize: "0.8rem" }}><i className="bi bi-exclamation-circle me-1" />{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= Single pay modal ================= */

function SinglePayModal() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { db, act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const flash = useFlash();
  const c = db.commissions.find((x) => x.id === search.pay);
  const open = !!search.pay && !!c && can("payout.run");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const recruiter = c ? db.recruiters.find((r) => r.id === c.recruiterId) : undefined;

  useEffect(() => { if (!open) { setCode(""); setErr(null); } }, [open]);
  if (!c || !recruiter) return null;

  const pay = () => {
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo code is ${DEMO_2FA}.`); return; }
    const payout = act.settleCommissions([c.id], recruiter.payChannel, null);
    flash.emit(c.id, "wm-flash-received");
    toast.push({
      tone: "gold",
      title: `${kes(c.amountKes)} paid to ${recruiter.name}`,
      msg: `${CHANNEL_META[recruiter.payChannel].label.split("·")[0]} · ${payout.ref} · instant settlement (SIMULATED)`,
    });
    nav.close("pay");
  };

  return (
    <Modal open={open} onClose={() => nav.close("pay")} title="Pay commission now"
      subtitle="Instant single-item settlement to the recruiter's locked channel." icon="bi-send-check" tone="gold" size="sm"
      footer={
        <>
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.close("pay")}>Cancel</button>
          <button className="btn wm-btn-accent btn-sm px-3" onClick={pay}><i className="bi bi-shield-lock me-1" /> Pay {kes(c.amountKes)}</button>
        </>
      }
    >
      <div className="d-grid" style={{ gap: 12 }}>
        <div className="wm-review">
          <div className="wm-review-row"><span>Commission</span><strong>{c.id}</strong></div>
          <div className="wm-review-row"><span>Recruiter</span><strong>{recruiter.name}</strong></div>
          <div className="wm-review-row"><span>Channel</span><strong>{CHANNEL_META[recruiter.payChannel].label.split("·")[0]} · {recruiter.payDetail}</strong></div>
          <div className="wm-review-row"><span>Amount</span><strong className="wm-num">{kes(c.amountKes)}</strong></div>
        </div>
        <div className="wm-lock-note"><i className="bi bi-lock-fill" /><span>Pay channel is locked — redirecting payouts requires the recruiter's Change Request + admin approval.</span></div>
        <div>
          <label className="form-label fw-semibold wm-flabel">2FA code</label>
          <input className="form-control wm-2fa-input" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="••••••" aria-label="2FA code" />
          <div className="wm-2fa-hint mt-2">Demo authenticator code: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div>
          {err && <div className="text-danger mt-1" style={{ fontSize: "0.78rem" }}>{err}</div>}
        </div>
      </div>
    </Modal>
  );
}

/* ================= Confirm host ================= */

function ConfirmHost() {
  const search = useAdSearch();
  const nav = useOverlayNav();
  const { db, act } = useData();
  const { can } = useRole();
  const toast = useToast();
  const flash = useFlash();
  const swap = useSwap();
  const [kind, ...rest] = (search.confirm ?? "").split(":");
  const id = rest.join(":");

  const recruiter = db.recruiters.find((r) => r.id === id);
  const commission = db.commissions.find((c) => c.id === id);
  const recruit = db.recruits.find((l) => l.id === id);
  const payout = db.payouts.find((p) => p.id === id);

  const close = () => nav.close("confirm");

  if (kind === "approve" && recruiter && can("recruiters.approve")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Approve & activate recruiter", icon: "bi-check2-circle", tone: "green",
          entity: `${recruiter.name} · ${recruiter.id}`, entitySub: `${recruiter.county} · ${recruiter.region} · vetting passed`,
          before: "status: pending", after: "status: active — can recruit & earn",
          reasonPlaceholder: "e.g. ID + reference vetting passed — activate for Garissa ground team",
          submitLabel: "Approve & activate",
        }}
        onSubmit={(reason) => {
          act.approveRecruiter(recruiter.id, reason);
          flash.emit(recruiter.id, "wm-flash-approved");
          toast.push({ tone: "success", title: `${recruiter.name} activated`, msg: "They can now recruit and earn commissions. Notified via SMS + WhatsApp." });
          close();
        }}
      />
    );
  }

  if (kind === "freeze" && recruiter && can("recruiters.freeze")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Freeze recruiter", icon: "bi-snow2", tone: "blue",
          entity: `${recruiter.name} · ${recruiter.id}`, entitySub: "Freeze halts payouts + new recruits; login stays active for disputes.",
          before: `status: ${recruiter.status}`, after: "status: frozen — wallet + payouts halted",
          reasonPlaceholder: "e.g. Payout-channel dispute — freeze until Change Request resolves",
          submitLabel: "Freeze recruiter",
        }}
        onSubmit={(reason) => {
          act.setRecruiterStatus(recruiter.id, "frozen", reason);
          flash.emit(recruiter.id, "wm-flash-posted");
          toast.push({ tone: "info", title: `${recruiter.name} frozen`, msg: "Payouts halted · audit entry written · recruiter notified." });
          close();
        }}
      />
    );
  }

  if (kind === "unfreeze" && recruiter && can("recruiters.freeze")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Reinstate recruiter", icon: "bi-sun", tone: "green",
          entity: `${recruiter.name} · ${recruiter.id}`,
          before: `status: ${recruiter.status}`, after: "status: active — full operations resume",
          reasonPlaceholder: "e.g. Dispute resolved — CR-114 approved, channel updated",
          submitLabel: "Reinstate",
        }}
        onSubmit={(reason) => {
          act.setRecruiterStatus(recruiter.id, "active", reason);
          flash.emit(recruiter.id, "wm-flash-approved");
          toast.push({ tone: "success", title: `${recruiter.name} reinstated`, msg: "Payouts and recruiting resumed." });
          close();
        }}
      />
    );
  }

  if (kind === "remove" && recruiter && can("recruiters.remove")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Remove recruiter", icon: "bi-trash3", tone: "red",
          entity: `${recruiter.name} · ${recruiter.id}`,
          entitySub: "Removes from the active floor. Ledger history + audit stay immutable.",
          before: `status: ${recruiter.status}`, after: "status: removed",
          reasonPlaceholder: "e.g. Voluntary exit from the programme — final commissions settled",
          requireCosign: true,
          cosignNote: "Removal is destructive — 4-eyes co-sign required and both approvals logged.",
          submitLabel: "Remove recruiter",
        }}
        onSubmit={(reason, cosigner) => {
          act.removeRecruiter(recruiter.id, `${reason}${cosigner ? ` · 4-eyes: ${cosigner}` : ""}`);
          toast.push({ tone: "warning", title: `${recruiter.name} removed`, msg: "Hidden from the floor · records retained 7y (DPA 2019)." });
          close();
        }}
      />
    );
  }

  if (kind === "approvecom" && commission && can("commissions.approve")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Approve commission", icon: "bi-check2-circle", tone: "blue",
          entity: `${commission.id} · ${kes(commission.amountKes)}`, entitySub: commission.recruitName,
          before: "pending", after: "approved — eligible for the next payout run",
          reasonPlaceholder: "e.g. Placement verified — offer letter + employer confirmation on file",
          submitLabel: "Approve commission",
        }}
        onSubmit={() => {
          act.approveCommission(commission.id);
          flash.emit(commission.id, "wm-flash-approved");
          toast.push({ tone: "success", title: `${commission.id} approved`, msg: `${kes(commission.amountKes)} now eligible for settlement.` });
          close();
        }}
      />
    );
  }

  if (kind === "clawback" && commission && can("commissions.approve")) {
    const r = db.recruiters.find((x) => x.id === commission.recruiterId);
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Claw back commission", icon: "bi-arrow-counterclockwise", tone: "red",
          entity: `${commission.id} · ${kes(commission.amountKes)}`,
          entitySub: `${r?.name ?? commission.recruiterId} · ${commission.recruitName}`,
          before: `paid · ${kes(commission.amountKes)}`, after: "clawed-back — deducted from recruiter ledger",
          reasonPlaceholder: "e.g. Fraud — duplicate national ID on recruit / placement withdrawn",
          requireCosign: true,
          cosignNote: "Clawbacks reverse settled money — 4-eyes co-sign required.",
          submitLabel: "Claw back",
        }}
        onSubmit={(reason, cosigner) => {
          act.clawback(commission.id, reason, cosigner ?? "—");
          flash.emit(commission.id, "wm-flash-overdue");
          toast.push({ tone: "danger", title: `${commission.id} clawed back`, msg: `${kes(commission.amountKes)} deducted from ${r?.name ?? "recruiter"} · immutable entry written.` });
          close();
        }}
      />
    );
  }

  if (kind === "solid" && recruit && can("commissions.approve")) {
    const r = db.recruiters.find((x) => x.id === recruit.recruiterId);
    const amount = r?.model === "per-head" ? 500 : r?.rateKes ?? 300;
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Mark recruit solid", icon: "bi-award", tone: "gold",
          entity: `${recruit.name} · ${recruit.id}`, entitySub: recruit.targetJob,
          before: `status: ${recruit.status}`,
          after: `solid · commission ${kes(amount)} credited to ${r?.name ?? "recruiter"}`,
          reasonPlaceholder: "e.g. Offer letter verified — worker reported to site",
          submitLabel: "Mark solid & credit",
        }}
        onSubmit={() => {
          const com = act.markRecruitSolid(recruit.id);
          if (com) flash.emit(com.id, "wm-flash-received");
          toast.push({ tone: "gold", title: `${recruit.name} is solid`, msg: `${kes(amount)} commission credited to ${r?.name} — pending settlement.` });
          close();
        }}
      />
    );
  }

  if (kind === "retry" && payout && can("payout.run")) {
    return (
      <ConfirmFlow open onClose={close}
        config={{
          title: "Retry failed payout", icon: "bi-arrow-clockwise", tone: "blue",
          entity: `${payout.id} · ${kes(payout.totalKes)}`, entitySub: payout.note ?? CHANNEL_META[payout.channel].label,
          before: "failed", after: "settled — batch re-sent on corrected details",
          reasonPlaceholder: "e.g. Pay-detail corrected via CR-112 — re-sending KCB batch",
          submitLabel: "Retry payout",
        }}
        onSubmit={(_reason) => {
          act.retryPayout(payout.id);
          flash.emit(payout.id, "wm-flash-received");
          toast.push({ tone: "success", title: `${payout.id} settled`, msg: `${kes(payout.totalKes)} re-sent · ${payout.recipients.length} recruiters credited.` });
          swap({ payout: payout.id });
        }}
      />
    );
  }

  return null;
}


