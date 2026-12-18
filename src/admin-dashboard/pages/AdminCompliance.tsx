/** WORKMO AD-12 · Documents & Compliance (/admin/compliance). */
import { useState } from "react";
import { Link } from "@/admin-dashboard/router";
import type { ColumnDef } from "@tanstack/react-table";
import { ActionsMenu, Avatar, Empty, KpiCard, SectionCard } from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import { usePageStyle } from "@/admin-dashboard/lib/hooks";
import { fmtDate, fmtDateTime } from "@/admin-dashboard/lib/format";
import { TEMPLATE_KIND_LABELS } from "@/admin-dashboard/data/compliance";
import type { Employer, KycCase, SignatureRequest } from "@/admin-dashboard/data/compliance";
import { ComplianceProvider, useCompliance, useComplianceNav, visibleTemplates } from "@/admin-dashboard/state/compliance";
import { useRole } from "@/admin-dashboard/state/store";
import { CheckBadge, EvidenceTable, PersonCell, SignBadge, SimpleBadge, TemplateIcon } from "./compliance-shared";
import ComplianceOverlays from "./compliance-overlays";
import css from "@/admin-dashboard/styles/pages/admin-compliance.css-text";

export default function AdminCompliance() {
  usePageStyle("admin-compliance", css);
  return <ComplianceProvider><FlashProvider><div className="page-admin-compliance">
    <PageHead /><GapStrip /><Kpis />
    <div className="wm-compliance-stack">
      <TemplateLibrary /><EsignConsole /><KycSection /><EmployerSection />
      <RegulatorySection /><RetentionAudit /><ReportsSection />
    </div>
    <footer className="wm-compliance-footer"><span><i className="bi bi-shield-lock me-1" /> Evidence is versioned · access is logged · exports carry a demo HMAC manifest</span><span className="wm-code">AD-12 · Documents & Compliance · EAT</span></footer>
    <ComplianceOverlays />
  </div></FlashProvider></ComplianceProvider>;
}

