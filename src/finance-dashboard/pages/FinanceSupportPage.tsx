import pageStyles from "@/finance-dashboard/styles/pages/fin-support.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import {
  AttachmentModal,
  CallbackModal,
  DisputeWizard,
  EscalateTicketModal,
  GuideModal,
  LiveChatDrawer,
  NewTicketWizard,
  ReplyTicketModal,
  TicketDetailDrawer,
} from "@/finance-dashboard/components/finance/SupportFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import {
  attachSupportDocument,
  createDispute,
  createSupportTicket,
  escalateSupportTicket,
  exportSupportTickets,
  getSupportDashboard,
  markFaqHelpful,
  replySupportTicket,
  requestCallback,
  setSupportTicketStatus,
  startSupportChat,
} from "@/finance-dashboard/services/support";
import type {
  SupportAttachment,
  SupportTicket,
  SupportTopic,
  TicketCategory,
  TicketStatus,
} from "@/finance-dashboard/types/finance";

const supportQueryKey = ["finance", "support"] as const;

type OverlayKind =
  | "new-ticket"
  | "detail"
  | "reply"
  | "close"
  | "reopen"
  | "escalate"
  | "dispute"
  | "chat"
  | "callback"
  | "attachment"
  | "attach-document"
  | "guide"
  | "topic"
  | "export"
  | "sla"
  | "audit"
  | "policy"
  | "help";

const validOverlays = new Set<OverlayKind>([
  "new-ticket", "detail", "reply", "close", "reopen", "escalate", "dispute", "chat", "callback",
  "attachment", "attach-document", "guide", "topic", "export", "sla", "audit", "policy", "help",
]);

const topicConfig: Array<{
  id: SupportTopic;
  label: string;
  category: TicketCategory;
  icon: string;
  note: string;
  route: string;
}> = [
  { id: "repayment", label: "Repayment", category: "repayment", icon: "bi-calendar2-check", note: "Dates, instalments and early clear", route: "/finance/repayment" },
  { id: "wallet", label: "Wallet & Virtual Account", category: "wallet-virtual", icon: "bi-wallet2", note: "Balances, withdrawals and salary credits", route: "/finance/wallet" },
  { id: "advances", label: "Advances", category: "advance", icon: "bi-cash-coin", note: "Eligibility and payout status", route: "/finance/advances" },
  { id: "statements", label: "Statements", category: "statement", icon: "bi-file-earmark-text", note: "Exports, records and signatures", route: "/finance/statements" },
  { id: "sos-fund", label: "SOS Fund", category: "sos-fund", icon: "bi-heart-pulse", note: "Contributions, coverage and claims", route: "/finance/sos-fund" },
  { id: "linked-accounts", label: "Linked Accounts", category: "linked-account", icon: "bi-link-45deg", note: "Banks, M-Pesa and verification", route: "/finance/linked" },
];

const categoryLabels: Record<TicketCategory, string> = {
  repayment: "Repayment",
  "wallet-virtual": "Wallet & Virtual",
  advance: "Advance",
  statement: "Statement",
  "sos-fund": "SOS Fund",
  "linked-account": "Linked account",
  dispute: "Dispute",
  security: "Security",
};

const ticketTabs: Array<{ id: "all" | TicketStatus; label: string }> = [
  { id: "all", label: "All tickets" },
  { id: "open", label: "Open" },
  { id: "pending-finance", label: "With finance" },
  { id: "awaiting-member", label: "Needs reply" },
  { id: "resolved", label: "Resolved" },
  { id: "closed", label: "Closed" },
];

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

function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`wm-status wm-status--${status}`}>{status.replace(/-/g, " ")}</span>;
}

function PriorityBadge({ priority }: { priority: SupportTicket["priority"] }) {
  return <span className={`wm-priority wm-priority--${priority}`}>{priority}</span>;
}

