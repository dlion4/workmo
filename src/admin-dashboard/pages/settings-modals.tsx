/**
 * WORKMO · AD-15 URL-addressable modals, wizards & ConfirmFlow host.
 * Every money/config mutation requires reason + 2FA (+ 4-eyes co-sign where guarded).
 */
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { COSIGNERS, COUNTIES, DEMO_2FA } from "@/admin-dashboard/data/mock";
import { WEBHOOK_EVENTS } from "@/admin-dashboard/data/settings";
import type { WebhookDelivery } from "@/admin-dashboard/data/settings";
import { fmtDateTime, kes } from "@/admin-dashboard/lib/format";
import { useRole } from "@/admin-dashboard/state/store";
import { useSettings, useSettingsNav, useSettingsSearch } from "@/admin-dashboard/state/settings";
import { ConfirmFlow, Empty, Modal, Steps, useToast } from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { QueueStateBadge, formatCapValue } from "./settings-shared";

const otherSigners = (actor: string) => COSIGNERS.filter((c) => c.name !== actor);

export default function SettingsModals() {
  return (
    <>
      <OrgModal />
      <OfficeModal />
      <VaultModal />
      <QueueModal />
      <AutomationModal />
      <CapModal />
      <SosTierModal />
      <RetentionModal />
      <WebhookModal />
      <TestWebhookModal />
      <PinModal />
      <ExportModal />
      <ConfirmHost />
    </>
  );
}

/* ================= S1 · Edit Org Profile Modal (?dialog=org) ================= */

const orgSchema = z.object({
  legalName: z.string().trim().min(4),
  neaLicense: z.string().trim().min(4),
  neaExpiry: z.string().trim().min(8),
  kraPin: z.string().trim().min(6),
  supportPhone: z.string().trim().min(8),
  sosHotline: z.string().trim().min(6),
  email: z.email(),
  reason: z.string().trim().min(6, "Reason required."),
  code: z.string().refine((v): boolean => v === DEMO_2FA, `Demo 2FA code is ${DEMO_2FA}.`),
});
type OrgForm = z.infer<typeof orgSchema>;

function OrgModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const open = s.dialog === "org" && perms.editOrg;
  const { register, reset, setValue, handleSubmit, formState: { errors } } = useForm<OrgForm>({
    resolver: zodResolver(orgSchema),
    defaultValues: { ...sd.org, reason: "", code: "" },
  });
  useEffect(() => { if (open) reset({ ...sd.org, reason: "", code: "" }); }, [open, sd.org, reset]);
  if (!open) return null;

  const submit = (v: OrgForm) => {
    const { reason, code: _c, ...patch } = v;
    if (actions.saveOrg(patch, reason)) {
      toast.push({ tone: "success", title: "Org profile updated", msg: `${v.legalName} · audit entry logged.` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title="Edit organisation profile" subtitle="Legal entity, NEA licence & contact channels · 2FA required." icon="bi-building" tone="navy" size="lg"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Save profile</button></>}
    >
      <div className="row g-3">
        <div className="col-12 col-md-8"><label className="wm-set-label" htmlFor="wm-org-name">Legal entity</label><input id="wm-org-name" className="form-control" {...register("legalName")} /></div>
        <div className="col-12 col-md-4"><label className="wm-set-label" htmlFor="wm-org-kra">KRA PIN</label><input id="wm-org-kra" className="form-control" {...register("kraPin")} /></div>
        <div className="col-12 col-md-6"><label className="wm-set-label" htmlFor="wm-org-nea">NEA Licence</label><input id="wm-org-nea" className="form-control" {...register("neaLicense")} /></div>
        <div className="col-12 col-md-6"><label className="wm-set-label" htmlFor="wm-org-exp">Licence expiry</label><input id="wm-org-exp" type="date" className="form-control" {...register("neaExpiry")} /></div>
        <div className="col-12 col-md-4"><label className="wm-set-label" htmlFor="wm-org-ph">Support phone</label><input id="wm-org-ph" className="form-control" {...register("supportPhone")} /></div>
        <div className="col-12 col-md-4"><label className="wm-set-label" htmlFor="wm-org-sos">SOS hotline</label><input id="wm-org-sos" className="form-control" {...register("sosHotline")} /></div>
        <div className="col-12 col-md-4"><label className="wm-set-label" htmlFor="wm-org-em">Official email</label><input id="wm-org-em" type="email" className="form-control" {...register("email")} /></div>
        <div className="col-12"><label className="wm-set-label" htmlFor="wm-org-rsn">Reason for update</label><textarea id="wm-org-rsn" rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. Updated NEA licence after renewal" {...register("reason")} />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div>
        <div className="col-12 col-md-6"><label className="wm-set-label" htmlFor="wm-org-2fa">2FA code</label><input id="wm-org-2fa" className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} inputMode="numeric" maxLength={6} {...register("code")} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>{errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}</div>
      </div>
    </Modal>
  );
}

/* ================= S1 · Add/Edit Office Modal (?dialog=office) ================= */

const officeSchema = z.object({
  city: z.string().trim().min(2),
  county: z.string().trim().min(2),
  label: z.string().trim().min(2),
  address: z.string().trim().min(5),
  phone: z.string().trim().min(8),
  lead: z.string().trim().min(3),
  hours: z.string().trim().min(5),
  reason: z.string().trim().min(6),
});
type OfficeForm = z.infer<typeof officeSchema>;

function OfficeModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const open = s.dialog === "office" && perms.editOrg;
  const existing = sd.offices.find((o) => o.id === s.subject);
  const { register, reset, handleSubmit, formState: { errors } } = useForm<OfficeForm>({ resolver: zodResolver(officeSchema) });
  useEffect(() => {
    if (!open) return;
    reset(existing
      ? { ...existing, reason: "" }
      : { city: "", county: "Nakuru", label: "Branch Desk", address: "", phone: "+254 709 442 ", lead: "", hours: "Mon–Fri 08:00–17:00 EAT", reason: "" });
  }, [open, existing, reset]);
  if (!open) return null;

  const submit = (v: OfficeForm) => {
    const { reason, ...rest } = v;
    const saved = actions.saveOffice({ ...rest, id: existing?.id, isHq: existing?.isHq }, reason);
    if (saved) {
      toast.push({ tone: "success", title: existing ? "Office updated" : "Office added", msg: `${saved.city} · ${saved.label}` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={existing ? "Edit office location" : "Add Kenyan office"} subtitle="Published on worker support & /contact pages." icon="bi-geo-alt" tone="blue" size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}>Save office</button></>}
    >
      <div className="row g-3">
        <div className="col-6"><label className="wm-set-label">City / Town</label><input className="form-control" placeholder="e.g. Nakuru" {...register("city")} /></div>
        <div className="col-6"><label className="wm-set-label">County</label><select className="form-select" {...register("county")}>{COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div className="col-6"><label className="wm-set-label">Desk label</label><input className="form-control" {...register("label")} /></div>
        <div className="col-6"><label className="wm-set-label">Branch lead</label><input className="form-control" placeholder="e.g. Peter Njoroge" {...register("lead")} /></div>
        <div className="col-12"><label className="wm-set-label">Street address</label><input className="form-control" placeholder="Building, floor, road" {...register("address")} /></div>
        <div className="col-6"><label className="wm-set-label">Phone</label><input className="form-control" {...register("phone")} /></div>
        <div className="col-6"><label className="wm-set-label">Hours (EAT)</label><input className="form-control" {...register("hours")} /></div>
        <div className="col-12"><label className="wm-set-label">Reason</label><input className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. New county intake desk opened" {...register("reason")} /></div>
      </div>
    </Modal>
  );
}

/* ================= S2 · Integration Vault Editor (?dialog=vault) ================= */

function VaultModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { account, role } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  const item = sd.integrations.find((i) => i.id === s.subject);
  const open = s.dialog === "vault" && !!item && perms.editVault && (role === "super" || (role === "finance" && item.category === "money"));
  const [endpoint, setEndpoint] = useState("");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open && item) {
      setEndpoint(item.endpointUrl);
      setVals({});
      setReason(""); setCode(""); setSigner(""); setErr("");
    }
  }, [open, item]);
  if (!open || !item) return null;

  const submit = () => {
    if (reason.trim().length < 6) { setErr("Reason required (min 6 chars)."); return; }
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo is ${DEMO_2FA}.`); return; }
    if (item.moneyTouching && !signer) { setErr("Money rail credentials require a distinct 4-eyes co-signer."); return; }
    if (actions.saveVault(item.id, vals, endpoint, reason, signer || null)) {
      emit(item.id, "wm-flash-approved");
      toast.push({ tone: "success", title: `${item.label} vault updated`, msg: "Masked placeholders stored (SIMULATED — connects in Phase 2)." });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={`Credential vault · ${item.label}`} subtitle={`${item.vendor} · leave secret fields blank to keep existing value.`} icon="bi-key" tone={item.moneyTouching ? "gold" : "blue"} size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}><i className="bi bi-shield-lock me-1" /> Save to vault</button></>}
    >
      <div className="wm-set-form-stack">
        <div className="wm-lock-note"><i className="bi bi-shield-lock" /><span>Phase 1 simulator: entered values are never sent over the network or persisted in plaintext. Only masked suffixes update.</span></div>
        <div><label className="wm-set-label" htmlFor="wm-v-ep">Base endpoint URL</label><input id="wm-v-ep" className="form-control wm-code" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} /></div>
        {item.credentials.map((c) => (
          <div key={c.key}>
            <label className="wm-set-label" htmlFor={`wm-v-${c.key}`}>{c.label} <span className="wm-muted">({c.masked})</span></label>
            <input id={`wm-v-${c.key}`} type={c.secret ? "password" : "text"} className="form-control" placeholder={c.secret ? "Enter new secret to replace…" : c.masked} value={vals[c.key] ?? ""} onChange={(e) => setVals((p) => ({ ...p, [c.key]: e.target.value }))} />
          </div>
        ))}
        <div><label className="wm-set-label" htmlFor="wm-v-rsn">Reason</label><textarea id="wm-v-rsn" rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Quarterly credential rotation" /></div>
        <div className="row g-2">
          <div className="col-12 col-sm-6"><label className="wm-set-label" htmlFor="wm-v-2fa">2FA code</label><input id="wm-v-2fa" className="form-control wm-2fa-input" maxLength={6} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
          {item.moneyTouching && (
            <div className="col-12 col-sm-6"><label className="wm-set-label" htmlFor="wm-v-sig">4-eyes co-signer</label><select id="wm-v-sig" className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select approver…</option>{otherSigners(account.name).map((c) => <option key={c.id} value={c.name}>{c.name} · {c.role}</option>)}</select></div>
          )}
        </div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= S3 · BullMQ Queue Viewer Modal (?dialog=queue) ================= */

function QueueModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | "waiting" | "active" | "completed" | "failed">("all");
  if (s.dialog !== "queue" || !perms.automation) return null;

  const list = filter === "all" ? sd.queue : sd.queue.filter((q) => q.state === filter);
  const failedCount = sd.queue.filter((q) => q.state === "failed").length;

  return (
    <Modal open onClose={nav.close} title="Scheduler queue viewer" subtitle="BullMQ job states · SIMULATED local queue." icon="bi-layers" tone="navy" size="lg"
      footer={
        <>
          {perms.manageAutomation && failedCount > 0 && (
            <button className="btn wm-btn-danger btn-sm me-auto" onClick={() => nav.open({ confirm: "clear-failed:queue" })}>
              <i className="bi bi-trash3 me-1" /> Clear {failedCount} failed
            </button>
          )}
          <button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Close</button>
        </>
      }
    >
      <div className="wm-set-pills mb-3" role="tablist" aria-label="Queue state filter">
        {(["all", "waiting", "active", "completed", "failed"] as const).map((st) => (
          <button key={st} role="tab" aria-selected={filter === st} className={filter === st ? "is-active" : ""} onClick={() => setFilter(st)}>
            {st} ({st === "all" ? sd.queue.length : sd.queue.filter((q) => q.state === st).length})
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="wm-set-list">
          {list.map((q) => (
            <div key={q.id} className="wm-set-list-row">
              <QueueStateBadge state={q.state} />
              <span className="flex-grow-1 min-w-0">
                <strong>{q.jobName} <span className="wm-code ms-1">{q.id}</span></strong>
                <small>{q.payloadSummary} · queue <span className="wm-code">{q.queue}</span> · {fmtDateTime(q.enqueuedAt)} EAT</small>
                {q.error && <small className="text-danger">{q.error}</small>}
              </span>
              {q.state === "failed" && (
                <button className="btn wm-btn-ghost btn-sm" onClick={() => { actions.retryQueueItem(q.id); toast.push({ tone: "success", title: `Retried ${q.id}`, msg: "Simulated job completed." }); }}>
                  Retry
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty icon="bi-check2-all" title="Queue is empty" sub="No jobs match this state filter." />
      )}
    </Modal>
  );
}

/* ================= S3 · Edit Automation Cron Modal (?dialog=automation) ================= */

function AutomationModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const job = sd.automations.find((a) => a.id === s.subject);
  const open = s.dialog === "automation" && !!job && perms.manageAutomation;
  const [cron, setCron] = useState("");
  const [label, setLabel] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open && job) { setCron(job.cron); setLabel(job.scheduleLabel); setReason(""); setErr(""); } }, [open, job]);
  if (!open || !job) return null;

  const submit = () => {
    if (cron.trim().split(/\s+/).length < 5) { setErr("Enter a valid 5-field cron expression."); return; }
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (actions.updateAutomationCron(job.id, cron, label, reason)) {
      toast.push({ tone: "success", title: "Cron schedule updated", msg: `${job.name} → ${cron}` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={`Edit schedule · ${job.name}`} subtitle="All schedules execute in Africa/Nairobi (EAT)." icon="bi-clock" tone="blue" size="sm"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}>Save cron</button></>}
    >
      <div className="wm-set-form-stack">
        <div><label className="wm-set-label" htmlFor="wm-aut-cron">Cron expression</label><input id="wm-aut-cron" className="form-control wm-code" value={cron} onChange={(e) => setCron(e.target.value)} /></div>
        <div><label className="wm-set-label" htmlFor="wm-aut-lbl">Human label</label><input id="wm-aut-lbl" className="form-control" value={label} onChange={(e) => setLabel(e.target.value)} /></div>
        <div><label className="wm-set-label" htmlFor="wm-aut-rsn">Reason</label><textarea id="wm-aut-rsn" rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Shift STK push before banking cut-off" /></div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= S4 · Edit Platform Cap Modal (?dialog=cap) ================= */

function CapModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  const cap = sd.caps.find((c) => c.key === s.subject);
  const open = s.dialog === "cap" && !!cap && perms.editCaps;
  const [val, setVal] = useState(0);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open && cap) { setVal(cap.value); setReason(""); setCode(""); setSigner(""); setErr(""); } }, [open, cap]);
  if (!open || !cap) return null;

  const submit = () => {
    if (!Number.isFinite(val) || val < cap.min || val > cap.max) { setErr(`Must be between ${cap.min} and ${cap.max}.`); return; }
    if (val === cap.value) { setErr("Enter a different value."); return; }
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo is ${DEMO_2FA}.`); return; }
    if (!signer) { setErr("Cap changes require a 4-eyes co-signer."); return; }
    if (actions.updateCap(cap.key, val, reason, signer)) {
      emit(cap.key, "wm-flash-posted");
      toast.push({ tone: "success", title: `${cap.key} updated`, msg: `${formatCapValue(cap)} → ${cap.unit === "KES" ? kes(val) : `${val} ${cap.unit}`} · 4-eyes logged` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={`Edit cap · ${cap.key}`} subtitle={`${cap.label} · 2FA + 4-eyes co-sign required.`} icon="bi-sliders" tone="gold" size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}><i className="bi bi-shield-lock me-1" /> Commit cap</button></>}
    >
      <div className="wm-set-form-stack">
        <div className="wm-diff">
          <div className="wm-diff-cell wm-diff-before">{formatCapValue(cap)}</div>
          <div className="wm-diff-arrow"><i className="bi bi-arrow-right" /></div>
          <div className="wm-diff-cell wm-diff-after">{cap.unit === "KES" ? kes(val || 0) : `${val || 0} ${cap.unit}`}</div>
        </div>
        <div><label className="wm-set-label" htmlFor="wm-cap-val">New value ({cap.unit}) · min {cap.min} / max {cap.max}</label><input id="wm-cap-val" type="number" className="form-control" min={cap.min} max={cap.max} value={val} onChange={(e) => setVal(Number(e.target.value))} /></div>
        <div><label className="wm-set-label" htmlFor="wm-cap-rsn">Reason</label><textarea id="wm-cap-rsn" rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Board-approved risk ceiling adjustment" /></div>
        <div className="row g-2">
          <div className="col-12 col-sm-6"><label className="wm-set-label" htmlFor="wm-cap-2fa">2FA code</label><input id="wm-cap-2fa" className="form-control wm-2fa-input" maxLength={6} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
          <div className="col-12 col-sm-6"><label className="wm-set-label" htmlFor="wm-cap-sig">4-eyes co-signer</label><select id="wm-cap-sig" className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select approver…</option>{otherSigners(account.name).map((c) => <option key={c.id} value={c.name}>{c.name} · {c.role}</option>)}</select></div>
        </div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= S4 · Edit SOS Tier Modal (?dialog=sos-tier) ================= */

function SosTierModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { account } = useRole();
  const toast = useToast();
  const tier = sd.sosTiers.find((t) => t.id === s.subject);
  const open = s.dialog === "sos-tier" && !!tier && perms.editCaps;
  const [monthly, setMonthly] = useState(0);
  const [cap, setCap] = useState(0);
  const [cadence, setCadence] = useState<"monthly" | "bi-weekly">("monthly");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open && tier) { setMonthly(tier.monthlyKes); setCap(tier.coverageCapKes); setCadence(tier.cadence); setReason(""); setCode(""); setSigner(""); setErr(""); } }, [open, tier]);
  if (!open || !tier) return null;

  const submit = () => {
    if (monthly < 50 || cap < 10000) { setErr("Enter realistic KES values."); return; }
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (code !== DEMO_2FA) { setErr(`Demo 2FA code is ${DEMO_2FA}.`); return; }
    if (!signer) { setErr("Select a 4-eyes co-signer."); return; }
    if (actions.updateSosTier(tier.id, monthly, cap, cadence, reason, signer)) {
      toast.push({ tone: "success", title: `${tier.name} updated`, msg: `${kes(monthly)} / cap ${kes(cap)} · 4-eyes logged` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={`Edit SOS tier · ${tier.name}`} subtitle="Contribution & repatriation ceiling · 2FA + 4-eyes." icon="bi-heart-pulse" tone="red" size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}>Save tier</button></>}
    >
      <div className="wm-set-form-stack">
        <div className="row g-2">
          <div className="col-6"><label className="wm-set-label">Contribution (KES)</label><input type="number" className="form-control" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} /></div>
          <div className="col-6"><label className="wm-set-label">Coverage cap (KES)</label><input type="number" className="form-control" value={cap} onChange={(e) => setCap(Number(e.target.value))} /></div>
        </div>
        <div><label className="wm-set-label">Cadence</label><select className="form-select" value={cadence} onChange={(e) => setCadence(e.target.value as "monthly" | "bi-weekly")}><option value="monthly">Monthly</option><option value="bi-weekly">Bi-weekly</option></select></div>
        <div><label className="wm-set-label">Reason</label><textarea rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        <div className="row g-2">
          <div className="col-6"><label className="wm-set-label">2FA code</label><input className="form-control wm-2fa-input" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
          <div className="col-6"><label className="wm-set-label">4-eyes co-signer</label><select className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select…</option>{otherSigners(account.name).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
        </div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= S7 · Retention Modal (?dialog=retention) ================= */

function RetentionModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { account } = useRole();
  const toast = useToast();
  const open = s.dialog === "retention" && perms.editPrivacy;
  const [years, setYears] = useState(7);
  const [hold, setHold] = useState(false);
  const [holdReason, setHoldReason] = useState("");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setYears(sd.retention.years); setHold(sd.retention.legalHold); setHoldReason(sd.retention.holdReason); setReason(""); setCode(""); setSigner(""); setErr(""); } }, [open, sd.retention]);
  if (!open) return null;

  const submit = () => {
    if (years < 7 || years > 10) { setErr("Kenya DPA minimum is 7 years (max 10)."); return; }
    if (hold && holdReason.trim().length < 6) { setErr("Enter legal hold case reference."); return; }
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (code !== DEMO_2FA) { setErr(`Demo 2FA code is ${DEMO_2FA}.`); return; }
    if (!signer) { setErr("4-eyes co-signer required."); return; }
    if (actions.saveRetention(years, hold, holdReason, reason, signer)) {
      toast.push({ tone: "success", title: "Retention policy saved", msg: `${years} years · legal hold ${hold ? "active" : "off"}` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title="Retention & legal hold" subtitle="Minimum 7 years (Kenya DPA 2019) · 2FA + 4-eyes." icon="bi-journal-lock" tone="navy" size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}>Save policy</button></>}
    >
      <div className="wm-set-form-stack">
        <div><label className="wm-set-label">Retention period (years, 7–10)</label><input type="number" className="form-control" min={7} max={10} value={years} onChange={(e) => setYears(Number(e.target.value))} /></div>
        <label className="form-check"><input type="checkbox" className="form-check-input" checked={hold} onChange={(e) => setHold(e.target.checked)} /><span>Activate org-wide legal hold (suspends all disposal)</span></label>
        {hold && <div><label className="wm-set-label">Hold reference / authority</label><input className="form-control" value={holdReason} onChange={(e) => setHoldReason(e.target.value)} placeholder="e.g. ODPC Inquiry WM-LEG-2026-004" /></div>}
        <div><label className="wm-set-label">Reason</label><textarea rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        <div className="row g-2">
          <div className="col-6"><label className="wm-set-label">2FA code</label><input className="form-control wm-2fa-input" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
          <div className="col-6"><label className="wm-set-label">4-eyes co-signer</label><select className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select…</option>{otherSigners(account.name).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
        </div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= S8 · Add/Edit Outbound Webhook Modal (?dialog=webhook) ================= */

const whSchema = z.object({
  name: z.string().trim().min(3, "Endpoint name required."),
  url: z.url("Enter a valid HTTPS URL."),
  timeoutMs: z.number().min(1000).max(30000),
  retries: z.number().min(0).max(10),
  reason: z.string().trim().min(6, "Reason required."),
  code: z.string().refine((v): boolean => v === DEMO_2FA, `Demo 2FA code is ${DEMO_2FA}.`),
});
type WhForm = z.infer<typeof whSchema>;

function WebhookModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const open = s.dialog === "webhook" && perms.manageWebhooks;
  const existing = sd.webhooks.find((w) => w.id === s.subject);
  const [events, setEvents] = useState<string[]>(["loan.disbursed"]);
  const [evErr, setEvErr] = useState("");
  const { register, reset, setValue, handleSubmit, formState: { errors } } = useForm<WhForm>({ resolver: zodResolver(whSchema) });

  useEffect(() => {
    if (!open) return;
    setEvErr("");
    if (existing) {
      reset({ name: existing.name, url: existing.url, timeoutMs: existing.timeoutMs, retries: existing.retries, reason: "", code: "" });
      setEvents(existing.events);
    } else {
      reset({ name: "", url: "https://", timeoutMs: 5000, retries: 3, reason: "", code: "" });
      setEvents(["loan.disbursed", "repayment.received"]);
    }
  }, [open, existing, reset]);
  if (!open) return null;

  const submit = (v: WhForm) => {
    if (!events.length) { setEvErr("Select at least one event."); return; }
    const saved = actions.saveWebhook({ id: existing?.id, name: v.name, url: v.url, events, timeoutMs: v.timeoutMs, retries: v.retries }, v.reason);
    if (saved) {
      toast.push({ tone: "success", title: existing ? "Webhook updated" : "Webhook created", msg: `${saved.name} · ${saved.events.length} events` });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title={existing ? "Edit outbound webhook" : "Register outbound webhook"} subtitle="Signed with HMAC-SHA256 header · SIMULATED in Phase 1." icon="bi-broadcast-pin" tone="navy" size="lg"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}>Save webhook</button></>}
    >
      <div className="row g-3">
        <div className="col-12 col-md-5"><label className="wm-set-label" htmlFor="wm-wh-name">Name</label><input id="wm-wh-name" className={`form-control ${errors.name ? "is-invalid" : ""}`} placeholder="e.g. Nairobi BI Collector" {...register("name")} />{errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}</div>
        <div className="col-12 col-md-7"><label className="wm-set-label" htmlFor="wm-wh-url">HTTPS target URL</label><input id="wm-wh-url" className={`form-control wm-code ${errors.url ? "is-invalid" : ""}`} {...register("url")} />{errors.url && <div className="invalid-feedback d-block">{errors.url.message}</div>}</div>
        <div className="col-6"><label className="wm-set-label">Timeout (ms)</label><input type="number" className="form-control" {...register("timeoutMs", { valueAsNumber: true })} /></div>
        <div className="col-6"><label className="wm-set-label">Max retries</label><input type="number" className="form-control" {...register("retries", { valueAsNumber: true })} /></div>
        <div className="col-12">
          <span className="wm-set-label d-block">Subscribed events ({events.length})</span>
          <div className="wm-set-event-grid wm-scroll">
            {WEBHOOK_EVENTS.map((ev) => {
              const on = events.includes(ev);
              return (
                <button key={ev} type="button" aria-pressed={on} className={`wm-set-event-btn ${on ? "is-on" : ""}`} onClick={() => setEvents((p) => (on ? p.filter((x) => x !== ev) : [...p, ev]))}>
                  {on && <i className="bi bi-check2 me-1" />}{ev}
                </button>
              );
            })}
          </div>
          {evErr && <div className="text-danger wm-set-err mt-1">{evErr}</div>}
        </div>
        <div className="col-12"><label className="wm-set-label" htmlFor="wm-wh-rsn">Reason</label><input id="wm-wh-rsn" className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. Stream repayment events to treasury BI" {...register("reason")} /></div>
        <div className="col-12 col-md-6"><label className="wm-set-label" htmlFor="wm-wh-2fa">2FA code</label><input id="wm-wh-2fa" className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} maxLength={6} inputMode="numeric" {...register("code")} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div></div>
      </div>
    </Modal>
  );
}

