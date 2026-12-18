/** AD-13 URL-addressable comms drawers, wizards and guarded sends. */
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { COSIGNERS, DEMO_2FA } from "@/admin-dashboard/data/mock";
import {
  COMMS_AUDIT, RECIPIENTS, audienceFor, channelCost, recipientsFor,
} from "@/admin-dashboard/data/comms";
import type { AudienceId, CommChannel } from "@/admin-dashboard/data/comms";
import { fmtDate, fmtDateTime, kes, maskPhone } from "@/admin-dashboard/lib/format";
import { useComms, useCommsNav, useCommsSearch } from "@/admin-dashboard/state/comms";
import type { BroadcastInput } from "@/admin-dashboard/state/comms";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { ActionsMenu, Avatar, ConfirmFlow, Drawer, Empty, Modal, useToast } from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { BroadcastBadge, ChannelPill, CHANNEL_LABEL, ReceiptBadge, RecipientCell } from "./comms-shared";

export default function CommsOverlays() {
  return <><BroadcastDrawer /><ThreadDrawer /><TemplateDrawer /><CampaignDrawer /><ReceiptDrawer /><TemplateEditor /><SettingsDialog /><ExportDialog /><AudienceDialog /><TestSendDialog /><SendDialog /><AuditDialog /><ConfirmHost /></>;
}
const signers = (actor: string) => COSIGNERS.filter((c) => c.name !== actor);
function DrawerHead({ icon, title, sub, onClose }: { icon: ReactNode; title: string; sub: string; onClose: () => void }) {
  return <div className="wm-comms-drawer-head"><div>{icon}</div><div><h2>{title}</h2><span>{sub}</span></div><button className="btn-close ms-auto" onClick={onClose} aria-label="Close drawer" /></div>;
}
function useView(entity: string | undefined, id: string | undefined) {
  const { actions } = useComms(); const seen = useRef("");
  useEffect(() => { if (entity && id && seen.current !== id) { seen.current = id; actions.logView(entity, id); } }, [entity, id]);
}