function PageHead() {
  const { can } = useCompliance(); const nav = useComplianceNav();
  return <header className="wm-compliance-head wm-reveal">
    <div><nav className="wm-compliance-crumb" aria-label="Breadcrumb"><Link to="/admin">Admin</Link><i className="bi bi-chevron-right" /><span>Documents & Compliance</span></nav>
      <div className="wm-compliance-title-row"><h1>Documents & compliance</h1><span className="wm-compliance-live"><span className="wm-dot wm-dot--green" /> Kenya DPA 2019</span></div>
      <p>Controlled templates, verified people and employers, and evidence that stands up to review.</p></div>
    <div className="wm-compliance-head-actions">
      {can.export && <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "report" })}><i className="bi bi-download me-1" /> Export report</button>}
      {can.editTemplates && <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "editor" })}><i className="bi bi-file-earmark-plus me-1" /> New template</button>}
    </div>
  </header>;
}
function GapStrip() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav();
  if (!can.regulatory) return null;
  const consent = cd.consents.find((c) => c.status === "pending");
  const employer = cd.employers.find((e) => e.status === "suspended");
  const kyc = cd.kyc.find((k) => k.status === "review");
  return <div className="wm-compliance-gaps wm-reveal">
    <span className="wm-gap-label"><i className="bi bi-lightning-charge-fill" /> Needs attention</span>
    {consent && <button className="wm-chip wm-chip--gold" onClick={() => nav.open({ consent: consent.id })}><i className="bi bi-shield-exclamation" /> {cd.consents.filter((c) => c.status === "pending").length} consent confirmations</button>}
    {employer && <button className="wm-chip wm-chip--hot" onClick={() => nav.open({ employer: employer.id })}><i className="bi bi-building-exclamation" /> {employer.name} paused</button>}
    {kyc && <button className="wm-chip" onClick={() => nav.open({ kyc: kyc.id })}><i className="bi bi-person-exclamation" /> {cd.kyc.filter((k) => k.status === "review").length} KYC reviews open</button>}
  </div>;
}
function Kpis() {
  const { cd, can } = useCompliance(); const { role } = useRole();
  const templates = visibleTemplates(role, cd.templates);
  const gaps = cd.policies.filter((p) => p.status !== "compliant").length + cd.consents.filter((c) => c.status === "pending").length;
  const items = can.regulatory ? [
    { label: "Active templates", value: templates.filter((t) => t.status === "active").length, icon: "bi-file-earmark-text", tone: "blue" as const, note: `${templates.length} controlled versions` },
    { label: "E-signs this month", value: cd.signatures.filter((s) => s.status === "signed").length, icon: "bi-vector-pen", tone: "purple" as const, note: `${cd.signatures.filter((s) => ["sent", "viewed"].includes(s.status)).length} awaiting signature` },
    { label: "KYC verified", value: cd.kyc.filter((k) => k.status === "verified").length, icon: "bi-person-check", tone: "green" as const, note: `${cd.kyc.length} cases in register` },
    { label: "Employers vetted", value: cd.employers.filter((e) => e.status === "vetted").length, icon: "bi-building-check", tone: "navy" as const, note: `${cd.employers.length} partner employers` },
    { label: "Compliance gaps", value: gaps, icon: "bi-shield-exclamation", tone: "gold" as const, note: "review before placement" },
  ] : [
    { label: "Templates in scope", value: templates.length, icon: "bi-file-earmark-text", tone: "blue" as const, note: "assigned role only" },
    { label: "Active versions", value: templates.filter((t) => t.status === "active").length, icon: "bi-patch-check", tone: "green" as const, note: "controlled documents" },
    { label: "Drafts", value: templates.filter((t) => t.status === "draft").length, icon: "bi-pencil-square", tone: "gold" as const, note: "not yet published" },
    { label: "Documents used", value: templates.reduce((s, t) => s + t.used, 0), icon: "bi-files", tone: "purple" as const, note: "placement records" },
    { label: "Jurisdictions", value: new Set(templates.map((t) => t.jurisdiction)).size, icon: "bi-globe2", tone: "navy" as const, note: "Kenya-first" },
  ];
  return <section className="row row-cols-2 row-cols-md-3 row-cols-xl-5 g-3 wm-compliance-kpis wm-reveal" aria-label="Compliance indicators">{items.map((k) => <div className="col" key={k.label}><KpiCard {...k} /></div>)}</section>;
}

