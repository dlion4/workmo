// src/pages/recruiter/referrals/ReferralsDrawers.tsx — 4 deep-linkable tabbed drawers for R-5 Referrals
import { useMemo, useState } from "react";
import { fmtDate, kes, maskPhone, relativeTime } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import type {
  ReferralAuditEntry,
  ReferralEntry,
  ReferralLedgerEntry,
  RecruiterRoute,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { EmptyState, MoneyBadge, RegionBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { StatusBarRow } from "../../../components/shared/Charts";

export function ReferralsDrawers({
  selectedReferral,
  activeDrawer,
  activeTab,
  onTabChange,
  onCloseReferral,
  onCloseDrawer,
  referrals,
  ledger,
  auditEntries,
  onOpenReferral,
  onOpenModal,
  onNavigate,
}: {
  selectedReferral: ReferralEntry | null;
  activeDrawer: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCloseReferral: () => void;
  onCloseDrawer: () => void;
  referrals: ReferralEntry[];
  ledger: ReferralLedgerEntry[];
  auditEntries: ReferralAuditEntry[];
  onOpenReferral: (id: string) => void;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onNavigate: (route: RecruiterRoute) => void;
}) {
  const { pushToast } = useToast();
  const [auditCat, setAuditCat] = useState("all");
  const [clientQuery, setClientQuery] = useState("");
  const [chainTab, setChainTab] = useState<"tree" | "county" | "cohort">("tree");

  const refTab = ["overview", "clients", "ledger", "audit"].includes(activeTab) ? activeTab : "overview";

  const linkedClients = useMemo(
    () => (selectedReferral ? ledger.filter((l) => l.referredById === selectedReferral.id) : []),
    [ledger, selectedReferral]
  );

  const linkedAudit = useMemo(
    () => (selectedReferral ? auditEntries.filter((a) => a.referralId === selectedReferral.id) : []),
    [auditEntries, selectedReferral]
  );

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    return ledger.filter((c) => {
      if (!q) return true;
      return (
        c.clientName.toLowerCase().includes(q) ||
        c.clientId.toLowerCase().includes(q) ||
        c.referredByName.toLowerCase().includes(q) ||
        c.clientRegion.toLowerCase().includes(q)
      );
    });
  }, [ledger, clientQuery]);

  const filteredAudit = useMemo(
    () => auditEntries.filter((a) => auditCat === "all" || a.category === auditCat),
    [auditEntries, auditCat]
  );

  const countyGroups = useMemo(() => {
    const map = new Map<string, { county: string; refs: number; clients: number; kesTotal: number }>();
    for (const r of referrals) {
      const cur = map.get(r.county) ?? { county: r.county, refs: 0, clients: 0, kesTotal: 0 };
      cur.refs += 1;
      cur.clients += r.activeClientsBrought;
      cur.kesTotal += r.earningsKes;
      map.set(r.county, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.kesTotal - a.kesTotal || b.refs - a.refs);
  }, [referrals]);

  const statusBadge = (st: ReferralEntry["status"]) => (
    <span className={`wm-rstat wm-rstat--${st} text-capitalize`}>
      <i
        className={`bi ${
          st === "active"
            ? "bi-check-circle-fill"
            : st === "onboarding"
            ? "bi-hourglass-split"
            : st === "flagged"
            ? "bi-shield-exclamation"
            : "bi-pause-circle"
        }`}
      />
      {st}
    </span>
  );

  return (
    <div className="page-recr-referrals">
      {/* 1. Referred Recruiter Detail Drawer (?ref=WM-REF-0001) */}
      <Drawer
        open={Boolean(selectedReferral)}
        onClose={onCloseReferral}
        wide
        title={selectedReferral ? selectedReferral.referredName : "Referred Recruiter"}
        subtitle={
          selectedReferral
            ? `${selectedReferral.id} · ${selectedReferral.county} · Joined ${fmtDate(selectedReferral.joinedAt)}`
            : undefined
        }
        headerBadge={selectedReferral ? statusBadge(selectedReferral.status) : undefined}
        footer={
          selectedReferral && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                onClick={() => onOpenModal("flag-fraud", { target: selectedReferral.id })}
              >
                <i className="bi bi-flag" />
                {selectedReferral.status === "flagged" ? "Review Flag" : "Flag Fraud"}
              </button>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onOpenModal("nudge", { target: selectedReferral.id })}
                >
                  <i className="bi bi-whatsapp" />
                  Nudge (SIM)
                </button>
                <button
                  type="button"
                  className="wm-btn wm-btn-accent wm-btn-sm"
                  onClick={() => onOpenModal("simulate-client", { target: selectedReferral.id })}
                >
                  <i className="bi bi-plus-circle" />
                  Simulate Client (+KES 50)
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedReferral && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "overview", label: "Overview" },
                { id: "clients", label: `Clients (${linkedClients.length})` },
                { id: "ledger", label: "50 KES Ledger" },
                { id: "audit", label: `Audit (${linkedAudit.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={refTab === t.id}
                  className={`wm-tab-btn ${refTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {refTab === "overview" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="row g-2 text-center">
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Recruits Brought</div>
                      <div className="fw-bold wm-font-display fs-4 wm-tabular">
                        {selectedReferral.recruitsBrought ?? selectedReferral.activeClientsBrought}
                      </div>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Active Clients</div>
                      <div className="fw-bold wm-font-display fs-4 wm-tabular text-primary">
                        {selectedReferral.activeClientsBrought}
                      </div>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Total Earned</div>
                      <div className="mt-1">
                        <MoneyBadge amount={selectedReferral.earningsKes} tone="positive" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Phone (Masked)</div>
                      <div className="fw-semibold wm-tabular mt-1">{maskPhone(selectedReferral.phone)}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>County / Focus</div>
                      <div className="fw-semibold mt-1 d-flex align-items-center gap-2 flex-wrap">
                        <span>{selectedReferral.county}</span>
                        {selectedReferral.targetRegion && <RegionBadge region={selectedReferral.targetRegion} />}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Invite Ref</div>
                      <div className="fw-semibold mt-1"><code>{selectedReferral.inviteRef ?? "REF-INV-SIM"}</code></div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Last Active</div>
                      <div className="fw-semibold wm-tabular mt-1">
                        {relativeTime(selectedReferral.lastActiveAt ?? selectedReferral.joinedAt)}
                      </div>
                    </div>
                  </div>
                </div>

                {selectedReferral.flaggedReason && (
                  <div className="p-3 rounded-3 border border-danger small">
                    <div className="fw-bold text-danger">
                      <i className="bi bi-shield-exclamation me-1" />
                      Flagged for Clawback Review
                    </div>
                    <div className="text-secondary mt-1">{selectedReferral.flaggedReason}</div>
                  </div>
                )}

                <div className="wm-card p-3 small">
                  <div className="fw-bold mb-1">Field Notes</div>
                  <div className="text-secondary">{selectedReferral.note ?? "No additional field notes yet."}</div>
                </div>
              </div>
            )}

            {refTab === "clients" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {linkedClients.length === 0 ? (
                  <EmptyState
                    icon="bi-people"
                    title="No active clients brought yet"
                    description="Once this recruiter onboards candidates who turn active, every client appears here and yields KES 50."
                    actionLabel="Simulate Active Client (+KES 50)"
                    onAction={() => onOpenModal("simulate-client", { target: selectedReferral.id })}
                  />
                ) : (
                  linkedClients.map((c) => (
                    <div
                      key={c.id}
                      className={`wm-chain-client-pill ${
                        c.status === "reversed-fraud"
                          ? "wm-chain-client-pill--fraud"
                          : c.status === "pending"
                          ? "wm-chain-client-pill--inactive"
                          : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="fw-semibold small text-truncate">{c.clientName}</div>
                        <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                          {c.clientId} · {c.clientRegion.toUpperCase()} · {fmtDate(c.date)}
                        </div>
                      </div>
                      <div className="text-end flex-shrink-0">
                        <MoneyBadge
                          amount={c.amountKes}
                          tone={c.status === "credited" ? "positive" : c.status === "reversed-fraud" ? "danger" : "projected"}
                        />
                        <div className="text-secondary text-capitalize" style={{ fontSize: "0.66rem" }}>
                          {c.status.replace("-", " ")}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {refTab === "ledger" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {linkedClients.length === 0 ? (
                  <EmptyState icon="bi-journal-x" title="No KES 50 credits yet" description="Credits post automatically when brought clients become active." />
                ) : (
                  linkedClients.map((c) => (
                    <div key={c.id} className="wm-card-muted p-3 rounded-3 small">
                      <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                        <code className="fw-bold">{c.id}</code>
                        <MoneyBadge amount={c.amountKes} tone={c.status === "credited" ? "positive" : c.status === "reversed-fraud" ? "danger" : "accent"} />
                      </div>
                      <div className="text-secondary">
                        Client: <strong>{c.clientName}</strong> · Ref <code>{c.ref}</code>
                      </div>
                      <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.7rem" }}>
                        {fmtDate(c.date, true)} · Ledger <code>{c.ledgerRef}</code>
                      </div>
                    </div>
                  ))
                )}
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm align-self-start mt-1"
                  onClick={() => onNavigate("/recruiter/wallet")}
                >
                  Open R-4 Payment Wallet →
                </button>
              </div>
            )}

            {refTab === "audit" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {linkedAudit.length === 0 ? (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    No referral-specific audit events recorded yet.
                  </div>
                ) : (
                  linkedAudit.map((a) => (
                    <div key={a.id} className="wm-card-muted p-3 rounded-3 small">
                      <div className="fw-semibold">{a.action}</div>
                      <div className="text-secondary mt-1" style={{ fontSize: "0.72rem" }}>
                        {a.actor}{a.reason ? ` · Reason: “${a.reason}”` : ""}
                      </div>
                      <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.68rem" }}>
                        {fmtDate(a.at, true)} · <code>{a.hmac}</code>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 2. All Referred-Network Clients Drawer (?drawer=clients) */}
      <Drawer
        open={activeDrawer === "clients"}
        onClose={onCloseDrawer}
        wide
        title={`Network Active Clients (${ledger.length})`}
        subtitle="Every client brought by recruiters you referred yields KES 50/cycle while active."
      >
        <input
          type="search"
          className="wm-input mb-3"
          placeholder="Search client name, member ID, or referrer…"
          value={clientQuery}
          onChange={(e) => setClientQuery(e.target.value)}
        />
        <div className="d-flex flex-column gap-2">
          {filteredClients.map((c) => (
            <div
              key={c.id}
              className={`wm-chain-client-pill ${
                c.status === "reversed-fraud" ? "wm-chain-client-pill--fraud" : c.status === "pending" ? "wm-chain-client-pill--inactive" : ""
              }`}
            >
              <div className="min-w-0">
                <div className="fw-semibold small">{c.clientName}</div>
                <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                  {c.clientId} · via{" "}
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    style={{ fontSize: "0.7rem" }}
                    onClick={() => onOpenReferral(c.referredById)}
                  >
                    {c.referredByName}
                  </button>{" "}
                  · {fmtDate(c.date)}
                </div>
              </div>
              <div className="text-end flex-shrink-0">
                <MoneyBadge
                  amount={c.amountKes}
                  tone={c.status === "credited" ? "positive" : c.status === "reversed-fraud" ? "danger" : "projected"}
                />
                <div className="text-secondary text-capitalize" style={{ fontSize: "0.66rem" }}>
                  {c.status.replace("-", " ")}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Drawer>

      {/* 3. Expanded Chain Breakdown Drawer (?drawer=chain-expand) */}
      <Drawer
        open={activeDrawer === "chain-expand"}
        onClose={onCloseDrawer}
        wide
        title="Referral Chain Analytics"
        subtitle="Two-tier network map: You → Referred Recruiters → Their Active Clients."
      >
        <div className="wm-tabs mb-3">
          <button type="button" className={`wm-tab-btn ${chainTab === "tree" ? "is-active" : ""}`} onClick={() => setChainTab("tree")}>
            Full Tree
          </button>
          <button type="button" className={`wm-tab-btn ${chainTab === "county" ? "is-active" : ""}`} onClick={() => setChainTab("county")}>
            By County ({countyGroups.length})
          </button>
          <button type="button" className={`wm-tab-btn ${chainTab === "cohort" ? "is-active" : ""}`} onClick={() => setChainTab("cohort")}>
            Status Mix
          </button>
        </div>

        {chainTab === "tree" && (
          <div className="d-flex flex-column gap-2">
            {referrals.map((r) => (
              <div key={r.id} className="wm-card-muted p-3 rounded-3 small">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-link p-0 fw-bold text-decoration-none"
                    onClick={() => onOpenReferral(r.id)}
                  >
                    {r.referredName} ({r.id})
                  </button>
                  <div className="d-flex align-items-center gap-2">
                    {statusBadge(r.status)}
                    <MoneyBadge amount={r.earningsKes} tone="positive" />
                  </div>
                </div>
                <div className="text-secondary mt-1">
                  {r.county} · {r.activeClientsBrought} active client{r.activeClientsBrought === 1 ? "" : "s"} × {kes(50)}
                </div>
              </div>
            ))}
          </div>
        )}

        {chainTab === "county" && (
          <div className="d-flex flex-column gap-3">
            {countyGroups.map((g) => (
              <StatusBarRow
                key={g.county}
                label={`${g.county} (${g.refs} agent${g.refs === 1 ? "" : "s"})`}
                count={g.clients}
                total={Math.max(1, referrals.reduce((s, r) => s + r.activeClientsBrought, 0))}
                amountKes={g.kesTotal}
                color="var(--brand-primary)"
              />
            ))}
          </div>
        )}

        {chainTab === "cohort" && (
          <div className="d-flex flex-column gap-3">
            {(["active", "onboarding", "inactive", "flagged"] as const).map((st) => {
              const subset = referrals.filter((r) => r.status === st);
              const color =
                st === "active"
                  ? "var(--brand-secondary)"
                  : st === "onboarding"
                  ? "var(--brand-info)"
                  : st === "flagged"
                  ? "var(--brand-danger)"
                  : "var(--text-tertiary)";
              return (
                <StatusBarRow
                  key={st}
                  label={st.charAt(0).toUpperCase() + st.slice(1)}
                  count={subset.length}
                  total={Math.max(1, referrals.length)}
                  amountKes={subset.reduce((s, r) => s + r.earningsKes, 0)}
                  color={color}
                />
              );
            })}
          </div>
        )}
      </Drawer>

      {/* 4. Full Referral Audit Drawer (?drawer=audit) */}
      <Drawer
        open={activeDrawer === "audit"}
        onClose={onCloseDrawer}
        wide
        title="Referral Audit Trail"
        subtitle="EAT-timestamped log of invites, KES 50 credits, sweeps, fraud flags & exports."
        headerBadge={<SimulatedBadge label="HMAC · SIM" />}
      >
        <div className="wm-tabs mb-3">
          {["all", "invite", "credit", "sweep", "fraud", "code", "export"].map((c) => (
            <button
              key={c}
              type="button"
              className={`wm-tab-btn text-capitalize ${auditCat === c ? "is-active" : ""}`}
              onClick={() => setAuditCat(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="d-flex flex-column gap-2">
          {filteredAudit.map((a) => (
            <div key={a.id} className="wm-card-muted p-3 rounded-3 small">
              <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                <div className="fw-semibold">
                  {a.action}
                  {a.referralId && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 ms-2 text-decoration-none wm-tabular"
                      onClick={() => onOpenReferral(a.referralId!)}
                    >
                      {a.referralId}
                    </button>
                  )}
                </div>
                <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.64rem" }}>
                  {a.category}
                </span>
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: "0.72rem" }}>
                {a.actor}{a.reason ? ` · Reason: “${a.reason}”` : ""}
              </div>
              <div className="d-flex justify-content-between align-items-center text-secondary wm-tabular mt-1" style={{ fontSize: "0.68rem" }}>
                <span>{fmtDate(a.at, true)}</span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-secondary"
                  style={{ fontSize: "0.68rem" }}
                  onClick={() => {
                    navigator.clipboard?.writeText(a.hmac).catch(() => {});
                    pushToast("info", "Audit hash copied", a.hmac);
                  }}
                >
                  <code>{a.hmac}</code>
                </button>
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
