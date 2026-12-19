// src/pages/recruiter/wallet/WalletDrawers.tsx — 5 deep-linkable tabbed drawers for R-4 Payment Wallet
import { useMemo, useState } from "react";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { fmtDate, kes, maskAccount, maskPhone, relativeTime } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  CommissionEntry,
  OnboardingDraft,
  PayoutEntry,
  RecruitLead,
  RecruiterRoute,
  WalletLedgerEntry,
  WalletSummary,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import {
  EmptyState,
  LeadStatusChip,
  MoneyBadge,
  RegionBadge,
  SimulatedBadge,
} from "../../../components/shared/ChipsAndBadges";
import { StatusBarRow } from "../../../components/shared/Charts";

export function WalletDrawers({
  payoutDrawerItem,
  creditDrawerItem,
  activeDrawer,
  activeTab,
  onTabChange,
  onClosePayout,
  onCloseCredit,
  onCloseDrawer,
  summary,
  ledger,
  leads,
  changeRequests,
  draft,
  onOpenModal,
  onNavigate,
}: {
  payoutDrawerItem: PayoutEntry | null;
  creditDrawerItem: CommissionEntry | null;
  activeDrawer: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onClosePayout: () => void;
  onCloseCredit: () => void;
  onCloseDrawer: () => void;
  summary: WalletSummary;
  ledger: WalletLedgerEntry[];
  leads: RecruitLead[];
  changeRequests: ChangeRequestRecord[];
  draft: OnboardingDraft;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const [ledgerType, setLedgerType] = useState<string>("all");
  const [ledgerQuery, setLedgerQuery] = useState("");
  const projTab: "pipeline" | "inactive" | "recurring" =
    activeTab === "inactive" || activeTab === "recurring" ? activeTab : "pipeline";
  const [crTab, setCrTab] = useState<"queue" | "policy">("queue");

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  const payoutTab = ["receipt", "ledger", "audit"].includes(activeTab) ? activeTab : "receipt";
  const creditTab = ["details", "recruit", "ledger"].includes(activeTab) ? activeTab : "details";

  const linkedPayoutLedger = useMemo(() => {
    if (!payoutDrawerItem) return [];
    return ledger.filter(
      (e) => e.sourceRef === payoutDrawerItem.ref || e.id === payoutDrawerItem.ledgerRef
    );
  }, [ledger, payoutDrawerItem]);

  const linkedCreditLedger = useMemo(() => {
    if (!creditDrawerItem) return [];
    return ledger.filter(
      (e) => e.sourceRef === creditDrawerItem.id || e.id === creditDrawerItem.ledgerRef
    );
  }, [ledger, creditDrawerItem]);

  const linkedLead = useMemo(() => {
    if (!creditDrawerItem) return null;
    return leads.find((l) => l.id === creditDrawerItem.recruitId) ?? null;
  }, [leads, creditDrawerItem]);

  const filteredLedger = useMemo(() => {
    const q = ledgerQuery.trim().toLowerCase();
    return ledger.filter((e) => {
      if (ledgerType !== "all" && e.entryType !== ledgerType) return false;
      if (!q) return true;
      return (
        e.id.toLowerCase().includes(q) ||
        e.sourceRef.toLowerCase().includes(q) ||
        e.memo.toLowerCase().includes(q) ||
        e.debitAccount.toLowerCase().includes(q) ||
        e.creditAccount.toLowerCase().includes(q)
      );
    });
  }, [ledger, ledgerType, ledgerQuery]);

  const pipelineLeads = useMemo(
    () => leads.filter((l) => !l.archived && !l.commissioned && ["new", "pending", "active", "onboarded"].includes(l.status)),
    [leads]
  );
  const inactiveLeads = useMemo(
    () => leads.filter((l) => !l.archived && l.status === "inactive"),
    [leads]
  );
  const abroadActiveLeads = useMemo(
    () => leads.filter((l) => !l.archived && l.targetRegion !== "local" && (l.status === "solid" || l.status === "onboarded")),
    [leads]
  );

  const ledgerSum = useMemo(() => ledger.reduce((s, e) => s + e.amountKes, 0), [ledger]);

  const copyReceiptText = (p: PayoutEntry) => {
    const text = `WORKMO Payout Receipt (${p.status.toUpperCase()})\nRef: ${p.ref}\nLedger: ${p.ledgerRef ?? "—"}\nDate: ${fmtDate(p.date, true)}\nChannel: ${p.channel.toUpperCase()} (${p.destination})\nGross: ${kes(p.amountKes)} | Fee: ${kes(p.feeKes ?? 0)} | Net: ${kes(p.netAmountKes ?? p.amountKes)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    pushToast("success", "Receipt copied", `${p.ref} copied to clipboard.`);
  };

  return (
    <div className="page-recr-wallet">
      {/* 1. Payout Receipt & Detail Drawer (?payout=PO-001) */}
      <Drawer
        open={Boolean(payoutDrawerItem)}
        onClose={onClosePayout}
        wide
        title={payoutDrawerItem ? `Payout Receipt · ${payoutDrawerItem.ref}` : "Payout Receipt"}
        subtitle={
          payoutDrawerItem
            ? `${payoutDrawerItem.id} · ${fmtDate(payoutDrawerItem.date, true)}`
            : undefined
        }
        headerBadge={
          payoutDrawerItem && (
            <span
              className={`wm-st-chip ${
                payoutDrawerItem.status === "completed"
                  ? "wm-st-chip--ok"
                  : payoutDrawerItem.status === "processing"
                  ? "wm-st-chip--proc"
                  : "wm-st-chip--sim"
              }`}
            >
              {payoutDrawerItem.status === "simulated" ? "SIMULATED" : payoutDrawerItem.status}
            </span>
          )
        }
        footer={
          payoutDrawerItem && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                onClick={() => onOpenModal("dispute", { target: payoutDrawerItem.id })}
              >
                <i className="bi bi-flag" />
                {payoutDrawerItem.disputed ? "View / Update Dispute" : "Dispute Payout"}
              </button>
              <div className="d-flex gap-2 flex-wrap">
                {payoutDrawerItem.status !== "completed" && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-success wm-btn-sm"
                    onClick={() => onOpenModal("settle-payout", { target: payoutDrawerItem.id })}
                  >
                    <i className="bi bi-check2-circle" />
                    Simulate Settled
                  </button>
                )}
                <button
                  type="button"
                  className="wm-btn wm-btn-primary wm-btn-sm"
                  onClick={() => copyReceiptText(payoutDrawerItem)}
                >
                  <i className="bi bi-clipboard-check" />
                  Copy Receipt
                </button>
              </div>
            </div>
          )
        }
      >
        {payoutDrawerItem && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "receipt", label: "Receipt" },
                { id: "ledger", label: `Ledger (${linkedPayoutLedger.length})` },
                { id: "audit", label: "Audit Trail" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={payoutTab === t.id}
                  className={`wm-tab-btn ${payoutTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {payoutTab === "receipt" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-receipt-sheet text-center">
                  <div className="text-secondary text-uppercase small fw-bold" style={{ letterSpacing: "0.06em" }}>
                    Net Payout Amount
                  </div>
                  <div className="wm-font-display fw-bold fs-2 wm-tabular mt-1" style={{ color: "var(--brand-secondary)" }}>
                    {kes(payoutDrawerItem.netAmountKes ?? payoutDrawerItem.amountKes)}
                  </div>
                  <div className="text-secondary small wm-tabular mt-1">
                    Gross {kes(payoutDrawerItem.amountKes)} · Fee {kes(payoutDrawerItem.feeKes ?? 0)}
                  </div>
                  {payoutDrawerItem.status === "simulated" && (
                    <div className="mt-2">
                      <SimulatedBadge label="SIMULATED · Not Sent To Live Rail" />
                    </div>
                  )}
                </div>

                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Reference</div>
                      <div className="wm-locked-field__val wm-tabular"><code>{payoutDrawerItem.ref}</code></div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Channel</div>
                      <div className="wm-locked-field__val text-uppercase">{payoutDrawerItem.channel}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">
                        Destination <i className="bi bi-lock-fill" />
                      </div>
                      <div className="wm-locked-field__val wm-tabular">{payoutDrawerItem.destination}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Commission Model</div>
                      <div className="wm-locked-field__val text-capitalize">{payoutDrawerItem.model ?? "per-head"}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Cycle</div>
                      <div className="wm-locked-field__val">{payoutDrawerItem.cycleLabel ?? "Feb 2026"}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Initiated By</div>
                      <div className="wm-locked-field__val text-capitalize">
                        {(payoutDrawerItem.initiatedBy ?? "auto-instant").replace("-", " ")}
                      </div>
                    </div>
                  </div>
                </div>

                {payoutDrawerItem.note && (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    <strong className="text-primary d-block mb-1">Memo</strong>
                    {payoutDrawerItem.note}
                  </div>
                )}

                {payoutDrawerItem.disputed && (
                  <div className="p-3 rounded-3 border border-danger small">
                    <div className="fw-bold text-danger">
                      <i className="bi bi-flag-fill me-1" />
                      Dispute Logged · {payoutDrawerItem.disputeRef}
                    </div>
                    <div className="text-secondary mt-1">{payoutDrawerItem.disputeReason}</div>
                  </div>
                )}
              </div>
            )}

            {payoutTab === "ledger" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {linkedPayoutLedger.length === 0 ? (
                  <EmptyState
                    icon="bi-journal-x"
                    title="Archived prior-month ledger row"
                    description="Summary postings older than the current window are consolidated into your monthly tax stub."
                  />
                ) : (
                  linkedPayoutLedger.map((e) => (
                    <div key={e.id} className="wm-card-muted p-3 rounded-3 small">
                      <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                        <code className="fw-bold">{e.id}</code>
                        <MoneyBadge amount={e.amountKes} />
                      </div>
                      <div className="wm-tabular text-secondary">
                        DR <code>{e.debitAccount}</code> → CR <code>{e.creditAccount}</code>
                      </div>
                      <div className="text-secondary mt-1">{e.memo}</div>
                      <div className="text-secondary mt-1 wm-tabular" style={{ fontSize: "0.7rem" }}>
                        Balance after: {kes(e.balanceAfterKes)} · {fmtDate(e.date, true)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {payoutTab === "audit" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="fw-semibold">Payout record created</div>
                  <div className="text-secondary">
                    Source: {payoutDrawerItem.initiatedBy ?? "auto-instant"} · {fmtDate(payoutDrawerItem.date, true)}
                  </div>
                </div>
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="fw-semibold">Locked destination check passed</div>
                  <div className="text-secondary">
                    Matched R-1 settlement rail ({payoutDrawerItem.destination}) — zero override detected.
                  </div>
                </div>
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="fw-semibold">Reconciliation status: SYNCED</div>
                  <div className="text-secondary">
                    Debits equal credits · Ref <code>{payoutDrawerItem.ledgerRef ?? "WM-LED-ARCH"}</code>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 2. Commission Credit Detail Drawer (?credit=WM-COM-...) */}
      <Drawer
        open={Boolean(creditDrawerItem)}
        onClose={onCloseCredit}
        wide
        title={creditDrawerItem ? creditDrawerItem.recruitName : "Commission Credit"}
        subtitle={
          creditDrawerItem
            ? `${creditDrawerItem.id} · ${creditDrawerItem.ref}`
            : undefined
        }
        headerBadge={
          creditDrawerItem && (
            <span
              className={`wm-st-chip ${
                creditDrawerItem.trigger === "solid"
                  ? "wm-trig--solid"
                  : creditDrawerItem.trigger === "recurring"
                  ? "wm-trig--recurring"
                  : "wm-trig--referral"
              }`}
            >
              {creditDrawerItem.trigger.toUpperCase()}
            </span>
          )
        }
        footer={
          creditDrawerItem && (
            <div className="d-flex gap-2 flex-wrap">
              {creditDrawerItem.recruitId.startsWith("WM-LEAD") && (
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onNavigate("/recruiter/recruits", { lead: creditDrawerItem.recruitId })}
                >
                  <i className="bi bi-person-badge" />
                  Inspect in R-3 Recruits →
                </button>
              )}
              {creditDrawerItem.recruitId.startsWith("WM-REF") && (
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onNavigate("/recruiter/referrals")}
                >
                  <i className="bi bi-share-fill" />
                  Open R-5 Referrals →
                </button>
              )}
              <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={onCloseCredit}>
                Close
              </button>
            </div>
          )
        }
      >
        {creditDrawerItem && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "details", label: "Details" },
                { id: "recruit", label: "Linked Source" },
                { id: "ledger", label: `Ledger (${linkedCreditLedger.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={creditTab === t.id}
                  className={`wm-tab-btn ${creditTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {creditTab === "details" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-receipt-sheet text-center">
                  <div className="text-secondary text-uppercase small fw-bold">
                    {creditDrawerItem.status === "credited"
                      ? "Credited Commission"
                      : creditDrawerItem.status === "pending"
                      ? "Pending Cycle Settlement"
                      : "Projected (Unvested)"}
                  </div>
                  <div
                    className="wm-font-display fw-bold fs-2 wm-tabular mt-1"
                    style={{
                      color:
                        creditDrawerItem.status === "credited"
                          ? "var(--brand-secondary)"
                          : "var(--brand-primary)",
                    }}
                  >
                    +{kes(creditDrawerItem.amountKes)}
                  </div>
                  <div className="small text-secondary mt-1 wm-tabular">
                    {fmtDate(creditDrawerItem.date, true)} · {creditDrawerItem.cycleLabel ?? "Feb 2026"}
                  </div>
                </div>

                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Trigger Rule</div>
                      <div className="wm-locked-field__val text-capitalize">{creditDrawerItem.trigger}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Status</div>
                      <div className="wm-locked-field__val text-capitalize">{creditDrawerItem.status}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Source ID</div>
                      <div className="wm-locked-field__val wm-tabular"><code>{creditDrawerItem.recruitId}</code></div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-locked-field">
                      <div className="wm-locked-field__label">Destination / County</div>
                      <div className="wm-locked-field__val">{creditDrawerItem.country ?? "Kenya"}</div>
                    </div>
                  </div>
                </div>

                {creditDrawerItem.region && (
                  <div><RegionBadge region={creditDrawerItem.region} /></div>
                )}

                {creditDrawerItem.note && (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    {creditDrawerItem.note}
                  </div>
                )}
              </div>
            )}

            {creditTab === "recruit" && (
              <div className="wm-reveal">
                {linkedLead ? (
                  <div className="wm-card p-3 small d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <strong>{linkedLead.name}</strong>
                      <LeadStatusChip status={linkedLead.status} />
                    </div>
                    <div className="text-secondary">
                      {linkedLead.id} · {linkedLead.county} · {linkedLead.targetRole}
                    </div>
                    <div className="text-secondary">Phone: {maskPhone(linkedLead.phone)}</div>
                    <div className="text-secondary">{linkedLead.notes}</div>
                  </div>
                ) : (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary">
                    <strong>Referred Recruiter:</strong> {creditDrawerItem.recruitName} ({creditDrawerItem.recruitId})
                    {creditDrawerItem.activeClientsCount
                      ? ` · ${creditDrawerItem.activeClientsCount} active clients × KES 50 = ${kes(creditDrawerItem.amountKes)}.`
                      : "."}
                  </div>
                )}
              </div>
            )}

            {creditTab === "ledger" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {linkedCreditLedger.length === 0 ? (
                  <EmptyState
                    icon="bi-hourglass-split"
                    title="Not posted to ledger yet"
                    description={
                      creditDrawerItem.status === "projected"
                        ? "Projected commissions only hit the double-entry ledger once the recruit turns solid."
                        : "Pending monthly recurring credits post on the last Friday of the month (EAT)."
                    }
                  />
                ) : (
                  linkedCreditLedger.map((e) => (
                    <div key={e.id} className="wm-card-muted p-3 rounded-3 small">
                      <div className="d-flex justify-content-between mb-1">
                        <code>{e.id}</code>
                        <MoneyBadge amount={e.amountKes} tone="positive" />
                      </div>
                      <div className="wm-tabular text-secondary">
                        DR <code>{e.debitAccount}</code> → CR <code>{e.creditAccount}</code>
                      </div>
                      <div className="text-secondary mt-1">{e.memo}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 3. Full Double-Entry Ledger Drawer (?drawer=ledger) */}
      <Drawer
        open={activeDrawer === "ledger"}
        onClose={onCloseDrawer}
        wide
        title="The One Ledger — Double-Entry History"
        subtitle={`Every KES movement in ${summary.walletId} balances debits = credits (EAT).`}
        headerBadge={
          <span className="wm-st-chip wm-st-chip--ok">
            <i className="bi bi-check-circle-fill" />
            {summary.reconciliationStatus}
          </span>
        }
      >
        <div className="row g-2 mb-3 small text-center">
          <div className="col-4">
            <div className="wm-card-muted p-2 rounded-3">
              <div className="text-secondary" style={{ fontSize: "0.68rem" }}>Total Debits</div>
              <MoneyBadge amount={ledgerSum} />
            </div>
          </div>
          <div className="col-4">
            <div className="wm-card-muted p-2 rounded-3">
              <div className="text-secondary" style={{ fontSize: "0.68rem" }}>Total Credits</div>
              <MoneyBadge amount={ledgerSum} />
            </div>
          </div>
          <div className="col-4">
            <div className="wm-card-muted p-2 rounded-3">
              <div className="text-secondary" style={{ fontSize: "0.68rem" }}>Imbalance</div>
              <MoneyBadge amount={0} tone="positive" />
            </div>
          </div>
        </div>

        <div className="d-flex gap-2 flex-wrap mb-3">
          <input
            type="search"
            className="wm-input flex-grow-1"
            placeholder="Search ref, memo, account…"
            value={ledgerQuery}
            onChange={(e) => setLedgerQuery(e.target.value)}
          />
          <select
            className="wm-select"
            style={{ width: "auto" }}
            value={ledgerType}
            onChange={(e) => setLedgerType(e.target.value)}
          >
            <option value="all">All types</option>
            <option value="commission">Commissions</option>
            <option value="withdrawal">Withdrawals</option>
            <option value="payout">Payouts</option>
          </select>
        </div>

        <div className="d-flex flex-column gap-2">
          {filteredLedger.map((e) => (
            <div key={e.id} className="wm-card-muted p-3 rounded-3 small">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <code className="fw-bold">{e.id}</code>
                  <span className="badge rounded-pill text-bg-light ms-2 text-uppercase" style={{ fontSize: "0.64rem" }}>
                    {e.entryType}
                  </span>
                </div>
                <MoneyBadge
                  amount={e.amountKes}
                  tone={e.entryType === "commission" ? "positive" : "neutral"}
                />
              </div>
              <div className="text-secondary mt-1">{e.memo}</div>
              <div className="text-secondary wm-tabular mt-1" style={{ fontSize: "0.72rem" }}>
                DR <code>{e.debitAccount}</code> → CR <code>{e.creditAccount}</code> · Src <code>{e.sourceRef}</code>
              </div>
              <div className="d-flex justify-content-between text-secondary wm-tabular mt-1" style={{ fontSize: "0.68rem" }}>
                <span>{fmtDate(e.date, true)}</span>
                <span>Bal after: {kes(e.balanceAfterKes)}</span>
              </div>
            </div>
          ))}
        </div>
      </Drawer>

      {/* 4. Projected Earnings Breakdown Drawer (?drawer=projected) */}
      <Drawer
        open={activeDrawer === "projected"}
        onClose={onCloseDrawer}
        wide
        title="Projected Earnings Breakdown"
        subtitle="Projected = expected from pending/active recruits (plus dormant inactive pool kept separate)."
      >
        <div className="wm-tabs mb-3">
          <button type="button" className={`wm-tab-btn ${projTab === "pipeline" ? "is-active" : ""}`} onClick={() => onTabChange("pipeline")}>
            Pending / Active ({pipelineLeads.length})
          </button>
          <button type="button" className={`wm-tab-btn ${projTab === "inactive" ? "is-active" : ""}`} onClick={() => onTabChange("inactive")}>
            Inactive ({inactiveLeads.length})
          </button>
          <button type="button" className={`wm-tab-btn ${projTab === "recurring" ? "is-active" : ""}`} onClick={() => onTabChange("recurring")}>
            Abroad Recurring ({abroadActiveLeads.length})
          </button>
        </div>

        {projTab === "pipeline" && (
          <div className="d-flex flex-column gap-2">
            <div className="mb-2">
              <StatusBarRow
                label="Onboarded (1 step to vest)"
                count={pipelineLeads.filter((l) => l.status === "onboarded").length}
                total={Math.max(1, pipelineLeads.length)}
                amountKes={pipelineLeads.filter((l) => l.status === "onboarded").length * 500}
                color="var(--lead-onboarded)"
              />
            </div>
            {pipelineLeads.map((l) => (
              <div key={l.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
                <div className="min-w-0">
                  <button
                    type="button"
                    className="btn btn-link p-0 fw-semibold text-decoration-none text-start"
                    onClick={() => onNavigate("/recruiter/recruits", { lead: l.id })}
                  >
                    {l.name}
                  </button>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                    {l.id} · {l.county} · {l.targetRole}
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <LeadStatusChip status={l.status} />
                  <MoneyBadge amount={500} tone="projected" />
                </div>
              </div>
            ))}
          </div>
        )}

        {projTab === "inactive" && (
          <div className="d-flex flex-column gap-2">
            <div className="wm-card-muted p-3 rounded-3 small text-secondary mb-2">
              Inactive leads carry <strong>{kes(inactiveLeads.length * 500)}</strong> in <em>dormant</em> potential if re-engaged. They are shown separately so your main projected earnings stay realistic.
            </div>
            {inactiveLeads.length === 0 ? (
              <EmptyState icon="bi-emoji-smile" title="Zero inactive recruits" description="Every candidate in your list is moving forward." />
            ) : (
              inactiveLeads.map((l) => (
                <div key={l.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
                  <div>
                    <div className="fw-semibold">{l.name}</div>
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                      {l.id} · Last nudge {relativeTime(l.lastFollowUpAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    onClick={() => onNavigate("/recruiter/recruits", { lead: l.id })}
                  >
                    Re-engage →
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {projTab === "recurring" && (
          <div className="d-flex flex-column gap-2">
            <div className="wm-card-muted p-3 rounded-3 small text-secondary mb-2">
              Under the <strong>Monthly Recurring</strong> model, each active abroad client yields <strong>{kes(350)}/month</strong>. Currently {abroadActiveLeads.length} abroad client(s) represent <strong>{kes(abroadActiveLeads.length * 350)}/mo</strong>.
            </div>
            {abroadActiveLeads.map((l) => (
              <div key={l.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
                <div>
                  <div className="fw-semibold">{l.name}</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>{l.targetRole}</div>
                </div>
                <MoneyBadge amount={350} tone="accent" suffix="/mo" />
              </div>
            ))}
          </div>
        )}
      </Drawer>

      {/* 5. Change Requests Queue Drawer (?drawer=change-requests) */}
      <Drawer
        open={activeDrawer === "change-requests"}
        onClose={onCloseDrawer}
        title="Payment Change Requests"
        subtitle="Admin-gated queue shared across R-1, R-4, R-8 & R-9."
        footer={
          <button
            type="button"
            className="wm-btn wm-btn-navy wm-btn-sm"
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
              description="Your locked M-Pesa line and bank settlement account are verified with no open edits."
              actionLabel="Request Admin Change →"
              onAction={() => onOpenModal("change-request")}
            />
          ) : (
            <div className="d-flex flex-column gap-2">
              {changeRequests.map((req) => (
                <div key={req.id} className="wm-card-muted p-3 rounded-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                    <code className="fw-bold">{req.id}</code>
                    <SimulatedBadge label="Queued · Admin" />
                  </div>
                  <div>
                    <strong>{req.field}:</strong> {req.currentValueMasked} → <strong>{req.requestedValue}</strong>
                  </div>
                  <div className="text-secondary mt-1">{req.reason}</div>
                  <div className="text-secondary mt-1 wm-tabular" style={{ fontSize: "0.7rem" }}>
                    {fmtDate(req.submittedAt, true)} · OTP Verified: Yes
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="d-flex flex-column gap-2 small text-secondary" style={{ lineHeight: 1.65 }}>
            <div className="wm-card-muted p-3 rounded-3">
              <strong className="text-primary d-block mb-1">Active Locked Rail</strong>
              M-Pesa: <strong>{maskPhone(draft.mpesaPhone || "+254712849201")}</strong>
              <br />
              Bank: <strong>{bank.name} · {maskAccount(draft.bankAccountNumber || "128492044821")}</strong>
              <br />
              Schedule: <strong>{draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Cycle"}</strong>
            </div>
            <p>
              To protect ground recruiters from SIM-swap or account-takeover payout theft, WORKMO locks payment details immediately after R-1 submission. Every edit requires a written reason, a 6-digit SMS OTP, and Finance/Compliance approval.
            </p>
            <p className="mb-0">
              <strong>Important:</strong> Your existing settlement details remain active until Admin explicitly approves the replacement request.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
}