function BroadcastDrawer() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can } = useComms();
  const b = cd.broadcasts.find((x) => x.id === s.broadcast); const tab = s.tab ?? "overview"; const template = cd.templates.find((t) => t.id === b?.templateId);
  const receipts = cd.receipts.filter((r) => r.broadcastId === b?.id);
  useView(b?.name, b?.id);
  if (!b) return null;
  const actionsMenu = can.broadcast ? <ActionsMenu label={`Actions for ${b.name}`} items={[
    { icon: "bi-copy", label: "Duplicate", onClick: () => nav.open({ confirm: `duplicate:${b.id}` }) },
    { icon: "bi-pause-circle", label: "Pause", show: b.status !== "draft" && b.status !== "sent", onClick: () => nav.open({ confirm: `pause:${b.id}` }) },
    { icon: "bi-play-circle", label: "Resume", show: b.status === "paused", onClick: () => nav.open({ confirm: `resume:${b.id}` }) },
    { icon: "bi-arrow-clockwise", label: "Retry failures", show: b.status === "failed", onClick: () => nav.open({ confirm: `retry:${b.id}` }) },
    { icon: "bi-download", label: "Export receipts", show: can.audit, onClick: () => nav.open({ dialog: "export", subject: b.id }) },
    { icon: "bi-trash3", label: "Delete draft", danger: true, show: b.status === "draft", onClick: () => nav.open({ confirm: `delete:${b.id}` }) },
  ]} /> : null;
  return <Drawer open onClose={nav.close} large label={`Broadcast ${b.name}`}
    footer={<div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: b.id })}><i className="bi bi-download me-1" /> Delivery proofs</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "test" })}><i className="bi bi-send me-1" /> Test send</button>{actionsMenu}</div>}>
    <div className="wm-drawer-head"><DrawerHead icon={<span className={`wm-broadcast-mark wm-broadcast-mark--${b.priority === "high" ? "high" : "normal"}`}><i className="bi bi-megaphone" /></span>} title={b.name} sub={`${b.id} · ${audienceFor(b.audience).label} · ${fmtDateTime(b.createdAt)}`} onClose={nav.close} />
      <div className="wm-evidence-meta mt-2"><BroadcastBadge status={b.status} /><span>{b.channels.map((c) => CHANNEL_LABEL[c]).join(" + ")}</span>{b.priority === "high" && <span className="wm-badge wm-badge--gold"><i className="bi bi-lightning-charge-fill" /> High priority</span>}<span className="wm-sim">SIMULATED</span></div>
      <div className="wm-tabs mt-3" role="tablist" aria-label="Broadcast detail">{[["overview", "Overview"], ["recipients", "Recipients"], ["replies", "Replies"], ["audit", "Audit"]].map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={`wm-tab ${tab === id ? "is-active" : ""}`} onClick={() => nav.tab(id)}>{label}</button>)}</div></div>
    <div className="wm-drawer-body wm-scroll">
      {tab === "overview" && <><div className="wm-drawer-stats"><div><strong>{b.recipientCount.toLocaleString("en-KE")}</strong><small>audience</small></div><div><strong>{b.delivered.toLocaleString("en-KE")}</strong><small>delivered</small></div><div><strong>{kes(b.costKes)}</strong><small>est. cost</small></div></div>
        <div className="wm-paper-preview"><div className="wm-paper-preview-head">{template?.name ?? "Template"} <ChannelPill channel={b.channels[0]!} small /></div><strong>{b.subject}</strong><p>{b.body}</p><small>{b.createdBy} · {b.sentAt ? fmtDateTime(b.sentAt) : b.scheduledAt ? `Scheduled ${fmtDateTime(b.scheduledAt)}` : "Not sent"}</small></div>
        <dl className="wm-def mt-3"><dt>Template</dt><dd>{template?.name ?? "Archived template"}</dd><dt>Audience</dt><dd>{audienceFor(b.audience).label} · {b.recipientCount.toLocaleString("en-KE")}</dd><dt>Channels</dt><dd>{b.channels.map((c) => CHANNEL_LABEL[c]).join(" · ")}</dd><dt>Quiet hours</dt><dd>{b.quietHours ? "Applied · hold until 07:00 EAT" : "Not applied"}</dd><dt>Replies</dt><dd>{b.replied} replies · {b.failed} failed</dd></dl></>}
      {tab === "recipients" && <div className="wm-receipts-list">{receipts.length ? receipts.map((r) => <button key={r.id} className="wm-receipt-row" onClick={() => nav.open({ receipt: r.id })}><RecipientCell name={r.recipientName} sub={`${r.id} · ${CHANNEL_LABEL[r.channel]}`} /><ReceiptBadge status={r.status} /><i className="bi bi-chevron-right" /></button>) : <Empty icon="bi-hourglass-split" title="No receipts yet" sub="Receipts are created when the broadcast is sent (SIMULATED)." />}</div>}
      {tab === "replies" && <div className="wm-reply-list">{receipts.filter((r) => r.status === "read").slice(0, 8).map((r) => <div key={r.id} className="wm-reply-row"><Avatar name={r.recipientName} size="sm" /><div><strong>{r.recipientName}</strong><p>“Received, thank you. I'll follow the next step.”</p><small>{fmtDateTime(r.at)} · {CHANNEL_LABEL[r.channel]}</small></div></div>)}{!receipts.some((r) => r.status === "read") && <Empty icon="bi-chat" title="No replies recorded" sub="Replies appear here as recipients respond in the simulation." />}</div>}
      {tab === "audit" && <CommsAudit ids={[b.id]} entity={b.name} />}
    </div>
  </Drawer>;
}

function ThreadDrawer() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd } = useComms(); const t = cd.threads.find((x) => x.id === s.thread);
  if (!t || s.tab !== "evidence") return null;
  return <Drawer open onClose={nav.close} large label={`Thread ${t.contactName}`}
    footer={<div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: t.id })}><i className="bi bi-download me-1" /> Export thread</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `archive-thread:${t.id}` })}><i className="bi bi-archive me-1" /> Archive</button></div>}>
    <div className="wm-drawer-head"><DrawerHead icon={<Avatar name={t.contactName} size="lg" />} title={t.contactName} sub={`${t.contactRole} · ${t.county}, ${t.region} · ${maskPhone(t.phone)}`} onClose={nav.close} /><div className="wm-tabs mt-3">{(s.tab === "evidence" ? <button className="wm-tab is-active" onClick={() => nav.tab("evidence")}>Evidence</button> : <button className="wm-tab is-active">Conversation</button>)}</div></div>
    <div className="wm-drawer-body wm-scroll"><div className="wm-thread-messages wm-thread-messages--drawer">{t.messages.map((m) => <div key={m.id} className={`wm-message wm-message--${m.direction}`}><div className="wm-message-bubble"><div className="wm-message-meta"><span>{m.sender}</span><span>{fmtDateTime(m.at)} · {CHANNEL_LABEL[m.channel]}</span></div><p>{m.body}</p><div className="wm-message-status"><i className={`bi ${m.status === "read" ? "bi-check2-all" : m.status === "delivered" ? "bi-check2" : "bi-send"}`} />{m.status}</div></div></div>)}</div>{s.tab === "evidence" && <CommsAudit ids={[t.id]} entity={t.contactName} />}</div>
  </Drawer>;
}

function TemplateDrawer() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can } = useComms(); const t = cd.templates.find((x) => x.id === s.template);
  if (!t) return null;
  return <Drawer open onClose={nav.close} label={`Template ${t.name}`} footer={can.templates ? <div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "template-editor", subject: t.id })}><i className="bi bi-pencil-square me-1" /> Edit template</button><button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `duplicate-template:${t.id}` })}><i className="bi bi-copy me-1" /> Duplicate</button></div> : undefined}>
    <div className="wm-drawer-head"><DrawerHead icon={<span className={`wm-template-icon wm-template-icon--${t.category}`}><i className="bi bi-chat-square-text" /></span>} title={t.name} sub={`${t.id} · ${t.channel} · ${t.owner}`} onClose={nav.close} /><div className="wm-evidence-meta mt-2"><StatusBadgeMeta status={t.status} /><ChannelPill channel={t.channel} small /></div></div>
    <div className="wm-drawer-body wm-scroll"><div className="wm-paper-preview"><div className="wm-paper-preview-head">{t.subject ?? t.name}<ChannelPill channel={t.channel} small /></div><p>{t.body}</p><small>{t.description} · updated {fmtDateTime(t.updatedAt)}</small></div><h3 className="wm-drawer-subtitle mt-3">Merge fields</h3><div className="wm-template-fields">{t.mergeFields.map((f) => <code key={f}>{`{{${f}}}`}</code>)}</div><div className="wm-context-note"><i className="bi bi-info-circle" />Template edits create a new controlled version. Existing sends and receipts retain the version they were sent with.</div></div>
  </Drawer>;
}
function StatusBadgeMeta({ status }: { status: string }) { return <span className={`wm-badge ${status === "active" ? "wm-badge--green" : status === "draft" ? "wm-badge--gold" : "wm-badge--slate"}`}>{status}</span>; }

