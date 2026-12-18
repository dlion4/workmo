/** AD-12 evidence drawers. Every overlay is addressed by route search params. */
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Avatar, ConfirmFlow, Drawer, Empty, useToast } from "@/admin-dashboard/components/ui";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { useCompliance, useComplianceNav, useComplianceSearch } from "@/admin-dashboard/state/compliance";
import { fmtDate, fmtDateTime, maskPhone, relativeTime } from "@/admin-dashboard/lib/format";
import { downloadEvidence, fillTemplate } from "@/admin-dashboard/lib/compliance-utils";
import { CheckBadge, PaperPreview, SignBadge, SimpleBadge, TemplateIcon } from "./compliance-shared";
import ComplianceWorkflows from "./compliance-workflows";

export default function ComplianceOverlays() {
  return <><TemplateDrawer /><SignatureDrawer /><KycDrawer /><EmployerDrawer /><PolicyDrawer /><ConsentDrawer /><AuditDrawer /><ComplianceWorkflows /><DecisionDialogs /></>;
}

function DrawerShell({ title, sub, icon, tabs, tab, footer, children, large = false }: {
  title: string; sub: string; icon: ReactNode; tabs?: { id: string; label: string }[]; tab?: string;
  footer?: ReactNode; children: ReactNode; large?: boolean;
}) {
  const nav = useComplianceNav();
  return <Drawer open onClose={nav.close} label={title} large={large} footer={footer}>
    <div className="wm-drawer-head"><div className="wm-evidence-drawer-head">{icon}<div><h2>{title}</h2><span>{sub}</span></div><button className="btn-close ms-auto" onClick={nav.close} aria-label="Close evidence drawer" /></div>
      {tabs && <div className="wm-tabs mt-3" role="tablist" aria-label="Evidence views">{tabs.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={`wm-tab ${tab === t.id ? "is-active" : ""}`} onClick={() => nav.tab(t.id)}>{t.label}</button>)}</div>}
    </div><div className="wm-drawer-body wm-scroll">{children}</div>
  </Drawer>;
}
function useAccessLog(entity: string | undefined, id: string | undefined) {
  const { actions } = useCompliance(); const logged = useRef("");
  useEffect(() => { if (entity && id && logged.current !== id) { logged.current = id; actions.logAccess(entity, id); } }, [entity, id]);
}
function AuditList({ ids, entity }: { ids?: string[]; entity?: string }) {
  const { db } = useData(); const nav = useComplianceNav();
  const rows = db.audit.filter((a) => (ids && a.entityId && ids.includes(a.entityId)) || (entity && a.entity === entity)).sort((a, b) => b.at.localeCompare(a.at));
  if (!rows.length) return <Empty icon="bi-journal" title="No access events yet" sub="New actions on this record will appear here." />;
  return <div className="wm-drawer-audit">{rows.map((a) => <button key={a.id} onClick={() => nav.open({ dialog: "audit", subject: a.id })}><i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.reason}</small><small>{a.actor} · {fmtDateTime(a.at)} EAT</small></span><i className="bi bi-chevron-right" /></button>)}</div>;
}

function TemplateDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance(); const toast = useToast();
  const t = cd.templates.find((x) => x.id === s.template); const tab = s.tab ?? "preview";
  useAccessLog(t?.name, t?.id);
  if (!t) return null;
  const related = cd.signatures.filter((x) => x.templateId === t.id).map((x) => x.id);
  return <DrawerShell title={t.name} sub={`${t.id} · ${t.version} · ${t.jurisdiction}`} icon={<TemplateIcon kind={t.kind} large />} large
    tabs={[{ id: "preview", label: "Preview" }, { id: "versions", label: "Versions" }, { id: "access", label: "Access log" }]} tab={tab}
    footer={can.editTemplates ? <div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "editor", subject: t.id })}><i className="bi bi-pencil-square me-1" /> Edit</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `duplicate:${t.id}` })}><i className="bi bi-copy me-1" /> Duplicate</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "request-sign", subject: t.id })}><i className="bi bi-send me-1" /> Request signature</button></div> : <button className="btn wm-btn-ghost btn-sm" onClick={() => { downloadEvidence(`${t.id}.json`, JSON.stringify(t, null, 2)); toast.push({ tone: "success", title: "Template downloaded", msg: `${t.name} · ${t.version}` }); }}><i className="bi bi-download me-1" /> Download template</button>}>
    {tab === "preview" ? <><div className="wm-evidence-meta"><SimpleBadge status={t.status} /><span>{t.pages} pages</span><span>{t.used} uses</span><span>{t.language}</span></div><PaperPreview template={t} /></>
      : tab === "versions" ? <><div className="wm-context-note"><i className="bi bi-lock-fill" /> Published versions are immutable. Editing creates a new controlled version; signed evidence keeps the version it was signed against.</div>
        <div className="wm-version-row is-current"><i className="bi bi-file-earmark-check" /><span><strong>{t.version} · current</strong><small>{fmtDateTime(t.updatedAt)} · {t.owner}</small><code>{t.hash}</code></span><SimpleBadge status={t.status} /></div>
        <AuditList ids={[t.id]} /><button className="btn wm-btn-ghost btn-sm mt-3" onClick={() => { downloadEvidence(`${t.id}-${t.version}.txt`, fillTemplate(t.body), "text/plain"); toast.push({ tone: "success", title: "Current version downloaded" }); }}><i className="bi bi-download me-1" /> Download current text</button></>
      : <AuditList ids={[t.id, ...related]} entity={t.name} />}
  </DrawerShell>;
}

function SignatureDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance(); const toast = useToast();
  const r = cd.signatures.find((x) => x.id === s.document); const t = cd.templates.find((x) => x.id === r?.templateId); const tab = s.tab ?? "evidence";
  useAccessLog(r?.name, r?.id);
  if (!r || !can.esign) return null;
  return <DrawerShell title={r.name} sub={`${r.id} · ${r.role} · ${maskPhone(r.phone)}`} icon={<Avatar name={r.name} size="lg" />} large
    tabs={[{ id: "evidence", label: "Document" }, { id: "activity", label: "Signature trail" }]} tab={tab}
    footer={<div className="wm-drawer-actions">{r.status !== "signed" && <><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "sign", subject: r.id })}><i className="bi bi-vector-pen me-1" /> Demo signature</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "bulk", sel: r.id })}><i className="bi bi-send me-1" /> Remind</button><button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ confirm: `decline:${r.id}` })}>Decline</button></>}{r.status === "signed" && <button className="btn wm-btn-ghost btn-sm" onClick={() => { downloadEvidence(`${r.id}-evidence.json`, JSON.stringify({ request: r, template: t }, null, 2)); toast.push({ tone: "success", title: "Signature evidence downloaded" }); }}><i className="bi bi-download me-1" /> Download evidence</button>}</div>}>
    {tab === "evidence" ? <><div className="wm-evidence-meta"><SignBadge status={r.status} /><span>Due {fmtDate(r.dueAt)}</span><span className="wm-sim">SIMULATED</span></div>
      {r.hash && <div className="wm-hash-box"><i className="bi bi-patch-check-fill" /><span><strong>{r.hash.startsWith("SIM") ? "Simulated signature hash" : "SHA-256 document hash"}</strong><code>{r.hash}</code></span><button className="wm-icon-btn wm-mini-btn" aria-label="Copy signature hash" onClick={() => { void navigator.clipboard?.writeText(r.hash!).then(() => toast.push({ tone: "info", title: "Hash copied" })).catch(() => toast.push({ tone: "warning", title: "Clipboard unavailable", msg: r.hash })); }}><i className="bi bi-copy" /></button></div>}
      {r.note && <div className="wm-context-note"><i className="bi bi-chat-left-text" />{r.note}</div>}{t ? <PaperPreview template={t} /> : <Empty icon="bi-archive" title="Template archived" sub="The signature request and its evidence remain retained." />}</>
      : <><div className="wm-sign-timeline"><div className="is-done"><i className="bi bi-file-earmark-plus" /><span><strong>Request created</strong><small>{r.id}</small></span></div><div className={r.sentAt ? "is-done" : ""}><i className="bi bi-send" /><span><strong>Sent via {r.channel}</strong><small>{r.sentAt ? fmtDateTime(r.sentAt) : "Not sent yet"} · SIMULATED</small></span></div><div className={r.status === "viewed" || r.status === "signed" ? "is-done" : ""}><i className="bi bi-eye" /><span><strong>Document viewed</strong><small>{r.status === "viewed" || r.status === "signed" ? "Signer opened the controlled version" : "Awaiting signer"}</small></span></div><div className={r.status === "signed" ? "is-done" : ""}><i className="bi bi-patch-check" /><span><strong>{r.status === "signed" ? "Signed" : r.status === "declined" ? "Declined" : "Signature pending"}</strong><small>{r.signedAt ? fmtDateTime(r.signedAt) : r.note ?? "No signature recorded"}</small></span></div></div><AuditList ids={[r.id]} /></>}
  </DrawerShell>;
}

function KycDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance();
  const k = cd.kyc.find((x) => x.id === s.kyc); const tab = s.tab ?? "identity";
  useAccessLog(k?.name, k?.id);
  if (!k || !can.kyc) return null;
  const checks = [["identity", "Identity document"], ["watchlist", "Watchlist screening"], ["clearance", "Police clearance"], ["references", "References"]] as const;
  const ready = checks.every(([key]) => k[key] === "passed");
  return <DrawerShell title={k.name} sub={`${k.id} · ${k.county} · ${maskPhone(k.phone)}`} icon={<Avatar name={k.name} size="lg" />} large
    tabs={[{ id: "identity", label: "Identity" }, { id: "checks", label: "Checks" }, { id: "documents", label: "Documents" }]} tab={tab}
    footer={can.reviewKyc && !["verified", "rejected"].includes(k.status) ? <div className="wm-drawer-actions"><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "screen", subject: k.id })}><i className="bi bi-radar me-1" /> Screen</button><button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ confirm: `kyc-reject:${k.id}` })}>Reject</button><button className="btn wm-btn-primary btn-sm" disabled={!ready} title={ready ? "All checks passed" : "Complete all checks first"} onClick={() => nav.open({ confirm: `kyc-verify:${k.id}` })}><i className="bi bi-person-check me-1" /> Verify member</button></div> : undefined}>
    {tab === "identity" ? <><div className="wm-evidence-meta"><SimpleBadge status={k.status} /><span className={`wm-badge wm-badge--${k.risk === "high" ? "red" : k.risk === "medium" ? "gold" : "green"}`}>{k.risk.toUpperCase()} RISK</span><span>{k.memberId}</span></div>
      <dl className="wm-def mt-3"><dt>National ID</dt><dd className="wm-code">{k.nationalId}</dd><dt>County</dt><dd>{k.county}</dd><dt>Submitted</dt><dd>{fmtDateTime(k.submittedAt)} EAT</dd><dt>Reviewer</dt><dd>{k.reviewer ?? "Unassigned"}</dd></dl>
      {k.note && <div className="wm-context-note"><i className="bi bi-info-circle" />{k.note}</div>}{k.risk === "high" && <div className="wm-context-note is-warning"><i className="bi bi-shield-lock" />Enhanced due diligence: source-of-funds evidence and a second approver are required.</div>}
      <div className="wm-id-card"><span className="wm-id-card-head">KENYA · NATIONAL IDENTITY (SIMULATED)</span><div><Avatar name={k.name} size="lg" /><span><strong>{k.name}</strong><small>{k.nationalId}</small><small>{k.county} · Verified against member record</small></span></div><span className="wm-sim">MOCK EVIDENCE</span></div></>
      : tab === "checks" ? <div className="wm-check-list">{checks.map(([key, label]) => <div className="wm-check-row" key={key}><span><strong>{label}</strong><small>{key === "watchlist" ? "Licensed provider adapter · SIMULATED" : key === "clearance" ? "Certificate of good conduct" : key === "identity" ? "Document number, name and expiry" : "Employer or sponsor reference"}</small></span><CheckBadge status={k[key]} />{can.reviewKyc && k[key] !== "passed" && <button className="wm-text-action" onClick={() => key === "clearance" ? nav.open({ dialog: "upload", subject: k.id }) : key === "watchlist" ? nav.open({ dialog: "screen", subject: k.id }) : nav.open({ confirm: `kyc-check:${k.id}:${key}` })}>Resolve</button>}</div>)}</div>
      : <><div className="wm-document-row"><i className="bi bi-file-earmark-pdf" /><span><strong>National ID · {k.name}</strong><small>Identity evidence · version 1 · retained 7 years</small></span><CheckBadge status={k.identity} /></div><div className="wm-document-row"><i className="bi bi-file-earmark-check" /><span><strong>Certificate of good conduct</strong><small>{k.clearance === "passed" ? "Verified clearance evidence" : "Awaiting a valid certificate"}</small></span><CheckBadge status={k.clearance} /></div>{can.reviewKyc && k.clearance !== "passed" && <button className="btn wm-btn-primary btn-sm mt-3" onClick={() => nav.open({ dialog: "upload", subject: k.id })}><i className="bi bi-upload me-1" /> Upload clearance</button>}<AuditList ids={[k.id]} /></>}
  </DrawerShell>;
}

function EmployerDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance();
  const e = cd.employers.find((x) => x.id === s.employer); const tab = s.tab ?? "overview";
  useAccessLog(e?.name, e?.id);
  if (!e || !can.employers) return null;
  const ready = Object.values(e.checks).every((v) => v === "passed");
  const labels = { license: "Business licence", references: "Employer references", placements: "Past placements", terms: "Terms & worker rights" };
  return <DrawerShell title={e.name} sub={`${e.id} · ${e.country} · ${e.sector}`} icon={<span className="wm-employer-mark"><i className="bi bi-building-check" /></span>} large
    tabs={[{ id: "overview", label: "Overview" }, { id: "checks", label: "Evidence" }, { id: "placements", label: "Placements" }, { id: "terms", label: "Terms" }]} tab={tab}
    footer={can.vetEmployers ? <div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" disabled={!ready} title={ready ? "All evidence passed" : "Resolve pending evidence first"} onClick={() => nav.open({ confirm: `employer-vet:${e.id}` })}><i className="bi bi-building-check me-1" /> Mark vetted</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `employer-review:${e.id}` })}>Request info</button><button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ confirm: `employer-suspend:${e.id}` })}>Suspend</button></div> : undefined}>
    {tab === "overview" ? <><div className="wm-evidence-meta"><SimpleBadge status={e.status} /><span>{e.placements} past placements</span></div><dl className="wm-def mt-3"><dt>Licence</dt><dd className="wm-code">{e.license}</dd><dt>Contact</dt><dd>{e.contact}</dd><dt>Phone</dt><dd>{e.phone}</dd><dt>Reviewer</dt><dd>{e.reviewer}</dd><dt>Last review</dt><dd>{fmtDateTime(e.reviewedAt)} EAT</dd></dl>{e.note && <div className="wm-context-note is-warning"><i className="bi bi-exclamation-triangle" />{e.note}</div>}<div className="wm-context-note"><i className="bi bi-shield-check" />No worker is dispatched until licence, references, placement history and terms are verified.</div></>
      : tab === "checks" ? <div className="wm-check-list">{(Object.keys(labels) as (keyof typeof labels)[]).map((key) => <div className="wm-check-row" key={key}><span><strong>{labels[key]}</strong><small>{key === "license" ? e.license : key === "references" ? "Two independent employer references" : key === "placements" ? `${e.placements} historical placements reviewed` : "Wages, deductions, rest days and accommodation"}</small></span><CheckBadge status={e.checks[key]} />{can.vetEmployers && e.checks[key] !== "passed" && <button className="wm-text-action" onClick={() => nav.open({ confirm: `employer-check:${e.id}:${key}` })}>Verify</button>}</div>)}</div>
      : tab === "placements" ? <><div className="wm-context-note"><i className="bi bi-info-circle" />Historical placement sample from the verified member graph.</div>{cd.kyc.slice(0, Math.min(5, e.placements)).map((k, i) => <div className="wm-document-row" key={k.id}><Avatar name={k.name} size="sm" /><span><strong>{k.name}</strong><small>{k.county} · placed {fmtDate(k.submittedAt)} · {i % 2 ? "Local" : "Abroad"}</small></span><SimpleBadge status={k.status === "verified" ? "verified" : "review"} /></div>)}</>
      : <article className="wm-paper"><header><span className="wm-paper-brand">WORKMO<span>.</span></span><span className="wm-paper-version">Terms review</span></header><h3>Employment & worker rights</h3><div className="wm-paper-body"><p>1. The employer provides a lawful contract, transparent wages and the agreed working hours. Identity documents remain with the worker.</p><p>2. Accommodation, medical cover, overtime and any deduction are disclosed before signature. Undisclosed deductions suspend the partner record.</p><p>3. WORKMO maintains an emergency channel and records repatriation support. Terms changes require a reviewed addendum.</p></div><footer>{e.name} · {e.country} · evidence sample</footer></article>}
  </DrawerShell>;
}

function PolicyDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance();
  const p = cd.policies.find((x) => x.id === s.policy); useAccessLog(p?.title, p?.id);
  if (!p || !can.regulatory) return null;
  return <DrawerShell title={p.title} sub={`${p.id} · ${p.law}`} icon={<span className="wm-employer-mark"><i className="bi bi-shield-check" /></span>}
    footer={<button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `policy:${p.id}` })}><i className="bi bi-clipboard-check me-1" /> Record control review</button>}>
    <div className="wm-evidence-meta"><SimpleBadge status={p.status} /><span>Owner {p.owner}</span></div><p className="mt-3">{p.summary}</p><h3 className="wm-drawer-subtitle">Control evidence</h3><ul className="wm-control-list">{p.controls.map((c) => <li key={c}><i className="bi bi-check2-circle" />{c}</li>)}</ul><div className="wm-context-note"><i className="bi bi-calendar-check" />Last reviewed {fmtDateTime(p.reviewedAt)} EAT</div><AuditList ids={[p.id]} entity={p.title} />
  </DrawerShell>;
}
function ConsentDrawer() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance();
  const c = cd.consents.find((x) => x.id === s.consent); useAccessLog(c?.name, c?.id);
  if (!c || !can.regulatory) return null;
  return <DrawerShell title={c.name} sub={`${c.id} · ${c.memberId}`} icon={<Avatar name={c.name} size="lg" />}
    footer={<div className="wm-drawer-actions">{c.status !== "granted" && <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `consent-granted:${c.id}` })}>Record grant</button>}{c.status !== "withdrawn" && <button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ confirm: `consent-withdrawn:${c.id}` })}>Record withdrawal</button>}</div>}>
    <div className="wm-evidence-meta"><SimpleBadge status={c.status} /><span>{c.version}</span></div><dl className="wm-def mt-3"><dt>Purpose</dt><dd>{c.purpose}</dd><dt>Channel</dt><dd>{c.channel}</dd><dt>Recorded</dt><dd>{fmtDateTime(c.at)} EAT</dd><dt>IP stub</dt><dd className="wm-code">{c.ip}</dd></dl><div className="wm-context-note"><i className="bi bi-shield-lock" />Withdrawal stops future optional processing. Legally required financial and audit records remain retained.</div><AuditList ids={[c.id]} />
  </DrawerShell>;
}
function AuditDrawer() {
  const s = useComplianceSearch(); const { db } = useData(); const { can } = useCompliance();
  const a = s.dialog === "audit" ? db.audit.find((x) => x.id === s.subject) : undefined;
  if (!a || !can.regulatory) return null;
  return <DrawerShell title="Immutable audit event" sub={`${a.id} · ${fmtDateTime(a.at)} EAT`} icon={<span className="wm-employer-mark"><i className="bi bi-journal-lock" /></span>}>
    <div className="wm-context-note"><i className="bi bi-shield-check" /><strong>{a.action}</strong> · {a.entity}</div><dl className="wm-def mt-3"><dt>Actor</dt><dd>{a.actor} · {a.role}</dd><dt>Entity</dt><dd>{a.entityId ?? a.entity}</dd><dt>IP / UA</dt><dd className="wm-code">{a.ip} · {a.ua}</dd><dt>Timestamp</dt><dd>{fmtDateTime(a.at)} EAT · {relativeTime(a.at)}</dd></dl><h3 className="wm-drawer-subtitle mt-3">Before / after</h3><div className="wm-diff"><span className="wm-diff-cell wm-diff-before">{a.before ?? "—"}</span><i className="bi bi-arrow-right wm-diff-arrow" /><span className="wm-diff-cell wm-diff-after">{a.after ?? "—"}</span></div><h3 className="wm-drawer-subtitle mt-3">Reason</h3><p className="wm-quote">{a.reason ?? "System event"}</p>
  </DrawerShell>;
}

