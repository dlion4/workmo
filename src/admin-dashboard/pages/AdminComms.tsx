/** WORKMO AD-13 · Communications & Broadcasts (/admin/comms). */
import { useEffect, useState } from "react";
import { Link } from "@/admin-dashboard/router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ActionsMenu, Avatar, Empty, KpiCard, SectionCard, StatusBadge, useToast } from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import { usePageStyle } from "@/admin-dashboard/lib/hooks";
import { cssVar, fmtDate, fmtDateTime, kes, relativeTime } from "@/admin-dashboard/lib/format";
import {
  AUDIENCES, CHANNELS, COMMS_AUDIT, TEMPLATES, audienceFor, channelCost,
  recipientsFor,
} from "@/admin-dashboard/data/comms";
import type { AudienceId, Broadcast, CommChannel, DeliveryReceipt } from "@/admin-dashboard/data/comms";
import { CommsProvider, useComms, useCommsNav, useCommsSearch } from "@/admin-dashboard/state/comms";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { BroadcastBadge, ChannelPill, ChannelToggle, CHANNEL_ICON, CHANNEL_LABEL, CommsTable, ReceiptBadge, RecipientCell } from "./comms-shared";
import CommsOverlays from "./comms-overlays";
import css from "@/admin-dashboard/styles/pages/admin-comms.css-text";

export default function AdminComms() {
  usePageStyle("admin-comms", css);
  return <CommsProvider><FlashProvider><div className="page-admin-comms">
    <PageHead /><Kpis /><Composer />
    <div className="wm-comms-stack">
      <BroadcastsSection /><ThreadsSection /><TemplatesSection /><CampaignsSection /><SettingsSection /><DeliverySection />
    </div>
    <footer className="wm-comms-footer"><span><i className="bi bi-shield-lock me-1" /> Broadcasts are simulated · every send, reply and export is audit-logged</span><span className="wm-code">AD-13 · Communications &amp; Broadcasts · EAT</span></footer>
    <CommsOverlays />
  </div></FlashProvider></CommsProvider>;
}

function PageHead() {
  const { can } = useComms(); const nav = useCommsNav();
  return <header className="wm-comms-head wm-reveal">
    <div><nav className="wm-comms-crumb" aria-label="Breadcrumb"><Link to="/admin">Admin</Link><i className="bi bi-chevron-right" /><span>Communications &amp; Broadcasts</span></nav>
      <div className="wm-comms-title-row"><h1>Communications &amp; broadcasts</h1><span className="wm-comms-live"><span className="wm-dot wm-dot--green" /> Fanout ready <span className="wm-sim">SIMULATED</span></span></div>
      <p>One admin voice across clients, ground recruiters, partner employers and the WORKMO team.</p></div>
    <div className="wm-comms-head-actions">
      <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "audit" })}><i className="bi bi-journal-check me-1" /> Delivery audit</button>
      {can.settings && <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "settings" })}><i className="bi bi-sliders me-1" /> Quiet hours</button>}
      {can.broadcast && <button className="btn wm-btn-primary btn-sm" onClick={() => document.getElementById("wm-composer")?.scrollIntoView({ behavior: "smooth", block: "start" })}><i className="bi bi-megaphone me-1" /> New broadcast</button>}
    </div>
  </header>;
}

function Kpis() {
  const { cd } = useComms();
  const sent = cd.broadcasts.filter((b) => b.status === "sent" && (b.sentAt ?? "").startsWith("2026-02"));
  const recipients = sent.reduce((s, b) => s + b.recipientCount, 0);
  const delivered = sent.reduce((s, b) => s + b.delivered, 0);
  const rate = recipients ? Math.round((delivered / recipients) * 100) : 0;
  const pending = cd.broadcasts.filter((b) => ["draft", "scheduled", "paused"].includes(b.status)).length;
  return <section className="row row-cols-2 row-cols-md-4 g-3 wm-comms-kpis wm-reveal" aria-label="Communications indicators">
    <div className="col"><KpiCard label="Broadcasts sent this month" value={sent.length} icon="bi-megaphone" tone="blue" delta={{ dir: "up", text: "+2 vs Jan" }} note="SIMULATED fanout" /></div>
    <div className="col"><KpiCard label="Recipients reached" value={recipients} icon="bi-people" tone="navy" delta={{ dir: "up", text: `${cd.threads.length} live threads` }} note="across 4 channels" /></div>
    <div className="col"><KpiCard label="Delivery rate" value={rate} icon="bi-check2-all" tone="green" delta={{ dir: "up", text: `${delivered.toLocaleString("en-KE")} delivered` }} note="in-app + SMS + WhatsApp + email" /></div>
    <div className="col"><KpiCard label="Pending broadcasts" value={pending} icon="bi-hourglass-split" tone="gold" delta={{ dir: "flat", text: "draft · scheduled · paused" }} note="awaiting action" /></div>
  </section>;
}

