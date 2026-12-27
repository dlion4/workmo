"use client";

/* J-6 Application & Repayment Status (workmoMO.md §6 J-6, §14).
   Worker applied, was placed and financed — show repayment amount, model
   chooser (Fixed, PAYG, Lump-sum), amortization schedule curve, progress ring,
   early repayment and restructure wizards. */

import { useState } from "react";
import { useRouter, useSearchParams } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import type { RepaymentModelType } from "@/types/app-status";
import { CountUp } from "@/components/ui/count-up";
import { ContractChip, RegionChip, SectorChip, SimulatedChip } from "@/components/ui/badges";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { useToast } from "@/components/providers";
import { useStatusDashboard, useStatusDashboardActions } from "@/services/hooks";
import { fmtDate, fmtDateTime, kes } from "@/data/format";
import {
  AmortizationDrawer,
  ApplicationSwitcherModal,
  AuditTrailDrawer,
  EarlyRepayWizard,
  LockModelModal,
  MpesaInstalmentModal,
  RepaymentContractModal,
  RestructureWizard,
} from "@/components/app-status/status-overlays";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function ApplicationStatusPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const actions = useStatusDashboardActions();

  const urlAppId = searchParams.get("app") || undefined;

  // Selected Repayment Model parameters
  const [modelType, setModelType] = useState<RepaymentModelType>("fixed");
  const [termMonths, setTermMonths] = useState<number>(18);
  const [paygPct, setPaygPct] = useState<number>(10);

  const { data, isLoading } = useStatusDashboard(urlAppId, modelType, termMonths, paygPct);

  // Overlay states
  const [showLockModal, setShowLockModal] = useState(false);
  const [showAmortizationDrawer, setShowAmortizationDrawer] = useState(false);
  const [showEarlyRepayWizard, setShowEarlyRepayWizard] = useState(false);
  const [showRestructureWizard, setShowRestructureWizard] = useState(false);
  const [showAppSwitcher, setShowAppSwitcher] = useState(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);
  const [showContractDoc, setShowContractDoc] = useState(false);
  const [showMpesaInstalment, setShowMpesaInstalment] = useState(false);

  if (isLoading || !data) {
    return (
      <div className="p-4" aria-busy="true">
        <div className="wm-skeleton mb-3" style={{ height: 60 }} />
        <div className="wm-skeleton mb-4" style={{ height: 180 }} />
        <div className="wm-skeleton" style={{ height: 350 }} />
      </div>
    );
  }

  const { placement, financing, progress, schedule, auditTrail, availableApplications } = data;

  const chartData = schedule.rows.map((r) => ({
    name: `M${r.period}`,
    balance: r.balanceKes,
    instalment: r.instalmentKes,
    principal: r.principalKes,
    interest: r.interestKes,
  }));

  const remainingBalance = Math.max(0, financing.totalRepayableKes - progress.repaidKes);

  return (
    <div className="wm-status-dash d-flex flex-column gap-4">
      {/* S1 — STATUS HEADER & PLACEMENT SUMMARY */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <span className="wm-label text-primary">Deployment &amp; Financing State</span>
            <div className="d-flex align-items-center gap-2 mt-1">
              <h1 className="h4 fw-bold mb-0">Application &amp; Repayment Status</h1>
              <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                <i className="bi bi-patch-check-fill me-1" aria-hidden="true" />
                {placement.state.toUpperCase()}
              </span>
            </div>
            <p className="text-secondary small mb-0 mt-1">
              Active loan schedule for foreign work placement. Choose or restructure your repayment model below.
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowAppSwitcher(true)}
            >
              <i className="bi bi-arrow-repeat me-1" aria-hidden="true" /> Switch Application ({availableApplications.length})
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowAuditDrawer(true)}
            >
              <i className="bi bi-clock-history me-1" aria-hidden="true" /> Audit Log
            </button>
          </div>
        </div>

        {/* Placement summary card */}
        <div className="p-3 rounded-2 bg-light border d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="fw-bold fs-6">{placement.jobTitle}</span>
              <span className="badge bg-primary-subtle text-primary">{placement.applicationId}</span>
            </div>
            <div className="text-secondary small">
              <strong>Employer:</strong> {placement.employerName} • {placement.city}, {placement.country}
            </div>
            <div className="text-muted small">
              Deployment Start Date: <span className="wm-num fw-semibold text-dark">{fmtDate(placement.startDate)}</span>
            </div>
          </div>
          <div className="text-end">
            <div className="text-muted small">Approved Foreign Salary:</div>
            <div className="h5 fw-bold text-success mb-0">{kes(placement.monthlySalaryKes)}/mo</div>
          </div>
        </div>
      </section>

      {/* S5 & S2 — REPAYMENT PROGRESS RING & FINANCING SUMMARY */}
      <section className="row g-3">
        {/* S5: Progress Ring */}
        <div className="col-12 col-md-5">
          <div className="bg-white p-4 rounded-3 border shadow-sm h-100 d-flex flex-column justify-content-between">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold mb-0">Repayment Progress</h2>
              <span className="badge bg-primary-subtle text-primary">
                {progress.progressPct}% Settled
              </span>
            </div>

            <div className="d-flex align-items-center gap-4 my-2">
              <div className="position-relative" style={{ width: 100, height: 100 }}>
                <svg className="w-100 h-100" viewBox="0 0 36 36">
                  <path
                    className="text-secondary opacity-25"
                    strokeWidth="3.8"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-primary"
                    strokeDasharray={`${progress.progressPct}, 100`}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="position-absolute top-50 start-50 translate-middle text-center">
                  <span className="h5 fw-bold mb-0 wm-num">{progress.progressPct}%</span>
                </div>
              </div>

              <div className="flex-grow-1">
                <div className="small text-muted">Total Repaid:</div>
                <div className="h5 fw-bold text-success mb-1">{kes(progress.repaidKes)}</div>
                <div className="small text-muted">Remaining Balance:</div>
                <div className="fw-bold text-dark">{kes(remainingBalance)}</div>
              </div>
            </div>

            <div className="p-2 bg-light rounded border small mt-2">
              <div className="d-flex justify-content-between">
                <span>Next Instalment Due:</span>
                <span className="fw-bold text-danger">{fmtDate(progress.nextInstalmentDate)}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span>Instalment Amount:</span>
                <span className="fw-bold text-primary">{kes(progress.nextInstalmentKes)}</span>
              </div>
            </div>

            <div className="mt-3">
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm w-100"
                onClick={() => setShowMpesaInstalment(true)}
              >
                <i className="bi bi-phone me-1" aria-hidden="true" /> Pay Monthly Instalment with M-Pesa
              </button>
            </div>
          </div>
        </div>

        {/* S2: Financing Summary Card */}
        <div className="col-12 col-md-7">
          <div className="bg-white p-4 rounded-3 border shadow-sm h-100 d-flex flex-column justify-content-between">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h6 fw-bold mb-0">Financing Ledger Summary</h2>
              <span className="badge bg-secondary-subtle text-secondary wm-num">
                {financing.loanRef}
              </span>
            </div>

            <div className="row g-2 small mb-3">
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Contract:</div>
                  <div className="fw-bold text-dark text-capitalize">{financing.contractType}</div>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Financed Principal:</div>
                  <div className="fw-bold text-primary">{kes(financing.loanPrincipalKes)}</div>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Paid Upfront:</div>
                  <div className="fw-bold text-success">{kes(financing.workerPaidUpfrontKes)}</div>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Interest Rate:</div>
                  <div className="fw-bold text-dark">{financing.interestPct}% p.a.</div>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Total Repayable:</div>
                  <div className="fw-bold text-primary">{kes(financing.totalRepayableKes)}</div>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="p-2 bg-light rounded border">
                  <div className="text-muted">Early Payoff Bonus:</div>
                  <div className="fw-bold text-success">-2% Discount</div>
                </div>
              </div>
            </div>

            <div className="p-2 bg-light rounded border text-muted small d-flex align-items-center justify-content-between">
              <span>
                <i className="bi bi-info-circle text-primary me-1" aria-hidden="true" />
                <strong>Trigger:</strong> {financing.repaymentStartTrigger}
              </span>
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none small"
                onClick={() => setShowContractDoc(true)}
              >
                View Contract Covenants →
              </button>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
              <CrossLinkChip
                href="/finance"
                icon="bi-bank2"
                label="Tracked in Finance · instalments & statements"
                title="This loan is repaid on the Finance dashboard — open it to see instalments, statements and the repayment plan"
                solid
              />
              <span className="text-muted small">Same loan, one record — Jobs shows the placement, Finance shows the money.</span>
            </div>
          </div>
        </div>
      </section>

      {/* S3 — REPAYMENT MODEL CHOOSER */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="h5 fw-bold mb-0">Select / Adjust Your Repayment Model</h2>
          <span className="text-muted small">Choose how deductions from your salary will be calculated</span>
        </div>
        <p className="text-secondary small mb-3">
          Select one of the 3 repayment mechanisms below. You can lock your model with 2FA or restructure it as career conditions change.
        </p>

        <div className="row g-3">
          {/* Card 1: Fixed Duration */}
          <div className="col-12 col-md-4">
            <div
              id="model-card-fixed"
              className={`p-3 rounded-3 border h-100 cursor-pointer ${
                modelType === "fixed" ? "border-primary bg-light shadow-sm" : "bg-white"
              }`}
              onClick={() => setModelType("fixed")}
              role="button"
              tabIndex={0}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge bg-primary-subtle text-primary">Model 1</span>
                {modelType === "fixed" && <span className="badge bg-primary">Active</span>}
              </div>
              <h3 className="h6 fw-bold mb-1">Fixed Duration Reducing</h3>
              <p className="text-secondary small mb-3">
                Equal monthly instalments over set duration (12, 18, 24, or 36 months).
              </p>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Duration: {termMonths} Months</label>
                <div className="btn-group w-100 btn-group-sm" role="group">
                  {[12, 18, 24, 36].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`btn ${termMonths === m ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTermMonths(m);
                      }}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-top mt-auto text-end">
                <span className="text-muted small">Instalment: </span>
                <span className="fw-bold text-primary fs-6">
                  {kes(
                    modelType === "fixed"
                      ? schedule.monthlyInstalmentKes
                      : Math.round((financing.loanPrincipalKes * 1.08) / termMonths)
                  )}
                  /mo
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: PAYG */}
          <div className="col-12 col-md-4">
            <div
              id="model-card-payg"
              className={`p-3 rounded-3 border h-100 cursor-pointer ${
                modelType === "payg" ? "border-primary bg-light shadow-sm" : "bg-white"
              }`}
              onClick={() => setModelType("payg")}
              role="button"
              tabIndex={0}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge bg-warning-subtle text-warning-emphasis">Model 2</span>
                {modelType === "payg" && <span className="badge bg-primary">Active</span>}
              </div>
              <h3 className="h6 fw-bold mb-1">Pay-As-You-Go (%)</h3>
              <p className="text-secondary small mb-3">
                Flexible deductions proportionate to monthly wages. Good for variable income.
              </p>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Rate: {paygPct}% of monthly wage</label>
                <input
                  type="range"
                  className="form-range"
                  min={5}
                  max={25}
                  step={1}
                  value={paygPct}
                  onChange={(e) => setPaygPct(Number(e.target.value))}
                />
              </div>
              <div className="pt-2 border-top mt-auto text-end">
                <span className="text-muted small">Deduction: </span>
                <span className="fw-bold text-success fs-6">
                  {kes(Math.round((placement.monthlySalaryKes * paygPct) / 100))}/mo
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Lump Sum Bonus */}
          <div className="col-12 col-md-4">
            <div
              id="model-card-lump"
              className={`p-3 rounded-3 border h-100 cursor-pointer ${
                modelType === "lump" ? "border-primary bg-light shadow-sm" : "bg-white"
              }`}
              onClick={() => setModelType("lump")}
              role="button"
              tabIndex={0}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge bg-success-subtle text-success">Model 3</span>
                {modelType === "lump" && <span className="badge bg-primary">Active</span>}
              </div>
              <h3 className="h6 fw-bold mb-1">Lump-Sum Early Clear</h3>
              <p className="text-secondary small mb-3">
                Pay large amounts anytime to liquidate the debt early with <strong>2% cash rebate</strong>.
              </p>
              <div className="p-2 bg-white rounded border small mb-2">
                Zero penalties • 2% discount credited immediately to your Workmo wallet.
              </div>
              <div className="pt-2 border-top mt-auto text-end">
                <span className="text-muted small">Discounted Total: </span>
                <span className="fw-bold text-primary fs-6">
                  {kes(Math.round(financing.loanPrincipalKes * 0.98))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S4 — SCHEDULE PREVIEW & AMORTIZATION CURVE */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h2 className="h5 fw-bold mb-1">
              Amortization Schedule Preview &amp; Projection Curve
            </h2>
            <span className="text-muted small">
              Model: {modelType.toUpperCase()} • Monthly: {kes(schedule.monthlyInstalmentKes)} • Total: {kes(schedule.totalRepayableKes)}
            </span>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowAmortizationDrawer(true)}
            >
              <i className="bi bi-table me-1" aria-hidden="true" /> View Full Table ({schedule.rows.length} Periods)
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => setShowLockModal(true)}
            >
              <i className="bi bi-lock me-1" aria-hidden="true" /> Confirm &amp; Lock Model (2FA)
            </button>
          </div>
        </div>

        {/* Recharts Amortization Curve */}
        <div style={{ width: "100%", height: 240 }} className="mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="balanceColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1565D8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#1565D8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
              <YAxis
                stroke="#94A3B8"
                fontSize={11}
                tickFormatter={(v) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                formatter={(val) => [kes(Number(val)), "Balance Remaining"]}
                labelFormatter={(lbl) => `Period ${lbl}`}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#1565D8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#balanceColor)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Amortization Mini-Table */}
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Period</th>
                <th>Payment Date (EAT)</th>
                <th className="text-end">Principal</th>
                <th className="text-end">Interest</th>
                <th className="text-end">Instalment</th>
                <th className="text-end">Balance Remaining</th>
                <th className="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {schedule.rows.slice(0, 5).map((row) => (
                <tr key={row.period}>
                  <td className="fw-bold wm-num">Period {row.period}</td>
                  <td className="wm-num">{fmtDate(row.date)}</td>
                  <td className="text-end wm-money text-muted">{kes(row.principalKes)}</td>
                  <td className="text-end wm-money text-muted">{kes(row.interestKes)}</td>
                  <td className="text-end wm-money fw-semibold text-primary">{kes(row.instalmentKes)}</td>
                  <td className="text-end wm-money fw-bold">{kes(row.balanceKes)}</td>
                  <td className="text-center">
                    <span
                      className={`badge ${
                        row.status === "paid"
                          ? "bg-success-subtle text-success"
                          : row.status === "due"
                          ? "bg-danger-subtle text-danger"
                          : "bg-light text-muted border"
                      }`}
                    >
                      {row.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S6 — EARLY REPAYMENT & RESTRUCTURE ACTIONS */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <h2 className="h6 fw-bold mb-3">Early Liquidation &amp; Schedule Adjustments</h2>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="p-3 border rounded bg-light d-flex justify-content-between align-items-center">
              <div>
                <h3 className="h6 fw-bold mb-1">
                  <i className="bi bi-lightning-charge text-warning-emphasis me-1" aria-hidden="true" />
                  Early Lump Sum Payoff
                </h3>
                <p className="text-secondary small mb-0">
                  Pay early to settle the remaining balance with an automatic 2% cashback bonus.
                </p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm text-nowrap ms-2"
                onClick={() => setShowEarlyRepayWizard(true)}
              >
                Pay Early →
              </button>
            </div>
          </div>

          <div className="col-12 col-md-6">
            <div className="p-3 border rounded bg-light d-flex justify-content-between align-items-center">
              <div>
                <h3 className="h6 fw-bold mb-1">
                  <i className="bi bi-sliders text-primary me-1" aria-hidden="true" />
                  Restructure Schedule
                </h3>
                <p className="text-secondary small mb-0">
                  Extend loan tenor (up to 36 months) if monthly earning capacity changed. Requires 2FA.
                </p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm text-nowrap ms-2"
                onClick={() => setShowRestructureWizard(true)}
              >
                Restructure →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* S7 & S8 — GO TO FINANCE DASHBOARD & DOCUMENTS LINK */}
      <section className="p-4 rounded-3 border text-white shadow-sm" style={{ backgroundColor: "var(--brand-navy)" }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <span className="badge bg-warning text-dark mb-1">Central Finance Hub</span>
            <h2 className="h5 fw-bold mb-1 text-white">Go to Finance Dashboard</h2>
            <p className="text-light opacity-75 small mb-0" style={{ maxWidth: 640 }}>
              Access your multi-currency Workmo Wallet, Virtual Bank Account, quick advances, SOS Emergency Fund, statements, and automated ledger postings.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline text-white border-white"
              onClick={() => setShowContractDoc(true)}
            >
              <i className="bi bi-file-earmark-check me-1" aria-hidden="true" /> Repayment Contract (Vault)
            </button>
            <Link href="/finance" className="wm-btn wm-btn--primary">
              Enter Finance Dashboard <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* OVERLAYS & MODALS */}
      <LockModelModal
        open={showLockModal}
        onClose={() => setShowLockModal(false)}
        model={modelType}
        schedule={schedule}
        appId={placement.applicationId}
        actions={actions}
      />

      <AmortizationDrawer
        open={showAmortizationDrawer}
        onClose={() => setShowAmortizationDrawer(false)}
        rows={schedule.rows}
        totalRepayable={schedule.totalRepayableKes}
      />

      <EarlyRepayWizard
        open={showEarlyRepayWizard}
        onClose={() => setShowEarlyRepayWizard(false)}
        balanceKes={remainingBalance}
        appId={placement.applicationId}
        actions={actions}
      />

      <RestructureWizard
        open={showRestructureWizard}
        onClose={() => setShowRestructureWizard(false)}
        appId={placement.applicationId}
        currentPrincipal={financing.loanPrincipalKes}
        actions={actions}
      />

      <ApplicationSwitcherModal
        open={showAppSwitcher}
        onClose={() => setShowAppSwitcher(false)}
        applications={availableApplications}
        currentAppId={placement.applicationId}
        onSelectApp={(appId) => {
          router.push(`/app/status?app=${appId}`);
        }}
      />

      <AuditTrailDrawer
        open={showAuditDrawer}
        onClose={() => setShowAuditDrawer(false)}
        entries={auditTrail}
        appId={placement.applicationId}
      />

      <RepaymentContractModal
        open={showContractDoc}
        onClose={() => setShowContractDoc(false)}
        loanRef={financing.loanRef}
        totalRepayable={financing.totalRepayableKes}
        contractType={financing.contractType}
      />

      <MpesaInstalmentModal
        open={showMpesaInstalment}
        onClose={() => setShowMpesaInstalment(false)}
        instalmentAmount={progress.nextInstalmentKes}
        appId={placement.applicationId}
        actions={actions}
      />
    </div>
  );
}
