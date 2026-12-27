"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  ContactChannelsModal,
  EscalationModal,
  FaqModal,
  GuideDrawer,
  LiveChatModal,
  TicketDrawer,
  TicketReminderModal,
  TicketWizard,
} from "@/job-dashboard/components/support/support-overlays";
import { chipStyle } from "@/job-dashboard/lib/format";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { StatusChip } from "@/components/shared/status-chip";
import { EmptyState } from "@/components/shared/empty-state";
import { GRIEVANCE_CASES, GRIEVANCE_LADDER, GRIEVANCE_TYPES, type GrievanceCase } from "@/data/grievances";
import {
  supportHours,
  ticketCategories,
  topicMeta,
  type Escalation,
  type Faq,
  type Guide,
  type SupportTopicKey,
  type Ticket,
  type TicketCategory,
} from "@/job-dashboard/data/support";

const slaTone = (state: Ticket["slaState"]) =>
  state === "met" ? "--brand-secondary" : state === "breached" ? "--brand-sos" : state === "due-soon" ? "--brand-warning" : "--brand-primary";

const statusTone = (status: Ticket["status"]) =>
  status === "resolved" ? "--brand-secondary" : status === "escalated" ? "--brand-sos" : status === "waiting-you" ? "--brand-warning" : "--brand-primary";