/* S2 · controlled template library */
function TemplateLibrary() {
  const { cd, can } = useCompliance(); const { role } = useRole(); const nav = useComplianceNav(); const { flash } = useFlash();
  const [q, setQ] = useState(""); const [kind, setKind] = useState("all"); const [status, setStatus] = useState("all"); const [all, setAll] = useState(false);
  const scoped = visibleTemplates(role, cd.templates);
  const filtered = scoped.filter((t) => (kind === "all" || t.kind === kind) && (status === "all" || t.status === status) && `${t.name} ${t.id} ${t.description}`.toLowerCase().includes(q.toLowerCase()));
  const shown = all ? filtered : filtered.slice(0, 6);
  return <SectionCard id="wm-templates" title="Document templates" icon="bi-file-earmark-text" sub="Six core agreements plus controlled variants. Edit, duplicate, preview and place signature fields."
    actions={<div className="wm-compliance-filters"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates..." aria-label="Search templates" /></label>
      <select className="form-select form-select-sm" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Template type"><option value="all">All types</option>{Object.entries(TEMPLATE_KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Template status"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></div>}
  >
    <div className="row g-3">{shown.map((t) => <div className="col-12 col-md-6 col-xxl-4" key={t.id}>
      <div className={`wm-template-card ${flash[t.id] ?? ""}`}>
        <button className="wm-template-open" onClick={() => nav.open({ template: t.id })}><TemplateIcon kind={t.kind} /><span className="wm-template-copy"><strong>{t.name}</strong><small>{t.description}</small></span></button>
        <div className="wm-template-meta"><span className="wm-code">{t.version}</span><SimpleBadge status={t.status} /><span>{t.pages} pages · {t.used} uses</span></div>
        <div className="wm-template-foot"><span><i className="bi bi-person-check me-1" />{t.owner}</span><div className="d-flex gap-1">
          <button className="wm-icon-btn wm-mini-btn" title="Preview template" aria-label={`Preview ${t.name}`} onClick={() => nav.open({ template: t.id })}><i className="bi bi-eye" /></button>
          {can.editTemplates && <ActionsMenu label={`Actions for ${t.name}`} items={[
            { icon: "bi-pencil-square", label: "Edit template", onClick: () => nav.open({ dialog: "editor", subject: t.id }) },
            { icon: "bi-vector-pen", label: "Signature builder", onClick: () => nav.open({ dialog: "editor", subject: t.id, tab: "signatures" }) },
            { icon: "bi-copy", label: "Duplicate as draft", onClick: () => nav.open({ confirm: `duplicate:${t.id}` }) },
            { icon: "bi-archive", label: "Archive version", show: t.status !== "archived", onClick: () => nav.open({ confirm: `archive:${t.id}` }) },
            { icon: "bi-trash3", label: "Delete unused draft", danger: true, show: t.status === "draft" && t.used === 0 && !cd.signatures.some((s) => s.templateId === t.id), onClick: () => nav.open({ confirm: `delete:${t.id}` }) },
          ]} />}
        </div></div>
      </div>
    </div>)}</div>
    {!filtered.length && <Empty icon="bi-file-earmark-x" title="No templates match" sub="Try another type or clear the search." />}
    {filtered.length > 6 && <div className="wm-template-more"><button className="wm-text-action" onClick={() => setAll(!all)}>{all ? "Show core templates" : `Show all ${filtered.length} templates`} <i className={`bi bi-chevron-${all ? "up" : "down"}`} /></button></div>}
  </SectionCard>;
}

