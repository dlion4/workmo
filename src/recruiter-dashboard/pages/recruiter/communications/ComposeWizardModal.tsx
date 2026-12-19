// src/pages/recruiter/communications/ComposeWizardModal.tsx — S1: 3-Step Compose Wizard (?compose=1&step=1..3)
import { useEffect, useMemo, useState } from "react";
import { ATTACHMENT_LIBRARY, SUPPORT_RECIPIENTS, renderMergeFields } from "../../../data/mockComms";
import { buildInviteUrl, maskPhone } from "../../../data/format";
import {
  commsZodToMap,
  composeStep1Schema,
  composeStep2Schema,
  composeStep3Schema,
  type CommsErrorMap,
} from "../../../schemas/commsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  CommAttachment,
  CommCategory,
  CommChannel,
  CommTemplate,
  CommThread,
  RecruitLead,
} from "../../../types/workmo";
import { ModalShell } from "../../../components/shared/Overlays";
import { Stepper, type StepDefinition } from "../../../components/shared/Stepper";
import { LeadStatusChip, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

const STEPS: StepDefinition[] = [
  { number: 1, label: "Recipient", shortLabel: "To", icon: "bi-person" },
  { number: 2, label: "Message", shortLabel: "Message", icon: "bi-chat-text" },
  { number: 3, label: "Channel & Send", shortLabel: "Send", icon: "bi-send-check" },
];

const KIND_TILES: { id: CommCategory; label: string; sub: string; icon: string }[] = [
  { id: "recruit", label: "A recruit", sub: "Follow up, nudge or invite", icon: "bi-person-badge" },
  { id: "support", label: "WORKMO Support", sub: "Tickets & change requests", icon: "bi-life-preserver" },
  { id: "finance", label: "Finance Desk", sub: "Payouts, WHT stubs", icon: "bi-cash-coin" },
  { id: "broadcast", label: "Recruitment Team", sub: "Kits, drives, materials", icon: "bi-megaphone" },
];

const CHANNELS_BY_KIND: Record<CommCategory, { id: "whatsapp" | "sms" | "inapp"; label: string; icon: string; note: string }[]> = {
  recruit: [
    { id: "whatsapp", label: "WhatsApp", icon: "bi-whatsapp", note: "Cloud API · template (SIM)" },
    { id: "sms", label: "SMS", icon: "bi-chat-dots", note: "Africa's Talking (SIM)" },
    { id: "inapp", label: "In-app", icon: "bi-bell", note: "WORKMO inbox" },
  ],
  support: [{ id: "inapp", label: "In-app ticket", icon: "bi-bell", note: "Routed to Support Desk" }],
  finance: [{ id: "inapp", label: "In-app ticket", icon: "bi-bell", note: "Routed to Finance Desk" }],
  broadcast: [
    { id: "whatsapp", label: "WhatsApp", icon: "bi-whatsapp", note: "Team group (SIM)" },
    { id: "inapp", label: "In-app", icon: "bi-bell", note: "WORKMO inbox" },
  ],
};

export interface ComposePreset {
  kind?: CommCategory;
  to?: string;
  subject?: string;
  templateId?: string;
  body?: string;
}

interface Form {
  recipientKind: CommCategory;
  recipientId: string;
  subject: string;
  body: string;
  templateId: string;
  attachments: CommAttachment[];
  channel: CommChannel;
  consentCost: boolean;
}

export function ComposeWizardModal({
  open,
  onClose,
  stepParam,
  onStepChange,
  preset,
  leads,
  templates,
  referralCode,
  defaultChannel,
  onSent,
  onOpenThread,
}: {
  open: boolean;
  onClose: () => void;
  stepParam?: string;
  onStepChange: (step: number) => void;
  preset: ComposePreset;
  leads: RecruitLead[];
  templates: CommTemplate[];
  referralCode: string;
  defaultChannel: "whatsapp" | "sms" | "inapp";
  onSent: (thread: CommThread, reply: boolean) => void;
  onOpenThread: (id: string) => void;
}) {
  const { pushToast } = useToast();
  const [form, setForm] = useState<Form>({
    recipientKind: "recruit",
    recipientId: "",
    subject: "",
    body: "",
    templateId: "",
    attachments: [],
    channel: defaultChannel,
    consentCost: false,
  });
  const [completed, setCompleted] = useState<number[]>([]);
  const [errors, setErrors] = useState<CommsErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [attPick, setAttPick] = useState("");
  const [receipt, setReceipt] = useState<{ thread: CommThread; ref: string; reused: boolean } | null>(null);

  const parsed = Number(stepParam);
  const step = Number.isFinite(parsed) && parsed >= 1 && parsed <= 3 ? parsed : 1;
  const activeLeads = useMemo(() => leads.filter((l) => !l.archived), [leads]);

  const recipient = useMemo(() => {
    if (form.recipientKind === "recruit") {
      const l = activeLeads.find((x) => x.id === form.recipientId);
      return l
        ? { id: l.id, name: l.name, role: `Recruit · ${l.status}`, leadId: l.id, phone: l.phone, role2: l.targetRole }
        : null;
    }
    const wantId =
      form.recipientKind === "support" ? "WM-SUP-DESK" : form.recipientKind === "finance" ? "WM-FIN-DESK" : "WM-REC-TEAM";
    const r = SUPPORT_RECIPIENTS.find((x) => x.id === wantId);
    return r ? { id: r.id, name: r.name, role: r.role, leadId: undefined, phone: undefined, role2: "" } : null;
  }, [form.recipientKind, form.recipientId, activeLeads]);

  useEffect(() => {
    if (!open) return;
    const kind = preset.kind ?? "recruit";
    const tpl = templates.find((t) => t.id === preset.templateId);
    const leadId = kind === "recruit" ? preset.to ?? "" : "";
    const lead = activeLeads.find((l) => l.id === leadId);
    const body = preset.body
      ? preset.body
      : tpl
      ? renderMergeFields(tpl.body, {
          name: lead?.name.split(" ")[0],
          role: lead?.targetRole,
          refCode: referralCode,
          link: buildInviteUrl(referralCode, lead?.id),
        })
      : "";
    const channels = CHANNELS_BY_KIND[kind];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    setForm({
      recipientKind: kind,
      recipientId: kind === "recruit" ? leadId : "",
      subject: preset.subject ?? (tpl ? tpl.title : ""),
      body,
      templateId: preset.templateId ?? "",
      attachments: [],
      channel: channels.some((c) => c.id === defaultChannel) ? defaultChannel : channels[0].id,
      consentCost: false,
    });
    setCompleted([]);
    setErrors({});
    setErrorStep(null);
    setReceipt(null);
    setAttPick("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, preset.kind, preset.to, preset.subject, preset.templateId, preset.body]);

  const patch = (next: Partial<Form>) => {
    setForm((p) => ({ ...p, ...next }));
    setErrors({});
    setErrorStep(null);
  };

  const pickKind = (kind: CommCategory) => {
    const channels = CHANNELS_BY_KIND[kind];
    patch({
      recipientKind: kind,
      recipientId: "",
      templateId: "",
      channel: channels.some((c) => c.id === form.channel) ? form.channel : channels[0].id,
    });
  };

  const applyTemplate = (id: string) => {
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) {
      patch({ templateId: "" });
      return;
    }
    const lead = activeLeads.find((l) => l.id === form.recipientId);
    patch({
      templateId: id,
      subject: form.subject || tpl.title,
      body: renderMergeFields(tpl.body, {
        name: lead?.name.split(" ")[0],
        role: lead?.targetRole,
        refCode: referralCode,
        link: buildInviteUrl(referralCode, lead?.id),
      }),
      channel: form.recipientKind === "recruit" ? tpl.channel : form.channel,
    });
  };

  const validate = (s: number): boolean => {
    const res =
      s === 1
        ? composeStep1Schema.safeParse({
            recipientKind: form.recipientKind,
            recipientId: form.recipientKind === "recruit" ? form.recipientId : recipient?.id ?? "",
          })
        : s === 2
        ? composeStep2Schema.safeParse({ subject: form.subject, body: form.body })
        : composeStep3Schema.safeParse({ channel: form.channel, consentCost: form.consentCost });
    if (!res.success) {
      const map = commsZodToMap(res.error);
      setErrors(map);
      setErrorStep(s);
      pushToast("warning", `Complete Step ${s}`, Object.values(map)[0] ?? "Please review the highlighted fields.");
      return false;
    }
    setErrors({});
    setErrorStep(null);
    return true;
  };

  const next = () => {
    if (!validate(step)) return;
    setCompleted((p) => (p.includes(step) ? p : [...p, step]));
    if (step < 3) onStepChange(step + 1);
  };

  const send = async () => {
    for (const s of [1, 2, 3]) {
      if (!validate(s)) {
        onStepChange(s);
        return;
      }
    }
    if (!recipient) return;
    setBusy(true);
    try {
      const res = await recruiterService.createThreadMessageSimulated({
        recipientKind: form.recipientKind,
        recipientId: recipient.id,
        recipientName: recipient.name,
        recipientRole: recipient.role,
        leadId: recipient.leadId,
        phone: recipient.phone,
        subject: form.subject,
        body: form.body,
        channel: form.channel,
        attachments: form.attachments,
      });
      if (form.templateId) await recruiterService.bumpTemplateUsage(form.templateId);
      setReceipt(res);
      setCompleted([1, 2, 3]);
      onSent(res.thread, form.recipientKind !== "broadcast");
      pushToast(
        "info",
        form.channel === "inapp" ? `Message delivered in-app (${res.ref})` : `SIMULATED ${form.channel.toUpperCase()} queued (${res.ref})`,
        `${recipient.name} · ${res.reused ? "added to existing thread" : "new thread opened"}.`
      );
    } finally {
      setBusy(false);
    }
  };

  const channels = CHANNELS_BY_KIND[form.recipientKind];
  const smsParts = Math.max(1, Math.ceil(form.body.length / 160));

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={receipt ? "Message Queued (SIMULATED)" : "Compose a Message"}
      subtitle={
        receipt
          ? "Saved to your inbox. No live WhatsApp / SMS was dispatched in Phase 1."
          : "3 steps — recipient, message, channel. Merge fields fill automatically."
      }
      headerBadge={<SimulatedBadge label={receipt ? "Queued · SIM" : `Step ${step} of 3`} />}
      footer={
        receipt ? (
          <>
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => {
                setReceipt(null);
                setCompleted([]);
                setForm((p) => ({ ...p, body: "", subject: "", attachments: [], templateId: "", consentCost: false }));
                onStepChange(1);
              }}
            >
              <i className="bi bi-plus-circle" />
              Compose another
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const id = receipt.thread.id;
                onClose();
                onOpenThread(id);
              }}
            >
              <i className="bi bi-chat-left-text" />
              Open thread
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              disabled={busy}
              onClick={() => (step === 1 ? onClose() : onStepChange(step - 1))}
            >
              {step === 1 ? "Cancel" : "← Back"}
            </button>
            {step === 3 ? (
              <button type="button" className="wm-btn wm-btn-accent" disabled={busy} onClick={send}>
                {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                <i className="bi bi-send-check-fill" />
                {form.channel === "inapp" ? "Send in-app" : `Queue ${form.channel.toUpperCase()} (SIM)`}
              </button>
            ) : (
              <button type="button" className="wm-btn wm-btn-primary" onClick={next}>
                Continue →
              </button>
            )}
          </div>
        )
      }
    >
      <div className="page-recr-communications">
        {receipt ? (
          <div className="wm-flash-received p-3 rounded-3 d-flex flex-column gap-2">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-patch-check-fill text-success fs-3" />
              <div>
                <div className="fw-bold">{receipt.thread.participantName}</div>
                <div className="small text-secondary wm-tabular">
                  {receipt.thread.id} · Ref {receipt.ref}
                </div>
              </div>
            </div>
            <div className="wm-card-muted p-3 rounded-3 small">
              <div><strong>Subject:</strong> {receipt.thread.subject}</div>
              <div><strong>Channel:</strong> {form.channel.toUpperCase()} {form.channel !== "inapp" && "(SIMULATED — never marked as sent)"}</div>
              <div><strong>Thread:</strong> {receipt.reused ? "Appended to your existing conversation" : "New conversation opened"}</div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <Stepper
                steps={STEPS}
                currentStep={step}
                completedSteps={completed}
                errorStep={errorStep}
                onSelectStep={(s) => onStepChange(s)}
              />
            </div>

            {step === 1 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div>
                  <label className="wm-form-label">Who are you writing to?</label>
                  <div className="row g-2">
                    {KIND_TILES.map((k) => (
                      <div key={k.id} className="col-6 col-md-3">
                        <button
                          type="button"
                          className={`wm-pick-tile ${form.recipientKind === k.id ? "is-selected" : ""}`}
                          onClick={() => pickKind(k.id)}
                        >
                          <i className={`bi ${k.icon} text-primary fs-5`} />
                          <div className="fw-semibold small mt-1">{k.label}</div>
                          <div className="text-secondary" style={{ fontSize: "0.68rem" }}>{k.sub}</div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {form.recipientKind === "recruit" ? (
                  <div>
                    <label className="wm-form-label" htmlFor="cw-lead">
                      Recruit <span className="text-danger">*</span>
                    </label>
                    <select
                      id="cw-lead"
                      className={`wm-select ${errors.recipientId ? "is-invalid" : ""}`}
                      value={form.recipientId}
                      onChange={(e) => patch({ recipientId: e.target.value })}
                    >
                      <option value="">Select recruit…</option>
                      {activeLeads.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} ({l.id}) — {l.status.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    {errors.recipientId && <div className="wm-form-error">{errors.recipientId}</div>}
                    {recipient && recipient.leadId && (
                      <div className="wm-card-muted p-2 px-3 rounded-3 small mt-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <span>
                          {recipient.role2} · <span className="wm-tabular">{maskPhone(recipient.phone ?? "")}</span>
                        </span>
                        {(() => {
                          const l = activeLeads.find((x) => x.id === recipient.leadId);
                          return l ? <LeadStatusChip status={l.status} /> : null;
                        })()}
                      </div>
                    )}
                  </div>
                ) : (
                  recipient && (
                    <div className="wm-card-muted p-3 rounded-3 small d-flex align-items-center gap-3">
                      <span className={`wm-avatar wm-avatar--${form.recipientKind}`}>
                        {recipient.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <div className="fw-bold">{recipient.name}</div>
                        <div className="text-secondary">{recipient.role}</div>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {step === 2 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="row g-3">
                  <div className="col-12 col-md-5">
                    <label className="wm-form-label" htmlFor="cw-tpl">Template (optional)</label>
                    <select id="cw-tpl" className="wm-select" value={form.templateId} onChange={(e) => applyTemplate(e.target.value)}>
                      <option value="">Write from scratch</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.kind.toUpperCase()} · {t.title} ({t.language.toUpperCase()}/{t.channel})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-7">
                    <label className="wm-form-label" htmlFor="cw-subject">
                      Subject <span className="text-danger">*</span>
                    </label>
                    <input
                      id="cw-subject"
                      type="text"
                      className={`wm-input ${errors.subject ? "is-invalid" : ""}`}
                      placeholder="e.g. Documents pending for Hotel Front Desk"
                      value={form.subject}
                      onChange={(e) => patch({ subject: e.target.value })}
                    />
                    {errors.subject && <div className="wm-form-error">{errors.subject}</div>}
                  </div>
                </div>

                <div>
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                    <label className="wm-form-label mb-0" htmlFor="cw-body">
                      Message <span className="text-danger">*</span>
                    </label>
                    <div className="d-flex gap-1 flex-wrap">
                      {["{{NAME}}", "{{ROLE}}", "{{REF_CODE}}", "{{LINK}}"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          className="wm-merge-chip"
                          onClick={() => patch({ body: `${form.body}${form.body && !form.body.endsWith(" ") ? " " : ""}${m}` })}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    id="cw-body"
                    rows={5}
                    className={`wm-textarea ${errors.body ? "is-invalid" : ""}`}
                    placeholder="Write your message…"
                    value={form.body}
                    onChange={(e) => patch({ body: e.target.value })}
                  />
                  {errors.body && <div className="wm-form-error">{errors.body}</div>}
                  <div className="wm-form-hint wm-tabular">
                    {form.body.length}/1000 characters · {smsParts} SMS part{smsParts === 1 ? "" : "s"} if sent by SMS
                  </div>
                </div>

                <div>
                  <label className="wm-form-label">Attachments (SIMULATED library)</label>
                  <div className="d-flex gap-2 flex-wrap align-items-center">
                    <select className="wm-select" style={{ maxWidth: 320 }} value={attPick} onChange={(e) => setAttPick(e.target.value)}>
                      <option value="">Pick a file…</option>
                      {ATTACHMENT_LIBRARY.filter((a) => !form.attachments.some((x) => x.id === a.id)).map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.sizeLabel})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      disabled={!attPick}
                      onClick={() => {
                        const a = ATTACHMENT_LIBRARY.find((x) => x.id === attPick);
                        if (!a) return;
                        const { description: _desc, ...clean } = a;
                        void _desc;
                        patch({ attachments: [...form.attachments, clean] });
                        setAttPick("");
                      }}
                    >
                      <i className="bi bi-paperclip" />
                      Attach
                    </button>
                  </div>
                  {form.attachments.length > 0 && (
                    <div className="d-flex gap-1 flex-wrap mt-2">
                      {form.attachments.map((a) => (
                        <span key={a.id} className="wm-att-chip" style={{ cursor: "default" }}>
                          <i className="bi bi-file-earmark" />
                          {a.name}
                          <button
                            type="button"
                            className="btn-close"
                            style={{ fontSize: "0.55rem" }}
                            aria-label={`Remove ${a.name}`}
                            onClick={() => patch({ attachments: form.attachments.filter((x) => x.id !== a.id) })}
                          />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div>
                  <label className="wm-form-label">Delivery channel</label>
                  <div className="row g-2">
                    {channels.map((c) => (
                      <div key={c.id} className="col-12 col-sm-4">
                        <button
                          type="button"
                          className={`wm-pick-tile ${form.channel === c.id ? "is-selected" : ""}`}
                          onClick={() => patch({ channel: c.id })}
                        >
                          <div className="fw-semibold small"><i className={`bi ${c.icon} me-1`} />{c.label}</div>
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{c.note}</div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="wm-card-muted p-3 rounded-3 small">
                  <div className="fw-bold mb-1">Review</div>
                  <div><strong>To:</strong> {recipient?.name ?? "—"} <span className="text-secondary">({recipient?.role})</span></div>
                  <div><strong>Subject:</strong> {form.subject}</div>
                  <div className="wm-code-preview mt-2">{form.body}</div>
                  {form.attachments.length > 0 && (
                    <div className="mt-2"><strong>Attachments:</strong> {form.attachments.map((a) => a.name).join(", ")}</div>
                  )}
                </div>

                <div className={`p-3 rounded-3 border ${errors.consentCost ? "border-danger" : ""}`}>
                  <div className="form-check">
                    <input
                      id="cw-consent"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.consentCost}
                      onChange={(e) => patch({ consentCost: e.target.checked })}
                    />
                    <label className="form-check-label small fw-medium" htmlFor="cw-consent">
                      I understand WhatsApp/SMS sends are SIMULATED in Phase 1 (nothing is delivered to the recipient&apos;s phone) and that I will never request cash fees.
                    </label>
                  </div>
                  {errors.consentCost && <div className="wm-form-error ms-4 mt-1">{errors.consentCost}</div>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
}