function CampaignDrawer() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can } = useComms(); const c = cd.campaigns.find((x) => x.id === s.campaign);
  if (!c) return null;
  return <Drawer open onClose={nav.close} large label={`Campaign ${c.name}`} footer={<div className="wm-drawer-actions">{can.campaigns && (c.status === "active" ? <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `pause-campaign:${c.id}` })}><i className="bi bi-pause-circle me-1" /> Pause campaign</button> : <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `launch-campaign:${c.id}` })}><i className="bi bi-play-circle me-1" /> Launch campaign</button>)}<button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "export", subject: c.id })}><i className="bi bi-download me-1" /> Export campaign</button></div>}>
    <div className="wm-drawer-head"><DrawerHead icon={<span className="wm-campaign-mark"><i className="bi bi-signpost-split" /></span>} title={c.name} sub={`${c.id} · ${audienceFor(c.audience).label} · ${c.steps.length} steps`} onClose={nav.close} /><div className="wm-evidence-meta mt-2"><span className={`wm-badge wm-badge--${c.status === "active" ? "green" : c.status === "paused" ? "gold" : c.status === "completed" ? "blue" : "slate"}`}>{c.status}</span><span>{c.replyRate}% reply rate</span><span>{c.conversion}% conversion</span></div></div>
    <div className="wm-drawer-body wm-scroll"><p className="wm-drawer-copy">{c.description}</p><div className="wm-campaign-metrics"><div><strong>{c.replyRate}%</strong><small>reply rate</small></div><div><strong>{c.conversion}%</strong><small>conversion</small></div><div><strong>{c.nextStepAt ? fmtDate(c.nextStepAt) : "—"}</strong><small>next step</small></div></div>
      <h3 className="wm-drawer-subtitle mt-3">Sequence steps</h3><div className="wm-sequence-list">{c.steps.map((step, i) => <div key={step.name} className="wm-sequence-step"><span className={`wm-sequence-dot ${step.sent ? "is-done" : ""}`}>{step.sent ? <i className="bi bi-check-lg" /> : i + 1}</span><div><strong>{step.name}</strong><small>{step.offset} · {CHANNEL_LABEL[step.channel]} · {step.sent} sent / {step.delivered} delivered / {step.replies} replies</small></div><span className="wm-sequence-rate">{step.sent ? Math.round((step.delivered / step.sent) * 100) : 0}%</span></div>)}</div>
      <div className="wm-context-note"><i className="bi bi-info-circle" />Launching a campaign creates a new audit event. Delivery remains SIMULATED.</div><CommsAudit ids={[c.id]} entity={c.name} /></div>
  </Drawer>;
}

function ReceiptDrawer() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can } = useComms(); const r = cd.receipts.find((x) => x.id === s.receipt); const b = cd.broadcasts.find((x) => x.id === r?.broadcastId);
  if (!r) return null;
  return <Drawer open onClose={nav.close} label={`Delivery receipt ${r.id}`} footer={can.audit ? <div className="wm-drawer-actions"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: r.broadcastId })}><i className="bi bi-download me-1" /> Export receipts</button></div> : undefined}>
    <div className="wm-drawer-head"><DrawerHead icon={<span className="wm-receipt-mark"><i className="bi bi-patch-check" /></span>} title={r.recipientName} sub={`${r.id} · ${r.broadcastId}`} onClose={nav.close} /><div className="wm-evidence-meta mt-2"><ReceiptBadge status={r.status} /><ChannelPill channel={r.channel} small /><span className="wm-sim">SIMULATED</span></div></div>
    <div className="wm-drawer-body wm-scroll"><dl className="wm-def"><dt>Broadcast</dt><dd>{b?.name ?? r.broadcastId}</dd><dt>Recipient</dt><dd>{r.recipientName} · {r.recipientId}</dd><dt>Channel</dt><dd>{CHANNEL_LABEL[r.channel]}</dd><dt>Provider ref</dt><dd className="wm-code">{r.ref}</dd><dt>Attempts</dt><dd>{r.attempts}</dd><dt>Timestamp</dt><dd>{fmtDateTime(r.at)} EAT</dd>{r.error && <><dt>Error</dt><dd className="text-danger">{r.error}</dd></>}</dl>
      <div className="wm-context-note"><i className="bi bi-shield-check" />Receipts are generated locally in this Phase 1 simulation. Production providers return signed delivery webhooks.</div>{can.audit && <button className="btn wm-btn-ghost btn-sm mt-2" onClick={() => nav.open({ dialog: "audit", subject: r.id })}><i className="bi bi-journal-check me-1" /> View audit</button>}<CommsAudit ids={[r.id, r.broadcastId]} entity={r.recipientName} /></div>
  </Drawer>;
}