/* S3 · e-signature queue with bulk send */
function EsignConsole() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav(); const { flash } = useFlash();
  const [q, setQ] = useState(""); const [status, setStatus] = useState("all"); const [selected, setSelected] = useState<string[]>([]);
  if (!can.esign) return null;
  const rows = cd.signatures.filter((s) => (status === "all" || s.status === status) && `${s.name} ${s.id}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = (id: string) => setSelected((v) => v.includes(id) ? v.filter((x) => x !== id) : [...v, id]);
  const columns: ColumnDef<SignatureRequest>[] = [
    { id: "select", header: () => <input type="checkbox" className="form-check-input" aria-label="Select all pending signatures" checked={rows.filter((r) => r.status !== "signed").length > 0 && rows.filter((r) => r.status !== "signed").every((r) => selected.includes(r.id))} onChange={(e) => setSelected(e.target.checked ? rows.filter((r) => r.status !== "signed").map((r) => r.id) : [])} />,
      cell: ({ row }) => row.original.status !== "signed" ? <input type="checkbox" className="form-check-input" aria-label={`Select ${row.original.name}`} checked={selected.includes(row.original.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(row.original.id)} /> : <i className="bi bi-lock-fill wm-muted" />, enableSorting: false },
    { id: "name", accessorKey: "name", header: "Signer", cell: ({ row }) => <PersonCell name={row.original.name} sub={row.original.id} /> },
    { id: "template", header: "Document", cell: ({ row }) => <span className="wm-doc-name">{cd.templates.find((t) => t.id === row.original.templateId)?.name ?? "Archived template"}</span> },
    { id: "status", accessorKey: "status", header: "Status", cell: ({ row }) => <SignBadge status={row.original.status} /> },
    { id: "dueAt", accessorKey: "dueAt", header: "Due", cell: ({ row }) => <span className="wm-muted">{fmtDate(row.original.dueAt)}</span> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row }) => <ActionsMenu label={`Signature actions for ${row.original.name}`} items={[
      { icon: "bi-eye", label: "View evidence", onClick: () => nav.open({ document: row.original.id }) },
      { icon: "bi-send", label: "Send reminder", show: row.original.status !== "signed", onClick: () => nav.open({ dialog: "bulk", sel: row.original.id }) },
      { icon: "bi-vector-pen", label: "Demo signature", show: row.original.status !== "signed", onClick: () => nav.open({ dialog: "sign", subject: row.original.id }) },
    ]} /> },
  ];
  return <SectionCard id="wm-esign" title="E-sign console" icon="bi-vector-pen" sub="Pending signatures, delivery status and signer evidence. Delivery is simulated; no SMS or WhatsApp is sent."
    actions={<><span className="wm-sim">SIMULATED</span><button className="btn wm-btn-primary btn-sm" disabled={!selected.length} onClick={() => nav.open({ dialog: "bulk", sel: selected.join(",") })}><i className="bi bi-send me-1" /> Send selected ({selected.length})</button></>} bodyClass="p-0">
    <div className="wm-table-toolbar"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" placeholder="Search signer or request..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search signatures" /></label>
      <select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Signature status"><option value="all">All statuses</option><option value="sent">Awaiting signature</option><option value="viewed">Viewed</option><option value="signed">Signed</option><option value="draft">Draft</option><option value="declined">Declined</option><option value="expired">Expired</option></select></div>
    <EvidenceTable data={rows} columns={columns} onRow={(r) => nav.open({ document: r.id })} label="E-signature requests" flash={flash}
      mobile={(r) => <div className="wm-mobile-evidence"><button onClick={() => nav.open({ document: r.id })}><PersonCell name={r.name} sub={cd.templates.find((t) => t.id === r.templateId)?.name ?? r.id} /><SignBadge status={r.status} /><small>Due {fmtDate(r.dueAt)} · {r.channel}</small></button><ActionsMenu label={`Actions for ${r.name}`} items={[{ icon: "bi-eye", label: "View evidence", onClick: () => nav.open({ document: r.id }) }, { icon: "bi-vector-pen", label: "Demo signature", show: r.status !== "signed", onClick: () => nav.open({ dialog: "sign", subject: r.id }) }]} /></div>} />
  </SectionCard>;
}

/* S4 · KYC / AML, standards and clearance workflow */
function KycSection() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav(); const { flash } = useFlash();
  const [tab, setTab] = useState<"queue" | "standards" | "clearance">("queue"); const [q, setQ] = useState(""); const [risk, setRisk] = useState("all");
  if (!can.kyc) return null;
  const rows = cd.kyc.filter((k) => (risk === "all" || k.risk === risk) && `${k.name} ${k.id} ${k.county}`.toLowerCase().includes(q.toLowerCase()));
  const columns: ColumnDef<KycCase>[] = [
    { id: "name", accessorKey: "name", header: "Member", cell: ({ row }) => <PersonCell name={row.original.name} sub={`${row.original.id} · ${row.original.county}`} /> },
    { id: "risk", accessorKey: "risk", header: "Risk", cell: ({ row }) => <span className={`wm-badge wm-badge--${row.original.risk === "high" ? "red" : row.original.risk === "medium" ? "gold" : "green"}`}>{row.original.risk.toUpperCase()}</span> },
    { id: "identity", header: "Identity", cell: ({ row }) => <CheckBadge status={row.original.identity} /> },
    { id: "watchlist", header: "Watchlist", cell: ({ row }) => <CheckBadge status={row.original.watchlist} /> },
    { id: "clearance", header: "Clearance", cell: ({ row }) => <CheckBadge status={row.original.clearance} /> },
    { id: "status", accessorKey: "status", header: "Decision", cell: ({ row }) => <SimpleBadge status={row.original.status} /> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row }) => <ActionsMenu label={`KYC actions for ${row.original.name}`} items={[
      { icon: "bi-person-vcard", label: "Open case", onClick: () => nav.open({ kyc: row.original.id }) },
      { icon: "bi-radar", label: "Run screening", show: !["verified", "rejected"].includes(row.original.status), onClick: () => nav.open({ dialog: "screen", subject: row.original.id }) },
      { icon: "bi-upload", label: "Upload clearance", show: row.original.clearance !== "passed", onClick: () => nav.open({ dialog: "upload", subject: row.original.id }) },
    ]} /> },
  ];
  return <SectionCard id="wm-kyc" title="KYC / AML verification" icon="bi-person-check" sub="Identity, watchlist screening, police clearance and references. Enhanced due diligence for high-risk cases."
    actions={<div className="wm-pill-tabs" role="tablist" aria-label="KYC views">{(["queue", "standards", "clearance"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>{t === "queue" ? "Case queue" : t === "standards" ? "Standards" : "Clearance"}</button>)}</div>} bodyClass={tab === "queue" ? "p-0" : "wm-card-body"}>
    {tab === "queue" ? <><div className="wm-table-toolbar"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" placeholder="Search member, county, case..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search KYC cases" /></label>
      <select className="form-select form-select-sm" value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="KYC risk filter"><option value="all">All risk levels</option><option value="low">Low risk</option><option value="medium">Medium risk</option><option value="high">High risk</option></select></div>
      <EvidenceTable data={rows} columns={columns} onRow={(r) => nav.open({ kyc: r.id })} label="KYC verification cases" flash={flash}
        mobile={(r) => <div className="wm-mobile-evidence"><button onClick={() => nav.open({ kyc: r.id })}><PersonCell name={r.name} sub={`${r.county} · ${r.risk} risk`} /><SimpleBadge status={r.status} /><small>Identity {r.identity} · watchlist {r.watchlist} · clearance {r.clearance}</small></button><ActionsMenu label={`Actions for ${r.name}`} items={[{ icon: "bi-radar", label: "Run screening", onClick: () => nav.open({ dialog: "screen", subject: r.id }) }]} /></div>} /></>
      : tab === "standards" ? <div className="row g-3">{[
        ["Identity & liveness", "National ID or passport must match the member record.", "bi-person-bounding-box"],
        ["Watchlist screening", "SIMULATED adapter; production connects a licensed screening provider.", "bi-radar"],
        ["Police clearance", "Current certificate of good conduct; expiry tracked before travel.", "bi-file-earmark-check"],
        ["Enhanced due diligence", "High-risk cases require source-of-funds review and a second approver.", "bi-shield-lock"],
      ].map(([title, text, icon]) => <div className="col-12 col-md-6" key={title}><button className="wm-standard-card" onClick={() => nav.open({ dialog: "standard", subject: title })}><i className={`bi ${icon}`} /><span><strong>{title}</strong><small>{text}</small></span><i className="bi bi-chevron-right" /></button></div>)}</div>
      : <div className="wm-clearance-list">{cd.kyc.filter((k) => k.clearance !== "passed").map((k) => <div className="wm-clearance-row" key={k.id}><PersonCell name={k.name} sub={`${k.id} · certificate ${k.clearance}`} /><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "upload", subject: k.id })}><i className="bi bi-upload me-1" /> Upload evidence</button></div>)}{cd.kyc.every((k) => k.clearance === "passed") && <Empty icon="bi-check2-all" title="All clearances verified" sub="New certificate requests will appear here." />}</div>}
  </SectionCard>;
}

/* S5 · employer vetting */
function EmployerSection() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav(); const { flash } = useFlash(); const [q, setQ] = useState(""); const [status, setStatus] = useState("all");
  if (!can.employers) return null;
  const rows = cd.employers.filter((e) => (status === "all" || e.status === status) && `${e.name} ${e.country} ${e.sector}`.toLowerCase().includes(q.toLowerCase()));
  const columns: ColumnDef<Employer>[] = [
    { id: "name", accessorKey: "name", header: "Employer", cell: ({ row }) => <PersonCell name={row.original.name} sub={`${row.original.country} · ${row.original.sector}`} /> },
    { id: "license", accessorKey: "license", header: "Licence", cell: ({ row }) => <span className="wm-code">{row.original.license}</span> },
    { id: "placements", accessorKey: "placements", header: "Placements", cell: ({ row }) => <span className="wm-num fw-semibold">{row.original.placements}</span> },
    { id: "checks", header: "Evidence", cell: ({ row }) => <span className="wm-check-dots">{Object.entries(row.original.checks).map(([k, v]) => <i key={k} title={`${k}: ${v}`} className={`bi ${v === "passed" ? "bi-check-circle-fill is-pass" : v === "failed" ? "bi-x-circle-fill is-fail" : "bi-hourglass-split is-pending"}`} />)}</span> },
    { id: "status", accessorKey: "status", header: "Status", cell: ({ row }) => <SimpleBadge status={row.original.status} /> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row }) => <ActionsMenu label={`Employer actions for ${row.original.name}`} items={[
      { icon: "bi-building", label: "Open dossier", onClick: () => nav.open({ employer: row.original.id }) },
      { icon: "bi-clipboard-check", label: "Review evidence", show: can.vetEmployers, onClick: () => nav.open({ employer: row.original.id, tab: "checks" }) },
    ]} /> },
  ];
  return <SectionCard id="wm-employers" title="Employer vetting" icon="bi-building-check" sub="Licence, references, past placements and terms review before a partner can receive workers."
    actions={<><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" placeholder="Search employers..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employers" /></label><select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Employer status"><option value="all">All statuses</option><option value="vetted">Vetted</option><option value="review">In review</option><option value="suspended">Suspended</option></select></>} bodyClass="p-0">
    <EvidenceTable data={rows} columns={columns} onRow={(r) => nav.open({ employer: r.id })} label="Employer vetting register" flash={flash}
      mobile={(r) => <div className="wm-mobile-evidence"><button onClick={() => nav.open({ employer: r.id })}><PersonCell name={r.name} sub={`${r.country} · ${r.placements} placements`} /><SimpleBadge status={r.status} /><small>{r.license}</small></button><ActionsMenu label={`Actions for ${r.name}`} items={[{ icon: "bi-building", label: "Open dossier", onClick: () => nav.open({ employer: r.id }) }]} /></div>} />
  </SectionCard>;
}

/* S6 · regulatory controls and consent log */
function RegulatorySection() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav();
  if (!can.regulatory) return null;
  return <SectionCard id="wm-regulatory" title="Regulatory controls" icon="bi-shield-check" sub="Kenya DPA 2019, foreign-worker rights, fair recruitment and data residency."
    actions={<button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "consent" })}><i className="bi bi-plus-circle me-1" /> Record consent</button>}>
    <div className="row g-3"><div className="col-12 col-xl-7"><div className="accordion wm-policy-accordion" id="wm-policy-accordion">{cd.policies.map((p, i) => <div className="accordion-item" key={p.id}>
      <h3 className="accordion-header"><button className={`accordion-button ${i ? "collapsed" : ""}`} type="button" data-bs-toggle="collapse" data-bs-target={`#wm-policy-${i}`} aria-expanded={!i} aria-controls={`wm-policy-${i}`}><span>{p.title}<small>{p.law}</small></span><SimpleBadge status={p.status} /></button></h3>
      <div id={`wm-policy-${i}`} className={`accordion-collapse collapse ${i ? "" : "show"}`} data-bs-parent="#wm-policy-accordion"><div className="accordion-body"><p>{p.summary}</p><ul>{p.controls.map((c) => <li key={c}><i className="bi bi-check2" />{c}</li>)}</ul><button className="wm-text-action" onClick={() => nav.open({ policy: p.id })}>Open control evidence <i className="bi bi-arrow-right" /></button></div></div>
    </div>)}</div></div>
      <div className="col-12 col-xl-5"><div className="wm-consent-head"><strong>Consent log</strong><button className="wm-text-action" onClick={() => nav.open({ dialog: "consent-log" })}>View all <i className="bi bi-arrow-right" /></button></div>
        {cd.consents.slice(0, 5).map((c) => <button className="wm-consent-row" key={c.id} onClick={() => nav.open({ consent: c.id })}><Avatar name={c.name} size="sm" /><span><strong>{c.name}</strong><small>{c.purpose}</small></span><SimpleBadge status={c.status} /></button>)}
        <div className="wm-residency-note"><i className="bi bi-geo-alt-fill" /><span><strong>{cd.retention.region}</strong><small>Production residency target · Phase 1 data stays in this browser</small></span></div>
      </div></div>
  </SectionCard>;
}