/* ================= S8 · Test-Fire Webhook Modal (?dialog=test-webhook) ================= */

function TestWebhookModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const toast = useToast();
  const wh = sd.webhooks.find((w) => w.id === s.subject);
  const open = s.dialog === "test-webhook" && !!wh && perms.webhooks;
  const [ev, setEv] = useState("loan.disbursed");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<WebhookDelivery | null>(null);
  useEffect(() => { if (open && wh) { setEv(wh.events[0] ?? "loan.disbursed"); setResult(null); } }, [open, wh]);
  if (!open || !wh) return null;

  const fire = async () => {
    setBusy(true);
    const d = await actions.testFireWebhook(wh.id, ev);
    setBusy(false);
    setResult(d);
    if (d) toast.push({ tone: "success", title: `HTTP ${d.statusCode} · ${d.latencyMs}ms`, msg: `${wh.name} · ${ev} (SIMULATED)` });
  };

  return (
    <Modal open onClose={nav.close} title={`Test-fire · ${wh.name}`} subtitle={`${wh.url} · SIMULATED`} icon="bi-send" tone="gold" size="md"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Close</button><button className="btn wm-btn-accent btn-sm" disabled={busy} onClick={() => void fire()}><i className={`bi ${busy ? "bi-arrow-repeat wm-spin" : "bi-send-fill"} me-1`} />{busy ? "Firing..." : "Fire test event"}</button></>}
    >
      <div className="wm-set-form-stack">
        <div><label className="wm-set-label" htmlFor="wm-tw-ev">Event type</label><select id="wm-tw-ev" className="form-select" value={ev} onChange={(e) => setEv(e.target.value)}>{wh.events.map((e) => <option key={e} value={e}>{e}</option>)}</select></div>
        <pre className="wm-set-pre">{JSON.stringify({ id: "evt_sim_test", event: ev, createdAt: "2026-02-18T09:42:00+03:00", data: { ref: "WM-SIM-001", actor: "Oscar Kipkania", amountKes: 12500 } }, null, 2)}</pre>
        {result && (
          <div className="wm-set-hash">
            <i className="bi bi-check-circle-fill" />
            <div><strong>HTTP {result.statusCode} · {result.latencyMs} ms</strong><code>{result.requestId} · {fmtDateTime(result.at)} EAT</code></div>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ================= S5/S7 · Admin PIN Change Modal (?dialog=pin) ================= */

function PinModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { perms, actions } = useSettings();
  const { account } = useRole();
  const toast = useToast();
  const open = s.dialog === "pin" && perms.danger;
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setNextPin(""); setConfirmPin(""); setReason(""); setCode(""); setSigner(""); setErr(""); } }, [open]);
  if (!open) return null;

  const submit = () => {
    if (!/^\d{4}$/.test(nextPin) || nextPin !== confirmPin) { setErr("Enter matching 4-digit wallet PINs."); return; }
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (code !== DEMO_2FA) { setErr(`Demo 2FA code is ${DEMO_2FA}.`); return; }
    if (!signer) { setErr("PIN change requires 4-eyes co-sign."); return; }
    if (actions.changeAdminPin(reason, signer)) {
      toast.push({ tone: "success", title: "Admin wallet PIN rotated", msg: "4-eyes + audit entry recorded (SIMULATED)." });
      nav.close();
    }
  };

  return (
    <Modal open onClose={nav.close} title="Change admin wallet PIN" subtitle="Separate from login password · 2FA + 4-eyes co-sign." icon="bi-shield-lock" tone="red" size="sm"
      footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-danger btn-sm" onClick={submit}>Rotate PIN</button></>}
    >
      <div className="wm-set-form-stack">
        <div className="row g-2">
          <div className="col-6"><label className="wm-set-label">New 4-digit PIN</label><input type="password" inputMode="numeric" maxLength={4} className="form-control wm-2fa-input" value={nextPin} onChange={(e) => setNextPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" /></div>
          <div className="col-6"><label className="wm-set-label">Confirm PIN</label><input type="password" inputMode="numeric" maxLength={4} className="form-control wm-2fa-input" value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" /></div>
        </div>
        <div><label className="wm-set-label">Reason</label><input className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Scheduled 90-day PIN rotation" /></div>
        <div><label className="wm-set-label">2FA code</label><input className="form-control wm-2fa-input" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
        <div><label className="wm-set-label">4-eyes co-signer</label><select className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select…</option>{otherSigners(account.name).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
        {err && <div className="text-danger wm-set-err">{err}</div>}
      </div>
    </Modal>
  );
}

/* ================= HMAC Config Snapshot Export Wizard (?dialog=export) ================= */

function ExportModal() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { perms, actions } = useSettings();
  const toast = useToast();
  const open = s.dialog === "export" && perms.export;
  const [step, setStep] = useState(0);
  const [format, setFormat] = useState<"JSON" | "CSV">("JSON");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [digest, setDigest] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setStep(0); setFormat("JSON"); setReason(""); setCode(""); setDigest(""); setErr(""); } }, [open]);
  if (!open) return null;

  const run = async () => {
    if (reason.trim().length < 6) { setErr("Reason required."); return; }
    if (code !== DEMO_2FA) { setErr(`Demo 2FA code is ${DEMO_2FA}.`); return; }
    const h = await actions.exportConfigSnapshot(format, reason);
    if (h) {
      setDigest(h);
      setStep(2);
      toast.push({ tone: "success", title: "Config snapshot downloaded", msg: `${format} · HMAC ${h.slice(0, 12)}…` });
    }
  };

  return (
    <Modal open onClose={nav.close} title="Export org config snapshot" subtitle="Masked secrets only · HMAC-SHA256 demo manifest." icon="bi-file-earmark-lock" tone="navy" size="md"
      footer={
        step === 0 ? <><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => setStep(1)}>Continue</button></>
          : step === 1 ? <><button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(0)}>Back</button><button className="btn wm-btn-primary btn-sm" onClick={() => void run()}><i className="bi bi-download me-1" /> Sign &amp; download</button></>
            : <button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Done</button>
      }
    >
      <Steps current={step} labels={["Format", "Authorize", "Sealed"]} />
      {step === 0 && (
        <div className="wm-set-form-stack">
          <div><label className="wm-set-label" htmlFor="wm-ce-fmt">Format</label><select id="wm-ce-fmt" className="form-select" value={format} onChange={(e) => setFormat(e.target.value as "JSON" | "CSV")}><option value="JSON">JSON (full org snapshot + manifest)</option><option value="CSV">CSV (flags, caps &amp; adapters)</option></select></div>
          <div className="wm-lock-note"><i className="bi bi-shield-lock" /><span>Vault secrets are stripped — only key counts and masked values are included.</span></div>
        </div>
      )}
      {step === 1 && (
        <div className="wm-set-form-stack">
          <div><label className="wm-set-label" htmlFor="wm-ce-rsn">Reason</label><textarea id="wm-ce-rsn" rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Pre-release governance snapshot" /></div>
          <div><label className="wm-set-label" htmlFor="wm-ce-2fa">2FA code</label><input id="wm-ce-2fa" className="form-control wm-2fa-input" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div></div>
          {err && <div className="text-danger wm-set-err">{err}</div>}
        </div>
      )}
      {step === 2 && (
        <div className="wm-set-hash"><i className="bi bi-patch-check-fill" /><div><strong>HMAC-SHA256 digest</strong><code>{digest}</code></div></div>
      )}
    </Modal>
  );
}