const templateSchema = z.object({
  name: z.string().trim().min(3, "Template name required."), category: z.enum(["payment", "documents", "sos", "jobs", "commission", "welcome", "verification", "policy"]),
  channel: z.enum(["inapp", "sms", "whatsapp", "email"]), subject: z.string(), description: z.string().trim().min(10, "Describe the template."), body: z.string().trim().min(20, "Add the message body."),
  status: z.enum(["active", "draft", "archived"]), reason: z.string().trim().min(8, "Give a change reason."), code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021."), signer: z.string().min(1, "Select a second approver."),
});
type TemplateForm = z.infer<typeof templateSchema>;
function TemplateEditor() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, actions } = useComms(); const { account } = useRole(); const toast = useToast(); const open = s.dialog === "template-editor";
  const t = cd.templates.find((x) => x.id === s.subject);
  const form = useForm<TemplateForm>({ resolver: zodResolver(templateSchema), defaultValues: { name: "", category: "jobs", channel: "sms", subject: "", description: "", body: "", status: "draft", reason: "", code: "", signer: "" } });
  const { register, reset, handleSubmit, setValue, formState: { errors } } = form;
  useEffect(() => { if (open) { const fields = t ? { name: t.name, category: t.category, channel: t.channel, subject: t.subject ?? "", description: t.description, body: t.body, status: t.status, reason: "", code: "", signer: "" } : { name: "", category: "jobs" as const, channel: "sms" as const, subject: "", description: "", body: "", status: "draft" as const, reason: "", code: "", signer: "" }; reset(fields); } }, [open, s.subject]);
  if (!open) return null;
  const submit = (v: TemplateForm) => {
    const signer = signers(account.name).find((c) => c.name === v.signer)?.name ?? "";
    const saved = actions.saveTemplate({ id: t?.id ?? `WM-TPL-C${String(cd.templates.length + 1).padStart(2, "0")}`, name: v.name, category: v.category, channel: v.channel, subject: v.subject, description: v.description, body: v.body, status: v.status, mergeFields: [...new Set((v.body.match(/\{\{(\w+)\}\}/g) ?? []).map((m) => m.slice(2, -2)))], owner: account.name, updatedAt: new Date().toISOString() }, v.reason, signer);
    if (saved) { toast.push({ tone: "success", title: "Template saved", msg: `${saved.name} · ${saved.channel} · 4-eyes recorded` }); nav.close(); }
  };
  return <Modal open onClose={nav.close} title={t ? "Edit controlled template" : "New message template"} subtitle="Message content, channel and controlled status." icon="bi-chat-square-text" tone="blue" size="lg" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Save version</button></>}>
    <div className="row g-3"><div className="col-12 col-md-8"><label className="wm-field-label">Template name</label><input className={`form-control ${errors.name ? "is-invalid" : ""}`} {...register("name")} />{errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}</div><div className="col-12 col-md-4"><label className="wm-field-label">Category</label><select className="form-select" {...register("category")}>{["payment", "documents", "sos", "jobs", "commission", "welcome", "verification", "policy"].map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
      <div className="col-12 col-md-4"><label className="wm-field-label">Channel</label><select className="form-select" {...register("channel")}>{(Object.keys(CHANNEL_LABEL) as CommChannel[]).map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}</select></div><div className="col-12 col-md-4"><label className="wm-field-label">Status</label><select className="form-select" {...register("status")}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></div><div className="col-12 col-md-4"><label className="wm-field-label">Subject / in-app title</label><input className="form-control" {...register("subject")} /></div>
      <div className="col-12"><label className="wm-field-label">Purpose</label><input className={`form-control ${errors.description ? "is-invalid" : ""}`} {...register("description")} />{errors.description && <div className="invalid-feedback d-block">{errors.description.message}</div>}</div>
      <div className="col-12"><label className="wm-field-label">Message body · merge fields in {"{{double_braces}}"}</label><textarea rows={7} className={`form-control wm-template-textarea ${errors.body ? "is-invalid" : ""}`} {...register("body")} />{errors.body && <div className="invalid-feedback d-block">{errors.body.message}</div>}</div>
      <div className="col-12"><label className="wm-field-label">Reason for change</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div>
      <div className="col-12 col-md-6"><label className="wm-field-label">2FA code</label><input className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} inputMode="numeric" maxLength={6} {...register("code")} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo code <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>{errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}</div>
      <div className="col-12 col-md-6"><label className="wm-field-label">Second approver</label><select className={`form-select ${errors.signer ? "is-invalid" : ""}`} {...register("signer")}><option value="">Select co-signer...</option>{signers(account.name).map((c) => <option key={c.id} value={c.name}>{c.name} · {c.role}</option>)}</select>{errors.signer && <div className="invalid-feedback d-block">{errors.signer.message}</div>}</div>
    </div>
  </Modal>;
}