export function FinanceSupportPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-support";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [ticketTab, setTicketTab] = useState<(typeof ticketTabs)[number]["id"]>("all");
  const [ticketSearch, setTicketSearch] = useState("");
  const [faqTopic, setFaqTopic] = useState<"all" | SupportTopic>("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "updatedAt", desc: true }]);
  const [initialCategory, setInitialCategory] = useState<TicketCategory>("repayment");
  const [initialTransactionId, setInitialTransactionId] = useState<string | undefined>(undefined);
  const [chatReady, setChatReady] = useState(false);

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const active = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return {
      overlay: raw && validOverlays.has(raw) ? raw : null,
      id: params.get("id") ?? undefined,
    };
  }, [searchStr]);

  const openOverlay = (overlay: OverlayKind | null, id?: string) => {
    void navigate({ to: "/finance/support", search: overlay ? (id ? { overlay, id } : { overlay }) : {} });
  };

  const { data, isPending, isError, refetch } = useQuery({ queryKey: supportQueryKey, queryFn: getSupportDashboard });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: supportQueryKey });

  const createTicketMutation = useMutation({
    mutationFn: createSupportTicket,
    onSuccess: (ticket) => {
      refresh();
      openOverlay("detail", ticket.id);
      notify(`${ticket.id} created locally (SIMULATED).`, "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Ticket could not be created.", "danger"),
  });

  const replyMutation = useMutation({
    mutationFn: replySupportTicket,
    onSuccess: (ticket) => {
      refresh();
      notify(`Reply added to ${ticket.id} (SIMULATED).`, "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Reply could not be added.", "danger"),
  });

  const statusMutation = useMutation({
    mutationFn: setSupportTicketStatus,
    onSuccess: (ticket) => {
      refresh();
      openOverlay("detail", ticket.id);
      notify(`${ticket.id} is now ${ticket.status.replace(/-/g, " ")}.`, "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Status could not be changed.", "danger"),
  });

  const escalateMutation = useMutation({
    mutationFn: escalateSupportTicket,
    onSuccess: (ticket) => {
      refresh();
      notify(`${ticket.id} escalated to Treasury (SIMULATED).`, "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Escalation failed.", "danger"),
  });

  const disputeMutation = useMutation({
    mutationFn: createDispute,
    onSuccess: (ticket) => {
      refresh();
      openOverlay("detail", ticket.id);
      notify(`${ticket.id} opened as a dispute (SIMULATED). No reversal was made.`, "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Dispute could not be opened.", "danger"),
  });

  const chatMutation = useMutation({
    mutationFn: startSupportChat,
    onSuccess: (result) => {
      refresh();
      setChatReady(true);
      openOverlay(null);
      notify(result.note, "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Chat could not be prepared.", "danger"),
  });

  const callbackMutation = useMutation({
    mutationFn: requestCallback,
    onSuccess: (result) => {
      refresh();
      notify(result.note, "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Callback request failed.", "danger"),
  });

  const attachMutation = useMutation({
    mutationFn: attachSupportDocument,
    onSuccess: (attachment) => {
      refresh();
      notify(`${attachment.name} attached locally (SIMULATED).`, "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Document could not be attached.", "danger"),
  });

  const helpfulMutation = useMutation({
    mutationFn: markFaqHelpful,
    onSuccess: () => {
      refresh();
      notify("FAQ marked helpful. Thanks for the feedback.", "success");
    },
    onError: () => notify("Could not record feedback.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportSupportTickets,
    onSuccess: (file) => {
      saveCsv(file.fileName, file.content);
      refresh();
      openOverlay(null);
      notify("Support tickets exported locally.", "success");
    },
    onError: () => notify("Ticket export failed.", "danger"),
  });

  const tickets = data?.tickets ?? [];
  const faqs = data?.faqs ?? [];
  const guides = data?.guides ?? [];
  const transactions = data?.transactions ?? [];
  const attachments = data?.attachments ?? [];
  const audit = data?.audit ?? [];
  const summary = data?.summary;
  const loading = isPending && !data;

  const selectedTicket = active.id ? tickets.find((ticket) => ticket.id === active.id) : undefined;
  const selectedGuide = active.id ? guides.find((guide) => guide.id === active.id) : undefined;
  const selectedAttachment = active.id ? attachments.find((attachment) => attachment.id === active.id) : undefined;
  const selectedTopic = active.id ? topicConfig.find((topic) => topic.id === active.id) : undefined;

  const visibleTickets = useMemo(() => {
    const query = ticketSearch.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const tabMatches = ticketTab === "all" || ticket.status === ticketTab;
      const searchMatches = !query || [ticket.id, ticket.subject, ticket.assignedTo, ticket.relatedRef ?? ""].some((value) => value.toLowerCase().includes(query));
      return tabMatches && searchMatches;
    });
  }, [tickets, ticketSearch, ticketTab]);

  const visibleFaqs = useMemo(() => (faqTopic === "all" ? faqs : faqs.filter((faq) => faq.topic === faqTopic)), [faqTopic, faqs]);

  const openTicketDetails = (id: string) => openOverlay("detail", id);

  const columns = useMemo<ColumnDef<SupportTicket>[]>(() => [
    {
      accessorKey: "subject",
      header: "Ticket",
      cell: ({ row }) => (
        <button type="button" className="wm-ticket-cell" onClick={() => openTicketDetails(row.original.id)}>
          <strong>{row.original.subject}</strong>
          <small className="wm-mono">{row.original.id}</small>
        </button>
      ),
    },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="wm-category-chip">{categoryLabels[row.original.category]}</span> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "assignedTo", header: "Assigned to", cell: ({ row }) => <div className="wm-assignee"><strong>{row.original.assignedTo}</strong><small>{row.original.assignedRole}</small></div> },
    { accessorKey: "updatedAt", header: "Updated · EAT", cell: ({ row }) => <span className="wm-num">{shortEAT(row.original.updatedAt)}</span> },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => <button type="button" className="wm-icon-btn" aria-label={`Open ${row.original.id}`} onClick={() => openTicketDetails(row.original.id)}><i className="bi bi-arrow-up-right" aria-hidden="true" /></button>,
    },
  ], []);

  const table = useReactTable({
    data: visibleTickets,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  const kpiOpen = useCountUp(summary?.open ?? 0);
  const kpiFinance = useCountUp(summary?.awaitingFinance ?? 0);
  const kpiResolved = useCountUp(summary?.resolvedMonth ?? 0);

  return (
    <div className="page-fin-support">
      <div className="wm-fin-content">
        {/* S1 — HEADER + QUICK TOPICS */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-support-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-16 · Finance support</span>
              <span className="wm-pill"><i className="bi bi-clock" aria-hidden="true" /> First response ~{summary?.medianFirstResponseHours ?? 1.4}h</span>
              <span className="wm-sim-badge">SUPPORT SIMULATED</span>
            </div>
            <h1 id="wm-support-h1">How can we help with your money?</h1>
            <p>Answers, finance tickets, transaction disputes and escalation — with your records already attached.</p>
            <div className="wm-hero__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { setInitialCategory("repayment"); openOverlay("new-ticket"); }}><i className="bi bi-plus-lg" aria-hidden="true" /> Open a ticket</button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("chat")}><i className="bi bi-chat-left-text" aria-hidden="true" /> Live chat</button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("dispute")}><i className="bi bi-shield-exclamation" aria-hidden="true" /> Dispute a charge</button>
            </div>
          </div>
          <div className="wm-hero__kpis" aria-label="Support summary">
            <div className="wm-kpi wm-kpi--sos"><span className="wm-kpi__label">Open tickets</span><strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiOpen}</strong><span className="wm-kpi__sub">Waiting for review</span></div>
            <div className="wm-kpi wm-kpi--gold"><span className="wm-kpi__label">With finance</span><strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiFinance}</strong><span className="wm-kpi__sub">Assigned to an officer</span></div>
            <div className="wm-kpi wm-kpi--green"><span className="wm-kpi__label">Resolved this month</span><strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiResolved}</strong><span className="wm-kpi__sub">Resolved or closed</span></div>
            <div className="wm-kpi wm-kpi--blue"><span className="wm-kpi__label">First response</span><strong className="wm-kpi__value wm-kpi__value--text wm-num">{summary?.medianFirstResponseHours ?? 1.4}h</strong><span className="wm-kpi__sub">Median · EAT</span></div>
          </div>
        </section>

        {isError && <div className="wm-alert" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Support records could not be loaded.<button type="button" onClick={() => void refetch()}>Retry</button></div>}

        <section className="wm-topic-section wm-reveal" aria-label="Quick topics">
          <div className="wm-topic-grid">
            {topicConfig.map((topic) => (
              <button key={topic.id} type="button" className="wm-topic-card wm-hover-lift" onClick={() => openOverlay("topic", topic.id)}>
                <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${topic.icon}`} aria-hidden="true" /></span>
                <span><strong>{topic.label}</strong><small>{topic.note}</small></span>
                <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {/* S2 — TICKET FORM */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-pencil-square" aria-hidden="true" /></span>
            <div><h2 id="wm-s2">Open a finance ticket</h2><p>Category, priority, message, attachments, channel and review in five steps.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("new-ticket")}>Start ticket form <i className="bi bi-arrow-right" aria-hidden="true" /></button></div>
          </header>
          <div className="wm-form-strip">
            {["Choose finance topic", "Set priority & reply channel", "Describe the issue", "Attach statements", "Review & create"].map((step, index) => (
              <div key={step}><span>{index + 1}</span><strong>{step}</strong></div>
            ))}
          </div>
          <div className="wm-inline-actions">
            <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("attach-document")}><i className="bi bi-paperclip" aria-hidden="true" /> Add supporting record</button>
            <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("sla")}><i className="bi bi-stopwatch" aria-hidden="true" /> Response targets</button>
            <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("help")}><i className="bi bi-question-circle" aria-hidden="true" /> Ticket guide</button>
          </div>
        </section>

        {/* S3 — MY TICKETS TABLE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-ticket-detailed" aria-hidden="true" /></span>
            <div><h2 id="wm-s3">My tickets</h2><p>{visibleTickets.length} shown · every reply and status change stays in the timeline.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("export")}><i className="bi bi-download" aria-hidden="true" /> Export tickets</button></div>
          </header>
          <div className="wm-toolbar">
            <div className="wm-tabs" role="tablist" aria-label="Filter tickets">
              {ticketTabs.map((tab) => (
                <button key={tab.id} type="button" role="tab" aria-selected={ticketTab === tab.id} className={ticketTab === tab.id ? "is-active" : ""} onClick={() => { setTicketTab(tab.id); table.setPageIndex(0); }}>{tab.label}</button>
              ))}
            </div>
            <label className="wm-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input aria-label="Search tickets" placeholder="Search ID, subject or reference" value={ticketSearch} onChange={(event) => { setTicketSearch(event.target.value); table.setPageIndex(0); }} />
              {ticketSearch && <button type="button" aria-label="Clear ticket search" onClick={() => setTicketSearch("")}><i className="bi bi-x" aria-hidden="true" /></button>}
            </label>
          </div>
          {loading ? (
            <div className="wm-skeleton-list">{[0, 1, 2, 3].map((row) => <span key={row} className="wm-skeleton wm-skeleton--row" />)}</div>
          ) : visibleTickets.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-ticket" aria-hidden="true" /><strong>No tickets match.</strong><button type="button" className="wm-link-btn" onClick={() => { setTicketTab("all"); setTicketSearch(""); }}>Clear filters</button></div>
          ) : (
            <>
              <div className="wm-table-wrap d-none d-md-block">
                <table className="table wm-ticket-table">
                  <caption className="visually-hidden">My finance support tickets</caption>
                  <thead>
                    {table.getHeaderGroups().map((group) => (
                      <tr key={group.id}>
                        {group.headers.map((header) => (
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
                      <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="wm-ticket-cards d-md-none">
                {table.getRowModel().rows.map(({ original: ticket }) => (
                  <article key={ticket.id} className="wm-ticket-mobile">
                    <div className="wm-ticket-mobile__top"><strong>{ticket.subject}</strong><StatusBadge status={ticket.status} /></div>
                    <small className="wm-mono">{ticket.id}</small>
                    <dl>
                      <div><dt>Category</dt><dd>{categoryLabels[ticket.category]}</dd></div>
                      <div><dt>Priority</dt><dd><PriorityBadge priority={ticket.priority} /></dd></div>
                      <div><dt>Assigned</dt><dd>{ticket.assignedTo}</dd></div>
                      <div><dt>Updated</dt><dd>{shortEAT(ticket.updatedAt)}</dd></div>
                    </dl>
                    <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm w-100" onClick={() => openTicketDetails(ticket.id)}>Open ticket <i className="bi bi-arrow-right" aria-hidden="true" /></button>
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

        {/* S4 — FAQ */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-question-circle" aria-hidden="true" /></span>
            <div><h2 id="wm-s4">Finance FAQs</h2><p>{visibleFaqs.length} direct answers, with the relevant page linked.</p></div>
          </header>
          <div className="wm-tabs" role="tablist" aria-label="Filter FAQs by topic">
            <button type="button" role="tab" aria-selected={faqTopic === "all"} className={faqTopic === "all" ? "is-active" : ""} onClick={() => setFaqTopic("all")}>All topics</button>
            {topicConfig.map((topic) => (
              <button key={topic.id} type="button" role="tab" aria-selected={faqTopic === topic.id} className={faqTopic === topic.id ? "is-active" : ""} onClick={() => setFaqTopic(topic.id)}>{topic.label}</button>
            ))}
          </div>
          <div className="wm-faq-list">
            {visibleFaqs.map((faq) => (
              <details key={faq.id} className="wm-faq-item">
                <summary><span>{faq.question}</span><i className="bi bi-chevron-down" aria-hidden="true" /></summary>
                <div className="wm-faq-answer">
                  <p>{faq.answer}</p>
                  <div>
                    {faq.relatedTo && <Link className="wm-link-btn" to={faq.relatedTo}>Open related page <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>}
                    <button type="button" className="wm-link-btn wm-link-btn--muted" onClick={() => helpfulMutation.mutate(faq.id)}><i className="bi bi-hand-thumbs-up" aria-hidden="true" /> Helpful · {faq.helpful}</button>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* S5 — GUIDES */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s5">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-book" aria-hidden="true" /></span>
            <div><h2 id="wm-s5">Finance guides</h2><p>Short, practical steps you can follow without contacting support.</p></div>
          </header>
          <div className="wm-guide-grid">
            {guides.map((guide) => (
              <article key={guide.id} className="wm-guide-card wm-hover-lift">
                <span className="wm-icon-tile wm-tone-purple"><i className={`bi ${guide.icon}`} aria-hidden="true" /></span>
                <span className="wm-guide-duration">{guide.duration}</span>
                <h3>{guide.title}</h3>
                <p>{guide.summary}</p>
                <div className="wm-guide-card__actions">
                  <button type="button" className="btn wm-btn wm-btn--primary wm-btn--sm" onClick={() => openOverlay("guide", guide.id)}>Read guide</button>
                  <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm" onClick={() => { const topic = topicConfig.find((item) => item.id === guide.topic); if (topic) { setInitialCategory(topic.category); openOverlay("new-ticket"); } }}>Ask about this</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* S6 — LIVE CHAT */}
        <section className="wm-panel wm-chat-panel wm-reveal" aria-labelledby="wm-s6">
          <div className="wm-chat-panel__copy">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-chat-dots" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s6">Finance live chat</h2>
              <p>Continue your existing support thread with Grace Njeri, or request a callback in EAT.</p>
              <small>{chatReady ? "Chat prepared locally (SIMULATED). Open F-13 to continue." : "Preview thread · no live agent is contacted."}</small>
            </div>
          </div>
          <div className="wm-chat-panel__actions">
            <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("chat")}><i className="bi bi-chat-left-text" aria-hidden="true" /> Compose chat</button>
            <Link className="btn wm-btn wm-btn--outline" to="/finance/communications" search={{ thread: "THR-SU-003" }}>Open F-13 thread</Link>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("callback")}><i className="bi bi-telephone" aria-hidden="true" /> Request callback</button>
          </div>
        </section>

        {/* S7 — DISPUTE A TRANSACTION */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-sos"><i className="bi bi-shield-exclamation" aria-hidden="true" /></span>
            <div><h2 id="wm-s7">Dispute a transaction</h2><p>Pick the exact charge. A dispute opens an investigation, never an automatic reversal.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--danger" onClick={() => { setInitialTransactionId(undefined); openOverlay("dispute"); }}>Start a dispute</button></div>
          </header>
          <div className="wm-dispute-list">
            {transactions.map((transaction) => (
              <article key={transaction.id} className="wm-dispute-row">
                <div className="wm-dispute-row__main"><strong>{transaction.label}</strong><small className="wm-mono">{transaction.id} · {shortEAT(transaction.date)}</small></div>
                <span className="wm-muted-text">{transaction.channel}</span>
                <strong className="wm-num">{kes(transaction.amountKes)}</strong>
                <span className={`wm-status wm-status--${transaction.status}`}>{transaction.status}</span>
                <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => { setInitialTransactionId(transaction.id); openOverlay("dispute"); }}>Dispute</button>
              </article>
            ))}
          </div>
        </section>

        {/* S8 — ESCALATION + EMERGENCY */}
        <section className="wm-panel wm-escalation-panel wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-sos"><i className="bi bi-exclamation-triangle" aria-hidden="true" /></span>
            <div><h2 id="wm-s8">Escalation &amp; emergency</h2><p>Use Treasury for money issues. Use SOS only for immediate personal danger.</p></div>
            <div className="wm-panel__actions"><Link className="btn wm-btn wm-btn--danger" to="/app/sos"><i className="bi bi-shield-exclamation" aria-hidden="true" /> Open SOS desk</Link></div>
          </header>
          <div className="wm-escalation-grid">
            <article><span className="wm-escalation-level">01</span><strong>Finance officer</strong><p>Start with the ticket owner for schedule, statement and account questions.</p></article>
            <article><span className="wm-escalation-level">02</span><strong>Treasury escalation</strong><p>Escalate a delayed payout or disputed ledger with a specific reason.</p></article>
            <article><span className="wm-escalation-level">03</span><strong>SOS emergency</strong><p>For violence, detention or urgent extraction, use the J-10 SOS desk immediately.</p></article>
          </div>
          <div className="wm-escalation-actions">
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => {
              const candidate = tickets.find((ticket) => ticket.status !== "closed");
              if (candidate) openOverlay("escalate", candidate.id);
              else notify("Open a ticket before requesting escalation.", "warning");
            }}><i className="bi bi-arrow-up-right" aria-hidden="true" /> Escalate a ticket</button>
            <Link className="btn wm-btn wm-btn--outline" to="/finance/sos-fund">SOS Fund &amp; coverage</Link>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("audit")}><i className="bi bi-journal-text" aria-hidden="true" /> Support audit</button>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("policy")}><i className="bi bi-file-earmark-text" aria-hidden="true" /> Support policy</button>
          </div>
        </section>
      </div>

      <NewTicketWizard
        open={active.overlay === "new-ticket"}
        initialCategory={initialCategory}
        attachments={attachments}
        onClose={() => openOverlay(null)}
        onSubmit={(input) => createTicketMutation.mutateAsync(input).then(() => undefined)}
      />

      <TicketDetailDrawer
        open={active.overlay === "detail"}
        ticket={selectedTicket}
        onClose={() => openOverlay(null)}
        onReply={() => selectedTicket && openOverlay("reply", selectedTicket.id)}
        onEscalate={() => selectedTicket && openOverlay("escalate", selectedTicket.id)}
        onCloseTicket={() => selectedTicket && openOverlay("close", selectedTicket.id)}
        onReopen={() => selectedTicket && openOverlay("reopen", selectedTicket.id)}
        onAttachment={(id) => openOverlay("attachment", id)}
        onOpenOfficerThread={() => void navigate({ to: "/finance/communications", search: { thread: "THR-SU-003" } })}
      />

      <ReplyTicketModal open={active.overlay === "reply"} ticket={selectedTicket} onClose={() => openOverlay("detail", selectedTicket?.id)} onSubmit={(message) => selectedTicket ? replyMutation.mutateAsync({ ticketId: selectedTicket.id, message }).then(() => undefined) : Promise.resolve()} />
      <EscalateTicketModal open={active.overlay === "escalate"} ticket={selectedTicket} onClose={() => openOverlay("detail", selectedTicket?.id)} onSubmit={(input) => selectedTicket ? escalateMutation.mutateAsync({ ticketId: selectedTicket.id, ...input }).then(() => undefined) : Promise.resolve()} />
      <DisputeWizard open={active.overlay === "dispute"} initialTransactionId={initialTransactionId} transactions={transactions} attachments={attachments} onClose={() => openOverlay(null)} onSubmit={(input) => disputeMutation.mutateAsync(input).then(() => undefined)} />
      <LiveChatDrawer open={active.overlay === "chat"} onClose={() => openOverlay(null)} onSubmit={(input) => chatMutation.mutateAsync(input).then(() => undefined)} onOpenThread={() => void navigate({ to: "/finance/communications", search: { thread: "THR-SU-003" } })} />
      <CallbackModal open={active.overlay === "callback"} onClose={() => openOverlay(null)} onSubmit={(input) => callbackMutation.mutateAsync(input).then(() => undefined)} />
      <AttachmentModal open={active.overlay === "attachment"} attachment={selectedAttachment} onClose={() => openOverlay(null)} onDownload={() => {
        if (!selectedAttachment) return;
        saveCsv(`${selectedAttachment.ref}-summary.csv`, `Record,${selectedAttachment.name}\r\nReference,${selectedAttachment.ref}\r\nKind,${selectedAttachment.kind}\r\nSize KB,${selectedAttachment.sizeKb}`);
        notify("Attachment summary saved locally.", "success");
      }} />
      <GuideModal open={active.overlay === "guide"} guide={selectedGuide} onClose={() => openOverlay(null)} onOpenRelated={() => {
        if (!selectedGuide) return;
        openOverlay(null);
        void navigate({ to: selectedGuide.relatedTo });
      }} />

      <Overlay
        open={["close", "reopen", "attach-document", "topic", "export", "sla", "audit", "policy", "help"].includes(active.overlay ?? "")}
        title={getOverlayTitle(active.overlay, selectedTopic)}
        eyebrow={active.overlay === "audit" ? "S8 · support audit" : "F-16 · finance support"}
        description={getOverlayDescription(active.overlay)}
        type={["topic", "audit", "policy", "help", "sla"].includes(active.overlay ?? "") ? "drawer" : "dialog"}
        size={active.overlay === "audit" ? "lg" : "md"}
        onClose={() => openOverlay(null)}
        className="page-fin-support"
      >
        {active.overlay === "close" && selectedTicket && (
          <ConfirmTicketAction
            title="Close this ticket?"
            body={`Close ${selectedTicket.id}? You can reopen it from My tickets.`}
            confirmLabel="Close ticket"
            isPending={statusMutation.isPending}
            onCancel={() => openOverlay("detail", selectedTicket.id)}
            onConfirm={() => statusMutation.mutate({ ticketId: selectedTicket.id, status: "closed" })}
          />
        )}
        {active.overlay === "reopen" && selectedTicket && (
          <ConfirmTicketAction
            title="Reopen this ticket?"
            body={`Reopen ${selectedTicket.id} and return it to the finance queue?`}
            confirmLabel="Reopen ticket"
            isPending={statusMutation.isPending}
            onCancel={() => openOverlay("detail", selectedTicket.id)}
            onConfirm={() => statusMutation.mutate({ ticketId: selectedTicket.id, status: "open" })}
          />
        )}
        {active.overlay === "attach-document" && (
          <AttachDocumentForm isPending={attachMutation.isPending} onSubmit={(input) => attachMutation.mutateAsync(input).then(() => { openOverlay(null); })} />
        )}
        {active.overlay === "topic" && selectedTopic && (
          <div>
            <div className="wm-topic-detail-head"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${selectedTopic.icon}`} aria-hidden="true" /></span><div><strong>{selectedTopic.label}</strong><small>{selectedTopic.note}</small></div></div>
            <p className="wm-body-text">Start with the related finance page, read the matching FAQs, or open a ticket with the category already selected.</p>
            <div className="wm-topic-detail-actions">
              <Link className="btn wm-btn wm-btn--outline" to={selectedTopic.route}>Open related page <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { setInitialCategory(selectedTopic.category); openOverlay("new-ticket"); }}>Open {selectedTopic.label} ticket</button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => { setFaqTopic(selectedTopic.id); openOverlay(null); document.getElementById("wm-s4")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}>Read related FAQs</button>
            </div>
          </div>
        )}
        {active.overlay === "export" && (
          <div>
            <p className="wm-body-text">Export all {tickets.length} tickets with category, priority, status, owner and related reference. The CSV is generated locally.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={exportMutation.isPending} onClick={() => exportMutation.mutate()}>{exportMutation.isPending ? <><span className="wm-spin" /> Preparing</> : "Download ticket CSV"}</button>
            </div>
          </div>
        )}
        {active.overlay === "sla" && (
          <div className="wm-help">
            {[
              ["bi-lightning", "Urgent · within 1 hour", "Security or active payout risk. Escalated to the Treasury queue."],
              ["bi-exclamation-circle", "High · within 4 hours", "Delayed money, duplicates and failed collections."],
              ["bi-clock", "Normal · within 24 hours", "Repayment, statements, advances and account verification."],
              ["bi-chat", "Low · within 48 hours", "General finance guidance and record requests."],
            ].map(([icon, title, text]) => <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-gold"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> Targets are preview guidance, not a live service-level commitment.</p>
          </div>
        )}
        {active.overlay === "audit" && (
          <ul className="wm-list wm-list--plain">
            {audit.map((event) => <li key={event.id} className="wm-log-row"><strong>{event.action}</strong><small>{event.detail}</small><small>{event.actor} · {formatEAT(event.at)} EAT · <span className="wm-mono">{event.ref}</span></small></li>)}
          </ul>
        )}
        {active.overlay === "policy" && (
          <div className="wm-help">
            {[
              ["bi-ticket", "One issue per ticket", "Include the exact transaction, statement or account reference to avoid a second ticket for the same issue."],
              ["bi-shield-check", "No automatic reversals", "A dispute starts an investigation. WORKMO never promises a refund before the rail and ledger are checked."],
              ["bi-arrow-up-right", "Escalation order", "Finance officer → Treasury escalation → SOS only for personal danger."],
              ["bi-lock", "Records and privacy", "Ticket records and attachments are retained for 7 years. Do not paste your wallet PIN or full card details."],
            ].map(([icon, title, text]) => <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}
            <Link className="btn wm-btn wm-btn--primary" to="/policies">Open H-9 policies</Link>
          </div>
        )}
        {active.overlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-search", "Check the reference first", "The transaction ID, amount and EAT timestamp usually resolve a ticket faster."],
              ["bi-paperclip", "Attach a statement", "Use an existing record or add a local document. Never include your PIN."],
              ["bi-reply", "Reply in the same thread", "Keep new evidence in the existing ticket so the finance officer sees the full timeline."],
              ["bi-exclamation-triangle", "Use SOS for danger", "SOS is for personal safety, not a faster finance queue."],
            ].map(([icon, title, text]) => <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-green"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}
          </div>
        )}
      </Overlay>
    </div>
  );
}

function getOverlayTitle(overlay: OverlayKind | null, topic?: (typeof topicConfig)[number]): string {
  switch (overlay) {
    case "close": return "Close ticket";
    case "reopen": return "Reopen ticket";
    case "attach-document": return "Add supporting record";
    case "topic": return topic?.label ?? "Finance topic";
    case "export": return "Export my tickets";
    case "sla": return "Support response targets";
    case "audit": return "Support audit trail";
    case "policy": return "Support & dispute policy";
    case "help": return "How to get a faster answer";
    default: return "Finance support";
  }
}

function getOverlayDescription(overlay: OverlayKind | null): string | undefined {
  if (overlay === "attach-document") return "SIMULATED · stores document metadata locally. No file is uploaded.";
  if (overlay === "export") return "SIMULATED · local CSV export.";
  return undefined;
}

function ConfirmTicketAction({ title, body, confirmLabel, isPending, onCancel, onConfirm }: { title: string; body: string; confirmLabel: string; isPending: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="wm-confirm">
      <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-question-circle" aria-hidden="true" /></span>
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={isPending} onClick={onConfirm}>{isPending ? <><span className="wm-spin" /> Updating</> : confirmLabel}</button>
      </div>
    </div>
  );
}

function AttachDocumentForm({ isPending, onSubmit }: { isPending: boolean; onSubmit: (input: { name: string; sizeKb: number; kind: SupportAttachment["kind"]; ref: string }) => Promise<void> }) {
  const [name, setName] = useState("equity-transfer-evidence.pdf");
  const [sizeKb, setSizeKb] = useState(128);
  const [kind, setKind] = useState<SupportAttachment["kind"]>("receipt");
  const [ref, setRef] = useState("WM-TXN-2026-01844");
  const [error, setError] = useState("");

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (name.trim().length < 4) return setError("Enter a document name of at least 4 characters.");
      if (sizeKb < 1 || sizeKb > 5000) return setError("Size must be between 1 KB and 5,000 KB.");
      setError("");
      void onSubmit({ name, sizeKb, kind, ref });
    }}>
      <label className="wm-label-text" htmlFor="wm-doc-name">Document name</label>
      <input id="wm-doc-name" className="form-control wm-input" value={name} onChange={(event) => setName(event.target.value)} />
      <div className="row g-3 mt-1">
        <div className="col-md-6"><label className="wm-label-text" htmlFor="wm-doc-kind">Type</label><select id="wm-doc-kind" className="form-select wm-input" value={kind} onChange={(event) => setKind(event.target.value as SupportAttachment["kind"])}><option value="receipt">Receipt</option><option value="statement">Statement</option><option value="schedule">Schedule</option><option value="screenshot">Screenshot</option><option value="other">Other</option></select></div>
        <div className="col-md-6"><label className="wm-label-text" htmlFor="wm-doc-size">Size (KB)</label><input id="wm-doc-size" type="number" min={1} max={5000} className="form-control wm-input wm-num" value={sizeKb} onChange={(event) => setSizeKb(Number(event.target.value))} /></div>
      </div>
      <label className="wm-label-text mt-3" htmlFor="wm-doc-ref">Related reference</label>
      <input id="wm-doc-ref" className="form-control wm-input wm-mono" value={ref} onChange={(event) => setRef(event.target.value)} />
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--primary" disabled={isPending}>{isPending ? <><span className="wm-spin" /> Attaching</> : "Attach locally"}</button>
      </div>
    </form>
  );
}