const composerSchema = z.object({
  name: z.string().trim().min(3, "Give the broadcast a name."), audience: z.enum(["all", "clients-nairobi", "clients-mombasa", "clients-upcountry", "recruiters", "employers", "team", "sos-workers"]),
  templateId: z.string().min(1, "Choose a template."), channels: z.array(z.enum(["inapp", "sms", "whatsapp", "email"])).min(1, "Select at least one channel."),
  subject: z.string().trim().min(4, "Add a subject."), body: z.string().trim().min(20, "The message needs at least 20 characters."),
  scheduledAt: z.string(), priority: z.enum(["standard", "high"]), quietHours: z.boolean(), tags: z.string(),
});
type ComposerForm = z.infer<typeof composerSchema>;

function Composer() {
  const { cd, can, actions } = useComms(); const { role } = useRole(); const nav = useCommsNav(); const toast = useToast(); const { emit } = useFlash();
  const [previewChannel, setPreviewChannel] = useState<CommChannel>("whatsapp");
  const form = useForm<ComposerForm>({ resolver: zodResolver(composerSchema), mode: "onBlur",
    defaultValues: { name: "", audience: "clients-nairobi", templateId: TEMPLATES[0]!.id, channels: ["sms", "whatsapp"], subject: TEMPLATES[0]!.subject ?? "", body: TEMPLATES[0]!.body, scheduledAt: "2026-02-19T09:00", priority: "standard", quietHours: false, tags: "clients" } });
  const { register, watch, setValue, trigger, formState: { errors } } = form;
  const audienceId = watch("audience") as AudienceId; const audience = audienceFor(audienceId); const templateId = watch("templateId"); const channels = watch("channels") as CommChannel[];
  const template = cd.templates.find((t) => t.id === templateId) ?? TEMPLATES[0]!;
  const visibleTemplates = role === "jobs" ? cd.templates.filter((t) => !["sos", "commission"].includes(t.category)) : cd.templates;
  const consentCount = recipientsFor(audienceId).filter((r) => channels.some((c) => r.consent[c])).length;
  const cost = channels.reduce((sum, ch) => sum + channelCost(ch, cd.settings) * audience.count, 0);
  const body = watch("body");
  const pickTemplate = (id: string) => { const t = cd.templates.find((x) => x.id === id); if (!t) return; setValue("templateId", id, { shouldValidate: true }); setValue("subject", t.subject ?? "", { shouldValidate: true }); setValue("body", t.body, { shouldValidate: true }); };
  const insertField = (field: string) => { setValue("body", `${body} {{${field}}}`, { shouldValidate: true }); toast.push({ tone: "info", title: "Merge field inserted", msg: `{{${field}}} will populate per recipient.` }); };
  const pendingPayload = () => { const v = form.getValues(); return { name: v.name, audience: audienceId, templateId, channels, subject: v.subject, body: v.body, scheduledAt: v.scheduledAt || undefined, priority: v.priority, quietHours: v.quietHours, tags: [v.tags] }; };
  const saveDraft = async () => { if (!await trigger()) return; const b = actions.createBroadcast(pendingPayload(), "draft"); if (b) { emit(b.id, "wm-flash-posted"); toast.push({ tone: "success", title: "Draft saved", msg: `${b.name} · ${b.id}. Ready when you are.` }); } };
  const prepare = async (mode: "schedule" | "send") => { if (!await trigger()) return; try { sessionStorage.setItem("wm-comms-pending", JSON.stringify({ ...pendingPayload(), mode })); } catch { /* private mode */ } nav.open({ dialog: mode === "send" ? "send" : "schedule" }); };
  if (!can.broadcast) return null;
  return <section id="wm-composer" className="wm-comms-composer wm-card wm-reveal">
    <div className="wm-comms-composer-head"><div><h2><i className="bi bi-megaphone" /> Broadcast composer</h2><p>Build once. Send to the right people, on the channels they consent to.</p></div><div className="wm-composer-badges"><span className="wm-sim">SIMULATED FANOUT</span><span className="wm-badge wm-badge--slate"><i className="bi bi-clock me-1" />EAT scheduling</span></div></div>
    <div className="row g-0"><div className="col-12 col-lg-7 wm-composer-form">
      <div className="wm-composer-field"><label className="wm-field-label" htmlFor="wm-broadcast-name">Broadcast name</label><input id="wm-broadcast-name" className={`form-control ${errors.name ? "is-invalid" : ""}`} placeholder="e.g. February repayment reminder" {...register("name")} />{errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}</div>
      <div className="wm-composer-field"><label className="wm-field-label">Audience</label><div className="wm-audience-grid">{AUDIENCES.map((a) => <button type="button" key={a.id} className={`wm-audience-card ${audienceId === a.id ? "is-selected" : ""}`} onClick={() => setValue("audience", a.id, { shouldValidate: true })}>
        <span className={`wm-audience-icon wm-audience-icon--${a.tone}`}><i className={`bi ${a.icon}`} /></span><span><strong>{a.label}</strong><small>{a.description}</small></span><span className="wm-audience-count">{a.count.toLocaleString("en-KE")}</span>
      </button>)}</div></div>
      <div className="wm-composer-field"><label className="wm-field-label">Channels</label><ChannelToggle value={channels} onChange={(v) => setValue("channels", v, { shouldValidate: true })} />{errors.channels && <div className="text-danger wm-form-error">{errors.channels.message}</div>}</div>
      <div className="row g-3"><div className="col-12 col-md-6"><div className="wm-composer-field"><label className="wm-field-label" htmlFor="wm-template-select">Message template</label><select id="wm-template-select" className="form-select" value={templateId} onChange={(e) => pickTemplate(e.target.value)}>{visibleTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div></div>
        <div className="col-12 col-md-6"><div className="wm-composer-field"><label className="wm-field-label" htmlFor="wm-schedule-at">Schedule (optional)</label><input id="wm-schedule-at" type="datetime-local" className="form-control" {...register("scheduledAt")} /><small className="wm-field-hint">Leave empty to send now. Times are Africa/Nairobi.</small></div></div></div>
      <div className="wm-composer-field"><label className="wm-field-label" htmlFor="wm-broadcast-subject">Subject</label><input id="wm-broadcast-subject" className={`form-control ${errors.subject ? "is-invalid" : ""}`} {...register("subject")} />{errors.subject && <div className="invalid-feedback d-block">{errors.subject.message}</div>}</div>
      <div className="wm-composer-field"><div className="wm-merge-head"><label className="wm-field-label mb-0" htmlFor="wm-broadcast-body">Message</label><div className="wm-merge-fields">{template.mergeFields.slice(0, 4).map((f) => <button type="button" key={f} onClick={() => insertField(f)}>{`{{${f}}}`}</button>)}</div></div><textarea id="wm-broadcast-body" rows={5} className={`form-control wm-composer-textarea ${errors.body ? "is-invalid" : ""}`} {...register("body")} />{errors.body && <div className="invalid-feedback d-block">{errors.body.message}</div>}</div>
      <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-field-label">Priority</label><div className="wm-priority-toggle"><button type="button" className={watch("priority") === "standard" ? "is-active" : ""} onClick={() => setValue("priority", "standard")}>Standard</button><button type="button" className={watch("priority") === "high" ? "is-active" : ""} onClick={() => setValue("priority", "high")}><i className="bi bi-lightning-charge-fill" /> High</button></div></div>
        <div className="col-12 col-md-6"><label className="wm-field-label">Quiet hours</label><label className="wm-check-line"><input type="checkbox" className="form-check-input" {...register("quietHours")} /><span>Hold delivery until 07:00 EAT</span></label></div></div>
      <div className="wm-composer-actions"><button className="btn wm-btn-ghost btn-sm" onClick={() => void saveDraft()}><i className="bi bi-save me-1" /> Save draft</button><button className="btn wm-btn-ghost btn-sm" onClick={() => void prepare("schedule")} disabled={!watch("scheduledAt")}><i className="bi bi-calendar-event me-1" /> Schedule</button><button className="btn wm-btn-primary btn-sm" onClick={() => void prepare("send")}><i className="bi bi-send-check me-1" /> Send broadcast <span className="wm-composer-cost">{kes(cost)}</span></button></div>
      <div className="wm-context-note"><i className="bi bi-shield-check" /> Sending is SIMULATED and creates per-recipient receipts. Quiet hours and consent rules are applied before fanout.</div>
    </div>
    <div className="col-12 col-lg-5 wm-composer-preview"><div className="wm-preview-head"><div><strong>Message preview</strong><small>{audience.label} · {audience.count.toLocaleString("en-KE")} recipients</small></div><span className="wm-sim">SIMULATED</span></div>
      <div className="wm-preview-phone"><div className="wm-preview-top"><span className="wm-preview-dot" /><span>WORKMO</span><span className="wm-preview-time">09:42</span></div><div className="wm-preview-channel">{channels.length ? channels.map((c) => <button key={c} className={previewChannel === c ? "is-active" : ""} onClick={() => setPreviewChannel(c)}><i className={`bi ${CHANNEL_ICON[c]}`} />{CHANNEL_LABEL[c]}</button>) : <span>Select a channel</span>}</div>
        <div className="wm-preview-bubble"><div className="wm-preview-sender">WORKMO · {previewChannel === "email" ? watch("subject") : CHANNEL_LABEL[previewChannel]}</div><p>{body || "Your message preview appears here."}</p><span>{previewChannel === "whatsapp" ? "Delivered ✓✓" : previewChannel === "sms" ? "Sent" : previewChannel === "email" ? "Inbox" : "In-app inbox"}</span></div>
        <div className="wm-preview-footer"><span><i className="bi bi-shield-check" /> Consent-aware</span><span>Reply STOP to opt out</span></div></div>
      <div className="wm-preview-facts"><div><strong>{consentCount}</strong><small>consented sample</small></div><div><strong>{channels.length}</strong><small>channels</small></div><div><strong>{kes(cost)}</strong><small>est. cost</small></div></div>
      <button className="btn wm-btn-ghost btn-sm w-100" onClick={() => nav.open({ dialog: "audience", subject: audienceId })}><i className="bi bi-people me-1" /> Preview audience & consent</button>
    </div></div>
  </section>;
}

function BroadcastsSection() {
  const { cd, can } = useComms(); const nav = useCommsNav(); const { flash } = useFlash(); const [q, setQ] = useState(""); const [status, setStatus] = useState("all");
  const rows = cd.broadcasts.filter((b) => (status === "all" || b.status === status) && `${b.name} ${b.id} ${audienceFor(b.audience).label}`.toLowerCase().includes(q.toLowerCase()));
  const columns: ColumnDef<Broadcast>[] = [
    { id: "name", accessorKey: "name", header: "Broadcast", cell: ({ row }) => <span className="wm-person-cell"><span className={`wm-broadcast-mark wm-broadcast-mark--${row.original.priority === "high" ? "high" : "normal"}`}><i className={`bi ${row.original.priority === "high" ? "bi-lightning-charge-fill" : "bi-megaphone"}`} /></span><span><strong>{row.original.name}</strong><small>{row.original.id} · {audienceFor(row.original.audience).label}</small></span></span> },
    { id: "channels", header: "Channels", cell: ({ row }) => <span className="wm-channel-stack">{row.original.channels.map((c) => <ChannelPill key={c} channel={c} small />)}</span> },
    { id: "recipients", accessorKey: "recipientCount", header: "Recipients", cell: ({ row }) => <span className="wm-num fw-semibold">{row.original.recipientCount.toLocaleString("en-KE")}</span> },
    { id: "delivery", header: "Delivery", cell: ({ row }) => <span className="wm-delivery-cell"><span className="wm-delivery-track"><span style={{ width: `${row.original.recipientCount ? Math.round((row.original.delivered / row.original.recipientCount) * 100) : 0}%` }} /></span><small>{row.original.recipientCount ? Math.round((row.original.delivered / row.original.recipientCount) * 100) : 0}%</small></span> },
    { id: "status", accessorKey: "status", header: "Status", cell: ({ row }) => <BroadcastBadge status={row.original.status} /> },
    { id: "sentAt", accessorKey: "sentAt", header: "Sent", cell: ({ row }) => <span className="wm-muted">{row.original.sentAt ? fmtDate(row.original.sentAt) : row.original.scheduledAt ? `Sched. ${fmtDate(row.original.scheduledAt)}` : "—"}</span> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row }) => <ActionsMenu label={`Actions for ${row.original.name}`} items={[
      { icon: "bi-eye", label: "Open broadcast", onClick: () => nav.open({ broadcast: row.original.id }) },
      { icon: "bi-copy", label: "Duplicate", show: can.broadcast, onClick: () => nav.open({ confirm: `duplicate:${row.original.id}` }) },
      { icon: "bi-pause-circle", label: "Pause broadcast", show: can.broadcast && row.original.status !== "draft" && row.original.status !== "sent", onClick: () => nav.open({ confirm: `pause:${row.original.id}` }) },
      { icon: "bi-play-circle", label: "Resume broadcast", show: can.broadcast && row.original.status === "paused", onClick: () => nav.open({ confirm: `resume:${row.original.id}` }) },
      { icon: "bi-arrow-clockwise", label: "Retry failed receipts", show: can.broadcast && row.original.status === "failed", onClick: () => nav.open({ confirm: `retry:${row.original.id}` }) },
      { icon: "bi-trash3", label: "Delete draft", danger: true, show: can.broadcast && row.original.status === "draft", onClick: () => nav.open({ confirm: `delete:${row.original.id}` }) },
    ]} /> },
  ];
  return <SectionCard id="wm-broadcasts" title="Broadcasts" icon="bi-megaphone" sub="Every send, schedule and pause. Open a broadcast for recipients, replies and delivery evidence."
    actions={<div className="wm-comms-filters"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search broadcasts..." aria-label="Search broadcasts" /></label><select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Broadcast status filter"><option value="all">All statuses</option><option value="sent">Sent</option><option value="scheduled">Scheduled</option><option value="draft">Draft</option><option value="paused">Paused</option><option value="failed">Failed</option></select></div>} bodyClass="p-0">
    <CommsTable data={rows} columns={columns} onRow={(b) => nav.open({ broadcast: b.id })} label="Broadcast history" flash={flash}
      mobile={(b) => <div className="wm-comms-mobile-main"><button onClick={() => nav.open({ broadcast: b.id })}><RecipientCell name={b.name} sub={`${b.id} · ${audienceFor(b.audience).label}`} /><BroadcastBadge status={b.status} /><small>{b.recipientCount.toLocaleString("en-KE")} recipients · {b.channels.map((c) => CHANNEL_LABEL[c]).join(", ")}</small></button><ActionsMenu label={`Actions for ${b.name}`} items={[{ icon: "bi-eye", label: "Open broadcast", onClick: () => nav.open({ broadcast: b.id }) }, { icon: "bi-copy", label: "Duplicate", show: can.broadcast, onClick: () => nav.open({ confirm: `duplicate:${b.id}` }) }, { icon: "bi-trash3", label: "Delete draft", danger: true, show: can.broadcast && b.status === "draft", onClick: () => nav.open({ confirm: `delete:${b.id}` }) }]} /></div>} />
  </SectionCard>;
}

