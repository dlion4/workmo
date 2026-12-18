import pageStyles from "@/finance-dashboard/styles/pages/fin-linked.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { AddLinkedAccountWizard, VerifyLinkedAccountWizard } from "@/finance-dashboard/components/finance/LinkedFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import {
  addLinkedAccount,
  exportLinkedAudit,
  getLinkedAccountsDashboard,
  registerMpesaLinkage,
  removeLinkedAccount,
  restoreLinkedAccount,
  setDefaultChannel,
  updateAccountLimits,
  verifyLinkedAccount,
} from "@/finance-dashboard/services/linked";
import type {
  AddLinkedAccountInput,
  LinkedAccount,
  LinkedType,
  LinkedUse,
  MpesaLinkage,
} from "@/finance-dashboard/types/finance";

const linkedQueryKey = ["finance", "linked-accounts"] as const;

type OverlayKind =
  | "account"
  | "verify"
  | "default"
  | "remove"
  | "restore"
  | "limits"
  | "mpesa"
  | "daraja-help"
  | "policy"
  | "help"
  | "audit"
  | "export"
  | "gate"
  | "support";

const validOverlays = new Set<OverlayKind>([
  "account", "verify", "default", "remove", "restore", "limits", "mpesa",
  "daraja-help", "policy", "help", "audit", "export", "gate", "support",
]);

const typeIcon: Record<LinkedType, string> = {
  bank: "bi-bank",
  mpesa: "bi-phone",
  airtel: "bi-sim",
  wallet: "bi-wallet2",
};

const typeLabel: Record<LinkedType, string> = {
  bank: "Bank",
  mpesa: "M-Pesa",
  airtel: "Airtel",
  wallet: "Wallet",
};

const useLabel: Record<LinkedUse, string> = {
  payout: "Payout",
  repayment: "Repayment",
  deposit: "Deposit",
};