/* S7 · retention policy and access audit */
function RetentionAudit() {
  const { cd, can } = useCompliance(); const { db } = useDataSafe(); const nav = useComplianceNav(); const [all, setAll] = useState(false);
  if (!can.regulatory) return null;
  const entries = db.audit.filter((a) => /^(template\.|esign\.|kyc\.|employer\.|consent\.|policy\.|retention\.|report\.|document\.)/.test(a.action)).sort((a, b) => b.at.localeCompare(a.at));
  return <SectionCard id="wm-retention" title="Retention & access audit" icon="bi-journal-lock" sub="Seven-year document and audit retention. Legal hold overrides disposal; every access is recorded."
    actions={<button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "retention" })}><i className="bi bi-sliders me-1" /> Retention policy</button>} bodyClass="p-0">
    <div className="row g-0"><div className="col-12 col-lg-4 wm-retention-panel"><span className="wm-retention-number">{cd.retention.years}<small>years</small></span><strong>Document & audit retention</strong><p>Minimum statutory period. Signed versions are never overwritten.</p>
      <div className={`wm-hold-state ${cd.retention.legalHold ? "is-held" : ""}`}><i className={`bi ${cd.retention.legalHold ? "bi-lock-fill" : "bi-unlock"}`} />{cd.retention.legalHold ? "Legal hold active" : "No active legal hold"}</div>
      {cd.retention.legalHold && <small>{cd.retention.holdReason}</small>}<small>Updated {fmtDate(cd.retention.updatedAt)}</small></div>
      <div className="col-12 col-lg-8 wm-audit-panel">{(all ? entries : entries.slice(0, 6)).map((a) => <button key={a.id} className="wm-audit-line" onClick={() => nav.open({ dialog: "audit", subject: a.id })}><i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.entity} · {a.actor}</small><small>{fmtDateTime(a.at)} EAT</small></span><i className="bi bi-arrow-up-right" /></button>)}
        <div className="wm-card-foot"><button className="wm-text-action" onClick={() => setAll(!all)}>{all ? "Show recent" : `Show all ${entries.length} events`} <i className={`bi bi-chevron-${all ? "up" : "down"}`} /></button></div></div></div>
  </SectionCard>;
}
import { useData } from "@/admin-dashboard/state/store";
function useDataSafe() { return useData(); }

/* S8 · regulator-ready report exports */
function ReportsSection() {
  const { cd, can } = useCompliance(); const nav = useComplianceNav();
  if (!can.export) return null;
  return <SectionCard id="wm-reports" title="Compliance reports" icon="bi-file-earmark-bar-graph" sub="Regulator-ready evidence packs with a manifest, record count and HMAC-SHA256 demo signature."
    actions={<button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "report" })}><i className="bi bi-file-earmark-plus me-1" /> Build report</button>}>
    <div className="row g-3">{cd.reports.map((r) => <div className="col-12 col-md-6 col-xxl-4" key={r.id}><div className="wm-report-card"><div className="wm-report-top"><i className="bi bi-file-earmark-bar-graph" /><span className="wm-badge wm-badge--slate">{r.format}</span></div><strong>{r.name}</strong><p>{r.description}</p><div className="wm-report-foot"><small>{r.lastRun ? `Last run ${fmtDate(r.lastRun)}` : "Not yet exported"} · {r.records} records</small><button className="wm-text-action" onClick={() => nav.open({ dialog: "report", subject: r.kind })}>Export <i className="bi bi-download" /></button></div></div></div>)}</div>
  </SectionCard>;
}