function DecisionDialogs() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const { account } = useRole();
  const toast = useToast();
  if (!s.confirm) return null;
  const [kind, id, extra] = s.confirm.split(":");
  const t = cd.templates.find((x) => x.id === id); const sign = cd.signatures.find((x) => x.id === id);
  const k = cd.kyc.find((x) => x.id === id); const e = cd.employers.find((x) => x.id === id);
  const p = cd.policies.find((x) => x.id === id); const c = cd.consents.find((x) => x.id === id);
  const done = (title: string, msg: string) => { toast.push({ tone: "success", title, msg }); nav.close(); };
  if (t && can.editTemplates && ["duplicate", "archive", "delete"].includes(kind)) {
    return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: kind === "duplicate" ? "Duplicate template as draft" : kind === "archive" ? "Archive controlled version" : "Delete unused draft", icon: kind === "duplicate" ? "bi-copy" : kind === "archive" ? "bi-archive" : "bi-trash3", tone: kind === "delete" ? "red" : "blue", entity: `${t.name} · ${t.version}`, before: t.status, after: kind === "duplicate" ? "new draft copy" : kind === "archive" ? "archived; evidence retained" : "unused draft removed", reasonPlaceholder: "e.g. Prepare a reviewed Kiswahili variant for the ground team", submitLabel: kind === "duplicate" ? "Create draft" : kind === "archive" ? "Archive" : "Delete draft" }} onSubmit={(reason) => {
      if (kind === "duplicate") { const copy = actions.duplicateTemplate(t.id, reason); if (copy) { toast.push({ tone: "success", title: "Draft copy created", msg: copy.id, action: { label: "Open editor", onClick: () => nav.open({ dialog: "editor", subject: copy.id }) } }); nav.close(); } }
      else if (kind === "archive" && actions.archiveTemplate(t.id, reason)) done("Template archived", "Signed evidence remains retained.");
      else if (kind === "delete" && actions.deleteTemplate(t.id, reason)) done("Unused draft deleted", "Audit history is retained.");
    }} />;
  }
  if (sign && kind === "decline" && can.esign) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Decline signature request", icon: "bi-x-circle", tone: "red", entity: `${sign.name} · ${sign.id}`, before: sign.status, after: "declined; signer notified in simulation", reasonPlaceholder: "e.g. Salary figure differs from the verified offer", submitLabel: "Decline request" }} onSubmit={(reason) => { if (actions.declineSignature(sign.id, reason)) done("Signature request declined", reason); }} />;
  if (k && (kind === "kyc-verify" || kind === "kyc-reject") && can.reviewKyc) {
    const verify = kind === "kyc-verify";
    return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: verify ? "Verify KYC case" : "Reject KYC case", icon: verify ? "bi-person-check" : "bi-person-x", tone: verify ? "green" : "red", entity: `${k.name} · ${k.id}`, entitySub: `${k.risk} risk · ${k.county}`, before: k.status, after: verify ? "verified" : "rejected; corrected evidence required", reasonPlaceholder: verify ? "e.g. Identity, clearance and references matched; screening clear" : "e.g. National ID number does not match the uploaded document", requireCosign: verify && k.risk === "high", excludedSigner: account.name, submitLabel: verify ? "Verify member" : "Reject case" }} onSubmit={(reason, cosigner) => { if (actions.reviewKyc(k.id, verify ? "verified" : "rejected", reason, cosigner ?? undefined)) done(verify ? "Member verified" : "Case rejected", `${k.name} · decision audit-logged`); }} />;
  }
  if (k && kind === "kyc-check" && can.reviewKyc && (extra === "identity" || extra === "references")) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Resolve verification check", icon: "bi-clipboard-check", tone: "green", entity: `${k.name} · ${extra}`, before: k[extra], after: "passed", reasonPlaceholder: "e.g. Corrected document matches the member record", submitLabel: "Mark passed" }} onSubmit={(reason) => { if (actions.updateKycCheck(k.id, extra, "passed", reason)) done("Check resolved", `${k.name} · ${extra}`); }} />;
  if (e && can.vetEmployers && ["employer-vet", "employer-review", "employer-suspend"].includes(kind)) {
    const decision = kind === "employer-vet" ? "vetted" : kind === "employer-suspend" ? "suspended" : "review";
    return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: decision === "vetted" ? "Mark employer vetted" : decision === "suspended" ? "Suspend employer" : "Request employer information", icon: "bi-building-check", tone: decision === "suspended" ? "red" : decision === "vetted" ? "green" : "blue", entity: `${e.name} · ${e.id}`, before: e.status, after: decision, requireCosign: decision === "suspended", excludedSigner: account.name, reasonPlaceholder: "e.g. Licence and references confirmed; terms reviewed with worker protections", submitLabel: decision === "vetted" ? "Mark vetted" : decision === "suspended" ? "Suspend partner" : "Request information" }} onSubmit={(reason, cosigner) => { if (actions.vetEmployer(e.id, decision, reason, cosigner ?? undefined)) done(`Employer ${decision}`, e.name); }} />;
  }
  if (e && kind === "employer-check" && can.vetEmployers && extra && extra in e.checks) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Verify employer evidence", icon: "bi-clipboard-check", tone: "green", entity: `${e.name} · ${extra}`, before: e.checks[extra as keyof typeof e.checks], after: "passed", reasonPlaceholder: "e.g. Independent reference confirmed the licence and placement history", submitLabel: "Mark evidence passed" }} onSubmit={(reason) => { if (actions.updateEmployerCheck(e.id, extra as keyof typeof e.checks, "passed", reason)) done("Employer evidence verified", e.name); }} />;
  if (p && kind === "policy" && can.regulatory) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Record regulatory control review", icon: "bi-shield-check", tone: "green", entity: p.title, before: p.status, after: "compliant", reasonPlaceholder: "e.g. Annual DPA review completed; all control evidence checked", submitLabel: "Mark compliant" }} onSubmit={(reason) => { if (actions.reviewPolicy(p.id, "compliant", reason)) done("Control review recorded", p.title); }} />;
  if (c && kind.startsWith("consent-") && can.regulatory) {
    const status = kind === "consent-granted" ? "granted" : "withdrawn";
    return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: status === "granted" ? "Record consent grant" : "Record consent withdrawal", icon: "bi-shield-check", tone: status === "granted" ? "green" : "red", entity: `${c.name} · ${c.purpose}`, before: c.status, after: status, reasonPlaceholder: "e.g. Worker confirmed the choice through the verified support channel", submitLabel: "Record decision" }} onSubmit={(reason) => { if (actions.recordConsent(c.id, status, reason)) done("Consent decision recorded", `${c.name} · ${status}`); }} />;
  }
  return null;
}