function saveCsv(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 900, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

function StatusChip({ status }: { status: LinkedAccount["status"] }) {
  const label = status === "verified" ? "Verified" : status === "pending" ? "Pending" : status === "review" ? "In review" : "Removed";
  const icon = status === "verified" ? "bi-patch-check-fill" : status === "pending" ? "bi-hourglass-split" : status === "review" ? "bi-shield-exclamation" : "bi-slash-circle";
  return (
    <span className={`wm-status wm-status--${status}`}>
      <i className={`bi ${icon}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export function FinanceLinkedPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-linked";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const active = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return { overlay: raw && validOverlays.has(raw) ? raw : null, id: params.get("id") ?? undefined };
  }, [searchStr]);

  const openOverlay = (overlay: OverlayKind | null, id?: string) => {
    void navigate({
      to: "/finance/linked",
      search: overlay ? (id ? { overlay, id } : { overlay }) : {},
      replace: false,
    });
  };

  const [typeFilter, setTypeFilter] = useState<"all" | LinkedType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "pending" | "review" | "removed">("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "label", desc: false }]);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [defaultUse, setDefaultUse] = useState<LinkedUse>("payout");
  const [mpesaKind, setMpesaKind] = useState<MpesaLinkage["kind"]>("paybill");
  const [mpesaIdentifier, setMpesaIdentifier] = useState("");
  const [mpesaName, setMpesaName] = useState("");
  const [mpesaPin, setMpesaPin] = useState("");

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: linkedQueryKey,
    queryFn: getLinkedAccountsDashboard,
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: linkedQueryKey });

  const addMutation = useMutation({
    mutationFn: (input: AddLinkedAccountInput) => addLinkedAccount(input),
    onSuccess: (account) => {
      refresh();
      notify(`${account.label} added · verification started (SIMULATED).`, "warning");
      setAddOpen(false);
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not link account.", "danger"),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ verificationId, code }: { verificationId: string; code: string }) => verifyLinkedAccount({ verificationId, code }),
    onSuccess: (account) => {
      refresh();
      openOverlay(null);
      notify(`${account.label} verified (SIMULATED).`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Verification failed.", "danger"),
  });

  const defaultMutation = useMutation({
    mutationFn: setDefaultChannel,
    onSuccess: (account, vars) => {
      refresh();
      openOverlay(null);
      notify(
        vars.use === "repayment"
          ? `Repayment default request logged for ${account.label} — admin co-sign pending.`
          : `${useLabel[vars.use]} default set to ${account.label}.`,
        vars.use === "repayment" ? "warning" : "success",
      );
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not change default.", "danger"),
  });

  const removeMutation = useMutation({
    mutationFn: removeLinkedAccount,
    onSuccess: (account) => {
      refresh();
      openOverlay(null);
      notify(`${account.label} removed. Records kept for 7 years.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not remove account.", "danger"),
  });

  const restoreMutation = useMutation({
    mutationFn: restoreLinkedAccount,
    onSuccess: (account) => {
      refresh();
      openOverlay(null);
      notify(`${account.label} restored (SIMULATED).`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not restore.", "danger"),
  });

  const limitsMutation = useMutation({
    mutationFn: updateAccountLimits,
    onSuccess: (account) => {
      refresh();
      openOverlay(null);
      notify(`Limits saved for ${account.label}.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Limits could not be saved.", "danger"),
  });

  const mpesaMutation = useMutation({
    mutationFn: registerMpesaLinkage,
    onSuccess: (linkage) => {
      refresh();
      setMpesaIdentifier("");
      setMpesaName("");
      setMpesaPin("");
      notify(`${linkage.name} registration queued · SIMULATED Daraja request.`, "warning");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Daraja request could not be queued.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportLinkedAudit,
    onSuccess: (file) => {
      saveCsv(file.fileName, file.content);
      openOverlay(null);
      notify("Linked-accounts audit exported to CSV.", "success");
    },
    onError: () => notify("Audit export failed.", "danger"),
  });

  const summary = data?.summary;
  const accounts = data?.accounts ?? [];
  const verifications = data?.verifications ?? [];
  const mpesaRows = data?.mpesa ?? [];
  const audit = data?.audit ?? [];
  const selected = active.id ? accounts.find((a) => a.id === active.id) : undefined;
  const selectedVerification = active.id ? verifications.find((v) => v.id === active.id || v.accountId === active.id) : undefined;

  const visibleAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      const typeOk = typeFilter === "all" || a.type === typeFilter;
      const statusOk = statusFilter === "all" || a.status === statusFilter;
      const queryOk = !q || [a.label, a.provider, a.maskedNumber, a.accountName].some((v) => v.toLowerCase().includes(q));
      return typeOk && statusOk && queryOk;
    });
  }, [accounts, typeFilter, statusFilter, search]);

  const tableColumns = useMemo<ColumnDef<LinkedAccount>[]>(() => [
    {
      accessorKey: "label",
      header: "Account",
      cell: ({ row }) => (
        <div className="wm-cell-stack">
          <strong>{row.original.label}</strong>
          <small className="wm-mono">{row.original.maskedNumber}</small>
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => <span className={`wm-type-chip wm-type-chip--${row.original.type}`}><i className={`bi ${typeIcon[row.original.type]}`} />{typeLabel[row.original.type]}</span>,
    },
    {
      accessorKey: "usedMonthKes",
      header: "Used this month",
      cell: ({ row }) => (
        <div className="wm-cell-stack">
          <strong className="wm-num">{kes(row.original.usedMonthKes)}</strong>
          <small className="wm-num">of {kes(row.original.monthlyLimitKes)}</small>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.status} />,
    },
    {
      id: "defaults",
      header: "Defaults",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="wm-flag-row">
          {row.original.isDefaultPayout && <span className="wm-flag wm-flag--payout">Payout</span>}
          {row.original.isDefaultRepayment && <span className="wm-flag wm-flag--repay"><i className="bi bi-lock-fill" aria-hidden="true" /> Repay</span>}
          {row.original.isDefaultDeposit && <span className="wm-flag wm-flag--deposit">Deposit</span>}
          {!row.original.isDefaultPayout && !row.original.isDefaultRepayment && !row.original.isDefaultDeposit && <span className="wm-muted-text">—</span>}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="wm-row-actions">
            {!item.verified && item.status !== "removed" && (
              <button type="button" className="wm-link-btn" onClick={() => openOverlay("verify", item.id)}>
                <i className="bi bi-patch-check" aria-hidden="true" /> Verify
              </button>
            )}
            {item.verified && item.status === "verified" && (
              <button type="button" className="wm-link-btn" onClick={() => openOverlay("default", item.id)}>
                <i className="bi bi-star" aria-hidden="true" /> Set default
              </button>
            )}
            <button type="button" className="wm-icon-btn" aria-label={`Details for ${item.label}`} onClick={() => openOverlay(item.status === "removed" ? "restore" : "limits", item.id)}>
              <i className="bi bi-three-dots" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ], [openOverlay]);

  const table = useReactTable({
    data: visibleAccounts,
    columns: tableColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  const countPayout = useCountUp(summary?.linkedCount ?? 0);
  const countVerified = useCountUp(summary?.verifiedCount ?? 0);
  const payoutAccount = accounts.find((a) => a.isDefaultPayout);
  const repayAccount = accounts.find((a) => a.isDefaultRepayment);
  const loading = isPending && !data;

  const repaymentLocked = (data?.defaults ?? []).find((d) => d.use === "repayment")?.gated ?? false;

  return (
    <div ref={rootRef} className="page-fin-linked">
      <div className="wm-fin-content">
        {/* S1 — HEADER + KPI */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-lk-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-12 · Linked accounts</span>
              <span className="wm-pill"><i className="bi bi-shield-check" aria-hidden="true" /> Ownership verified before any payout</span>
              <span className="wm-sim-badge">LINKS SIMULATED</span>
            </div>
            <h1 id="wm-lk-h1">Linked accounts</h1>
            <p>Banks, M-Pesa and wallets used for payouts, repayments and deposits — every link verified, every change logged.</p>
            <div className="wm-hero__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={loading} onClick={() => setAddOpen(true)}>
                <i className="bi bi-plus-lg" aria-hidden="true" /> Link an account
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("help")}>
                <i className="bi bi-question-circle" aria-hidden="true" /> How linking works
              </button>
            </div>
          </div>
          <div className="wm-hero__kpis" aria-label="Linked account highlights">
            <div className="wm-kpi wm-kpi--blue">
              <span className="wm-kpi__label">Linked accounts</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value wm-num">{countPayout}</strong>}
              <span className="wm-kpi__sub">Across banks, M-Pesa & wallets</span>
            </div>
            <div className="wm-kpi wm-kpi--green">
              <span className="wm-kpi__label">Verified</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value wm-num">{countVerified}</strong>}
              <span className="wm-kpi__sub">{verifications.length} awaiting verification</span>
            </div>
            <div className="wm-kpi wm-kpi--gold">
              <span className="wm-kpi__label">Default payout</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value wm-kpi__value--text">{summary?.defaultPayoutLabel ?? "—"}</strong>}
              <span className="wm-kpi__sub">Disbursements &amp; withdrawals</span>
            </div>
            <div className="wm-kpi wm-kpi--sos">
              <span className="wm-kpi__label">Default repayment</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value wm-kpi__value--text">{summary?.defaultRepaymentLabel ?? "—"}</strong>}
              <span className="wm-kpi__sub">{repaymentLocked ? "Admin-gated (locked)" : "Member-editable"}</span>
            </div>
          </div>
        </section>

        {isError && (
          <div className="wm-alert" role="alert">
            <i className="bi bi-exclamation-triangle" aria-hidden="true" /> Linked accounts could not be loaded.
            <button type="button" onClick={() => void refetch()}>Retry</button>
          </div>
        )}

        {/* S2 — LINKED ACCOUNTS LIST */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-link-45deg" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s2">Linked accounts</h2>
              <p>{visibleAccounts.length} shown · cards and table views of every link.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("audit")}>
                <i className="bi bi-journal-text" aria-hidden="true" /> Audit log
              </button>
            </div>
          </header>

          <div className="wm-toolbar">
            <div className="wm-tabs" role="tablist" aria-label="Filter by account type">
              {(["all", "bank", "mpesa", "airtel", "wallet"] as const).map((item) => (
                <button key={item} type="button" role="tab" aria-selected={typeFilter === item} className={typeFilter === item ? "is-active" : ""} onClick={() => { setTypeFilter(item); table.setPageIndex(0); }}>
                  {item === "all" ? "All types" : typeLabel[item]}
                </button>
              ))}
            </div>
            <label className="wm-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input aria-label="Search linked accounts" placeholder="Search label, bank or number" value={search} onChange={(e) => { setSearch(e.target.value); table.setPageIndex(0); }} />
              {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="bi bi-x" aria-hidden="true" /></button>}
            </label>
          </div>
          <div className="wm-tabs wm-tabs--compact" role="tablist" aria-label="Filter by status">
            {(["all", "verified", "pending", "review", "removed"] as const).map((item) => (
              <button key={item} type="button" role="tab" aria-selected={statusFilter === item} className={statusFilter === item ? "is-active" : ""} onClick={() => setStatusFilter(item)}>
                {item === "all" ? "Any status" : item === "review" ? "In review" : item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="wm-card-grid">{[0, 1, 2].map((k) => <div key={k} className="wm-skeleton wm-skeleton--card" />)}</div>
          ) : visibleAccounts.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-link" aria-hidden="true" /><strong>No linked accounts match.</strong><button type="button" className="wm-link-btn" onClick={() => { setTypeFilter("all"); setStatusFilter("all"); setSearch(""); }}>Clear filters</button></div>
          ) : (
            <>
              <div className="wm-card-grid">
                {visibleAccounts.slice(0, 6).map((acc) => (
                  <article key={acc.id} className={`wm-link-card wm-link-card--${acc.status} wm-hover-lift`}>
                    <div className="wm-link-card__top">
                      <span className={`wm-type-chip wm-type-chip--${acc.type}`}><i className={`bi ${typeIcon[acc.type]}`} aria-hidden="true" />{typeLabel[acc.type]}</span>
                      <StatusChip status={acc.status} />
                    </div>
                    <h3>{acc.label}</h3>
                    <p className="wm-mono">{acc.maskedNumber}</p>
                    <p className="wm-muted-text">{acc.provider} · {acc.accountName}</p>
                    <div className="wm-flag-row">
                      {acc.isDefaultPayout && <span className="wm-flag wm-flag--payout">Default payout</span>}
                      {acc.isDefaultRepayment && <span className="wm-flag wm-flag--repay"><i className="bi bi-lock-fill" aria-hidden="true" /> Default repayment</span>}
                      {acc.isDefaultDeposit && <span className="wm-flag wm-flag--deposit">Default deposit</span>}
                    </div>
                    <div className="wm-link-card__meter" aria-label={`${Math.round((acc.usedMonthKes / Math.max(acc.monthlyLimitKes, 1)) * 100)}% of monthly limit used`}>
                      <span style={{ width: `${Math.min(100, Math.round((acc.usedMonthKes / Math.max(acc.monthlyLimitKes, 1)) * 100))}%` }} />
                    </div>
                    <div className="wm-link-card__foot">
                      <span className="wm-num">{kes(acc.usedMonthKes)} / {kes(acc.monthlyLimitKes)}</span>
                    </div>
                    <div className="wm-link-card__actions">
                      {acc.status === "removed" ? (
                        <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("restore", acc.id)}>Restore</button>
                      ) : !acc.verified ? (
                        <button type="button" className="btn wm-btn wm-btn--primary wm-btn--sm" onClick={() => openOverlay("verify", acc.id)}>Verify</button>
                      ) : (
                        <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("default", acc.id)}>Set default</button>
                      )}
                      <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openOverlay("limits", acc.id)}>Limits</button>
                      {acc.status !== "removed" && (
                        <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm wm-btn--danger-text" onClick={() => openOverlay("remove", acc.id)}>Remove</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <div className="wm-table-wrap d-none d-md-block mt-4">
                <table className="table wm-table">
                  <caption className="visually-hidden">All linked accounts with type, usage, status and defaults</caption>
                  <thead>
                    {table.getHeaderGroups().map((hg) => (
                      <tr key={hg.id}>
                        {hg.headers.map((header) => (
                          <th key={header.id} scope="col">
                            {header.column.getCanSort() ? (
                              <button type="button" className="wm-sort" onClick={header.column.getToggleSortingHandler()}>
                                {flexRender(header.column.columnDef.header, header.getContext())}
                                <i className={`bi ${header.column.getIsSorted() === "asc" ? "bi-sort-up" : header.column.getIsSorted() === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`} aria-hidden="true" />
                              </button>
                            ) : flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id}>
                        {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="wm-stack-list d-md-none mt-3">
                {table.getRowModel().rows.map(({ original: acc }) => (
                  <article key={acc.id} className="wm-stack-card">
                    <div className="wm-stack-card__top">
                      <strong>{acc.label}</strong>
                      <StatusChip status={acc.status} />
                    </div>
                    <dl>
                      <div><dt>Number</dt><dd>{acc.maskedNumber}</dd></div>
                      <div><dt>Type</dt><dd>{typeLabel[acc.type]}</dd></div>
                      <div><dt>Used</dt><dd>{kes(acc.usedMonthKes)}</dd></div>
                      <div><dt>Limit</dt><dd>{kes(acc.monthlyLimitKes)}</dd></div>
                    </dl>
                    <div className="wm-stack-card__actions">
                      <button type="button" className="wm-link-btn" onClick={() => openOverlay("limits", acc.id)}>Limits</button>
                      {!acc.verified && acc.status !== "removed" && <button type="button" className="wm-link-btn" onClick={() => openOverlay("verify", acc.id)}>Verify</button>}
                      {acc.verified && acc.status === "verified" && <button type="button" className="wm-link-btn" onClick={() => openOverlay("default", acc.id)}>Set default</button>}
                    </div>
                  </article>
                ))}
              </div>
              <footer className="wm-table-foot">
                <span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
                <div>
                  <button type="button" className="wm-icon-btn" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><i className="bi bi-chevron-left" aria-hidden="true" /></button>
                  <button type="button" className="wm-icon-btn" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><i className="bi bi-chevron-right" aria-hidden="true" /></button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* S3 — ADD WIZARD TEASER (opens 5-step wizard) */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-plus-circle" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s3">Add a linked account</h2>
              <p>Five steps: type, details, verification, defaults and PIN. Payout defaults on new accounts need Finance co-sign.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => setAddOpen(true)}>
                <i className="bi bi-plus-lg" aria-hidden="true" /> Start linking wizard
              </button>
            </div>
          </header>
          <ol className="wm-step-strip">
            {["Choose type", "Enter details", "Verify ownership", "Set defaults", "Confirm with PIN"].map((label, idx) => (
              <li key={label}><span>{idx + 1}</span>{label}</li>
            ))}
          </ol>
        </section>

        {/* S4 — VERIFICATION QUEUE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-hourglass-split" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s4">Verification queue</h2>
              <p>{verifications.length} accounts waiting on ownership checks, name matches or co-sign.</p>
            </div>
          </header>
          {loading ? (
            <div className="wm-stack-list">{[0, 1].map((k) => <div key={k} className="wm-skeleton wm-skeleton--row" />)}</div>
          ) : verifications.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-check2-circle" aria-hidden="true" /><strong>Nothing waiting. Every link is current.</strong></div>
          ) : (
            <ul className="wm-queue">
              {verifications.map((item) => (
                <li key={item.id} className={`wm-queue__row wm-queue__row--${item.step}`}>
                  <span className="wm-icon-tile wm-icon-tile--sm wm-tone-gold"><i className={`bi ${typeIcon[item.type]}`} aria-hidden="true" /></span>
                  <div className="wm-queue__copy">
                    <strong>{item.label}</strong>
                    <small>{item.note}</small>
                    <small className="wm-mono">{item.id} · submitted {shortEAT(item.submittedAt)} · expires {shortEAT(item.expiresAt)}</small>
                  </div>
                  <span className="wm-queue__step">
                    {item.step === "admin-co-sign" ? "Co-sign" : item.step === "name-match" ? "Name match" : item.step === "awaiting-code" ? "Awaiting code" : "Micro-deposits"}
                  </span>
                  {item.step === "admin-co-sign" ? (
                    <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("gate", item.accountId)}>Co-sign status</button>
                  ) : (
                    <button type="button" className="btn wm-btn wm-btn--primary wm-btn--sm" onClick={() => openOverlay("verify", item.accountId)}>Enter code</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* S5 — DEFAULTS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s5">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-star" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s5">Default channels</h2>
              <p>Which account receives payouts, takes repayments, and is credited with deposits.</p>
            </div>
          </header>
          <div className="wm-defaults-grid">
            {(data?.defaults ?? []).map((rule) => (
              <article key={rule.use} className={`wm-default-card ${rule.gated ? "is-gated" : ""}`}>
                <div className="wm-default-card__top">
                  <span className="wm-kicker">{useLabel[rule.use]} default</span>
                  {rule.gated ? <span className="wm-flag wm-flag--repay"><i className="bi bi-shield-lock-fill" aria-hidden="true" /> Admin-gated</span> : <span className="wm-flag wm-flag--deposit">Member-editable</span>}
                </div>
                <strong>{rule.label}</strong>
                <p>{rule.gateNote}</p>
                <small className="wm-mono">Changed {shortEAT(rule.changedAt)} EAT</small>
                <div className="wm-default-card__actions">
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => { setDefaultUse(rule.use); openOverlay("default"); }}>
                    Change {useLabel[rule.use].toLowerCase()}
                  </button>
                  {rule.gated && <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openOverlay("gate")}>Why gated?</button>}
                </div>
              </article>
            ))}
          </div>
          <div className="wm-default-summary">
            <span><i className="bi bi-arrow-down-circle" aria-hidden="true" /> Payout: <strong>{payoutAccount?.label ?? "Not set"}</strong></span>
            <span><i className="bi bi-arrow-repeat" aria-hidden="true" /> Repayment: <strong>{repayAccount?.label ?? "Not set"}</strong></span>
          </div>
        </section>

        {/* S6 — M-PESA DARAJA LINKAGE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s6">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-phone-vibrate" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s6">M-Pesa Daraja linkage</h2>
              <p>Register paybills, tills and STK-push consent. Requests are SIMULATED until live Daraja is connected.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("daraja-help")}>
                <i className="bi bi-info-circle" aria-hidden="true" /> What is Daraja?
              </button>
            </div>
          </header>

          <div className="row g-3">
            <div className="col-12 col-xl-5">
              <form
                className="wm-mpesa-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mpesaIdentifier.trim()) {
                    notify("Enter a paybill, till or phone number first.", "danger");
                    return;
                  }
                  mpesaMutation.mutate({ kind: mpesaKind, identifier: mpesaIdentifier, name: mpesaName, pin: mpesaPin || "0000" });
                }}
              >
                <span className="wm-label-text">Registration type</span>
                <div className="wm-preset-row">
                  {(["paybill", "till", "stk-consent"] as const).map((kind) => (
                    <button key={kind} type="button" className={mpesaKind === kind ? "is-active" : ""} onClick={() => setMpesaKind(kind)}>
                      {kind === "paybill" ? "Paybill" : kind === "till" ? "Till" : "STK consent"}
                    </button>
                  ))}
                </div>
                <label className="wm-label-text" htmlFor="wm-mp-id">{mpesaKind === "paybill" ? "Paybill number" : mpesaKind === "till" ? "Till number" : "Phone for STK consent"}</label>
                <input id="wm-mp-id" className="form-control wm-input wm-num" value={mpesaIdentifier} onChange={(e) => setMpesaIdentifier(e.target.value)} placeholder={mpesaKind === "stk-consent" ? "+254 7XX XXX XXX" : "e.g. 888880"} />
                <label className="wm-label-text mt-3" htmlFor="wm-mp-name">Name on Daraja</label>
                <input id="wm-mp-name" className="form-control wm-input" value={mpesaName} onChange={(e) => setMpesaName(e.target.value)} placeholder="e.g. Kenya Power · KPLC" />
                <label className="wm-label-text mt-3" htmlFor="wm-mp-pin">Wallet PIN (4 digits)</label>
                <input id="wm-mp-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={mpesaPin} onChange={(e) => setMpesaPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
                <button type="submit" className="btn wm-btn wm-btn--primary w-100 mt-3" disabled={mpesaMutation.isPending}>
                  {mpesaMutation.isPending ? <><span className="wm-spin" /> Queuing</> : <>Queue Daraja registration <i className="bi bi-arrow-right" aria-hidden="true" /></>}
                </button>
              </form>
            </div>
            <div className="col-12 col-xl-7">
              <ul className="wm-mpesa-list">
                {mpesaRows.map((row) => (
                  <li key={row.id} className="wm-mpesa-row">
                    <span className="wm-icon-tile wm-icon-tile--sm wm-tone-green">
                      <i className={`bi ${row.kind === "paybill" ? "bi-receipt" : row.kind === "till" ? "bi-shop" : "bi-phone-vibrate"}`} aria-hidden="true" />
                    </span>
                    <div className="wm-mpesa-row__copy">
                      <strong>{row.name}</strong>
                      <small className="wm-mono">{row.identifier}</small>
                      <small>{row.consentScope}</small>
                    </div>
                    <span className={`wm-status wm-status--${row.status === "registered" ? "verified" : row.status === "pending" ? "pending" : "removed"}`}>
                      {row.status === "registered" ? "Registered" : row.status === "pending" ? "Pending" : "Expired"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · Daraja registrations are stored locally and do not contact Safaricom.</p>
            </div>
          </div>
        </section>

        {/* S7 — PER-ACCOUNT LIMITS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-speedometer2" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s7">Per-account limits</h2>
              <p>Daily, per-transaction and monthly caps. Tighten any account at any time.</p>
            </div>
          </header>
          <div className="wm-limit-list">
            {accounts.filter((a) => a.status !== "removed").slice(0, 6).map((acc) => {
              const pct = Math.min(100, Math.round((acc.usedMonthKes / Math.max(acc.monthlyLimitKes, 1)) * 100));
              return (
                <button key={acc.id} type="button" className="wm-limit-row" onClick={() => openOverlay("limits", acc.id)}>
                  <span className="wm-limit-row__name"><strong>{acc.label}</strong><small className="wm-mono">{acc.maskedNumber}</small></span>
                  <span className="wm-limit-row__meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${pct}% of monthly limit used`}><span style={{ width: `${pct}%` }} /></span>
                  <span className="wm-limit-row__nums wm-num">{kes(acc.usedMonthKes)} / {kes(acc.monthlyLimitKes)}</span>
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>

        {/* S8 — AUDIT */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-journal-check" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s8">Audit trail</h2>
              <p>Every add, verify, remove and default change — by reference.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("export")}>
                <i className="bi bi-download" aria-hidden="true" /> Export CSV
              </button>
            </div>
          </header>
          <ul className="wm-list">
            {audit.slice(0, 6).map((ev) => (
              <li key={ev.id}>
                <button type="button" className="wm-list__row" onClick={() => openOverlay("audit", ev.id)}>
                  <span className={`wm-icon-tile wm-icon-tile--sm wm-tone-${ev.tone === "red" ? "sos" : ev.tone === "gold" ? "gold" : ev.tone === "green" ? "green" : "blue"}`}>
                    <i className={`bi ${ev.tone === "red" ? "bi-slash-circle" : ev.tone === "green" ? "bi-check2" : ev.tone === "gold" ? "bi-shield-lock" : "bi-journal-text"}`} aria-hidden="true" />
                  </span>
                  <span className="wm-list__main">
                    <strong>{ev.action}</strong>
                    <small>{ev.detail} · {formatEAT(ev.at, { year: undefined })} EAT</small>
                  </span>
                  <span className="wm-mono wm-list__ref">{ev.ref}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="wm-cta-band wm-reveal" aria-label="Related links">
          <div>
            <span className="wm-kicker wm-kicker--light">Next steps</span>
            <h2>Need a payout or repayment routed differently?</h2>
            <p>Move funds with F-8 Withdrawals or set up recurring bills with F-9 Pay.</p>
          </div>
          <div className="wm-cta-band__actions">
            <Link className="btn wm-btn wm-btn--light" to="/finance/withdrawals">F-8 Withdrawals <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
            <Link className="btn wm-btn wm-btn--light-outline" to="/finance/pay">F-9 Pay <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
        </section>
      </div>

      <AddLinkedAccountWizard open={addOpen} onClose={() => setAddOpen(false)} onSubmit={(input) => addMutation.mutateAsync(input).then(() => undefined)} />

      {selectedVerification && (
        <VerifyLinkedAccountWizard
          open={active.overlay === "verify"}
          label={selectedVerification.label}
          method={selectedVerification.method}
          onClose={() => openOverlay(null)}
          onVerify={(code) => verifyMutation.mutateAsync({ verificationId: selectedVerification.id, code }).then(() => undefined)}
        />
      )}

      <Overlay
        open={active.overlay !== null && active.overlay !== "verify" && active.overlay !== "account"}
        title={overlayTitle(active.overlay, selected)}
        eyebrow={overlayEyebrow(active.overlay)}
        description={overlayDescription(active.overlay)}
        size={active.overlay === "audit" || active.overlay === "limits" ? "md" : "sm"}
        type={active.overlay === "audit" || active.overlay === "help" || active.overlay === "policy" ? "drawer" : "dialog"}
        onClose={() => openOverlay(null)}
        className="page-fin-linked"
      >
        {active.overlay === "default" && (
          <DefaultPanel
            accounts={accounts}
            initialAccountId={selected?.id}
            initialUse={defaultUse}
            gated={repaymentLocked}
            isPending={defaultMutation.isPending}
            onSubmit={(accountId, use, pin) => defaultMutation.mutate({ accountId, use, pin })}
          />
        )}
        {active.overlay === "remove" && selected && (
          <RemovePanel account={selected} isPending={removeMutation.isPending} onSubmit={(reason, pin) => removeMutation.mutate({ accountId: selected.id, reason, pin })} />
        )}
        {active.overlay === "restore" && selected && (
          <div className="wm-confirm">
            <span className="wm-icon-tile wm-icon-tile--lg wm-tone-green"><i className="bi bi-arrow-counterclockwise" aria-hidden="true" /></span>
            <p>Restore <strong>{selected.label}</strong>? It returns as verified (SIMULATED) and can be set as a default again.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={restoreMutation.isPending} onClick={() => restoreMutation.mutate(selected.id)}>
                {restoreMutation.isPending ? <><span className="wm-spin" /> Restoring</> : "Restore account"}
              </button>
            </div>
          </div>
        )}
        {active.overlay === "limits" && selected && (
          <LimitsPanel account={selected} isPending={limitsMutation.isPending} onSubmit={(vals) => limitsMutation.mutate({ accountId: selected.id, ...vals })} />
        )}
        {active.overlay === "limits" && !selected && <p className="wm-muted-text">Choose an account to adjust its limits.</p>}
        {active.overlay === "gate" && (
          <div>
            <p className="wm-body-text">Repayment destinations are admin-gated because instalments are collected from them. Changing this needs an admin co-sign (4-eyes) and a SIMULATED OTP.</p>
            <ul className="wm-list wm-list--plain">
              <li className="wm-log-row"><strong>Gate scope</strong><small>Repayment channel only · F-4 / J-15 rule</small></li>
              <li className="wm-log-row"><strong>Who approves</strong><small>Finance team co-sign · simulated queue</small></li>
              <li className="wm-log-row"><strong>Your option</strong><small>Raise a change request from F-15 settings.</small></li>
            </ul>
            <div className="wm-modal-actions">
              <Link className="btn wm-btn wm-btn--outline" to="/finance/settings">F-15 Settings</Link>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("support")}>Ask Finance support</button>
            </div>
          </div>
        )}
        {active.overlay === "audit" && (
          <ul className="wm-list wm-list--plain">
            {(selected ? audit.filter((e) => e.ref === selected.id) : audit).map((ev) => (
              <li key={ev.id} className="wm-log-row">
                <strong>{ev.action}</strong>
                <small>{ev.detail}</small>
                <small>{ev.actor} · {formatEAT(ev.at)} EAT · <span className="wm-mono">{ev.ref}</span></small>
              </li>
            ))}
          </ul>
        )}
        {active.overlay === "export" && (
          <div>
            <p className="wm-body-text">Exports the full linked-accounts audit as CSV. Nothing leaves this browser.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={exportMutation.isPending} onClick={() => exportMutation.mutate()}>
                {exportMutation.isPending ? <><span className="wm-spin" /> Preparing</> : <><i className="bi bi-download" aria-hidden="true" /> Download CSV</>}
              </button>
            </div>
          </div>
        )}
        {active.overlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-patch-check", "Verify first", "Micro-deposits, M-Pesa STK consent or a one-time code prove you own the account."],
              ["bi-star", "Pick defaults", "Payout, repayment and deposit roles can point at different accounts."],
              ["bi-shield-lock", "Repayment is gated", "Repayment channels are admin-gated because instalments depend on them."],
              ["bi-speedometer2", "Set limits", "Daily, per-transaction and monthly caps protect each account."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item">
                <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </div>
            ))}
          </div>
        )}
        {active.overlay === "daraja-help" && (
          <div>
            <p className="wm-body-text">Daraja is Safaricom's API for M-Pesa. Paybills receive bills; tills receive merchant payments; STK consent lets repayments prompt your handset.</p>
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · live Daraja is not connected in this preview.</p>
          </div>
        )}
        {active.overlay === "policy" && (
          <div>
            <p className="wm-body-text">Linked accounts follow the WORKMO policy on verification, default changes and removals. Records are retained for seven years.</p>
            <div className="wm-modal-actions">
              <Link className="btn wm-btn wm-btn--primary" to="/policies">Open H-9 policies</Link>
            </div>
          </div>
        )}
        {active.overlay === "support" && (
          <div>
            <p className="wm-body-text">Support requests are recorded locally. No WhatsApp or SMS is sent in this preview.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { openOverlay(null); notify("SIMULATED: support note recorded locally.", "warning"); }}>Record simulated note</button>
            </div>
          </div>
        )}
      </Overlay>
    </div>
  );
}

function overlayTitle(overlay: OverlayKind | null, account?: LinkedAccount): string {
  switch (overlay) {
    case "default": return "Change default channel";
    case "remove": return account ? `Remove ${account.label}?` : "Remove account";
    case "restore": return "Restore account";
    case "limits": return account ? `${account.label} limits` : "Account limits";
    case "gate": return "Why repayment is gated";
    case "audit": return "Linked-accounts audit";
    case "export": return "Export audit trail";
    case "help": return "How linking works";
    case "daraja-help": return "What is Daraja?";
    case "policy": return "Linking policy";
    case "support": return "Finance support";
    default: return "Linked account";
  }
}

function overlayEyebrow(overlay: OverlayKind | null): string {
  switch (overlay) {
    case "default": return "S5 · defaults";
    case "remove": return "Confirm removal · 2-step";
    case "limits": return "S7 · per-account caps";
    case "gate": return "S5 · 4-eyes gate";
    case "audit": return "S8 · audit";
    default: return "F-12 · linked accounts";
  }
}

function overlayDescription(overlay: OverlayKind | null): string | undefined {
  switch (overlay) {
    case "default": return "Choose the role and the account. Repayment changes go to admin co-sign.";
    case "remove": return "Removed accounts keep their records for 7 years and can be restored.";
    case "limits": return "Tighter limits apply immediately. Raising them requires your PIN.";
    default: return undefined;
  }
}

function DefaultPanel({
  accounts,
  initialAccountId,
  initialUse,
  gated,
  isPending,
  onSubmit,
}: {
  accounts: LinkedAccount[];
  initialAccountId?: string;
  initialUse: LinkedUse;
  gated: boolean;
  isPending: boolean;
  onSubmit: (accountId: string, use: LinkedUse, pin: string) => void;
}) {
  const verified = accounts.filter((a) => a.verified && a.status === "verified");
  const [use, setUse] = useState<LinkedUse>(initialUse);
  const [accountId, setAccountId] = useState(initialAccountId ?? verified[0]?.id ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\d{4}$/.test(pin)) {
          setError("Enter your 4-digit wallet PIN.");
          return;
        }
        setError("");
        onSubmit(accountId, use, pin);
      }}
    >
      <span className="wm-label-text">Role</span>
      <div className="wm-preset-row">
        {(["payout", "repayment", "deposit"] as const).map((role) => (
          <button key={role} type="button" className={use === role ? "is-active" : ""} onClick={() => setUse(role)}>
            {useLabel[role]}{role === "repayment" && gated ? " · gated" : ""}
          </button>
        ))}
      </div>
      <label className="wm-label-text" htmlFor="wm-def-acc">Account</label>
      <select id="wm-def-acc" className="form-select wm-input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
        {verified.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.maskedNumber}</option>)}
      </select>
      {use === "repayment" && (
        <p className="wm-note wm-note--gold"><i className="bi bi-shield-lock" aria-hidden="true" /> Repayment changes need admin co-sign (4-eyes). This request is logged, not applied.</p>
      )}
      <label className="wm-label-text mt-3" htmlFor="wm-def-pin">4-digit wallet PIN</label>
      <input id="wm-def-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--primary" disabled={isPending || !accountId}>
          {isPending ? <><span className="wm-spin" /> Saving</> : use === "repayment" ? "Request change" : "Set default"}
        </button>
      </div>
    </form>
  );
}