const settingsSchema = z.object({ quietStart: z.string().regex(/^\d{2}:\d{2}$/), quietEnd: z.string().regex(/^\d{2}:\d{2}$/), dailyCap: z.number().min(100).max(100000), perRecipientCap: z.number().min(1).max(10), fallbackChain: z.array(z.enum(["inapp", "sms", "whatsapp", "email"])).min(1), consentRequired: z.boolean(), costPerSms: z.number().min(0), costPerWhatsApp: z.number().min(0), costPerEmail: z.number().min(0), reason: z.string().trim().min(8), code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021.") });
type SettingsForm = z.infer<typeof settingsSchema>;
function SettingsDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can, actions } = useComms(); const toast = useToast(); const open = s.dialog === "settings" && can.settings;
  const form = useForm<SettingsForm>({ resolver: zodResolver(settingsSchema), defaultValues: cd.settings });
  const { register, watch, reset, handleSubmit, formState: { errors } } = form;
  useEffect(() => { if (open) reset({ quietStart: cd.settings.quietStart, quietEnd: cd.settings.quietEnd, dailyCap: cd.settings.dailyCap, perRecipientCap: cd.settings.perRecipientCap, fallbackChain: cd.settings.fallbackChain, consentRequired: cd.settings.consentRequired, costPerSms: cd.settings.costPerSms, costPerWhatsApp: cd.settings.costPerWhatsApp, costPerEmail: cd.settings.costPerEmail, reason: "", code: "" }); }, [open, cd.settings]);
  if (!open) return null;
  const submit = (v: SettingsForm) => { if (actions.saveSettings({ ...cd.settings, quietStart: v.quietStart, quietEnd: v.quietEnd, dailyCap: v.dailyCap, perRecipientCap: v.perRecipientCap, fallbackChain: v.fallbackChain, consentRequired: v.consentRequired, costPerSms: v.costPerSms, costPerWhatsApp: v.costPerWhatsApp, costPerEmail: v.costPerEmail, updatedAt: new Date().toISOString() }, v.reason)) { toast.push({ tone: "success", title: "Comms controls updated", msg: `${v.quietStart}–${v.quietEnd} EAT · reason and 2FA recorded` }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Quiet hours, limits & fallback" subtitle="Compliance guardrails for mass communications." icon="bi-clock-history" tone="navy" size="lg" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Save controls</button></>}>
    <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-field-label">Quiet hours start</label><input type="time" className="form-control" {...register("quietStart")} /></div><div className="col-12 col-md-6"><label className="wm-field-label">Quiet hours end</label><input type="time" className="form-control" {...register("quietEnd")} /></div>
      <div className="col-12 col-md-6"><label className="wm-field-label">Daily org cap</label><input type="number" className="form-control" {...register("dailyCap", { valueAsNumber: true })} /></div><div className="col-12 col-md-6"><label className="wm-field-label">Per-recipient daily cap</label><input type="number" className="form-control" {...register("perRecipientCap", { valueAsNumber: true })} /></div>
      <div className="col-12"><label className="wm-field-label">Fallback chain</label><div className="wm-channel-options">{(["whatsapp", "sms", "inapp", "email"] as CommChannel[]).map((c) => { const on = watch("fallbackChain").includes(c); return <button type="button" key={c} className={on ? "is-active" : ""} onClick={() => { const current = watch("fallbackChain"); const next = on ? current.filter((x) => x !== c) : [...current, c]; if (next.length) form.setValue("fallbackChain", next, { shouldValidate: true }); }}><i className={`bi ${c === "whatsapp" ? "bi-whatsapp" : c === "sms" ? "bi-chat-dots" : c === "inapp" ? "bi-app-indicator" : "bi-envelope"}`} />{CHANNEL_LABEL[c]}</button>; })}</div></div>
      <div className="col-12 col-md-4"><label className="wm-field-label">SMS cost (KES)</label><input type="number" step="0.1" className="form-control" {...register("costPerSms", { valueAsNumber: true })} /></div><div className="col-12 col-md-4"><label className="wm-field-label">WhatsApp cost (KES)</label><input type="number" step="0.1" className="form-control" {...register("costPerWhatsApp", { valueAsNumber: true })} /></div><div className="col-12 col-md-4"><label className="wm-field-label">Email cost (KES)</label><input type="number" step="0.1" className="form-control" {...register("costPerEmail", { valueAsNumber: true })} /></div>
      <div className="col-12"><label className="form-check"><input type="checkbox" className="form-check-input" {...register("consentRequired")} /><span>Require channel consent before sending</span></label></div>
      <div className="col-12"><label className="wm-field-label">Reason for change</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div>
      <div className="col-12 col-md-6"><label className="wm-field-label">2FA code</label><input className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} inputMode="numeric" maxLength={6} {...register("code")} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo code <button type="button" onClick={() => form.setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>{errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}</div>
    </div>
  </Modal>;
}

function AudienceDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd } = useComms();
  if (s.dialog !== "audience") return null;
  const audience = audienceFor((s.subject as AudienceId) ?? "all");
  const sample = recipientsFor(audience.id);
  const channels: CommChannel[] = ["inapp", "sms", "whatsapp", "email"];
  const consentedChannels = channels.reduce((sum, c) => sum + recipientsFor(audience.id).filter((r) => r.consent[c]).length, 0);
  const estimate = channels.reduce((sum, c) => sum + channelCost(c, cd.settings) * audience.count, 0);
  return <Modal open onClose={nav.close} title="Audience and consent preview" subtitle={`${audience.label} · ${audience.count.toLocaleString("en-KE")} recipients`} icon="bi-people" tone="blue" size="lg" footer={<button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Close</button>}>
    <div className="wm-context-note"><i className="bi bi-shield-check" />Consent is evaluated per channel. Unconsented channels are skipped, never silently forced.</div>
    <div className="table-responsive wm-scroll">
      <table className="wm-table wm-consent-table">
        <thead><tr><th>Recipient</th><th>Region</th>{channels.map((c) => <th key={c}>{CHANNEL_LABEL[c]}</th>)}</tr></thead>
        <tbody>
          {sample.map((r) => <tr key={r.id}>
            <td><RecipientCell name={r.name} sub={`${r.role} · ${r.id}`} /></td>
            <td>{r.county}, {r.region}</td>
            {channels.map((c) => <td key={c}>{r.consent[c] ? <i className="bi bi-check-circle-fill text-success" /> : <i className="bi bi-x-circle text-danger" />}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
    <div className="wm-audience-costs"><span>{consentedChannels} consented sample channels</span><strong>{kes(estimate)} estimated</strong></div>
  </Modal>;
}

function TestSendDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const toast = useToast(); const [channel, setChannel] = useState<CommChannel>("whatsapp"); const [recipient, setRecipient] = useState("WM-ADM-002");
  if (s.dialog !== "test") return null;
  const send = () => toast.push({ tone: "info", title: "Test message queued", msg: `${recipient} · ${CHANNEL_LABEL[channel]} · SIMULATED — no external delivery.` });
  return <Modal open onClose={nav.close} title="Send a test message" subtitle="Preview the render without touching a live audience." icon="bi-send" tone="gold" size="sm" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={send}>Send test</button></>}>
    <div className="wm-form-stack"><div><label className="wm-field-label">Test recipient</label><select className="form-select" value={recipient} onChange={(e) => setRecipient(e.target.value)}>{RECIPIENTS.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.role}</option>)}</select></div><div><label className="wm-field-label">Channel</label><div className="wm-channel-options">{channels.map((c) => <button key={c} type="button" className={channel === c ? "is-active" : ""} onClick={() => setChannel(c)}><i className={`bi ${c === "whatsapp" ? "bi-whatsapp" : c === "sms" ? "bi-chat-dots" : c === "inapp" ? "bi-app-indicator" : "bi-envelope"}`} />{CHANNEL_LABEL[c]}</button>)}</div></div><div className="wm-context-note"><i className="bi bi-info-circle" />Test sends never affect broadcast delivery counts or audience consent.</div></div>
  </Modal>;
}
const channels: CommChannel[] = ["inapp", "sms", "whatsapp", "email"];

function SendDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { actions, cd } = useComms(); const { emit } = useFlash(); const toast = useToast();
  const mode = s.dialog === "schedule" ? "schedule" : "send";
  const [pending, setPending] = useState<(BroadcastInput & { mode: "schedule" | "send" }) | null>(null);
  const [reason, setReason] = useState(""); const [code, setCode] = useState(""); const [error, setError] = useState("");
  useEffect(() => { if (s.dialog === "send" || s.dialog === "schedule") { try { const raw = sessionStorage.getItem("wm-comms-pending"); setPending(raw ? JSON.parse(raw) as BroadcastInput & { mode: "schedule" | "send" } : null); } catch { setPending(null); } setReason(""); setCode(""); setError(""); } }, [s.dialog]);
  if (s.dialog !== "send" && s.dialog !== "schedule") return null;
  const audience = pending ? audienceFor(pending.audience) : null;
  const submit = () => {
    if (!pending) { setError("No broadcast draft was found. Return to the composer and try again."); return; }
    if (reason.trim().length < 6) { setError("Give a reason — it lands in the immutable audit trail."); return; }
    if (code !== DEMO_2FA) { setError(`2FA code incorrect — demo code is ${DEMO_2FA}.`); return; }
    const created = actions.createBroadcast(pending, mode);
    if (created) { try { sessionStorage.removeItem("wm-comms-pending"); } catch { /* private mode */ } emit?.(created.id, "wm-flash-approved"); toast.push({ tone: "success", title: mode === "send" ? "Broadcast queued" : "Broadcast scheduled", msg: `${created.name} · ${created.recipientCount.toLocaleString("en-KE")} recipients · SIMULATED fanout`, action: { label: "Open broadcast", onClick: () => nav.open({ broadcast: created.id }) } }); nav.close(); }
  };
  return <Modal open onClose={nav.close} title={mode === "send" ? "Send broadcast" : "Schedule broadcast"} subtitle="Final authorization with a reason and 2FA." icon={mode === "send" ? "bi-send-check" : "bi-calendar-event"} tone={mode === "send" ? "blue" : "gold"} size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}><i className="bi bi-shield-lock me-1" /> {mode === "send" ? "Send now" : "Schedule"}</button></>}>
    {!pending ? <Empty icon="bi-file-earmark-x" title="Nothing to authorize" sub="Close this dialog and compose a broadcast first." /> : <div className="wm-form-stack"><div className="wm-review-list"><div><span>Broadcast</span><strong>{pending.name}</strong></div><div><span>Audience</span><strong>{audience?.label} · {audience?.count.toLocaleString("en-KE")}</strong></div><div><span>Channels</span><strong>{pending.channels.map((c) => CHANNEL_LABEL[c]).join(" + ")}</strong></div><div><span>Message</span><strong>{pending.subject}</strong></div><div><span>Estimated cost</span><strong>{kes(pending.channels.reduce((sum, c) => sum + channelCost(c, cd.settings) * (audience?.count ?? 0), 0))}</strong></div></div>
      <div><label className="wm-field-label">Reason for {mode === "send" ? "sending" : "scheduling"}</label><textarea className="form-control" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. February repayment reminder for Nairobi clients" /></div>
      <div><label className="wm-field-label">2FA code</label><input className="form-control wm-2fa-input" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo code <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
      {mode === "schedule" && <div className="wm-context-note"><i className="bi bi-clock" />Scheduled for {pending.scheduledAt ? fmtDateTime(pending.scheduledAt) : "an unspecified time"} EAT. Quiet hours apply automatically.</div>}
      {error && <div className="text-danger wm-form-error">{error}</div>}</div>}
  </Modal>;
}
function ExportDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can, actions } = useComms(); const toast = useToast(); const [format, setFormat] = useState<"json" | "csv">("csv"); const [busy, setBusy] = useState(false); const [digest, setDigest] = useState("");
  if (s.dialog !== "export" || !can.audit) return null;
  const broadcast = cd.broadcasts.find((b) => b.id === s.subject) ?? cd.broadcasts[0];
  const receipts = cd.receipts.filter((r) => r.broadcastId === broadcast?.id);
  const run = async () => { if (!broadcast) return; setBusy(true); try { const h = await actions.exportReceipts(broadcast.id, format); if (h) { setDigest(h); toast.push({ tone: "success", title: "Delivery proofs downloaded", msg: `${receipts.length} receipts · ${format.toUpperCase()} · HMAC demo manifest` }); } } finally { setBusy(false); } };
  return <Modal open onClose={nav.close} title="Export delivery proofs" subtitle="HMAC-signed receipt evidence for the selected broadcast." icon="bi-file-earmark-lock" tone="navy" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>{digest ? "Done" : "Cancel"}</button><button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void run()}><i className="bi bi-download me-1" /> {busy ? "Signing..." : "Sign & download"}</button></>}>
    <div className="wm-form-stack"><div className="wm-review-list"><div><span>Broadcast</span><strong>{broadcast?.name ?? "—"}</strong></div><div><span>Receipts</span><strong>{receipts.length}</strong></div><div><span>Channels</span><strong>{broadcast?.channels.map((c) => CHANNEL_LABEL[c]).join(" + ")}</strong></div></div><div><label className="wm-field-label">Format</label><select className="form-select" value={format} onChange={(e) => setFormat(e.target.value as "json" | "csv")}><option value="csv">CSV</option><option value="json">JSON</option></select></div>{digest && <div className="wm-hash-box"><i className="bi bi-patch-check-fill" /><span><strong>HMAC-SHA256 manifest</strong><code>{digest}</code></span></div>}<div className="wm-context-note"><i className="bi bi-lock-fill" />Demo client-side signing uses a public key. Production uses a server-held key and provider-signed webhooks.</div></div>
  </Modal>;
}

