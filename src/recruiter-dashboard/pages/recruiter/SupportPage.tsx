// src/pages/recruiter/SupportPage.tsx — Page R-8: Support (/recruiter/support)
// Implements all 8 blueprint sections from workmoMO.md §9 + 14 deep-linkable overlays.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ESCALATION_TIERS,
  MOCK_SUPPORT_FAQS,
  MOCK_SUPPORT_GUIDES,
  SUPPORT_TOPICS,
} from "../../data/mockSupport";
import { ATTACHMENT_LIBRARY } from "../../data/mockComms";
import { KENYA_BANKS } from "../../data/mockRecruiter";
import { fmtDate, maskAccount, maskPhone, relativeTime } from "../../data/format";
import {
  createTicketSchema,
  supportZodToMap,
  type SupportErrorMap,
} from "../../schemas/supportSchemas";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  ChangeRequestRecord,
  OnboardingDraft,
  RecruiterRoute,
  SupportAuditEntry,
  SupportTicket,
  SupportTopic,
  TicketPriority,
  TicketStatus,
} from "../../types/workmo";
import { EmptyState, SimulatedBadge } from "../../components/shared/ChipsAndBadges";
import { ActionsMenu, DataTable } from "../../components/shared/DataTable";
import { SupportDrawers } from "./support/SupportDrawers";
import { SupportModals } from "./support/SupportModals";