function RemovePanel({ account, isPending, onSubmit }: { account: LinkedAccount; isPending: boolean; onSubmit: (reason: string, pin: string) => void }) {
  const [reason, setReason] = useState("No longer in use");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim().length < 6) return setError("Give a short reason (6+ characters).");
        if (!/^\d{4}$/.test(pin)) return setError("Enter your 4-digit wallet PIN.");
        setError("");
        onSubmit(reason, pin);
      }}
    >
      <p className="wm-body-text">{account.maskedNumber} · {account.provider}. Blocked if it is a current default or repayment channel.</p>
      <label className="wm-label-text" htmlFor="wm-rm-reason">Reason</label>
      <input id="wm-rm-reason" className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      <label className="wm-label-text mt-3" htmlFor="wm-rm-pin">4-digit wallet PIN</label>
      <input id="wm-rm-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--danger" disabled={isPending}>
          {isPending ? <><span className="wm-spin" /> Removing</> : "Remove account"}
        </button>
      </div>
    </form>
  );
}

function LimitsPanel({
  account,
  isPending,
  onSubmit,
}: {
  account: LinkedAccount;
  isPending: boolean;
  onSubmit: (vals: { dailyLimitKes: number; perTxLimitKes: number; monthlyLimitKes: number; pin: string }) => void;
}) {
  const [daily, setDaily] = useState(account.dailyLimitKes);
  const [perTx, setPerTx] = useState(account.perTxLimitKes);
  const [monthly, setMonthly] = useState(account.monthlyLimitKes);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (perTx > daily) return setError("Per-transaction limit cannot exceed daily.");
        if (daily > monthly) return setError("Daily limit cannot exceed monthly.");
        if (!/^\d{4}$/.test(pin)) return setError("Enter your 4-digit wallet PIN.");
        setError("");
        onSubmit({ dailyLimitKes: daily, perTxLimitKes: perTx, monthlyLimitKes: monthly, pin });
      }}
    >
      {([
        ["Daily limit", daily, setDaily],
        ["Per-transaction", perTx, setPerTx],
        ["Monthly limit", monthly, setMonthly],
      ] as const).map(([label, value, setter], idx) => (
        <div key={label} className="mb-3">
          <label className="wm-label-text" htmlFor={`wm-lim-${idx}`}>{label}: <strong className="wm-num">{kes(value)}</strong></label>
          <input id={`wm-lim-${idx}`} type="range" min={5_000} max={500_000} step={5_000} className="form-range" value={value} onChange={(e) => setter(Number(e.target.value))} />
        </div>
      ))}
      <label className="wm-label-text" htmlFor="wm-lim-pin">4-digit wallet PIN</label>
      <input id="wm-lim-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--primary" disabled={isPending}>
          {isPending ? <><span className="wm-spin" /> Saving</> : "Save limits"}
        </button>
      </div>
    </form>
  );
}