function AuditDialog() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { can } = useComms(); const { db } = useData();
  if (s.dialog !== "audit" || !can.audit) return null;
  const merged = [...COMMS_AUDIT, ...db.audit].filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i).filter((a) => /^(broadcast\.|template\.|campaign\.|quiet-hours\.|thread\.|delivery\.|comms\.)/.test(a.action)).sort((a, b) => b.at.localeCompare(a.at));
  const item = s.subject ? merged.find((a) => a.id === s.subject) : undefined;
  return <Modal open onClose={nav.close} title={item ? "Audit event" : "Delivery audit"} subtitle={item ? item.id : `${merged.length} comms events · immutable`} icon="bi-journal-check" tone="navy" size="lg" footer={<button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Close</button>}>
    {item ? <><div className="wm-context-note"><i className="bi bi-shield-check" /><strong>{item.action}</strong> · {item.entity}</div><dl className="wm-def"><dt>Actor</dt><dd>{item.actor} · {item.role}</dd><dt>Entity</dt><dd>{item.entityId ?? item.entity}</dd><dt>IP / UA</dt><dd className="wm-code">{item.ip} · {item.ua}</dd><dt>Time</dt><dd>{fmtDateTime(item.at)} EAT</dd></dl><div className="wm-diff"><span className="wm-diff-cell wm-diff-before">{item.before ?? "—"}</span><i className="bi bi-arrow-right wm-diff-arrow" /><span className="wm-diff-cell wm-diff-after">{item.after ?? "—"}</span></div><p className="wm-quote mt-3">{item.reason ?? "System event"}</p></> : <div className="wm-drawer-audit">{merged.slice(0, 15).map((a) => <button key={a.id} onClick={() => nav.open({ dialog: "audit", subject: a.id })}><i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.entity} · {a.actor}</small><small>{fmtDateTime(a.at)} EAT</small></span><i className="bi bi-chevron-right" /></button>)}</div>}
  </Modal>;
}