export function SupportPage({
  draft,
  changeRequests,
  urlParams,
  setUrlParams,
  onNavigate,
  onAddChangeRequest,
}: {
  draft: OnboardingDraft;
  changeRequests: ChangeRequestRecord[];
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Data queries (240–520ms simulated latency) ── */
  const ticketsQuery = useQuery({
    queryKey: ["r8-tickets"],
    queryFn: () => recruiterService.listSupportTickets(),
  });
  const auditQuery = useQuery({
    queryKey: ["r8-audit"],
    queryFn: () => recruiterService.listSupportAudit(),
  });

  const tickets: SupportTicket[] = ticketsQuery.data ?? [];
  const auditEntries: SupportAuditEntry[] = auditQuery.data ?? [];

  /* ── Local interactive state ── */
  const [faqTopic, setFaqTopic] = useState<"all" | SupportTopic>("all");
  const [faqSearch, setFaqSearch] = useState("");
  const [openFaqId, setOpenFaqId] = useState(MOCK_SUPPORT_FAQS[0].id);
  const [faqVotes, setFaqVotes] = useState<Record<string, "up" | "down">>(() =>
    recruiterService.getFaqVotes()
  );
  const [guideChecks, setGuideChecks] = useState<Record<string, number[]>>(() =>
    recruiterService.getGuideChecks()
  );

  // S2 inline ticket form
  const [formTopic, setFormTopic] = useState<SupportTopic>("recruits-status");
  const [formPriority, setFormPriority] = useState<TicketPriority>("normal");
  const [formSubject, setFormSubject] = useState("");
  const [formRef, setFormRef] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAtt, setFormAtt] = useState("");
  const [formErrors, setFormErrors] = useState<SupportErrorMap>({});
  const [formBusy, setFormBusy] = useState(false);

  // S3 table filters
  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");
  const [topicFilter, setTopicFilter] = useState<"all" | SupportTopic>("all");

  /* ── Deep-link params ── */
  const ticketParam = urlParams.ticket ?? "";
  const guideParam = urlParams.guide ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const activeModal = urlParams.modal ?? "";
  const targetParam = urlParams.target ?? "";
  const modalTopicParam = urlParams.topic as SupportTopic | undefined;

  const activeTicket = useMemo(
    () => (ticketParam && !activeModal && !activeDrawer ? tickets.find((t) => t.id === ticketParam) ?? null : null),
    [ticketParam, activeModal, activeDrawer, tickets]
  );
  const activeGuide = useMemo(
    () => (guideParam && !activeModal && !activeDrawer ? MOCK_SUPPORT_GUIDES.find((g) => g.id === guideParam) ?? null : null),
    [guideParam, activeModal, activeDrawer]
  );
  const targetTicket = useMemo(
    () => tickets.find((t) => t.id === (targetParam || ticketParam)) ?? null,
    [tickets, targetParam, ticketParam]
  );

  const openTicket = (id: string, tab = "thread") =>
    setUrlParams({ ticket: id, tab, guide: null, drawer: null, modal: null });
  const closeTicket = () => setUrlParams({ ticket: null, tab: null });
  const openGuide = (id: string, tab = "steps") =>
    setUrlParams({ guide: id, tab, ticket: null, drawer: null, modal: null });
  const closeGuide = () => setUrlParams({ guide: null, tab: null });
  const openDrawer = (name: "change-requests" | "sla" | "audit") =>
    setUrlParams({ drawer: name, ticket: null, guide: null, modal: null });
  const closeDrawer = () => setUrlParams({ drawer: null });
  const openModal = (name: string, extra: Record<string, string> = {}) =>
    setUrlParams({
      modal: name,
      target: extra.target ?? null,
      topic: extra.topic ?? null,
      drawer: null,
      ticket: null,
      guide: null,
    });
  const closeModal = () => setUrlParams({ modal: null, target: null, topic: null });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["r8-tickets"] });
    queryClient.invalidateQueries({ queryKey: ["r8-audit"] });
  };

  /* ── Derived metrics ── */
  const metrics = useMemo(() => {
    const open = tickets.filter((t) => t.status === "open" || t.status === "in-progress").length;
    const waiting = tickets.filter((t) => t.status === "waiting").length;
    const escalated = tickets.filter((t) => t.status === "escalated").length;
    const resolved = tickets.filter((t) => t.status === "resolved" || t.status === "closed").length;
    return { open, waiting, escalated, resolved };
  }, [tickets]);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (topicFilter !== "all" && t.topic !== topicFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, topicFilter]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return MOCK_SUPPORT_FAQS.filter((f) => {
      if (faqTopic !== "all" && f.topic !== faqTopic) return false;
      if (!q) return true;
      return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    });
  }, [faqTopic, faqSearch]);

  /* ── S1 Quick Topic click handler ── */
  const handleQuickTopic = (topicId: SupportTopic) => {
    if (topicId === "payment-change") {
      document.getElementById("r8-payment-change")?.scrollIntoView({ behavior: "smooth" });
      openModal("change-request");
      return;
    }
    if (topicId === "materials") {
      openModal("materials-kit");
      return;
    }
    setFormTopic(topicId);
    setTopicFilter(topicId);
    document.getElementById("r8-ticket-form")?.scrollIntoView({ behavior: "smooth" });
    pushToast("info", `Topic selected: ${SUPPORT_TOPICS.find((t) => t.id === topicId)?.label}`, "Ticket form prefilled below.");
  };

  /* ── S2 Inline Ticket Form Submit ── */
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createTicketSchema.safeParse({
      topic: formTopic,
      priority: formPriority,
      subject: formSubject,
      description: formDesc,
      linkedRef: formRef,
      attachmentName: formAtt || undefined,
    });
    if (!parsed.success) {
      setFormErrors(supportZodToMap(parsed.error));
      pushToast("warning", "Check ticket fields", parsed.error.issues[0]?.message ?? "Please review highlighted fields.");
      return;
    }
    setFormErrors({});
    setFormBusy(true);
    try {
      const res = await recruiterService.createSupportTicketSimulated({
        topic: formTopic,
        priority: formPriority,
        subject: formSubject,
        description: formDesc,
        linkedRef: formRef,
        attachmentName: formAtt || undefined,
        recruiterName: draft.fullName || "Recruiter",
      });
      setFormSubject("");
      setFormRef("");
      setFormDesc("");
      setFormAtt("");
      invalidate();
      pushToast(
        "success",
        `Ticket ${res.ticket.id} submitted`,
        `Assigned to ${res.ticket.assignedDesk} · SLA ≤ ${res.slaHours}h EAT (SIMULATED).`
      );
      openTicket(res.ticket.id);
    } finally {
      setFormBusy(false);
    }
  };

  /* ── S3 Table Columns ── */
  const ticketColumns = useMemo<
    (ColumnDef<SupportTicket, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "id",
        header: "Ticket / Subject",
        meta: { label: "Ticket" },
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div className="text-end text-md-start">
              <button
                type="button"
                className="wm-ref-btn d-block"
                onClick={() => openTicket(t.id)}
              >
                {t.id}
              </button>
              <div className="fw-semibold small text-truncate" style={{ maxWidth: 260 }} title={t.subject}>
                {t.subject}
              </div>
              {t.linkedRef && (
                <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                  Ref: <code>{t.linkedRef}</code>
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "topic",
        header: "Topic",
        meta: { label: "Topic" },
        cell: ({ row }) => {
          const meta = SUPPORT_TOPICS.find((x) => x.id === row.original.topic);
          return (
            <span className="wm-chip" style={{ background: meta?.bg ?? "var(--surface-2)", color: meta?.fg ?? "var(--text-secondary)" }}>
              {meta?.shortLabel ?? "Safety"}
            </span>
          );
        },
      },
      {
        accessorKey: "priority",
        header: "Priority",
        meta: { label: "Priority" },
        cell: ({ row }) => (
          <span className={`wm-tkt-pill wm-prio--${row.original.priority} text-capitalize`}>
            {row.original.priority}
          </span>
        ),
      },
      {
        accessorKey: "assignedDesk",
        header: "Desk / SLA",
        meta: { label: "Desk" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small fw-medium">{row.original.assignedDesk}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
              SLA ≤ {row.original.slaHours}h EAT
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => (
          <span className={`wm-tkt-pill wm-tkt-pill--${row.original.status} text-capitalize`}>
            {row.original.status.replace("-", " ")}
          </span>
        ),
      },
      {
        accessorKey: "updatedAt",
        header: "Updated (EAT)",
        meta: { label: "Updated" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular">{fmtDate(row.original.updatedAt)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{relativeTime(row.original.updatedAt)}</div>
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div className="d-inline-flex align-items-center gap-1">
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openTicket(t.id)}>
                <i className="bi bi-eye" />
                <span className="d-none d-lg-inline">View</span>
              </button>
              <ActionsMenu
                ariaLabel={`Actions for ticket ${t.id}`}
                items={[
                  { label: "Open ticket drawer", icon: "bi-window-sidebar", tone: "primary", onClick: () => openTicket(t.id) },
                  { label: "Open in R-7 live chat", icon: "bi-chat-dots", onClick: () => onNavigate("/recruiter/communications", { thread: "WM-THR-0006" }) },
                  { label: "Escalate ticket", icon: "bi-arrow-up-right-circle", tone: "danger", note: "Requires reason", onClick: () => openModal("escalate", { target: t.id }) },
                  ...(t.status === "resolved" || t.status === "closed"
                    ? [{ label: "Reopen ticket", icon: "bi-arrow-counterclockwise", onClick: () => openModal("reopen-ticket", { target: t.id }) }]
                    : [{ label: "Mark resolved", icon: "bi-check2-circle", onClick: () => openModal("close-ticket", { target: t.id }) }]),
                ]}
              />
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="page-recr-support">
      {/* ══ S1 — HEADER + QUICK TOPICS ══ */}
      <section aria-labelledby="r8-hero-heading" className="wm-sup-hero mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-xl-7">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-sup-hero__pill">
                <i className="bi bi-life-preserver" />
                R-8 · Support Center
              </span>
              <SimulatedBadge label="Local Tickets · Phase-1" />
            </div>
            <h1 id="r8-hero-heading" className="h3 fw-bold text-white mb-1">
              Recruiter Help Center &amp; Desk Support
            </h1>
            <p className="text-white-50 small mb-3" style={{ maxWidth: 600 }}>
              Open tickets, read field guides, browse FAQs, launch live chat with Nairobi HQ (via R-7), or submit a locked payment-details change request with OTP.
            </p>
            <div className="d-flex gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn-accent" onClick={() => openModal("new-ticket")}>
                <i className="bi bi-plus-circle-fill" />
                New Ticket
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("live-chat-handoff")}>
                <i className="bi bi-chat-dots-fill" />
                Live Chat (R-7)
              </button>
              <button type="button" className="wm-btn wm-btn-ghost text-white border-white border-opacity-25" onClick={() => openModal("change-request")}>
                <i className="bi bi-shield-lock-fill" />
                Change Payment Details
              </button>
            </div>
          </div>

          <div className="col-12 col-xl-5">
            <div className="d-flex gap-2 flex-wrap justify-content-xl-end">
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Open / Active</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular" style={{ color: "var(--brand-accent)" }}>{metrics.open}</div>
              </div>
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Escalated</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular text-white">{metrics.escalated}</div>
              </div>
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Resolved</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular text-white">{metrics.resolved}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Tools Bar */}
      <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("sla")}>
          <i className="bi bi-clock-history text-primary" />
          SLA &amp; Hours (EAT)
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("callback")}>
          <i className="bi bi-telephone-inbound text-success" />
          Request Callback
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("materials-kit")}>
          <i className="bi bi-megaphone text-info" />
          Materials Kit
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("change-requests")}>
          <i className="bi bi-shield-lock text-warning" />
          Change Requests ({changeRequests.length})
        </button>
        <button type="button" className="wm-tool-pill ms-auto" onClick={() => openDrawer("audit")}>
          <i className="bi bi-journal-check text-secondary" />
          Support Audit ({auditEntries.length})
        </button>
      </div>

      {/* 5 Quick Topic Cards */}
      <section aria-labelledby="r8-topics-heading" className="mb-4">
        <h2 id="r8-topics-heading" className="visually-hidden">Quick Support Topics</h2>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-5 g-3">
          {SUPPORT_TOPICS.map((tp) => (
            <div key={tp.id} className="col">
              <button
                type="button"
                className={`wm-topic-card ${formTopic === tp.id ? "is-active" : ""}`}
                onClick={() => handleQuickTopic(tp.id)}
              >
                <div className="d-flex align-items-center justify-content-between">
                  <span className="wm-topic-icon" style={{ background: tp.bg, color: tp.fg }}>
                    <i className={`bi ${tp.icon}`} />
                  </span>
                  <span className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>≤ {tp.slaHours}h</span>
                </div>
                <div className="fw-bold small">{tp.label}</div>
                <div className="text-secondary" style={{ fontSize: "0.74rem", lineHeight: 1.4 }}>{tp.description}</div>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ══ S2 — TICKET FORM & S6 — LIVE CHAT ══ */}
      <div className="row g-3 mb-4">
        <section id="r8-ticket-form" aria-labelledby="r8-form-heading" className="col-12 col-xl-8">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="r8-form-heading" className="h6 fw-bold mb-0">S2 · Submit a Support Ticket</h2>
                <span className="text-secondary small">Zod-validated · writes to your ticket list immediately (SIMULATED routing)</span>
              </div>
              <SimulatedBadge label="Local Queue" />
            </div>

            <form onSubmit={handleCreateTicket} noValidate>
              <div className="row g-3">
                <div className="col-12 col-sm-6 col-md-5">
                  <label className="wm-form-label" htmlFor="sf-topic">Topic</label>
                  <select id="sf-topic" className="wm-select" value={formTopic} onChange={(e) => setFormTopic(e.target.value as SupportTopic)}>
                    {SUPPORT_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>{t.label} (SLA ≤ {t.slaHours}h)</option>
                    ))}
                    <option value="account-safety">Account Safety / Fraud Report</option>
                  </select>
                </div>
                <div className="col-6 col-sm-3 col-md-3">
                  <label className="wm-form-label" htmlFor="sf-prio">Priority</label>
                  <select id="sf-prio" className="wm-select" value={formPriority} onChange={(e) => setFormPriority(e.target.value as TicketPriority)}>
                    <option value="normal">Normal</option>
                    <option value="high">High (≤ 8h)</option>
                    <option value="urgent">Urgent (≤ 4h)</option>
                  </select>
                </div>
                <div className="col-6 col-sm-3 col-md-4">
                  <label className="wm-form-label" htmlFor="sf-ref">Linked Ref (optional)</label>
                  <input
                    id="sf-ref"
                    type="text"
                    className="wm-input wm-tabular"
                    placeholder="WM-LEAD / PO / WM-REF"
                    value={formRef}
                    onChange={(e) => setFormRef(e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="wm-form-label" htmlFor="sf-subj">Subject <span className="text-danger">*</span></label>
                  <input
                    id="sf-subj"
                    type="text"
                    className={`wm-input ${formErrors.subject ? "is-invalid" : ""}`}
                    placeholder="e.g. Missing KES 500 credit for Oscar Kipkania (WM-LEAD-0001)"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                  />
                  {formErrors.subject && <div className="wm-form-error">{formErrors.subject}</div>}
                </div>
                <div className="col-12">
                  <label className="wm-form-label" htmlFor="sf-desc">Description <span className="text-danger">*</span></label>
                  <textarea
                    id="sf-desc"
                    rows={3}
                    className={`wm-textarea ${formErrors.description ? "is-invalid" : ""}`}
                    placeholder="Share exact recruit IDs, M-Pesa refs, or dates (EAT) so the desk responds in one pass…"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                  {formErrors.description && <div className="wm-form-error">{formErrors.description}</div>}
                </div>
                <div className="col-12 d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <select
                    className="wm-select py-1 px-2"
                    style={{ width: "auto", maxWidth: 260, fontSize: "0.8rem" }}
                    aria-label="Optional attachment"
                    value={formAtt}
                    onChange={(e) => setFormAtt(e.target.value)}
                  >
                    <option value="">Attach file (optional, SIM)…</option>
                    {ATTACHMENT_LIBRARY.map((a) => (
                      <option key={a.id} value={a.name}>{a.name} ({a.sizeLabel})</option>
                    ))}
                  </select>
                  <button type="submit" className="wm-btn wm-btn-primary" disabled={formBusy}>
                    {formBusy && <span className="spinner-border spinner-border-sm" />}
                    <i className="bi bi-send-check-fill" />
                    Submit Ticket
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* S6 — Live Chat Card (→ R-7 thread) */}
        <section aria-labelledby="r8-livechat-heading" className="col-12 col-xl-4">
          <div className="wm-livechat-card h-100 d-flex flex-column justify-content-between gap-3">
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="badge rounded-pill" style={{ background: "rgba(14,166,98,0.22)", color: "var(--text-on-navy)" }}>
                  <span className="wm-livechat-dot wm-pulse me-1" />
                  S6 · Live Chat Online (SIM)
                </span>
                <span className="text-white-50 small">~4 min wait</span>
              </div>
              <h2 id="r8-livechat-heading" className="h5 fw-bold text-white mb-1">
                Chat with Nairobi HQ
              </h2>
              <p className="text-white-50 small mb-3">
                Jump directly into your pinned <strong>WORKMO Support Desk</strong> thread inside R-7 Communications for instant replies and file attachments.
              </p>

              <div className="wm-chat-preview small mb-3">
                <div className="fw-semibold text-white mb-1">
                  <i className="bi bi-chat-dots me-1" style={{ color: "var(--brand-accent)" }} />
                  WM-THR-0006 · Latest reply
                </div>
                <div className="text-white-50" style={{ lineHeight: 1.5 }}>
                  “Confirmed account holder name matches. Compliance co-sign is pending — your old M-Pesa line stays active until approval.”
                </div>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              <button type="button" className="wm-btn wm-btn-accent w-100" onClick={() => openModal("live-chat-handoff")}>
                <i className="bi bi-chat-dots-fill" />
                Start / Continue Live Chat (R-7) →
              </button>
              <button type="button" className="wm-btn wm-btn-secondary w-100" onClick={() => openModal("callback")}>
                <i className="bi bi-telephone-inbound" />
                Request EAT Phone Callback
              </button>
              <div className="text-center text-white-50" style={{ fontSize: "0.7rem" }}>
                Mon–Sat 08:00–18:00 EAT · Emergencies: 24/7 SOS
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ══ S3 — MY TICKETS TABLE ══ */}
      <section aria-labelledby="r8-tickets-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r8-tickets-heading" className="h6 fw-bold mb-0">
              S3 · My Support Tickets ({filteredTickets.length})
            </h2>
            <span className="text-secondary small">
              Click any ticket ID to open the 3-tab drawer (Thread · Timeline &amp; SLA · Details)
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter tickets by topic"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value as typeof topicFilter)}
            >
              <option value="all">All topics</option>
              {SUPPORT_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
              <option value="account-safety">Account Safety</option>
            </select>
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter tickets by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="waiting">Waiting on You</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        {ticketsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="wm-card-muted p-3 rounded-3" />
            ))}
          </div>
        ) : (
          <DataTable
            data={filteredTickets}
            columns={ticketColumns}
            searchPlaceholder="Search ticket ID, subject, desk, ref…"
            filterKeys={["id", "subject", "assignedDesk", "linkedRef", "status"]}
            tableAriaLabel="Support tickets table"
            emptyNode={
              <EmptyState
                icon="bi-ticket-perforated"
                title="No tickets match your filter"
                description="Clear filters or open a new support ticket above."
                actionLabel="Reset filters"
                onAction={() => {
                  setStatusFilter("all");
                  setTopicFilter("all");
                }}
              />
            }
          />
        )}
      </section>

      {/* ══ S4 — FAQ (Recruiter-Scoped Accordion) ══ */}
      <section aria-labelledby="r8-faq-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r8-faq-heading" className="h6 fw-bold mb-0">
              S4 · Frequently Asked Questions ({filteredFaqs.length})
            </h2>
            <span className="text-secondary small">Answers scoped to ground recruiters, commissions, locking &amp; safety</span>
          </div>
          <div className="position-relative" style={{ minWidth: 240 }}>
            <i className="bi bi-search position-absolute text-secondary" style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.84rem" }} />
            <input
              type="search"
              className="wm-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search FAQ…"
              aria-label="Search FAQs"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="wm-mini-tabs mb-3" role="tablist">
          {([
            { id: "all", label: "All" },
            { id: "recruits-status", label: "Recruits" },
            { id: "earnings-payouts", label: "Earnings" },
            { id: "referrals", label: "Referrals" },
            { id: "payment-change", label: "Payment Lock" },
            { id: "account-safety", label: "Safety & DPA" },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={faqTopic === t.id}
              className={`wm-mini-tab ${faqTopic === t.id ? "is-active" : ""}`}
              onClick={() => setFaqTopic(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {filteredFaqs.length === 0 ? (
          <EmptyState
            icon="bi-question-circle"
            title="No FAQ matches your search"
            description="Open a ticket directly and our Nairobi HQ desk will reply."
            actionLabel="Clear search"
            onAction={() => { setFaqSearch(""); setFaqTopic("all"); }}
          />
        ) : (
          <div>
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              const vote = faqVotes[faq.id];
              return (
                <div key={faq.id} className={`wm-faq-item ${isOpen ? "is-open" : ""}`}>
                  <button
                    type="button"
                    className="wm-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? "" : faq.id)}
                  >
                    <span>{faq.question}</span>
                    <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"} text-secondary flex-shrink-0`} />
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pt-2 border-top small">
                      <p className="text-secondary mb-3" style={{ lineHeight: 1.65 }}>{faq.answer}</p>
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="text-secondary">Helpful?</span>
                          <button
                            type="button"
                            className={`wm-btn wm-btn-sm ${vote === "up" ? "wm-btn-success" : "wm-btn-ghost"}`}
                            onClick={() => {
                              setFaqVotes(recruiterService.setFaqVote(faq.id, "up"));
                              pushToast("success", "Thanks for your feedback!", "Marked helpful.");
                            }}
                          >
                            <i className="bi bi-hand-thumbs-up" />
                            {faq.helpfulCount + (vote === "up" ? 1 : 0)}
                          </button>
                          <button
                            type="button"
                            className={`wm-btn wm-btn-sm ${vote === "down" ? "wm-btn-danger" : "wm-btn-ghost"}`}
                            onClick={() => {
                              setFaqVotes(recruiterService.setFaqVote(faq.id, "down"));
                              pushToast("info", "Noted — we'll improve this answer", "Feel free to open a ticket below.");
                            }}
                          >
                            <i className="bi bi-hand-thumbs-down" />
                          </button>
                        </div>
                        <div className="d-flex gap-2">
                          {faq.relatedRoute && (
                            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate(faq.relatedRoute!)}>
                              {faq.relatedLabel ?? "Open page →"}
                            </button>
                          )}
                          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("new-ticket", { topic: faq.topic })}>
                            Still need help?
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ══ S5 — GUIDES ══ */}
      <section aria-labelledby="r8-guides-heading" className="mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <div>
            <h2 id="r8-guides-heading" className="h6 fw-bold mb-0">S5 · Recruiter Field Guides</h2>
            <span className="text-secondary small">How to recruit · status to solid · commissions credit · changing locked payment details</span>
          </div>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("materials-kit")}>
            <i className="bi bi-download" />
            Materials Kit
          </button>
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {MOCK_SUPPORT_GUIDES.map((g) => {
            const done = (guideChecks[g.id] ?? []).length;
            return (
              <div key={g.id} className="col">
                <div className={`wm-guide-card wm-guide-card--${g.tone}`}>
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <span className="badge rounded-pill text-bg-light">
                      <i className={`bi ${g.icon} me-1`} />
                      {g.readMinutes} min read
                    </span>
                    <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                      {done}/{g.checklist.length} done
                    </span>
                  </div>
                  <h3 className="h6 fw-bold mb-0">{g.title}</h3>
                  <p className="text-secondary small mb-2 flex-grow-1">{g.summary}</p>
                  <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={() => openGuide(g.id)}>
                    Read Guide →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══ S7 — REQUEST PAYMENT-DETAILS CHANGE (LOCKED → ADMIN QUEUE; REASON + OTP) ══ */}
      <section id="r8-payment-change" aria-labelledby="r8-pay-heading" className="wm-locked-section p-3 p-md-4 mb-4">
        <div className="d-flex align-items-start justify-content-between flex-wrap gap-3 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span className="wm-lock-badge">
                <i className="bi bi-lock-fill" />
                Admin-Gated Field
              </span>
              <h2 id="r8-pay-heading" className="h6 fw-bold mb-0">
                S7 · Request Payment-Details Change
              </h2>
            </div>
            <span className="text-secondary small">
              Payment details lock after R-1 submission. Submit Reason + 6-Digit SMS OTP to queue an edit for Compliance (AD-12).
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-navy btn-sm" onClick={() => openModal("change-request")}>
              <i className="bi bi-shield-lock-fill" />
              Launch Change Wizard (OTP) →
            </button>
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openDrawer("change-requests")}>
              View Queue ({changeRequests.length})
            </button>
          </div>
        </div>

        <div className="row g-2 mb-3">
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">M-Pesa B2C Line <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val wm-tabular">{maskPhone(draft.mpesaPhone || "+254712849201")}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Settlement Bank <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val wm-tabular">{bank.name} · {maskAccount(draft.bankAccountNumber || "128492044821")}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Account Holder <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val">{draft.bankAccountName || draft.fullName}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Payout Form <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val">{draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch"}</div>
            </div>
          </div>
        </div>

        <div className="wm-lock-notice d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span>
            <i className="bi bi-info-circle me-1" />
            <strong>Safety lock:</strong> Existing payment details remain active until Admin approves. Synced live with R-1, R-4, and R-9 Settings.
          </span>
          <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" style={{ color: "inherit" }} onClick={() => onNavigate("/recruiter/settings")}>
            Open R-9 Settings →
          </button>
        </div>
      </section>

      {/* ══ S8 — ESCALATION + AUDIT ══ */}
      <section aria-labelledby="r8-esc-heading" className="wm-card p-3 p-md-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r8-esc-heading" className="h6 fw-bold mb-0">
              S8 · Escalation Paths &amp; Emergency Contacts
            </h2>
            <span className="text-secondary small">Unresolved tickets or urgent safety concerns escalate cleanly up four tiers</span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-danger wm-btn-sm" onClick={() => openModal("escalate")}>
              <i className="bi bi-arrow-up-right-circle" />
              Escalate Issue
            </button>
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openDrawer("sla")}>
              SLA Matrix →
            </button>
          </div>
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3 mb-3">
          {ESCALATION_TIERS.map((tier) => (
            <div key={tier.id} className="col">
              <div className={`wm-esc-card ${tier.cls}`}>
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span className="badge rounded-pill text-bg-light" style={{ fontSize: "0.66rem" }}>{tier.badge}</span>
                  <span className="text-secondary" style={{ fontSize: "0.68rem" }}>{tier.sla}</span>
                </div>
                <div className="fw-bold small">{tier.title}</div>
                <div className="text-secondary flex-grow-1" style={{ fontSize: "0.76rem", lineHeight: 1.5 }}>{tier.scope}</div>
                <div className="small fw-semibold wm-tabular">{tier.contact}</div>
                <button
                  type="button"
                  className={`wm-btn wm-btn-sm align-self-start mt-1 ${tier.id === "sos" ? "wm-btn-danger" : "wm-btn-secondary"}`}
                  onClick={() => {
                    if (tier.id === "sos") {
                      setUrlParams({ modal: "sos-info" });
                    } else {
                      openModal("escalate");
                    }
                  }}
                >
                  {tier.id === "sos" ? "SOS Protocol" : `Contact ${tier.badge.split(" · ")[0]}`}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-3 border-top small">
          <span className="text-secondary">
            Audit trail: <strong>{auditEntries.length}</strong> support events recorded (HMAC-chained, SIMULATED).
          </span>
          <div className="d-flex gap-3">
            <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => openDrawer("audit")}>
              Inspect Audit Drawer →
            </button>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
              onClick={() => {
                recruiterService.resetSupportDemo();
                setFaqVotes({});
                setGuideChecks({});
                invalidate();
                pushToast("info", "Support demo reset", "Restored 12 Kenyan tickets, FAQ votes & guide checklists.");
              }}
            >
              Reset support demo data
            </button>
          </div>
        </div>
      </section>

      {/* ══ Deep-Linkable Overlays ══ */}
      <SupportDrawers
        activeTicket={activeTicket}
        activeGuide={activeGuide}
        activeDrawer={activeDrawer}
        activeTab={urlParams.tab ?? ""}
        onTabChange={(t) => setUrlParams({ tab: t }, true)}
        onCloseTicket={closeTicket}
        onCloseGuide={closeGuide}
        onCloseDrawer={closeDrawer}
        guideChecks={guideChecks}
        onToggleGuideCheck={(gId, idx) => {
          const next = recruiterService.toggleGuideCheck(gId, idx);
          setGuideChecks(next);
        }}
        changeRequests={changeRequests}
        auditEntries={auditEntries}
        draft={draft}
        onOpenModal={(m, extra) => openModal(m, extra)}
        onTicketUpdated={invalidate}
        onNavigate={onNavigate}
      />

      <SupportModals
        activeModal={activeModal}
        targetTicket={targetTicket}
        prefillTopic={modalTopicParam}
        draft={draft}
        onClose={closeModal}
        onAddChangeRequest={onAddChangeRequest}
        onTicketChanged={invalidate}
        onOpenTicket={(id) => openTicket(id)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