function ThreadsSection() {
  const { cd, actions } = useComms(); const nav = useCommsNav(); const toast = useToast(); const [q, setQ] = useState(""); const [reply, setReply] = useState(""); const [channel, setChannel] = useState<CommChannel>("whatsapp");
  const threads = cd.threads.filter((t) => `${t.contactName} ${t.subject} ${t.region}`.toLowerCase().includes(q.toLowerCase()));
  const search = useCommsSearch(); const selectedId = search.thread ?? threads[0]?.id; const selected = cd.threads.find((t) => t.id === selectedId) ?? threads[0];
  useEffect(() => { if (selected) actions.markThreadRead(selected.id); }, [selected?.id]);
  if (!selected) return <SectionCard id="wm-threads" title="1:1 conversations" icon="bi-chat-left-text"><Empty icon="bi-chat" title="No conversations" sub="New threads appear when a member replies." /></SectionCard>;
  const send = () => { if (!reply.trim()) { toast.push({ tone: "warning", title: "Write a reply first" }); return; } if (actions.sendMessage(selected.id, reply, channel, "Direct admin reply in AD-13")) { toast.push({ tone: "success", title: "Reply queued", msg: `${selected.contactName} · ${CHANNEL_LABEL[channel]} · SIMULATED delivery` }); setReply(""); } };
  const quick = ["Noted. I'll check and update you today.", "Please upload the document in your WORKMO dashboard.", "Your request has been escalated to the assigned team.", "Thank you — your case is now in review."];
  return <SectionCard id="wm-threads" title="1:1 conversations" icon="bi-chat-left-text" sub="Any client, recruiter, employer or team member. One thread, one channel, one audit trail."
    actions={<div className="wm-comms-filters"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search threads..." aria-label="Search conversations" /></label><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ thread: selected.id, tab: "evidence" })}><i className="bi bi-arrows-fullscreen me-1" /> Evidence</button></div>} bodyClass="p-0">
    <div className="wm-thread-layout"><div className="wm-thread-list wm-scroll">{threads.map((t) => <button key={t.id} className={`wm-thread-row ${selected.id === t.id ? "is-selected" : ""}`} onClick={() => nav.open({ thread: t.id })}>
      <Avatar name={t.contactName} size="sm" /><span><strong>{t.contactName}{t.unread > 0 && <em className="wm-unread-count">{t.unread}</em>}</strong><small>{t.subject} · {t.contactRole}</small><small>{t.messages.at(-1)?.body.slice(0, 62)}…</small></span><span className="wm-thread-meta"><ChannelPill channel={t.channel} small /><small>{relativeTime(t.lastAt)}</small></span>
    </button>)}</div>
      <div className="wm-thread-panel"><div className="wm-thread-panel-head"><div><Avatar name={selected.contactName} /><span><strong>{selected.contactName}</strong><small>{selected.contactRole} · {selected.county}, {selected.region} · {selected.phone}</small></span></div><div className="wm-thread-actions"><button className={`wm-icon-btn wm-mini-btn ${selected.pinned ? "is-on" : ""}`} title="Pin thread" aria-label="Pin thread" onClick={() => { actions.pinThread(selected.id); toast.push({ tone: "info", title: selected.pinned ? "Thread unpinned" : "Thread pinned" }); }}><i className="bi bi-pin-angle" /></button><button className="wm-icon-btn wm-mini-btn" title="Archive thread" aria-label="Archive thread" onClick={() => nav.open({ confirm: `archive-thread:${selected.id}` })}><i className="bi bi-archive" /></button><button className="wm-icon-btn wm-mini-btn" title="Thread evidence" aria-label="Thread evidence" onClick={() => nav.open({ thread: selected.id, tab: "evidence" })}><i className="bi bi-journal-check" /></button></div></div>
        <div className="wm-thread-messages wm-scroll">{selected.messages.map((m) => <div key={m.id} className={`wm-message wm-message--${m.direction}`}><div className="wm-message-bubble"><div className="wm-message-meta"><span>{m.sender}</span><span>{fmtDateTime(m.at)} · {CHANNEL_LABEL[m.channel]}</span></div><p>{m.body}</p><div className="wm-message-status"><i className={`bi ${m.status === "read" ? "bi-check2-all" : m.status === "delivered" ? "bi-check2" : "bi-send"}`} />{m.status}</div></div></div>)}</div>
        <div className="wm-quick-replies">{quick.map((q) => <button key={q} onClick={() => setReply(q)}>{q}</button>)}</div>
        <div className="wm-thread-compose"><select className="form-select" value={channel} onChange={(e) => setChannel(e.target.value as CommChannel)} aria-label="Reply channel">{(Object.keys(CHANNEL_LABEL) as CommChannel[]).map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}</select><textarea rows={2} className="form-control" value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Reply to ${selected.contactName}…`} /><button className="btn wm-btn-primary btn-sm" onClick={send}><i className="bi bi-send" /></button></div>
      </div></div>
  </SectionCard>;
}

function TemplatesSection() {
  const { cd, can, actions } = useComms(); const nav = useCommsNav(); const toast = useToast(); const { emit } = useFlash(); const [q, setQ] = useState(""); const [category, setCategory] = useState("all");
  const categories = ["all", "payment", "documents", "sos", "jobs", "commission", "welcome", "verification", "policy"];
  const rows = cd.templates.filter((t) => (category === "all" || t.category === category) && `${t.name} ${t.description}`.toLowerCase().includes(q.toLowerCase()));
  const copy = (id: string) => { const t = actions.duplicateTemplate(id, "Prepare a localised variant for the same audience"); if (t) { emit(t.id, "wm-flash-approved"); toast.push({ tone: "success", title: "Draft copy created", msg: t.name }); } };
  return <SectionCard id="wm-templates" title="Template library" icon="bi-chat-square-text" sub="Payment, documents, SOS, jobs, commission and policy messages — controlled per channel."
    actions={<div className="wm-comms-filters"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates..." aria-label="Search templates" /></label><select className="form-select form-select-sm" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Template category filter"><option value="all">All categories</option>{categories.filter((c) => c !== "all").map((c) => <option key={c} value={c}>{c}</option>)}</select></div>} bodyClass="wm-card-body">
    <div className="row g-3">{rows.map((t) => <div className="col-12 col-md-6 col-xxl-3" key={t.id}><div className="wm-template-card">
      <div className="wm-template-top"><span className={`wm-template-icon wm-template-icon--${t.category}`}><i className={`bi ${t.category === "sos" ? "bi-exclamation-octagon" : t.category === "payment" || t.category === "commission" ? "bi-cash-coin" : t.category === "documents" || t.category === "verification" ? "bi-file-earmark-check" : t.category === "jobs" ? "bi-briefcase" : "bi-chat-square-text"}`} /></span><ChannelPill channel={t.channel} small /><StatusBadge meta={{ label: t.status, cls: t.status === "active" ? "wm-badge--green" : t.status === "draft" ? "wm-badge--gold" : "wm-badge--slate" }} /></div>
      <strong>{t.name}</strong><p>{t.description}</p><div className="wm-template-fields">{t.mergeFields.slice(0, 4).map((f) => <code key={f}>{`{{${f}}}`}</code>)}</div>
      <div className="wm-template-foot"><span>{t.owner} · {fmtDate(t.updatedAt)}</span><div><button className="wm-icon-btn wm-mini-btn" aria-label={`Preview ${t.name}`} onClick={() => nav.open({ template: t.id })}><i className="bi bi-eye" /></button>{can.templates && <ActionsMenu label={`Template actions for ${t.name}`} items={[{ icon: "bi-pencil-square", label: "Edit template", onClick: () => nav.open({ dialog: "template-editor", subject: t.id }) }, { icon: "bi-copy", label: "Duplicate", onClick: () => copy(t.id) }, { icon: "bi-archive", label: "Archive", show: t.status !== "archived", onClick: () => nav.open({ confirm: `archive-template:${t.id}` }) }]} />}</div></div>
    </div></div>)}</div>
    {!rows.length && <Empty icon="bi-chat-square" title="No templates match" sub="Try another category or clear the search." />}
  </SectionCard>;
}

function CampaignsSection() {
  const { cd, can } = useComms(); const nav = useCommsNav();
  return <SectionCard id="wm-campaigns" title="Campaign sequences" icon="bi-signpost-split" sub="Multi-message journeys with scheduled steps, replies and conversion. Launch or pause without editing the audience."
    actions={<span className="wm-badge wm-badge--slate">{cd.campaigns.filter((c) => c.status === "active").length} active</span>} bodyClass="wm-card-body">
    <div className="row g-3">{cd.campaigns.map((c) => <div className="col-12 col-md-6 col-xxl-4" key={c.id}><div className="wm-campaign-card">
      <div className="wm-campaign-top"><span className={`wm-campaign-status wm-campaign-status--${c.status}`}>{c.status}</span><span className="wm-campaign-steps">{c.steps.length} steps</span></div><strong>{c.name}</strong><p>{c.description}</p>
      <div className="wm-campaign-metrics"><div><strong>{c.replyRate}%</strong><small>reply rate</small></div><div><strong>{c.conversion}%</strong><small>conversion</small></div><div><strong>{c.nextStepAt ? relativeTime(c.nextStepAt) : "—"}</strong><small>next step</small></div></div>
      <div className="wm-campaign-progress"><span style={{ width: `${c.status === "completed" ? 100 : c.status === "draft" ? 0 : Math.round(c.replyRate * 0.7 + 12)}%` }} /></div>
      <div className="wm-campaign-foot"><span>{audienceFor(c.audience).label}</span><div><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ campaign: c.id })}>View</button>{can.campaigns && (c.status === "active" ? <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `pause-campaign:${c.id}` })}>Pause</button> : <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `launch-campaign:${c.id}` })}>Launch</button>)}</div></div>
    </div></div>)}</div>
  </SectionCard>;
}

function SettingsSection() {
  const { cd, can } = useComms(); const nav = useCommsNav(); if (!can.settings) return null;
  const s = cd.settings;
  return <SectionCard id="wm-settings" title="Quiet hours, limits & fallback" icon="bi-clock-history" sub="Compliance controls for every channel. Changes are reasoned, 2FA-gated and audit-logged."
    actions={<button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "settings" })}><i className="bi bi-sliders me-1" /> Edit controls</button>} bodyClass="wm-card-body">
    <div className="row g-3"><div className="col-12 col-md-6 col-xl-3"><div className="wm-setting-card"><i className="bi bi-moon-stars" /><strong>{s.quietStart}–{s.quietEnd}</strong><small>Quiet hours · EAT</small></div></div>
      <div className="col-12 col-md-6 col-xl-3"><div className="wm-setting-card"><i className="bi bi-speedometer2" /><strong>{s.dailyCap.toLocaleString("en-KE")}</strong><small>Daily org cap</small></div></div>
      <div className="col-12 col-md-6 col-xl-3"><div className="wm-setting-card"><i className="bi bi-person-badge" /><strong>{s.perRecipientCap} / day</strong><small>Per-recipient cap</small></div></div>
      <div className="col-12 col-md-6 col-xl-3"><div className="wm-setting-card"><i className="bi bi-shield-check" /><strong>{s.consentRequired ? "Required" : "Off"}</strong><small>Consent before send</small></div></div></div>
    <div className="wm-fallback-strip"><span>Fallback chain</span>{s.fallbackChain.map((c, i) => <span key={c} className="wm-fallback-item">{i > 0 && <i className="bi bi-arrow-right" />}{CHANNEL_LABEL[c]}</span>)}<span className="wm-fallback-note">Push → SMS → in-app · no repeated channel within 10 min</span></div>
    <div className="wm-setting-costs">{CHANNELS.map((c) => <span key={c.id}><i className={`bi ${c.icon}`} />{c.label} <strong>{c.id === "inapp" ? "Free" : kes(c.id === "sms" ? s.costPerSms : c.id === "whatsapp" ? s.costPerWhatsApp : s.costPerEmail)}</strong></span>)}<span className="ms-auto"><i className="bi bi-envelope-at" />{s.emailFrom} · <i className="bi bi-whatsapp ms-1" />{s.whatsappNumber}</span></div>
  </SectionCard>;
}

function DeliverySection() {
  const { cd, can } = useComms(); const { db } = useData(); const nav = useCommsNav(); const { flash } = useFlash();
  const [q, setQ] = useState(""); const [status, setStatus] = useState("all");
  if (!can.audit) return null;
  const latest = cd.broadcasts.find((b) => b.status === "sent" || b.status === "failed") ?? cd.broadcasts[0];
  const receipts = cd.receipts.filter((r) => r.broadcastId === latest?.id);
  const filtered = cd.receipts.filter((r) => (status === "all" || r.status === status) && `${r.recipientName} ${r.id} ${r.recipientId}`.toLowerCase().includes(q.toLowerCase()));
  const counts = ["read", "delivered", "sent", "fallback", "failed"].map((s) => ({ status: s, count: receipts.filter((r) => r.status === s).length }));
  const audit = [...COMMS_AUDIT, ...db.audit].filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i).filter((a) => /^(broadcast\.|template\.|campaign\.|quiet-hours\.|thread\.|delivery\.|comms\.)/.test(a.action)).sort((a, b) => b.at.localeCompare(a.at));
  const columns: ColumnDef<DeliveryReceipt>[] = [
    { id: "receipt", accessorKey: "id", header: "Receipt", cell: ({ row }) => <span className="wm-code">{row.original.id}<small className="d-block">{row.original.ref}</small></span> },
    { id: "recipient", header: "Recipient", cell: ({ row }) => <RecipientCell name={row.original.recipientName} sub={`${row.original.recipientId} · ${row.original.channel}`} /> },
    { id: "channel", header: "Channel", cell: ({ row }) => <ChannelPill channel={row.original.channel} small /> },
    { id: "status", accessorKey: "status", header: "Status", cell: ({ row }) => <ReceiptBadge status={row.original.status} /> },
    { id: "attempts", accessorKey: "attempts", header: "Attempts", cell: ({ row }) => <span className="wm-num">{row.original.attempts}</span> },
    { id: "at", accessorKey: "at", header: "At", cell: ({ row }) => <span className="wm-muted">{fmtDateTime(row.original.at)}</span> },
  ];
  return <SectionCard id="wm-delivery" title="Delivery proofs & audit" icon="bi-patch-check" sub="Per-recipient receipts, fallback attempts and immutable delivery events. Export a signed evidence pack."
    actions={<div className="wm-comms-filters"><label className="wm-filter-search"><i className="bi bi-search" /><input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search receipts..." aria-label="Search delivery receipts" /></label><select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Receipt status filter"><option value="all">All receipts</option><option value="read">Read</option><option value="delivered">Delivered</option><option value="sent">Sent</option><option value="fallback">Fallback</option><option value="failed">Failed</option></select><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "export", subject: latest?.id })}><i className="bi bi-download me-1" /> Export proofs</button></div>} bodyClass="p-0">
    <div className="row g-0"><div className="col-12 col-lg-5 wm-delivery-chart"><div className="wm-delivery-chart-head"><strong>{latest?.name ?? "Latest broadcast"}</strong><span>{receipts.length} sample receipts · {latest?.id}</span></div>
      <div className="wm-delivery-chart-canvas"><ResponsiveContainer width="100%" height={190}><BarChart data={counts} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} /><XAxis dataKey="status" tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: cssVar("--surface-1"), border: `1px solid ${cssVar("--border-subtle")}`, borderRadius: 8, fontSize: "0.78rem" }} /><Bar dataKey="count" radius={[4, 4, 0, 0]} fill={cssVar("--brand-primary")} /></BarChart></ResponsiveContainer></div>
      <div className="wm-delivery-audit"><strong>Recent audit</strong>{audit.slice(0, 5).map((a) => <button key={a.id} onClick={() => nav.open({ dialog: "audit", subject: a.id })}><i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.actor} · {fmtDateTime(a.at)}</small></span><i className="bi bi-chevron-right" /></button>)}</div></div>
      <div className="col-12 col-lg-7 wm-delivery-table"><CommsTable data={filtered.slice(0, 24)} columns={columns} onRow={(r) => nav.open({ receipt: r.id })} label="Delivery receipts" flash={flash}
        mobile={(r) => <div className="wm-comms-mobile-main"><button onClick={() => nav.open({ receipt: r.id })}><RecipientCell name={r.recipientName} sub={`${r.id} · ${r.channel}`} /><ReceiptBadge status={r.status} /><small>{r.attempts} attempts · {fmtDateTime(r.at)}</small></button></div>} pageSize={8} /></div></div>
  </SectionCard>;
}