/* ================= ConfirmFlow Host (?confirm=kind:id) ================= */

function ConfirmHost() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  if (!s.confirm) return null;

  const [kind, ...rest] = s.confirm.split(":");
  const id = rest.join(":");
  const integration = sd.integrations.find((i) => i.id === id);
  const job = sd.automations.find((a) => a.id === id);
  const flag = sd.flags.find((f) => f.key === id);
  const wh = sd.webhooks.find((w) => w.id === id);
  const office = sd.offices.find((o) => o.id === id);

  if (kind === "rotate-int" && integration && perms.editVault) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: `Rotate ${integration.label} secret`, icon: "bi-arrow-repeat", tone: "gold",
        entity: `${integration.label} · ${integration.vendor}`, before: "Current secret active", after: "New rotated secret (SIMULATED)",
        requireCosign: integration.moneyTouching, excludedSigner: account.name, submitLabel: "Rotate secret",
      }} onSubmit={(reason, cosigner) => {
        if (actions.rotateIntegration(integration.id, reason, cosigner)) {
          emit(integration.id, "wm-flash-posted");
          toast.push({ tone: "success", title: "Secret rotated", msg: integration.label });
        }
        nav.close();
      }} />
    );
  }
  if (kind === "revoke-int" && integration && perms.danger) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: `Revoke ${integration.label}`, icon: "bi-slash-circle", tone: "red",
        entity: integration.label, before: integration.status, after: "revoked · adapter disabled",
        requireCosign: true, excludedSigner: account.name, submitLabel: "Revoke adapter",
      }} onSubmit={(reason, cosigner) => {
        if (actions.revokeIntegration(integration.id, reason, cosigner ?? "")) {
          emit(integration.id, "wm-flash-overdue");
          toast.push({ tone: "warning", title: "Adapter revoked", msg: integration.label });
        }
        nav.close();
      }} />
    );
  }
  if ((kind === "pause-all" || kind === "resume-all") && perms.manageAutomation) {
    const pause = kind === "pause-all";
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: pause ? "Pause ALL automation jobs" : "Resume ALL automation jobs", icon: pause ? "bi-pause-circle" : "bi-play-circle",
        tone: pause ? "red" : "green", entity: "BullMQ Scheduler (10 recurring jobs)",
        before: pause ? "Active schedules running" : "All schedules paused", after: pause ? "Emergency global pause" : "Schedules resumed",
        submitLabel: pause ? "Pause all" : "Resume all",
      }} onSubmit={(reason) => {
        actions.toggleAllAutomation(pause, reason);
        toast.push({ tone: pause ? "warning" : "success", title: pause ? "All automation paused" : "Automation resumed" });
        nav.close();
      }} />
    );
  }
  if (kind === "toggle-job" && job && perms.manageAutomation) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: job.status === "active" ? `Pause ${job.name}` : `Resume ${job.name}`, icon: "bi-clock-history", tone: "blue",
        entity: `${job.name} (${job.cron})`, before: job.status, after: job.status === "active" ? "paused" : "active",
        submitLabel: job.status === "active" ? "Pause job" : "Resume job",
      }} onSubmit={(reason) => {
        actions.toggleAutomation(job.id, reason);
        emit(job.id, "wm-flash-posted");
        toast.push({ tone: "info", title: "Automation updated", msg: job.name });
        nav.close();
      }} />
    );
  }
  if (kind === "run-job" && job && perms.automation) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: `Run ${job.name} now`, icon: "bi-play-fill", tone: "blue",
        entity: `${job.name} · queue ${job.queue}`, before: "Waiting for next cron", after: "Enqueued immediately (SIMULATED)",
        submitLabel: "Run now",
      }} onSubmit={(reason) => {
        const q = actions.runAutomationNow(job.id, reason);
        if (q) { emit(job.id, "wm-flash-approved"); toast.push({ tone: "info", title: `Enqueued ${q.id}`, msg: job.name }); }
        nav.close();
      }} />
    );
  }
  if (kind === "clear-failed" && perms.manageAutomation) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Clear failed queue jobs", icon: "bi-trash3", tone: "red",
        entity: "BullMQ dead-letter jobs", before: "Failed jobs retained", after: "Cleared (audit retained)", submitLabel: "Clear failed",
      }} onSubmit={(reason) => { actions.clearFailedQueue(reason); toast.push({ tone: "info", title: "Failed queue cleared" }); nav.close(); }} />
    );
  }
  if (kind === "toggle-flag" && flag && perms.editFlags) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: `${flag.enabled ? "Disable" : "Enable"} ${flag.key}`, icon: "bi-toggles", tone: flag.enabled ? "gold" : "green",
        entity: flag.label, entitySub: flag.description, before: flag.enabled ? "enabled" : "disabled", after: flag.enabled ? "disabled" : "enabled",
        requireCosign: flag.sensitive, excludedSigner: account.name, submitLabel: flag.enabled ? "Disable flag" : "Enable flag",
      }} onSubmit={(reason, cosigner) => {
        if (actions.toggleFlag(flag.key, reason, cosigner)) {
          emit(flag.key, "wm-flash-posted");
          toast.push({ tone: "success", title: `${flag.key} ${flag.enabled ? "disabled" : "enabled"}` });
        }
        nav.close();
      }} />
    );
  }
  if (kind === "toggle-wh" && wh && perms.manageWebhooks) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: wh.status === "paused" ? "Resume webhook" : "Pause webhook", icon: "bi-broadcast-pin", tone: "blue",
        entity: wh.name, before: wh.status, after: wh.status === "paused" ? "active" : "paused", submitLabel: "Confirm",
      }} onSubmit={(reason) => { actions.toggleWebhook(wh.id, reason); emit(wh.id, "wm-flash-posted"); toast.push({ tone: "info", title: "Webhook status updated" }); nav.close(); }} />
    );
  }
  if (kind === "rotate-wh" && wh && perms.manageWebhooks) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Rotate webhook signing secret", icon: "bi-key", tone: "gold",
        entity: wh.name, before: wh.secretMasked, after: "New whsec_ secret (SIMULATED)", submitLabel: "Rotate secret",
      }} onSubmit={(reason) => { actions.rotateWebhookSecret(wh.id, reason); toast.push({ tone: "success", title: "Webhook secret rotated" }); nav.close(); }} />
    );
  }
  if (kind === "delete-wh" && wh && perms.manageWebhooks) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Delete outbound webhook", icon: "bi-trash3", tone: "red",
        entity: wh.name, before: wh.url, after: "Removed", requireCosign: true, excludedSigner: account.name, submitLabel: "Delete webhook",
      }} onSubmit={(reason, cosigner) => { actions.deleteWebhook(wh.id, reason, cosigner ?? ""); toast.push({ tone: "warning", title: "Webhook deleted" }); nav.close(); }} />
    );
  }
  if (kind === "delete-office" && office && perms.editOrg) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Remove office location", icon: "bi-geo-alt", tone: "red",
        entity: `${office.city} · ${office.label}`, before: office.address, after: "Removed", submitLabel: "Remove office",
      }} onSubmit={(reason) => { actions.deleteOffice(office.id, reason); toast.push({ tone: "warning", title: "Office removed" }); nav.close(); }} />
    );
  }
  if (kind === "rotate-master" && perms.danger) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Rotate master HMAC key", icon: "bi-key-fill", tone: "red",
        entity: sd.masterKeyId, before: sd.masterKeyId, after: "New key version (SIMULATED)",
        requireCosign: true, excludedSigner: account.name, submitLabel: "Rotate master key",
      }} onSubmit={(reason, cosigner) => {
        const next = actions.rotateMasterKey(reason, cosigner ?? "");
        if (next) toast.push({ tone: "success", title: "Master key rotated", msg: next });
        nav.close();
      }} />
    );
  }
  if (kind === "reset-demo" && perms.danger) {
    return (
      <ConfirmFlow open onClose={nav.close} config={{
        title: "Reset local demo state", icon: "bi-arrow-counterclockwise", tone: "red",
        entity: "Phase-1 localStorage stores", before: "Current local edits", after: "Seeded Kenyan mock defaults", submitLabel: "Reset demo",
      }} onSubmit={(reason) => { actions.resetDemoState(reason); toast.push({ tone: "info", title: "Demo state restored" }); nav.close(); }} />
    );
  }
  return null;
}