function CommsAudit({ ids, entity }: { ids: string[]; entity: string }) {
  const { db } = useData(); const nav = useCommsNav();
  const rows = [...COMMS_AUDIT, ...db.audit].filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i).filter((a) => (a.entityId && ids.includes(a.entityId)) || a.entity === entity).sort((a, b) => b.at.localeCompare(a.at));
  if (!rows.length) return <Empty icon="bi-journal" title="No audit events yet" sub="Actions on this record appear here." />;
  return <div className="wm-drawer-audit">{rows.map((a) => <button key={a.id} onClick={() => nav.open({ dialog: "audit", subject: a.id })}><i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.reason ?? a.after}</small><small>{a.actor} · {fmtDateTime(a.at)}</small></span><i className="bi bi-chevron-right" /></button>)}</div>;
}

function ConfirmHost() {
  const s = useCommsSearch(); const nav = useCommsNav(); const { cd, can, actions } = useComms(); const { account } = useRole(); const toast = useToast(); const { emit } = useFlash();
  if (!s.confirm) return null;
  const [kind, id] = s.confirm.split(":"); const b = cd.broadcasts.find((x) => x.id === id); const t = cd.templates.find((x) => x.id === id); const c = cd.campaigns.find((x) => x.id === id); const thread = cd.threads.find((x) => x.id === id);
  const done = (title: string, msg: string, flash?: string) => { if (flash) emit(flash, "wm-flash-approved"); toast.push({ tone: "success", title, msg }); nav.close(); };
  if (b && kind === "duplicate" && can.broadcast) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Duplicate broadcast", icon: "bi-copy", tone: "blue", entity: `${b.name} · ${b.id}`, before: b.status, after: "draft copy", reasonPlaceholder: "e.g. Reuse this audience and message for next month", submitLabel: "Create draft" }} onSubmit={(reason) => { const copy = actions.duplicateBroadcast(b.id, reason); if (copy) done("Broadcast duplicated", copy.id, copy.id); }} />;
  if (b && kind === "pause" && can.broadcast) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Pause broadcast", icon: "bi-pause-circle", tone: "blue", entity: b.name, before: b.status, after: "paused; delivery halted", reasonPlaceholder: "e.g. Recipient list needs a consent re-check", submitLabel: "Pause broadcast" }} onSubmit={(reason) => { if (actions.pauseBroadcast(b.id, reason)) done("Broadcast paused", b.name, b.id); }} />;
  if (b && kind === "resume" && can.broadcast) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Resume broadcast", icon: "bi-play-circle", tone: "green", entity: b.name, before: "paused", after: "sent; SIMULATED fanout resumes", reasonPlaceholder: "e.g. Consent re-check passed; resume delivery", submitLabel: "Resume broadcast" }} onSubmit={(reason) => { if (actions.resumeBroadcast(b.id, reason)) done("Broadcast resumed", b.name, b.id); }} />;
  if (b && kind === "retry" && can.broadcast) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Retry failed receipts", icon: "bi-arrow-clockwise", tone: "gold", entity: b.name, before: `${b.failed} failed`, after: "fallback delivery retried", reasonPlaceholder: "e.g. Provider recovered; retry unreachable recipients", submitLabel: "Retry failures" }} onSubmit={(reason) => { if (actions.retryBroadcast(b.id, reason)) done("Retry queued", `${b.failed} receipts re-queued (SIMULATED)`, b.id); }} />;
  if (b && kind === "delete" && can.broadcast) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Delete draft", icon: "bi-trash3", tone: "red", entity: b.name, before: "draft", after: "removed; audit retained", requireCosign: true, excludedSigner: account.name, reasonPlaceholder: "e.g. Superseded by the February version", submitLabel: "Delete draft" }} onSubmit={(reason) => { if (actions.deleteBroadcast(b.id, reason)) done("Draft deleted", "Audit history is retained."); }} />;
  if (t && kind === "archive-template" && can.templates) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Archive template", icon: "bi-archive", tone: "blue", entity: t.name, before: t.status, after: "archived; prior sends retained", reasonPlaceholder: "e.g. Superseded by a reviewed version", submitLabel: "Archive" }} onSubmit={(reason) => { if (actions.archiveTemplate(t.id, reason)) done("Template archived", t.name, t.id); }} />;
  if (t && kind === "duplicate-template" && can.templates) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Duplicate template", icon: "bi-copy", tone: "blue", entity: t.name, before: t.status, after: "draft copy", reasonPlaceholder: "e.g. Prepare a Kiswahili variant", submitLabel: "Create draft" }} onSubmit={(reason) => { const copy = actions.duplicateTemplate(t.id, reason); if (copy) done("Template copied", copy.name, copy.id); }} />;
  if (c && kind === "pause-campaign" && can.campaigns) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Pause campaign", icon: "bi-pause-circle", tone: "blue", entity: c.name, before: "active", after: "paused", reasonPlaceholder: "e.g. Consent review in progress", submitLabel: "Pause campaign" }} onSubmit={(reason) => { if (actions.pauseCampaign(c.id, reason)) done("Campaign paused", c.name, c.id); }} />;
  if (c && kind === "launch-campaign" && can.campaigns) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Launch campaign", icon: "bi-play-circle", tone: "green", entity: c.name, before: c.status, after: "active; next step scheduled", requireCosign: true, excludedSigner: account.name, reasonPlaceholder: "e.g. Audience and templates reviewed; launch sequence", submitLabel: "Launch campaign" }} onSubmit={(reason) => { if (actions.launchCampaign(c.id, reason)) done("Campaign launched", c.name, c.id); }} />;
  if (thread && kind === "archive-thread" && can.threads) return <ConfirmFlow key={s.confirm} open onClose={nav.close} config={{ title: "Archive conversation", icon: "bi-archive", tone: "blue", entity: thread.contactName, before: thread.status, after: thread.status === "archived" ? "open" : "archived", reasonPlaceholder: "e.g. Case resolved; retain the thread for evidence", submitLabel: "Archive thread" }} onSubmit={(reason) => { if (actions.archiveThread(thread.id, reason)) done("Thread updated", `${thread.contactName} · ${thread.status === "archived" ? "reopened" : "archived"}`); }} />;
  return null;
}
