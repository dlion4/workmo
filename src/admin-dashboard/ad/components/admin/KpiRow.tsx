import { useAdminState } from "../../services/stateStore";
import { StatCard } from "../shared/StatCard";
import { kes } from "../../utils/format";

interface KpiRowProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function KpiRow({ onOpenOverlay, onNavigate }: KpiRowProps) {
  const { stats, can } = useAdminState();

  return (
    <section className="mb-4 wm-reveal">
      <div className="wm-section-head mb-3">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S2</span>
            Executive KPIs &amp; Capital Overview
          </h2>
          <p className="wm-section-sub">Aggregated across Kenya operations, abroad placements, and the double-entry ledger.</p>
        </div>
        <span className="wm-mono wm-fs-xs wm-text-tertiary d-none d-md-inline">Tabular · EAT</span>
      </div>

      <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
        {can("view:clients") && (
          <div className="col">
            <StatCard
              label="Total Members"
              value={stats.totalMembers}
              delta="+18% mo"
              deltaType="positive"
              icon="bi-people-fill"
              tone="primary"
              subtext="47 counties"
              onClick={() => onNavigate("/admin/clients")}
            />
          </div>
        )}

        {can("view:jobs") && (
          <div className="col">
            <StatCard
              label="Placed (Abroad + Local)"
              value={stats.placedCount}
              delta="94.2% rate"
              deltaType="positive"
              icon="bi-briefcase-fill"
              tone="secondary"
              subtext="7 regions"
              onClick={() => onNavigate("/admin/jobs")}
            />
          </div>
        )}

        {can("view:finance") && (
          <>
            <div className="col">
              <StatCard
                label="Total Financed (All-Time)"
                value={stats.totalFinancedKes}
                formatter={kes}
                delta="+KES 420K wk"
                deltaType="positive"
                icon="bi-currency-exchange"
                tone="accent"
                subtext="WNPL pool"
                onClick={() => onNavigate("/admin/finance")}
              />
            </div>
            <div className="col">
              <StatCard
                label="Total Repaid"
                value={stats.totalRepaidKes}
                formatter={kes}
                delta="89.4% on-time"
                deltaType="positive"
                icon="bi-arrow-down-left-circle-fill"
                tone="success"
                subtext="M-Pesa + Bank"
                onClick={() => onNavigate("/admin/loans")}
              />
            </div>
            <div className="col">
              <StatCard
                label="Outstanding Loans"
                value={stats.outstandingLoansKes}
                formatter={kes}
                delta={`${stats.overdueLoansCount} overdue`}
                deltaType="urgent"
                icon="bi-cash-coin"
                tone="warning"
                subtext="Fixed & PAYG"
                onClick={() => onNavigate("/admin/loans")}
              />
            </div>
            <div className="col">
              <StatCard
                label="Advances Outstanding"
                value={stats.advancesOutstandingKes}
                formatter={kes}
                delta="1–3 mo term"
                deltaType="neutral"
                icon="bi-lightning-charge-fill"
                tone="purple"
                subtext="Salary bridge"
                onClick={() => onNavigate("/admin/finance")}
              />
            </div>
          </>
        )}

        {can("view:sos") && (
          <div className="col">
            <StatCard
              label="SOS Fund Pool"
              value={stats.sosFundPoolKes}
              formatter={kes}
              delta={`${stats.activeSosCount} active`}
              deltaType="urgent"
              pulse={stats.activeSosCount > 0}
              icon="bi-shield-fill-exclamation"
              tone="sos"
              subtext="Repatriation"
              onClick={() => onOpenOverlay("sos-incident", { id: "WM-SOS-2026-00021" })}
            />
          </div>
        )}

        {(can("view:finance") || can("view:recruiters")) && (
          <div className="col">
            <StatCard
              label="Commissions Payable"
              value={stats.commissionsPayableKes}
              formatter={kes}
              delta="Batch ready"
              deltaType="positive"
              icon="bi-award-fill"
              tone="info"
              subtext="500 KES/head"
              onClick={() => can("pay:commissions") ? onOpenOverlay("pay-commissions") : onNavigate("/admin/recruiters")}
            />
          </div>
        )}
      </div>
    </section>
  );
}
