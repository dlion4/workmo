"use client";

/* J-1 · S1 welcome + state ribbon · S2 KPI row (count-up) · S3 active application
   tracker with the next action inline. */

import Link from "@/components/ui/wm-link";
import { CountUp } from "@/components/ui/count-up";
import { Reveal } from "@/components/ui/reveal";
import { useClientNow } from "@/components/ui/office-map";
import { enterDelay } from "@/components/ui/enter";
import { APP_FLOW, TERMINAL_STATES, type AppState, type CommandCenterData, type FinanceSnapshot, type MemberApp, type PendingDoc } from "@/types/app";
import type { Job } from "@/types";
import { jobById } from "@/data/jobs";
import { contractByType } from "@/data/contracts";
import { fmtDate, kes, relativeTime } from "@/data/format";
import { NODE_HREF, STATE_META, daysFromNow, jobWithEmployer } from "@/components/app-command/meta";

export function CcHero({ data }: { data: CommandCenterData }) {
  const { file, applications, docs, finance } = data;
  const active = applications.find((a) => !TERMINAL_STATES.includes(a.state)) ?? applications[0];
  const activeCount = applications.filter((a) => !TERMINAL_STATES.includes(a.state)).length;
  const needDocs = docs.filter((d) => d.status === "missing" || d.status === "verifying").length;
  const activeJob = active ? jobWithEmployer(active.jobId) : null;

  return (
    <>
      {/* S1 — welcome + state ribbon */}
      <section className="wm-cc-hero" aria-labelledby="cc-title">
        <div className="wm-enter" style={enterDelay(0)}>
          <span className="wm-label">Command center · {file.county} County</span>
          <h1 id="cc-title" className="wm-cc-hero__title">Welcome back, {file.firstName}.</h1>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center wm-enter" style={enterDelay(1)}>
          {active ? (
            <span className={`wm-chip ${STATE_META[active.state].chip} wm-cc-ribbon${active.state === "approved" ? " wm-flash-approved" : ""}`}>
              <i className={`bi ${STATE_META[active.state].icon}`} aria-hidden="true" />
              {STATE_META[active.state].label} · {active.id}
            </span>
          ) : null}
          {file.recruiter ? (
            <span className="wm-chip">
              <i className="bi bi-person-heart" aria-hidden="true" /> Brought to WORKMO by {file.recruiter.name} · {file.recruiter.hub}
            </span>
          ) : null}
          <span className="wm-chip wm-chip--ok">
            <i className="bi bi-life-preserver" aria-hidden="true" /> SOS fund · {finance.sosTier} · active
          </span>
        </div>
      </section>

      {/* S2 — KPI row */}
      <section className="wm-cc-kpis" aria-label="Key numbers">
        <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
          <Kpi label="Active applications" icon="bi-folder-check" sub={`${applications.length} in total`}>
            <CountUp value={activeCount} />
          </Kpi>
          <Kpi label="Saved jobs" icon="bi-bookmark-heart" sub={<Link href="/app/jobs?saved=1">Open JobBag</Link>}>
            <CountUp value={data.saved.length} />
          </Kpi>
          <Kpi label="Pending documents" icon="bi-file-earmark-break" sub={<DocsDue docs={docs} />}>
            <CountUp value={needDocs} />
          </Kpi>
          <Kpi label="Wallet balance" icon="bi-wallet2" sub="Virtual account · SIMULATED">
            <span className="wm-money"><CountUp value={finance.walletKes} prefix="KES " /></span>
          </Kpi>
          <Kpi label="Outstanding loan" icon="bi-cash-stack" sub={finance.loanKes === null ? "Not disbursed yet" : "Balance"}>
            <span className="wm-money"><CountUp value={finance.loanKes ?? 0} prefix="KES " /></span>
          </Kpi>
          <Kpi label="Next instalment" icon="bi-calendar2-check" sub={finance.nextInstalment ? "Auto-collected" : finance.nextNote}>
            <span className="wm-money">{finance.nextInstalment ? kes(finance.nextInstalment.amountKes) : "After 1st salary"}</span>
          </Kpi>
        </div>
      </section>

      {/* S3 — active application tracker */}
      {active ? (
        <Reveal>
          <AppTracker app={active} job={activeJob?.job} employerName={activeJob?.employerName ?? ""} finance={finance} />
        </Reveal>
      ) : null}
    </>
  );
}

