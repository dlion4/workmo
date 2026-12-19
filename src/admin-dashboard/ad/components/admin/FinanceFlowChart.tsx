import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { financeFlowData } from "../../data/mockData";
import { kes } from "../../utils/format";

interface FinanceFlowChartProps {
  onNavigate: (path: string) => void;
}

export function FinanceFlowChart({ onNavigate }: FinanceFlowChartProps) {
  const [scope, setScope] = useState<"all" | "loans" | "commissions">("all");

  const totalDisb = financeFlowData.reduce((s, r) => s + r.disbursements, 0);
  const totalRep = financeFlowData.reduce((s, r) => s + r.repayments, 0);
  const totalCom = financeFlowData.reduce((s, r) => s + r.commissions, 0);
  const recovery = ((totalRep / totalDisb) * 100).toFixed(1);

  return (
    <section className="wm-card mb-4 wm-reveal">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S4</span>
            Finance Flow — Org Money Curve
            <span className="wm-chip wm-chip--success">Double-Entry Balanced</span>
          </h2>
          <p className="wm-section-sub">Disbursements vs repayments vs advances vs recruiter commissions (7-month trailing).</p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="wm-seg" role="group" aria-label="Finance stream toggle">
            {(["all", "loans", "commissions"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`wm-seg-btn ${scope === k ? "wm-seg-btn--active" : ""}`}
                onClick={() => setScope(k)}
              >
                {k === "all" ? "All Streams" : k === "loans" ? "Loans" : "Commissions"}
              </button>
            ))}
          </div>
          <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/finance")}>
            Open AD-6 <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>

      <div className="wm-chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={financeFlowData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="wmDisb" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-primary)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="wmRep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-success)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--brand-success)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="wmAdv" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-purple)" stopOpacity={0.24} />
                <stop offset="95%" stopColor="var(--brand-purple)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="wmCom" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-accent)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--brand-accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
            <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
            <YAxis stroke="var(--text-tertiary)" fontSize={11} tickLine={false} tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`} />
            <Tooltip
              formatter={(v) => [kes(Number(v)), ""]}
              contentStyle={{
                backgroundColor: "var(--surface-1)",
                border: "1px solid var(--border-strong)",
                borderRadius: 10,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
            {(scope === "all" || scope === "loans") && (
              <>
                <Area type="monotone" dataKey="disbursements" name="Disbursements" stroke="var(--brand-primary)" strokeWidth={2.2} fill="url(#wmDisb)" />
                <Area type="monotone" dataKey="repayments" name="Repayments" stroke="var(--brand-success)" strokeWidth={2.2} fill="url(#wmRep)" />
              </>
            )}
            {scope === "all" && (
              <Area type="monotone" dataKey="advances" name="Advances" stroke="var(--brand-purple)" strokeWidth={2} fill="url(#wmAdv)" />
            )}
            {(scope === "all" || scope === "commissions") && (
              <Area type="monotone" dataKey="commissions" name="Commissions" stroke="var(--brand-accent)" strokeWidth={2} fill="url(#wmCom)" />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="row row-cols-2 row-cols-md-4 g-2 mt-3 pt-3 border-top">
        <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Disbursed</span><span className="wm-kv-value wm-mono">{kes(totalDisb)}</span></div></div>
        <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Repaid</span><span className="wm-kv-value wm-mono wm-text-success">{kes(totalRep)}</span></div></div>
        <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Recovery Rate</span><span className="wm-kv-value wm-mono wm-text-brand">{recovery}%</span></div></div>
        <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Commissions</span><span className="wm-kv-value wm-mono wm-text-accent">{kes(totalCom)}</span></div></div>
      </div>
    </section>
  );
}
