"use client";

/* J-1 · S4 saved jobs + contract pickup · S5 pending documents table ·
   S6 finance snapshot · S7 alerts · S8 timeline + calendar strip. */

import { useMemo } from "react";
import Link from "@/components/ui/wm-link";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { useClientNow } from "@/components/ui/office-map";
import { useToast } from "@/components/providers";
import { useDismissAlert, useDismissedAlerts } from "@/services/hooks";
import { contractByType } from "@/data/contracts";
import { fmtDate, fmtDateTime, kes, relativeTime } from "@/data/format";
import { SectorChip } from "@/components/ui/badges";
import type { AlertItem, CommandCenterData, PendingDoc, TimelineItem } from "@/types/app";
import { DOC_STATUS, TONE, daysFromNow, eatDay, jobWithEmployer } from "@/components/app-command/meta";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { StatusChip } from "@/components/shared/status-chip";
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";
import { PLACEMENT } from "@/data/app-status";
import { CONTRACT_END_ISO, monthOfContract } from "@/data/placement";
import { fmtDay } from "@/lib/format-kit";

export function CcPanels({ data }: { data: CommandCenterData }) {
  const savedResolved = useMemo(
    () => data.saved.map((s) => ({ ...s, resolved: jobWithEmployer(s.jobId) })).filter((s) => s.resolved),
    [data.saved],
  );
  return (
    <>
      {/* S4 */}
      <Reveal>
        <section id="saved" className="wm-cc-panel" aria-labelledby="saved-h">
          <PanelHead id="saved-h" label="JobBag" title="Saved jobs · pick a contract" right={<Link href="/app/jobs?saved=1" className="wm-btn wm-btn--ghost wm-btn--sm">All {data.saved.length} saved <i className="bi bi-arrow-right" aria-hidden="true" /></Link>} />
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {savedResolved.slice(0, 6).map((s) => {
              const r = s.resolved!;
              const c = s.contract ? contractByType(s.contract) : undefined;
              return (
                <div className="col" key={s.jobId}>
                  <article className="wm-card wm-saved wm-hover-lift h-100 d-flex flex-column">
                    <div className="d-flex justify-content-between gap-2 mb-1">
                      <SectorChip sector={r.job.sector} />
                      {c ? <span className="wm-chip wm-chip--ok"><i className="bi bi-check2" aria-hidden="true" /> {c.label}</span> : <span className="wm-chip">Not contracted</span>}
                    </div>
                    <h3 className="h6 mb-1">{r.job.title}</h3>
                    <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{r.employerName} · {r.job.city}, {r.job.country}</div>
                    <div className="wm-money fw-bold mb-3" style={{ color: "var(--brand-primary)" }}>{kes(r.job.salaryKes)}</div>
                    <div className="mt-auto d-flex gap-2">
                      <Link href={`/app/contracts?job=${s.jobId}`} className={`wm-btn ${c ? "wm-btn--outline" : "wm-btn--accent"} wm-btn--sm flex-fill`}>
                        {c ? "Change contract" : "Pick contract"} <i className="bi bi-arrow-right" aria-hidden="true" />
                      </Link>
                      <Link href={`/app/jobs/${s.jobId}`} className="wm-btn wm-btn--ghost wm-btn--sm">View</Link>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* S5 */}
      <Reveal>
        <section id="documents" className="wm-cc-panel" aria-labelledby="docs-h">
          <PanelHead id="docs-h" label="Documents" title="Pending documents & due dates" right={<Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">Open vault <i className="bi bi-arrow-right" aria-hidden="true" /></Link>} />
          <DocsTable docs={data.docs} />
        </section>
      </Reveal>

      {/* S6 */}
      <Reveal>
        <section id="finance" className="wm-cc-panel" aria-labelledby="fin-h">
          <PanelHead id="fin-h" label="Finance" title="Your money at a glance" />
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
            <FinTile label="Wallet balance" value={kes(data.finance.walletKes)} sub="Virtual account · SIMULATED" icon="bi-wallet2" />
            <FinTile label="Approved financing" value={kes(data.finance.approvedKes)} sub="Released when you fly" icon="bi-bank" />
            <FinTile label="SOS fund" value={kes(data.finance.sosFundKes)} sub={`${data.finance.sosTier} · ${kes(data.finance.sosContributionKes)} ${data.finance.sosCadence === "monthly" ? "/month" : "every 2 weeks"}`} icon="bi-life-preserver" />
            <FinTile label="Next instalment" value={data.finance.nextInstalment ? kes(data.finance.nextInstalment.amountKes) : "—"} sub={data.finance.nextInstalment ? `Due ${fmtDate(data.finance.nextInstalment.due)}` : data.finance.nextNote} icon="bi-calendar2-check" />
          </div>
          <div className="wm-cc-finance-cta mt-3">
            <div className="min-w-0">
              <span className="wm-label">Repayment plan</span>
              <div className="fw-semibold">You&apos;re on {data.finance.repaymentModel.toLowerCase()}</div>
              <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Change it in Finance → Repayment. Changes need your wallet PIN.</div>
            </div>
            <Link href="/finance" className="wm-btn wm-btn--accent">
              Go to Finance dashboard <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>

          {/* F-08 · Money snapshot — placement month, loans and salary in one card.
              All figures from the shared loan registry; edited on Finance only. */}
          <div className="wm-card mt-3 p-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <div>
                <span className="wm-label">Placement money</span>
                <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>
                  {PLACEMENT.jobTitle} · {PLACEMENT.employerName}
                </div>
              </div>
              <StatusChip domain="application" value="approved" />
            </div>
            <div className="mb-1 d-flex flex-wrap justify-content-between gap-1" style={{ fontSize: "0.7rem" }}>
              <span className="fw-semibold">Month {monthOfContract()} of 24</span>
              <span className="wm-muted">departs {fmtDay(PLACEMENT.startDate)} · ends {fmtDay(CONTRACT_END_ISO)} · renewable once</span>
            </div>
            <div
              style={{ height: 8, borderRadius: 999, background: "rgba(148,163,184,0.25)", overflow: "hidden" }}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={24}
              aria-valuenow={monthOfContract()}
              aria-label="Months of contract completed"
            >
              <div style={{ width: `${(monthOfContract() / 24) * 100}%`, height: "100%", borderRadius: 999, background: "var(--brand-primary, #2563eb)" }} />
            </div>
            <div className="row g-2 mt-2" style={{ fontSize: "0.75rem" }}>
              <div className="col-6 col-md-3">
                <span className="wm-muted d-block">Job loan · {WORK_LOAN.id}</span>
                <strong className="wm-num">{kes(WORK_LOAN.balanceKes)}</strong>
                <span className="wm-muted d-block" style={{ fontSize: "0.66rem" }}>instalment {kes(WORK_LOAN.instalmentKes)} after first remittance</span>
              </div>
              <div className="col-6 col-md-3">
                <span className="wm-muted d-block">Legacy loan · {LEGACY_LOAN.id}</span>
                <strong className="wm-num">{kes(LEGACY_LOAN.balanceKes)}</strong>
                <span className="wm-muted d-block" style={{ fontSize: "0.66rem" }}>{kes(LEGACY_LOAN.instalmentKes)} on the 14th · auto-collect</span>
              </div>
              <div className="col-6 col-md-3">
                <span className="wm-muted d-block">Upcoming salary</span>
                <strong className="wm-num">{kes(PLACEMENT.monthlySalaryKes)}/mo</strong>
                <span className="wm-muted d-block" style={{ fontSize: "0.66rem" }}>first pay 28 Feb 2027 (remittance)</span>
              </div>
              <div className="col-6 col-md-3">
                <span className="wm-muted d-block">Wallet balance</span>
                <strong className="wm-num">{kes(data.finance.walletKes)}</strong>
                <span className="wm-muted d-block" style={{ fontSize: "0.66rem" }}>virtual account · SIMULATED</span>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <CrossLinkChip href="/finance/salary" icon="bi-cash-coin" label="Salary & remittances" title="Payslips, remittances home and instalment alignment on Finance" solid />
              <CrossLinkChip href="/app/placement" icon="bi-geo-alt" label="My Placement" title="Your 24-month placement record" />
              <CrossLinkChip href="/finance/protection" icon="bi-shield-check" label="Protection center" title="Insurance claims and family cover" />
            </div>
          </div>
        </section>
      </Reveal>

      {/* S7 */}
      <Reveal>
        <AlertsPanel alerts={data.alerts} />
      </Reveal>

      {/* S8 */}
      <Reveal>
        <TimelinePanel items={data.timeline} />
      </Reveal>
    </>
  );
}

function PanelHead({ id, label, title, right }: { id: string; label: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <span className="wm-label">{label}</span>
        <h2 id={id} className="h5 mb-0 mt-1">{title}</h2>
      </div>
      {right}
    </div>
  );
}

function FinTile({ label, value, sub, icon }: { label: string; value: string; sub: string; icon: string }) {
  return (
    <div className="col">
      <div className="wm-card wm-fin-tile h-100">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span className="wm-label">{label}</span>
          <i className={`bi ${icon} text-primary`} aria-hidden="true" />
        </div>
        <div className="wm-money fw-bold wm-fin-tile__value">{value}</div>
        <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{sub}</div>
      </div>
    </div>
  );
}

/* ----------------------------- S5 documents ------------------------------- */

const col = createColumnHelper<PendingDoc>();

function DocsTable({ docs }: { docs: PendingDoc[] }) {
  const now = useClientNow();
  const nowMs = now ? now.getTime() : null;

   
  const columns = useMemo<ColumnDef<PendingDoc, any>[]>(() => [
    col.accessor("name", { header: "Document", cell: (c) => <span className="fw-semibold">{c.getValue()}</span> }),
    col.accessor("requiredFor", {
      header: "Required for",
      enableSorting: false,
      cell: (c) => <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span>,
    }),
    col.accessor("status", {
      header: "Status",
      cell: (c) => {
        const st = c.row.original.status;
        return <span className={`wm-chip ${DOC_STATUS[st].chip}`}>{DOC_STATUS[st].label}</span>;
      },
    }),
    col.accessor("due", {
      header: "Due (EAT)",
      meta: { label: "Due (EAT)" },
      cell: (c) => {
        const doc = c.row.original;
        if (doc.status === "signed" || doc.status === "uploaded") return <span className="text-secondary">Done</span>;
        const days = nowMs !== null ? daysFromNow(c.getValue(), nowMs) : null;
        return (
          <span className="wm-num">
            {fmtDate(c.getValue())}
            {days !== null && days <= 7 ? <span className="wm-chip wm-chip--bad ms-2">{days <= 0 ? "due today" : `due in ${days}d`}</span> : null}
          </span>
        );
      },
    }),
    col.display({
      id: "action",
      header: "",
      enableSorting: false,
      meta: { align: "end", label: "Action" },
      cell: (c) => {
        const doc = c.row.original;
        if (doc.status === "signed" || doc.status === "uploaded") {
          return <Link href={`/app/documents?doc=${doc.id}`} className="wm-btn wm-btn--ghost wm-btn--sm">View</Link>;
        }
        return (
          <Link href={`/app/documents?doc=${doc.id}&action=${doc.action}`} className="wm-btn wm-btn--primary wm-btn--sm">
            {doc.action === "esign" ? "E-sign" : "Upload"} <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        );
      },
    }),
  ], [nowMs]);

  return <DataTable data={docs} columns={columns} caption="Pending documents with due dates" getRowId={(d) => d.id} initialSorting={[{ id: "due", desc: false }]} />;
}

/* ----------------------------- S7 alerts ---------------------------------- */

function AlertsPanel({ alerts }: { alerts: AlertItem[] }) {
  const dismissed = useDismissedAlerts();
  const dismiss = useDismissAlert();
  const toast = useToast();
  const hidden = dismissed.data ?? [];
  const list = alerts.filter((a) => !hidden.includes(a.id));

  return (
    <section id="alerts" className="wm-cc-panel" aria-labelledby="alerts-h">
      <PanelHead id="alerts-h" label="Alerts" title="Next actions" right={<span className="wm-chip wm-num">{list.length} open</span>} />
      {list.length === 0 ? (
        <div className="wm-card wm-cc-caught text-center">
          <i className="bi bi-check2-circle text-success" aria-hidden="true" />
          <div className="fw-semibold mt-1">You&apos;re all caught up.</div>
          <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>New alerts appear here as your file changes.</div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {list.map((a) => {
            const t = TONE[a.tone];
            const critical = a.tone === "critical";
            return (
              <article key={a.id} className={`wm-alert wm-alert--${a.tone}${critical ? " wm-flash-overdue" : ""}`} aria-label={`${t.label}: ${a.title}`}>
                <span className="wm-alert__icon" aria-hidden="true"><i className={`bi ${t.icon}`} /></span>
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {critical ? <span className="wm-pulse" aria-hidden="true" /> : null}
                    <span className="fw-semibold">{a.title}</span>
                  </div>
                  <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{a.body}</div>
                  <div className="wm-num text-secondary mt-1" style={{ fontSize: "var(--fs-label)" }}>{fmtDateTime(a.at)}</div>
                </div>
                <div className="d-flex flex-column gap-1 align-items-stretch flex-shrink-0">
                  {a.href ? <Link href={a.href} className="wm-btn wm-btn--outline wm-btn--sm">{a.cta ?? "Open"}</Link> : null}
                  {critical ? (
                    <span className="wm-chip wm-chip--sos justify-content-center"><i className="bi bi-pin-angle-fill" aria-hidden="true" /> Pinned</span>
                  ) : (
                    <button
                      type="button"
                      className="wm-btn wm-btn--ghost wm-btn--sm"
                      onClick={() =>
                        dismiss.mutate(a.id, {
                          onSuccess: () => toast.push({ variant: "ok", title: "Alert dismissed", body: "Hidden on this device." }),
                        })
                      }
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* --------------------------- S8 timeline + week ---------------------------- */

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Africa/Nairobi" });
const DAY_NUM = new Intl.DateTimeFormat("en-GB", { day: "2-digit", timeZone: "Africa/Nairobi" });

function TimelinePanel({ items }: { items: TimelineItem[] }) {
  const now = useClientNow();
  const recent = items.filter((i) => i.group === "recent").slice(0, 5);
  const upcoming = items.filter((i) => i.group === "upcoming").slice(0, 5);
  const week = now
    ? Array.from({ length: 7 }, (_, i) => new Date(now.getTime() + i * 86_400_000))
    : [];
  const todayKey = now ? eatDay(now.toISOString()) : null;

  return (
    <section id="timeline" className="wm-cc-panel" aria-labelledby="tl-h">
      <PanelHead id="tl-h" label="Timeline" title="Recent activity & what's due" right={<Link href="/app/timeline" className="wm-btn wm-btn--ghost wm-btn--sm">Full timeline <i className="bi bi-arrow-right" aria-hidden="true" /></Link>} />

      <div className="wm-cc-week" role="list" aria-label="Next seven days (EAT)">
        {week.length === 0
          ? Array.from({ length: 7 }, (_, i) => <div key={i} className="wm-cc-week__day wm-skeleton" role="listitem" aria-hidden="true" />)
          : week.map((d) => {
              const key = eatDay(d.toISOString());
              const due = upcoming.filter((u) => eatDay(u.at) === key).length;
              return (
                <Link key={key} href="/app/timeline" role="listitem" className={`wm-cc-week__day${key === todayKey ? " is-today" : ""}`} aria-label={`${fmtDate(d.toISOString())}${due ? `, ${due} due` : ""}`}>
                  <span className="wm-cc-week__wd">{WEEKDAY.format(d)}</span>
                  <span className="wm-cc-week__dn wm-num">{DAY_NUM.format(d)}</span>
                  {due ? <span className="wm-cc-week__dot" aria-hidden="true" /> : null}
                </Link>
              );
            })}
      </div>

      <div className="row g-3 mt-1">
        <div className="col-12 col-lg-6">
          <span className="wm-label">Recent</span>
          <ul className="wm-cc-tl">
            {recent.map((i) => (
              <li key={i.id}><Link href={i.href} className="wm-cc-tl__item"><span className={`wm-cc-tl__dot wm-cc-tl__dot--${i.kind}`} aria-hidden="true" /><span className="flex-grow-1">{i.title}</span><span className="wm-num text-secondary" style={{ fontSize: "var(--fs-label)" }}>{fmtDate(i.at)}</span></Link></li>
            ))}
          </ul>
        </div>
        <div className="col-12 col-lg-6">
          <span className="wm-label">Due next</span>
          <ul className="wm-cc-tl">
            {upcoming.map((i) => (
              <li key={i.id}><Link href={i.href} className="wm-cc-tl__item"><span className={`wm-cc-tl__dot wm-cc-tl__dot--${i.kind}`} aria-hidden="true" /><span className="flex-grow-1">{i.title}</span><span className="wm-num text-secondary" style={{ fontSize: "var(--fs-label)" }} suppressHydrationWarning>{fmtDate(i.at)} · {relativeTime(i.at)}</span></Link></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