function Kpi({ label, icon, sub, children }: { label: string; icon: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="col">
      <div className="wm-card wm-cc-kpi wm-hover-lift h-100">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="wm-label">{label}</span>
          <span className="wm-cc-kpi__icon" aria-hidden="true"><i className={`bi ${icon}`} /></span>
        </div>
        <div className="wm-cc-kpi__value">{children}</div>
        {sub ? <div className="wm-cc-kpi__sub">{sub}</div> : null}
      </div>
    </div>
  );
}

/** "n due within 7 days" — computed after mount so server HTML never disagrees */
function DocsDue({ docs }: { docs: PendingDoc[] }) {
  const now = useClientNow();
  if (!now) return <span>Checking due dates…</span>;
  const n = docs.filter((d) => (d.status === "missing" || d.status === "verifying") && daysFromNow(d.due, now.getTime()) <= 7).length;
  return <span>{n} due within 7 days</span>;
}

function AppTracker({ app, job, employerName, finance }: { app: MemberApp; job: Job | undefined; employerName: string; finance: FinanceSnapshot }) {
  const idx = APP_FLOW.indexOf(app.state);
  const terminal = TERMINAL_STATES.includes(app.state);
  const meta = STATE_META[app.state];
  const contract = app.contract ? contractByType(app.contract)?.label : undefined;
  const step = idx >= 0 ? idx + 1 : null;

  return (
    <section className="wm-card wm-cc-track" aria-labelledby="track-h">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
        <div className="min-w-0">
          <span className="wm-label">Active application</span>
          <h2 id="track-h" className="h5 mb-0 mt-1">{job?.title ?? app.jobId}</h2>
          <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
            {app.id}{employerName ? ` · ${employerName}` : ""}{contract ? ` · ${contract}` : ""}
          </div>
        </div>
        {step ? <span className="wm-chip wm-num">Step {step} of {APP_FLOW.length}</span> : null}
      </div>

      {terminal ? (
        <p className="wm-cc-track__terminal mb-3">
          <i className={`bi ${meta.icon}`} aria-hidden="true" /> This application is {meta.label.toLowerCase()}. Your recruiter can explain next steps in Messages.
        </p>
      ) : (
        <ol className="wm-cc-flow" aria-label="Application progress">
          {APP_FLOW.map((s: AppState, i) => {
            const done = idx > i;
            const current = idx === i;
            return (
              <li key={s}>
                <Link
                  href={NODE_HREF[s]}
                  className={`wm-cc-flow__node${done ? " is-done" : ""}${current ? " is-current" : ""}`}
                  aria-current={current ? "step" : undefined}
                  title={`${i + 1}. ${STATE_META[s].label}`}
                >
                  <span className="wm-cc-flow__dot" aria-hidden="true">
                    {done ? <i className="bi bi-check-lg" /> : i + 1}
                  </span>
                  <span className="wm-cc-flow__label">{STATE_META[s].label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {app.next ? (
        <div className="wm-cc-next">
          <div className="min-w-0">
            <span className="wm-label">Next action</span>
            <div className="fw-semibold">{app.next.label}</div>
            {app.next.due ? (
              <div className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                Due {fmtDate(app.next.due)} · <span suppressHydrationWarning>{relativeTime(app.next.due)}</span>
              </div>
            ) : null}
          </div>
          <Link href={app.next.href} className="wm-btn wm-btn--primary">
            Do it now <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      ) : app.state === "saved" ? (
        <div className="wm-cc-next">
          <div>
            <span className="wm-label">Next action</span>
            <div className="fw-semibold">Choose a financing contract for this job</div>
          </div>
          <Link href={`/app/contracts?job=${app.jobId}`} className="wm-btn wm-btn--accent">
            Choose contract <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
      <span className="visually-hidden">Finance: {finance.nextNote}</span>
    </section>
  );
}

/* re-exported for the panels module so both read the same job record */
export { jobById };