export function SupportPage({
  initialTickets,
  initialFaqs,
  guides,
  escalation,
  source,
  syncedAt,
}: {
  initialTickets: Ticket[];
  initialFaqs: Faq[];
  guides: Guide[];
  escalation: Escalation[];
  source: "database" | "mock";
  syncedAt: string;
}) {
  const toast = useToast();
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [faqs, setFaqs] = useState<Faq[]>(initialFaqs);

  const [topic, setTopic] = useState<SupportTopicKey | "all">("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [faqCategory, setFaqCategory] = useState<TicketCategory | "all">("all");
  const [openFaq, setOpenFaq] = useState<string | null>(initialFaqs[0]?.id ?? null);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});

  const [grievances, setGrievances] = useState<GrievanceCase[]>(GRIEVANCE_CASES);
  const [grievanceFilter, setGrievanceFilter] = useState<"all" | "open" | "escalated" | "resolved">("all");
  const [grievanceOpen, setGrievanceOpen] = useState(false);
  const [grievanceForm, setGrievanceForm] = useState({ type: "Salary delay", detail: "", anonymous: true });
  const [caseDetail, setCaseDetail] = useState<GrievanceCase | null>(null);

  const visibleGrievances = grievances.filter((row) =>
    grievanceFilter === "all"
      ? true
      : grievanceFilter === "open"
        ? row.status === "under-review" || row.status === "with-employer"
        : grievanceFilter === "escalated"
          ? row.status === "escalated"
          : row.status === "resolved",
  );

  const [ticketFilter, setTicketFilter] = useState<"all" | "open" | "waiting" | "resolved">("all");
  const [ticketQuery, setTicketQuery] = useState("");
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardDefaults, setWizardDefaults] = useState<{ category: TicketCategory; subject: string; description: string }>({
    category: "Application",
    subject: "",
    description: "",
  });
  const [faqModal, setFaqModal] = useState<Faq | null>(null);
  const [guideModal, setGuideModal] = useState<Guide | null>(null);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [remindOpen, setRemindOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTopic, setChatTopic] = useState<SupportTopicKey | "general">("general");
  const [contactOpen, setContactOpen] = useState(false);

  const filteredFaqs = useMemo(() => {
    const value = faqQuery.trim().toLowerCase();
    return faqs.filter((faq) => {
      const matchesTopic = topic === "all" || faq.topic === topic;
      const matchesCategory = faqCategory === "all" || faq.category === faqCategory;
      const matchesQuery = !value || faq.question.toLowerCase().includes(value) || faq.answer.toLowerCase().includes(value);
      return matchesTopic && matchesCategory && matchesQuery;
    });
  }, [faqs, topic, faqCategory, faqQuery]);

  const faqGroups = useMemo(() => {
    const groups = new Map<TicketCategory, Faq[]>();
    filteredFaqs.forEach((faq) => {
      groups.set(faq.category, [...(groups.get(faq.category) ?? []), faq]);
    });
    return Array.from(groups.entries());
  }, [filteredFaqs]);

  const visibleTickets = useMemo(() => {
    const value = ticketQuery.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesFilter =
        ticketFilter === "all" ||
        (ticketFilter === "open" && (ticket.status === "open" || ticket.status === "in-progress" || ticket.status === "escalated")) ||
        (ticketFilter === "waiting" && ticket.status === "waiting-you") ||
        (ticketFilter === "resolved" && ticket.status === "resolved");
      const matchesQuery = !value || ticket.subject.toLowerCase().includes(value) || ticket.ref.toLowerCase().includes(value);
      return matchesFilter && matchesQuery;
    });
  }, [tickets, ticketFilter, ticketQuery]);

  const openCount = tickets.filter((ticket) => ticket.status !== "resolved").length;
  const breachedCount = tickets.filter((ticket) => ticket.slaState === "breached").length;
  const resolvedCount = tickets.filter((ticket) => ticket.status === "resolved").length;
  const helpfulCount = Object.values(helpfulVotes).filter(Boolean).length;

  const openTopic = (key: SupportTopicKey) => {
    setTopic(key);
    setFaqCategory("all");
    setFaqQuery("");
    document.getElementById("faq-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openWizard = (category: TicketCategory = "Application", subject = "", description = "") => {
    setWizardDefaults({ category, subject, description });
    setWizardOpen(true);
  };

  const openChat = (value: SupportTopicKey | "general") => {
    setChatTopic(value);
    setChatOpen(true);
  };

  const updateTicket = (id: string, patch: Partial<Ticket>, timelineText?: string) => {
    setTickets((current) =>
      current.map((ticket) =>
        ticket.id === id
          ? {
              ...ticket,
              ...patch,
              timeline: timelineText ? [...ticket.timeline, { at: "just now · EAT", by: "Oscar Kipkania", text: timelineText }] : ticket.timeline,
            }
          : ticket,
      ),
    );
    setActiveTicket((current) => (current && current.id === id ? { ...current, ...patch } : current));
  };

  return (
    <div className="page-app-support">
      {/* S1 — HEADER -------------------------------------------------- */}
      <section className="wm-section wm-reveal wm-support-hero" aria-labelledby="support-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 640 }}>
            <div className="wm-label mb-1">J-13 · Support</div>
            <h1 id="support-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              How can we help?
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "60ch" }}>
              Search answers, open a ticket, or talk to a person. Danger always goes to SOS first.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>
                <i className="bi bi-headset" aria-hidden="true" />
                {source === "database" ? "Desk online" : "Cached desk"} · {supportHours.live}
              </span>
              <span className="wm-chip wm-chip--neutral">{openCount} open tickets</span>
              <span className="wm-chip wm-chip--neutral">Synced {syncedAt}</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => openWizard()}>
              <i className="bi bi-ticket-perforated" aria-hidden="true" />
              Open a ticket
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => openChat("general")}>
              <i className="bi bi-chat-dots" aria-hidden="true" />
              Live chat
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setContactOpen(true)}>
              <i className="bi bi-telephone" aria-hidden="true" />
              Call &amp; WhatsApp
            </button>
            <Link href="/app/sos" className="wm-btn wm-btn--sos">
              <i className="bi bi-shield-exclamation" aria-hidden="true" />
              SOS
            </Link>
          </div>
        </div>

        <div className="wm-support-search mt-4">
          <label className="visually-hidden" htmlFor="support-search">
            Search help
          </label>
          <i className="bi bi-search" aria-hidden="true" />
          <input
            id="support-search"
            type="search"
            placeholder="Search help — e.g. instalment, passport, verification"
            value={faqQuery}
            onChange={(event) => {
              setFaqQuery(event.target.value);
              setTopic("all");
            }}
          />
          {faqQuery ? (
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setFaqQuery("")}>
              Clear
            </button>
          ) : null}
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Open tickets</div>
            <div className="wm-kpi-value">
              <CountUp value={openCount} />
            </div>
            <div className="wm-kpi-note">{tickets.length} in total</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">SLA breached</div>
            <div className="wm-kpi-value" style={{ color: breachedCount ? "var(--brand-sos)" : undefined }}>
              <CountUp value={breachedCount} />
            </div>
            <div className="wm-kpi-note">Escalate to get a faster reply</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Resolved</div>
            <div className="wm-kpi-value">
              <CountUp value={resolvedCount} />
            </div>
            <div className="wm-kpi-note">Last 90 days</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">FAQ answers</div>
            <div className="wm-kpi-value">
              <CountUp value={faqs.length} />
            </div>
            <div className="wm-kpi-note">{helpfulCount} marked helpful today</div>
          </div>
        </div>
      </section>

      {/* S2 — QUICK TOPICS -------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="topics-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="topics-heading">
              <i className="bi bi-grid-3x3-gap" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Quick topics
            </h2>
            <p className="wm-section-sub">Pick a topic to filter the FAQ below.</p>
          </div>
          {topic !== "all" ? (
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setTopic("all")}>
              Show all topics
            </button>
          ) : null}
        </div>
        <div className="row g-2 wm-stagger">
          {(Object.keys(topicMeta) as SupportTopicKey[]).map((key) => {
            const meta = topicMeta[key];
            const count = faqs.filter((faq) => faq.topic === key).length;
            return (
              <div className="col-12 col-sm-6 col-xl-4" key={key}>
                <button
                  type="button"
                  className={`wm-topic-card wm-hover-lift${topic === key ? " wm-topic-card--active" : ""}`}
                  onClick={() => openTopic(key)}
                  aria-pressed={topic === key}
                >
                  <span className="d-flex align-items-center gap-2">
                    <span className="wm-topic-icon" style={{ color: `var(${meta.tone})`, borderColor: `color-mix(in srgb, var(${meta.tone}) 35%, transparent)` }}>
                      <i className={`bi ${meta.icon}`} aria-hidden="true" />
                    </span>
                    <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{meta.label}</span>
                    <span className="wm-num wm-muted ms-auto" style={{ fontSize: "0.75rem" }}>
                      {count} answers
                    </span>
                  </span>
                  <span className="d-block wm-muted mt-2" style={{ fontSize: "0.75rem" }}>
                    {meta.detail}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* S3 — TICKET FORM (entry card) -------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="ticket-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="ticket-heading">
              <i className="bi bi-ticket-perforated" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Still need help? Open a ticket
            </h2>
            <p className="wm-section-sub">Subject, category, priority and details. You get a reference and an SLA straight away.</p>
          </div>
        </div>
        <div className="row g-3 align-items-stretch">
          <div className="col-12 col-lg-7">
            <div className="wm-card p-3 h-100">
              <div className="row g-2">
                {ticketCategories.slice(0, 6).map((category) => (
                  <div className="col-6 col-md-4" key={category}>
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline wm-btn--sm w-100 h-100"
                      style={{ whiteSpace: "normal", textAlign: "left", minHeight: 44 }}
                      onClick={() => openWizard(category)}
                    >
                      <i className="bi bi-plus-lg" aria-hidden="true" />
                      {category}
                    </button>
                  </div>
                ))}
              </div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openWizard()}>
                  Start a ticket
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </button>
                <span className="wm-muted align-self-center" style={{ fontSize: "0.75rem" }}>
                  4 steps · about 3 minutes
                </span>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label mb-1">Reply times</div>
              {[
                { label: "Urgent", value: "1 hour" },
                { label: "High", value: "4 working hours" },
                { label: "Normal", value: "8 working hours" },
                { label: "Low", value: "24 working hours" },
              ].map((row) => (
                <div key={row.label} className="d-flex justify-content-between align-items-center py-1" style={{ fontSize: "0.8125rem" }}>
                  <span>{row.label}</span>
                  <span className="wm-num" style={{ fontWeight: 600 }}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* S4 — MY TICKETS ---------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="mytickets-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="mytickets-heading">
              <i className="bi bi-card-checklist" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              My tickets
            </h2>
            <p className="wm-section-sub">Every ticket with its status, last reply and SLA. Open one to read the full timeline.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {(["all", "open", "waiting", "resolved"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${ticketFilter === option ? "wm-btn--navy" : "wm-btn--outline"}`}
                onClick={() => setTicketFilter(option)}
                aria-pressed={ticketFilter === option}
              >
                {option === "waiting" ? "Waiting on you" : option.charAt(0).toUpperCase() + option.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="wm-filter-bar d-flex flex-wrap gap-2 mb-3">
          <div className="flex-grow-1" style={{ minWidth: 220 }}>
            <label className="visually-hidden" htmlFor="ticket-search">
              Search tickets
            </label>
            <input
              id="ticket-search"
              className="form-control"
              placeholder="Search subject or WM-TKT reference"
              value={ticketQuery}
              onChange={(event) => setTicketQuery(event.target.value)}
            />
          </div>
          <span className="wm-muted align-self-center" style={{ fontSize: "0.8125rem" }}>
            <strong className="wm-num">{visibleTickets.length}</strong> tickets
          </span>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Support tickets with status, last reply and SLA</caption>
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Subject</th>
                <th scope="col">Status</th>
                <th scope="col">Last reply</th>
                <th scope="col">SLA</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td data-label="Reference" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                    {ticket.ref}
                  </td>
                  <td data-label="Subject">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{ticket.subject}</div>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      <span className="wm-chip wm-chip--neutral">{ticket.category}</span>
                      <span className="wm-chip" style={chipStyle(ticket.priority === "urgent" ? "--brand-sos" : ticket.priority === "high" ? "--brand-warning" : "--app-saved")}>
                        {ticket.priority}
                      </span>
                    </div>
                  </td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(ticket.status))}>
                      {ticket.status.replace("-", " ")}
                    </span>
                  </td>
                  <td data-label="Last reply">
                    <div className="wm-num" style={{ fontSize: "0.75rem" }}>
                      {ticket.lastReply}
                    </div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {ticket.lastReplyBy}
                    </div>
                  </td>
                  <td data-label="SLA">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(slaTone(ticket.slaState))}>
                      {ticket.slaState.replace("-", " ")}
                    </span>
                    <div className="wm-num wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
                      due {ticket.slaDue}
                    </div>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button
                        type="button"
                        className="wm-btn wm-btn--outline wm-btn--sm"
                        onClick={() => {
                          setActiveTicket(ticket);
                          setDrawerOpen(true);
                        }}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="wm-btn wm-btn--ghost wm-btn--sm"
                        onClick={() => {
                          setActiveTicket(ticket);
                          setEscalateOpen(true);
                        }}
                        disabled={ticket.status === "resolved" || ticket.status === "escalated"}
                      >
                        Escalate
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visibleTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} data-label="">
                    <div className="text-center py-4">
                      <p className="mb-2">No ticket matches this filter.</p>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        onClick={() => {
                          setTicketFilter("all");
                          setTicketQuery("");
                        }}
                      >
                        Show all tickets
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* S4b — GRIEVANCE DESK ------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="grievance-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="grievance-heading">
              <i className="bi bi-shield-exclamation" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Grievance desk
            </h2>
            <p className="wm-section-sub">
              Salary, passport, safety, harassment or housing — confidential cases handled by Workmo officers, escalating to the embassy when needed.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {(["all", "open", "escalated", "resolved"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${grievanceFilter === option ? "wm-btn--navy" : "wm-btn--outline"}`}
                onClick={() => setGrievanceFilter(option)}
                aria-pressed={grievanceFilter === option}
              >
                {option === "open" ? "Open cases" : option.charAt(0).toUpperCase() + option.slice(1)}
              </button>
            ))}
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setGrievanceOpen(true)}>
              <i className="bi bi-plus-lg" aria-hidden="true" />
              File a grievance
            </button>
          </div>
        </div>

        <div className="row g-2 mb-3">
          {GRIEVANCE_TYPES.map((type) => (
            <div className="col-6 col-md-4 col-xl-2" key={type.id}>
              <button
                type="button"
                className="w-100 h-100 text-start p-2"
                style={{ border: "1px solid var(--border-subtle, #e2e8f0)", borderRadius: 10, background: "var(--surface-1, #fff)", cursor: "pointer" }}
                title={type.note}
                onClick={() => {
                  setGrievanceForm({ type: type.label, detail: "", anonymous: true });
                  setGrievanceOpen(true);
                }}
              >
                <span className="fw-semibold" style={{ fontSize: "0.78rem" }}>{type.label}</span>
                <span className="wm-muted d-block" style={{ fontSize: "0.66rem" }}>{type.slaHours}h SLA</span>
              </button>
            </div>
          ))}
        </div>

        {visibleGrievances.length === 0 ? (
          <EmptyState
            icon="bi-emoji-smile"
            title="No cases here"
            body="Nothing matches this filter — a clean record is the goal. File a case the moment something feels wrong; officers reply within the SLA."
          />
        ) : (
          <div className="table-responsive">
            <table className="wm-table align-middle">
              <caption className="visually-hidden">Grievance cases with status, SLA and officer</caption>
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Case</th>
                  <th scope="col">Status</th>
                  <th scope="col">SLA</th>
                  <th scope="col">Officer</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleGrievances.map((row) => (
                  <tr key={row.id}>
                    <td className="wm-mono" style={{ fontSize: "0.75rem" }}>
                      {row.id}
                      <div className="wm-muted" style={{ fontSize: "0.68rem" }}>filed {row.filedOn}</div>
                    </td>
                    <td>
                      <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{row.type}</div>
                      <div className="wm-muted" style={{ fontSize: "0.72rem" }}>{row.incident}</div>
                    </td>
                    <td><StatusChip domain="grievance" value={row.status} /></td>
                    <td style={{ fontSize: "0.75rem" }}>
                      {row.slaHours}h · <span className="wm-muted">{row.slaState}</span>
                      {row.anonymous ? (
                        <div className="wm-muted" style={{ fontSize: "0.66rem" }}><i className="bi bi-eye-slash" aria-hidden="true" /> anonymous to employer</div>
                      ) : null}
                    </td>
                    <td style={{ fontSize: "0.75rem" }}>{row.officer}</td>
                    <td className="text-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCaseDetail(row)}>
                        Updates ({row.updates.length})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="row g-2 mt-1">
          {GRIEVANCE_LADDER.map((rung) => (
            <div className="col-12 col-md-4" key={rung.step}>
              <div className="p-2 h-100" style={{ border: "1px dashed var(--border-subtle, #cbd5e1)", borderRadius: 10 }}>
                <span className="wm-label">Escalation {rung.step} · {rung.owner}</span>
                <div style={{ fontSize: "0.74rem" }}>{rung.sla}</div>
                <div className="wm-muted" style={{ fontSize: "0.68rem" }}>{rung.contact}</div>
              </div>
            </div>
          ))}
        </div>

        {/* File-a-grievance modal */}
        <Overlay
          open={grievanceOpen}
          onClose={() => setGrievanceOpen(false)}
          title="File a grievance"
          eyebrow="Grievance desk"
          subtitle="Confidential — Workmo officers see it first; the employer only if you allow it"
          kind="modal"
          size="md"
          footer={
            <>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setGrievanceOpen(false)}>Cancel</button>
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                onClick={() => {
                  const nextNumber = String(78 + (grievances.length - GRIEVANCE_CASES.length)).padStart(4, "0");
                  const id = `WM-GRV-2026-${nextNumber}`;
                  const slaHours = GRIEVANCE_TYPES.find((type) => type.label === grievanceForm.type)?.slaHours ?? 48;
                  setGrievances((list) => [
                    {
                      id,
                      type: grievanceForm.type,
                      filedOn: "18 Dec 2026",
                      incident: grievanceForm.detail || "Filed from the grievance desk.",
                      status: "under-review",
                      slaHours,
                      slaState: "on-track",
                      anonymous: grievanceForm.anonymous,
                      officer: "Grace Njeri · Workmo placement officer",
                      updates: [{ at: "18 Dec 2026 · just now", text: "Case opened from the grievance desk. Officer assigned within SLA.", by: "Workmo desk" }],
                    },
                    ...list,
                  ]);
                  setGrievanceOpen(false);
                  toast.push(`${id} filed — officer assigned within ${slaHours}h${grievanceForm.anonymous ? " · employer not notified" : ""}.`, "success");
                }}
              >
                File case
              </button>
            </>
          }
        >
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-grievance-type">Case type</label>
            <select
              id="wm-grievance-type"
              className="form-select"
              value={grievanceForm.type}
              onChange={(event) => setGrievanceForm({ ...grievanceForm, type: event.target.value })}
            >
              {GRIEVANCE_TYPES.map((type) => <option key={type.id} value={type.label}>{type.label} · {type.slaHours}h SLA</option>)}
            </select>
            <label className="form-label small mb-0" htmlFor="wm-grievance-detail">What happened?</label>
            <textarea
              id="wm-grievance-detail"
              className="form-control"
              rows={4}
              placeholder="Dates, places, people involved. You can attach documents from the Documents page afterwards."
              value={grievanceForm.detail}
              onChange={(event) => setGrievanceForm({ ...grievanceForm, detail: event.target.value })}
            />
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="wm-grievance-anon"
                checked={grievanceForm.anonymous}
                onChange={(event) => setGrievanceForm({ ...grievanceForm, anonymous: event.target.checked })}
              />
              <label className="form-check-label small" htmlFor="wm-grievance-anon">
                Anonymous to employer — Workmo officers can still act on your behalf
              </label>
            </div>
            <p className="wm-muted small mb-0">
              <i className="bi bi-info-circle me-1" aria-hidden="true" />
              Passport retention, safety and harassment cases skip the employer entirely and can go straight to the embassy.
            </p>
          </div>
        </Overlay>

        {/* Case detail modal */}
        <Overlay
          open={Boolean(caseDetail)}
          onClose={() => setCaseDetail(null)}
          title={caseDetail?.id ?? "Case"}
          eyebrow={caseDetail?.type}
          subtitle={caseDetail ? `${caseDetail.officer} · SLA ${caseDetail.slaHours}h (${caseDetail.slaState})` : undefined}
          kind="modal"
          size="md"
          footer={
            <>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCaseDetail(null)}>Close</button>
              {caseDetail && caseDetail.status !== "escalated" && caseDetail.status !== "resolved" ? (
                <button
                  type="button"
                  className="wm-btn wm-btn--primary wm-btn--sm"
                  onClick={() => {
                    const escalatedCase: GrievanceCase = {
                      ...caseDetail,
                      status: "escalated",
                      slaState: "due-soon",
                      updates: [...caseDetail.updates, { at: "18 Dec 2026 · just now", text: "Escalated to Kenya Embassy Riyadh welfare desk by worker.", by: "Worker" }],
                    };
                    setGrievances((list) => list.map((row) => (row.id === caseDetail.id ? escalatedCase : row)));
                    setCaseDetail(escalatedCase);
                    toast.push("Escalation filed — embassy welfare desk looped in on your case.", "info");
                  }}
                >
                  Escalate to embassy
                </button>
              ) : null}
            </>
          }
        >
          {caseDetail ? (
            <div className="d-flex flex-column gap-2">
              <p className="small mb-1">{caseDetail.incident}</p>
              <StatusChip domain="grievance" value={caseDetail.status} />
              <ol className="wm-plc-timeline mt-2">
                {caseDetail.updates.map((update) => (
                  <li key={`${update.at}-${update.by}`} className="is-done">
                    <span className="wm-plc-timeline__dot" />
                    <div>
                      <strong style={{ fontSize: "0.82rem" }}>{update.text}</strong>
                      <div className="wm-muted" style={{ fontSize: "0.72rem" }}>{update.at} · {update.by}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </Overlay>
      </section>

      {/* S5 — FAQ ------------------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="faq-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="faq-heading">
              <i className="bi bi-question-circle" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Frequently asked questions
            </h2>
            <p className="wm-section-sub">
              {topic === "all" ? "All topics" : topicMeta[topic].label} · {filteredFaqs.length} answers
              {faqQuery ? ` matching “${faqQuery}”` : ""}.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <label className="visually-hidden" htmlFor="faq-category">
              FAQ category
            </label>
            <select
              id="faq-category"
              className="form-select"
              style={{ minWidth: 200 }}
              value={faqCategory}
              onChange={(event) => setFaqCategory(event.target.value as TicketCategory | "all")}
            >
              <option value="all">All categories</option>
              {ticketCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-1 mb-3">
          <button type="button" className={`wm-btn wm-btn--sm ${topic === "all" ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTopic("all")}>
            All
          </button>
          {(Object.keys(topicMeta) as SupportTopicKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`wm-btn wm-btn--sm ${topic === key ? "wm-btn--navy" : "wm-btn--ghost"}`}
              onClick={() => setTopic(key)}
              aria-pressed={topic === key}
            >
              {topicMeta[key].label}
            </button>
          ))}
        </div>

        {faqGroups.length === 0 ? (
          <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
            <p className="mb-2">No answer matches “{faqQuery}”.</p>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => openWizard("Application", faqQuery, "")}
            >
              Ask support instead
            </button>
          </div>
        ) : (
          faqGroups.map(([category, items]) => (
            <div key={category} className="mb-3">
              <div className="wm-label mb-2">
                {category} · {items.length}
              </div>
              {items.map((faq) => {
                const expanded = openFaq === faq.id;
                const vote = helpfulVotes[faq.id];
                return (
                  <div key={faq.id} className="mb-2">
                    <button
                      type="button"
                      className="d-flex w-100 align-items-center gap-2 p-3 text-start wm-card wm-hover-lift"
                      style={{ borderRadius: 12, cursor: "pointer" }}
                      aria-expanded={expanded}
                      onClick={() => setOpenFaq(expanded ? null : faq.id)}
                    >
                      <i className={`bi ${expanded ? "bi-dash-circle" : "bi-plus-circle"}`} aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
                      <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{faq.question}</span>
                      {vote !== undefined ? (
                        <span className="wm-chip wm-chip--neutral ms-auto">{vote ? "helpful" : "feedback sent"}</span>
                      ) : null}
                    </button>
                    {expanded ? (
                      <div className="px-3 py-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                        <p className="mb-2">{faq.answer}</p>
                        <div className="d-flex flex-wrap gap-2 align-items-center">
                          <Link href={faq.href} className="wm-btn wm-btn--outline wm-btn--sm">
                            {faq.hrefLabel}
                            <i className="bi bi-arrow-right" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            className="wm-btn wm-btn--ghost wm-btn--sm"
                            onClick={() => {
                              setHelpfulVotes((current) => ({ ...current, [faq.id]: true }));
                              toast.push("Thanks for the feedback.", "success");
                            }}
                          >
                            <i className="bi bi-hand-thumbs-up" aria-hidden="true" />
                            Helpful
                          </button>
                          <button
                            type="button"
                            className="wm-btn wm-btn--ghost wm-btn--sm"
                            onClick={() => {
                              setHelpfulVotes((current) => ({ ...current, [faq.id]: false }));
                              toast.push("Thanks — we will improve this answer.", "info");
                            }}
                          >
                            <i className="bi bi-hand-thumbs-down" aria-hidden="true" />
                            Not helpful
                          </button>
                          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto" onClick={() => setFaqModal(faq)}>
                            Full answer
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </section>

      {/* S6 — GUIDES --------------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="guides-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="guides-heading">
              <i className="bi bi-journal-richtext" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Step-by-step guides
            </h2>
            <p className="wm-section-sub">Short walkthroughs with a checklist. Each step links to the page where you act.</p>
          </div>
        </div>
        <div className="row g-3">
          {guides.map((guide) => (
            <div className="col-12 col-md-6 col-xl-4" key={guide.id}>
              <button type="button" className="wm-card p-3 h-100 w-100 text-start wm-hover-lift wm-guide-card" onClick={() => setGuideModal(guide)}>
                <span className="d-flex align-items-center gap-2">
                  <span className="wm-topic-icon" style={{ color: "var(--brand-secondary)", borderColor: "rgba(14,166,98,0.35)" }}>
                    <i className={`bi ${guide.icon}`} aria-hidden="true" />
                  </span>
                  <span className="wm-num wm-muted ms-auto" style={{ fontSize: "0.6875rem" }}>
                    {guide.minutes} min · {guide.steps.length} steps
                  </span>
                </span>
                <span className="d-block mt-2" style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
                  {guide.title}
                </span>
                <span className="d-block wm-muted mt-1" style={{ fontSize: "0.75rem" }}>
                  {guide.summary}
                </span>
                <span className="d-inline-flex align-items-center gap-1 mt-2" style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--brand-primary)" }}>
                  Open guide
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </button>
            </div>
          ))}
        </div>
        <p className="wm-muted mt-3 mb-0" style={{ fontSize: "0.75rem" }}>
          {guides.length} guides · updated for the current Gulf, Europe, Japan, Canada and local placements.
        </p>
      </section>

      {/* S7 — LIVE CHAT WIDGET ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="chat-heading">
        <div className="wm-chat-widget">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <span className="wm-chat-avatar" aria-hidden="true">
              <i className="bi bi-headset" />
              <span className="wm-chat-online" />
            </span>
            <div className="flex-grow-1" style={{ minWidth: 200 }}>
              <h2 id="chat-heading" className="wm-section-title mb-0" style={{ fontSize: "1rem" }}>
                Live chat with a WORKMO agent
              </h2>
              <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
                {supportHours.live} · typically replies in under 4 minutes
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openChat("general")}>
                <i className="bi bi-chat-dots" aria-hidden="true" />
                Start chat
              </button>
              <Link href="/app/communications" className="wm-btn wm-btn--outline wm-btn--sm">
                Open support thread
              </Link>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2 mt-3">
            {[
              { label: "I need an update on my application", topic: "applications" as SupportTopicKey },
              { label: "My repayment question", topic: "contracts" as SupportTopicKey },
              { label: "Document won't upload", topic: "documents" as SupportTopicKey },
            ].map((chip) => (
              <button key={chip.label} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openChat(chip.topic)}>
                <i className="bi bi-chat-left-text" aria-hidden="true" />
                {chip.label}
              </button>
            ))}
          </div>
          <div className="mt-2">
            <span className="wm-sim-badge">SIMULATED CHAT</span>
          </div>
        </div>
      </section>

      {/* S8 — ESCALATION ---------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="escalation-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="escalation-heading">
              <i className="bi bi-arrow-up-circle" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />
              Not resolved? Escalate
            </h2>
            <p className="wm-section-sub">Three levels. Each has a named owner and a response time.</p>
          </div>
        </div>
        <div className="row g-3">
          {escalation.map((level) => (
            <div className="col-12 col-md-4" key={level.level}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="wm-num d-grid"
                    style={{
                      width: 26,
                      height: 26,
                      placeItems: "center",
                      borderRadius: 999,
                      background: level.level === 3 ? "var(--brand-sos)" : level.level === 2 ? "var(--brand-warning)" : "var(--brand-primary)",
                      color: "var(--text-on-primary)",
                      fontWeight: 700,
                      fontSize: "0.75rem",
                    }}
                  >
                    {level.level}
                  </span>
                  <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{level.title}</span>
                </div>
                <div className="wm-muted mt-2" style={{ fontSize: "0.75rem" }}>
                  {level.owner}
                </div>
                <div className="d-flex flex-column gap-1 mt-2" style={{ fontSize: "0.75rem" }}>
                  <span>
                    <strong>When:</strong> {level.when}
                  </span>
                  <span>
                    <strong>Response:</strong> <span className="wm-num">{level.sla}</span>
                  </span>
                </div>
                <button
                  type="button"
                  className="wm-btn wm-btn--outline wm-btn--sm mt-3 w-100"
                  onClick={() => {
                    if (level.level === 1) {
                      openChat("general");
                      return;
                    }
                    const target = tickets.find((ticket) => ticket.status !== "resolved" && ticket.status !== "escalated");
                    if (!target) {
                      toast.push("No open ticket to escalate — open one first.", "info");
                      openWizard();
                      return;
                    }
                    setActiveTicket(target);
                    setEscalateOpen(true);
                  }}
                >
                  {level.level === 1 ? "Message case handler" : `Escalate to level ${level.level}`}
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="wm-sos-escalate mt-3">
          <i className="bi bi-shield-exclamation" aria-hidden="true" />
          <div className="flex-grow-1">
            <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>In danger? Skip the queue.</div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
              SOS pages an agent and notifies your emergency contact. Call {supportHours.sosLine} if the app is unavailable.
            </div>
          </div>
          <Link href="/app/sos" className="wm-btn wm-btn--sos wm-btn--sm">
            Open SOS
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <TicketWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        defaults={wizardDefaults}
        onCreated={(ticket) => setTickets((current) => [ticket, ...current])}
      />

      <TicketDrawer
        ticket={activeTicket}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onReply={(text) => {
          if (activeTicket) updateTicket(activeTicket.id, { lastReply: "just now · EAT", lastReplyBy: "Oscar Kipkania" }, text);
        }}
        onEscalate={() => {
          setDrawerOpen(false);
          setEscalateOpen(true);
        }}
        onRemind={() => {
          setDrawerOpen(false);
          setRemindOpen(true);
        }}
      />

      <EscalationModal
        open={escalateOpen}
        onClose={() => setEscalateOpen(false)}
        ticket={activeTicket}
        onEscalated={(level) => {
          if (activeTicket) updateTicket(activeTicket.id, { status: "escalated" }, `Escalated to level ${level}.`);
        }}
      />

      <TicketReminderModal open={remindOpen} onClose={() => setRemindOpen(false)} ticket={activeTicket} />

      <FaqModal
        faq={faqModal}
        open={Boolean(faqModal)}
        onClose={() => setFaqModal(null)}
        onHelpful={(helpful) => {
          if (faqModal) {
            setHelpfulVotes((current) => ({ ...current, [faqModal.id]: helpful }));
            setFaqs((current) => current.map((item) => (item.id === faqModal.id && helpful ? { ...item, helpful: item.helpful + 1 } : item)));
          }
        }}
      />

      <GuideDrawer
        guide={guideModal}
        open={Boolean(guideModal)}
        onClose={() => setGuideModal(null)}
        onDone={() => {
          setGuideModal(null);
          toast.push("Guide complete. Ask support if any step is unclear.", "success");
        }}
      />

      <LiveChatModal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        topic={chatTopic}
        onStart={() => {
          setChatOpen(false);
          window.location.href = "/app/communications";
        }}
      />

      <ContactChannelsModal open={contactOpen} onClose={() => setContactOpen(false)} />

    </div>
  );
}
