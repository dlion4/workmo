// src/pages/recruiter/communications/CommsModals.tsx — 9 deep-linkable modals & confirms for R-7
import { useEffect, useState } from "react";
import { ATTACHMENT_LIBRARY, COMM_EVENT_DEFS } from "../../../data/mockComms";
import { fmtDate, maskPhone } from "../../../data/format";
import {
  commsZodToMap,
  escalateSchema,
  templateSchema,
  type CommsErrorMap,
} from "../../../schemas/commsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type { CommChannel, CommTemplate, CommThread } from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { PhoneInput } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function CommsModals({
  activeModal,
  targetThread,
  targetTemplate,
  attachmentName,
  unreadThreads,
  unreadBroadcasts,
  ownerPhone,
  onClose,
  onChanged,
  onThreadArchived,
  onPrefsReset,
}: {
  activeModal: string;
  targetThread: CommThread | null;
  targetTemplate: CommTemplate | null;
  attachmentName: string;
  unreadThreads: number;
  unreadBroadcasts: number;
  ownerPhone: string;
  onClose: () => void;
  onChanged: () => void;
  onThreadArchived: (thread: CommThread) => void;
  onPrefsReset: () => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  /* Template editor */
  const [tplForm, setTplForm] = useState<{
    title: string;
    kind: CommTemplate["kind"];
    language: "en" | "sw";
    channel: "whatsapp" | "sms";
    body: string;
  }>({ title: "", kind: "follow-up", language: "en", channel: "whatsapp", body: "" });
  const [tplErrors, setTplErrors] = useState<CommsErrorMap>({});

  /* Escalate */
  const [desk, setDesk] = useState<"support" | "finance" | "compliance">("support");
  const [escReason, setEscReason] = useState("");
  const [escErrors, setEscErrors] = useState<CommsErrorMap>({});

  /* Test send */
  const [testChannel, setTestChannel] = useState<CommChannel>("whatsapp");
  const [testPhone, setTestPhone] = useState(ownerPhone);
  const [testResult, setTestResult] = useState<{ ref: string; latencyMs: number; note: string } | null>(null);

  useEffect(() => {
    if (activeModal === "template-edit") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setTplErrors({});
      if (targetTemplate) {
        setTplForm({
          title: targetTemplate.title,
          kind: targetTemplate.kind,
          language: targetTemplate.language,
          channel: targetTemplate.channel,
          body: targetTemplate.body,
        });
      } else {
        setTplForm({ title: "", kind: "follow-up", language: "en", channel: "whatsapp", body: "" });
      }
    }
    if (activeModal === "escalate") {
      setDesk(targetThread?.category === "finance" ? "finance" : "support");
      setEscReason("");
      setEscErrors({});
    }
    if (activeModal === "test-send") {
      setTestChannel("whatsapp");
      setTestPhone(ownerPhone);
      setTestResult(null);
    }
  }, [activeModal, targetTemplate, targetThread, ownerPhone]);

  const attachment = ATTACHMENT_LIBRARY.find((a) => a.name === attachmentName) ?? null;

  return (
    <div className="page-recr-communications">
      {/* 1. Template editor (create / edit) */}
      <ModalShell
        open={activeModal === "template-edit"}
        onClose={onClose}
        size="lg"
        title={targetTemplate ? `Edit ${targetTemplate.id}` : "New Message Template"}
        subtitle="Use {{NAME}}, {{ROLE}}, {{REF_CODE}} and {{LINK}} merge fields."
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                const parsed = templateSchema.safeParse(tplForm);
                if (!parsed.success) {
                  setTplErrors(commsZodToMap(parsed.error));
                  return;
                }
                setTplErrors({});
                setBusy(true);
                try {
                  const saved = await recruiterService.upsertTemplate({ ...tplForm, id: targetTemplate?.id });
                  onChanged();
                  pushToast("success", targetTemplate ? "Template updated" : "Template created", `${saved.id} · ${saved.title}`);
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              {targetTemplate ? "Save changes" : "Create template"}
            </button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="wm-form-label" htmlFor="te-title">Title <span className="text-danger">*</span></label>
            <input
              id="te-title"
              type="text"
              className={`wm-input ${tplErrors.title ? "is-invalid" : ""}`}
              value={tplForm.title}
              onChange={(e) => setTplForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Passport expiry reminder (Kiswahili)"
            />
            {tplErrors.title && <div className="wm-form-error">{tplErrors.title}</div>}
          </div>
          <div className="col-4 col-md-2">
            <label className="wm-form-label" htmlFor="te-kind">Kind</label>
            <select id="te-kind" className="wm-select" value={tplForm.kind} onChange={(e) => setTplForm((p) => ({ ...p, kind: e.target.value as CommTemplate["kind"] }))}>
              <option value="pitch">Pitch</option>
              <option value="follow-up">Follow-up</option>
              <option value="invite">Invite</option>
            </select>
          </div>
          <div className="col-4 col-md-2">
            <label className="wm-form-label" htmlFor="te-lang">Language</label>
            <select id="te-lang" className="wm-select" value={tplForm.language} onChange={(e) => setTplForm((p) => ({ ...p, language: e.target.value as "en" | "sw" }))}>
              <option value="en">English</option>
              <option value="sw">Kiswahili</option>
            </select>
          </div>
          <div className="col-4 col-md-2">
            <label className="wm-form-label" htmlFor="te-chan">Channel</label>
            <select id="te-chan" className="wm-select" value={tplForm.channel} onChange={(e) => setTplForm((p) => ({ ...p, channel: e.target.value as "whatsapp" | "sms" }))}>
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
              <label className="wm-form-label mb-0" htmlFor="te-body">Body <span className="text-danger">*</span></label>
              <div className="d-flex gap-1 flex-wrap">
                {["{{NAME}}", "{{ROLE}}", "{{REF_CODE}}", "{{LINK}}"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="wm-merge-chip"
                    onClick={() => setTplForm((p) => ({ ...p, body: `${p.body}${p.body && !p.body.endsWith(" ") ? " " : ""}${m}` }))}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="te-body"
              rows={5}
              className={`wm-textarea ${tplErrors.body ? "is-invalid" : ""}`}
              value={tplForm.body}
              onChange={(e) => setTplForm((p) => ({ ...p, body: e.target.value }))}
            />
            {tplErrors.body && <div className="wm-form-error">{tplErrors.body}</div>}
            <div className="wm-form-hint wm-tabular">
              {tplForm.body.length}/600 characters · {Math.max(1, Math.ceil(tplForm.body.length / 160))} SMS part(s)
            </div>
          </div>
        </div>
      </ModalShell>

      {/* 2. Delete template (reason required) */}
      <ConfirmDialog
        open={activeModal === "template-delete"}
        onClose={onClose}
        title={targetTemplate ? `Delete “${targetTemplate.title}”?` : "Delete template"}
        description="The template is removed from your library. Messages already composed from it are unaffected."
        confirmLabel="Delete template"
        confirmTone="danger"
        requireReason
        reasonLabel="Reason for deleting (audit)"
        reasonPlaceholder="e.g. Replaced by the updated Kiswahili pitch…"
        busy={busy}
        onConfirm={async () => {
          if (!targetTemplate) return;
          setBusy(true);
          try {
            await recruiterService.deleteTemplate(targetTemplate.id);
            onChanged();
            pushToast("warning", "Template deleted", targetTemplate.title);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 3. Archive thread (reason required) */}
      <ConfirmDialog
        open={activeModal === "archive"}
        onClose={onClose}
        title={targetThread ? `Archive “${targetThread.participantName}”?` : "Archive thread"}
        description="Archived conversations leave the inbox but stay searchable in S8. You can restore them at any time."
        confirmLabel="Archive thread"
        confirmTone="danger"
        requireReason
        reasonLabel="Why archive this conversation?"
        reasonPlaceholder="e.g. Placement completed — no further follow-up needed…"
        busy={busy}
        onConfirm={async (reason) => {
          if (!targetThread) return;
          setBusy(true);
          try {
            const updated = await recruiterService.archiveThread(targetThread.id, true, reason);
            onThreadArchived(updated);
            onChanged();
            pushToast("warning", "Thread archived", updated.subject);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 4. Restore thread */}
      <ConfirmDialog
        open={activeModal === "restore"}
        onClose={onClose}
        title={targetThread ? `Restore “${targetThread.participantName}”?` : "Restore thread"}
        description="The conversation returns to your inbox and its unread state is preserved."
        confirmLabel="Restore to inbox"
        confirmTone="success"
        busy={busy}
        onConfirm={async () => {
          if (!targetThread) return;
          setBusy(true);
          try {
            await recruiterService.archiveThread(targetThread.id, false);
            onChanged();
            pushToast("success", "Thread restored", targetThread.subject);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        {targetThread?.archivedReason && (
          <div className="wm-card-muted p-3 rounded-3 small">
            <strong>Archived because:</strong> {targetThread.archivedReason}
          </div>
        )}
      </ConfirmDialog>

      {/* 5. Mark all read */}
      <ConfirmDialog
        open={activeModal === "mark-all"}
        onClose={onClose}
        title="Mark everything as read?"
        description={`Clears ${unreadThreads} unread thread${unreadThreads === 1 ? "" : "s"} and ${unreadBroadcasts} unread broadcast${unreadBroadcasts === 1 ? "" : "s"}.`}
        confirmLabel="Mark all read"
        confirmTone="primary"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            const [t, b] = await Promise.all([recruiterService.markAllThreadsRead(), recruiterService.markAllBroadcastsRead()]);
            onChanged();
            pushToast("success", "All caught up", `${t} thread message(s) and ${b} broadcast(s) marked read.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 6. Escalate to desk (reason) */}
      <ModalShell
        open={activeModal === "escalate"}
        onClose={onClose}
        size="md"
        title="Escalate to a WORKMO Desk"
        subtitle={targetThread ? `${targetThread.participantName} · ${targetThread.id}` : "Creates a simulated ticket in R-8 Support."}
        headerBadge={<SimulatedBadge label="Ticket · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                const parsed = escalateSchema.safeParse({ desk, reason: escReason });
                if (!parsed.success) {
                  setEscErrors(commsZodToMap(parsed.error));
                  return;
                }
                setEscErrors({});
                setBusy(true);
                try {
                  if (targetThread) {
                    const res = await recruiterService.escalateThreadSimulated(targetThread.id, desk, escReason);
                    onChanged();
                    pushToast("warning", `Escalated · ${res.ticketRef}`, `${desk.toUpperCase()} desk notified (SIMULATED).`);
                  } else {
                    const ref = `WM-TKT-2026-${Math.floor(5200 + Math.random() * 4799)}`;
                    pushToast("warning", `Issue reported · ${ref}`, "Compliance review queued (SIMULATED).");
                  }
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Create ticket
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-form-label">Escalate to</label>
            <div className="btn-group btn-group-sm w-100" role="group">
              {(["support", "finance", "compliance"] as const).map((d) => (
                <button key={d} type="button" className={`btn ${desk === d ? "btn-primary" : "btn-outline-secondary"} text-capitalize`} onClick={() => setDesk(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="wm-form-label" htmlFor="es-reason">What do you need help with? <span className="text-danger">*</span></label>
            <textarea
              id="es-reason"
              rows={3}
              className={`wm-textarea ${escErrors.reason ? "is-invalid" : ""}`}
              placeholder="e.g. Payout UAT28X9SIM is still pending after 24h…"
              value={escReason}
              onChange={(e) => setEscReason(e.target.value)}
            />
            {escErrors.reason && <div className="wm-form-error">{escErrors.reason}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 7. Attachment preview */}
      <ModalShell
        open={activeModal === "attachment"}
        onClose={onClose}
        size="md"
        title={attachment ? attachment.name : attachmentName || "Attachment"}
        subtitle={attachment ? `${attachment.sizeLabel} · ${attachment.kind.toUpperCase()}` : undefined}
        headerBadge={<SimulatedBadge label="Preview · SIM" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => pushToast("info", "SIMULATED download", `${attachmentName} would download in Phase 2.`)}
            >
              <i className="bi bi-download" />
              Download (SIM)
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Close
            </button>
          </>
        }
      >
        <div className="wm-card-muted p-4 rounded-3 text-center mb-3">
          <i className={`bi ${attachment?.kind === "image" ? "bi-file-earmark-image" : attachment?.kind === "sheet" ? "bi-file-earmark-spreadsheet" : "bi-file-earmark-pdf"} display-4 text-primary`} />
          <div className="fw-semibold mt-2">{attachmentName}</div>
        </div>
        <p className="small text-secondary mb-0">
          {attachment?.description ?? "No inline preview is available for this file in Phase 1."}
        </p>
      </ModalShell>

      {/* 8. Channel test-send */}
      <ModalShell
        open={activeModal === "test-send"}
        onClose={onClose}
        size="md"
        title="Test a Delivery Channel"
        subtitle="Sends a SIMULATED test and reports a fake round-trip latency (300–800ms)."
        headerBadge={<SimulatedBadge label="Healthcheck · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Close
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await recruiterService.testChannelSimulated(testChannel, testPhone);
                  setTestResult(res);
                  pushToast("info", `Healthy · ${res.latencyMs}ms (SIM)`, res.ref);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Run test
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="btn-group btn-group-sm w-100" role="group">
            {(["whatsapp", "sms", "email", "inapp"] as CommChannel[]).map((c) => (
              <button key={c} type="button" className={`btn ${testChannel === c ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setTestChannel(c)}>
                {c === "inapp" ? "In-app" : c === "sms" ? "SMS" : c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
          {(testChannel === "whatsapp" || testChannel === "sms") && (
            <PhoneInput id="ts-phone" label="Test number (+254)" required value={testPhone} onChange={setTestPhone} />
          )}
          {testResult && (
            <div className="p-3 rounded-3 border border-success small">
              <div className="fw-bold text-success"><i className="bi bi-check-circle-fill me-1" />{testResult.ref}</div>
              <div className="text-secondary mt-1">{testResult.note}</div>
              <div className="wm-tabular mt-1">Latency {testResult.latencyMs}ms · {fmtDate(new Date().toISOString(), true)}</div>
            </div>
          )}
          {testPhone && <div className="text-secondary small wm-tabular">Using {maskPhone(testPhone)}</div>}
        </div>
      </ModalShell>

      {/* 9. Reset channel prefs (reason required) */}
      <ConfirmDialog
        open={activeModal === "prefs-reset"}
        onClose={onClose}
        title="Reset channel preferences?"
        description={`Restores the default matrix for ${COMM_EVENT_DEFS.length} event types. SOS alerts always remain on every channel.`}
        confirmLabel="Reset to defaults"
        confirmTone="danger"
        requireReason
        reasonLabel="Reason for resetting"
        reasonPlaceholder="e.g. Too many SMS alerts — starting fresh…"
        onConfirm={() => {
          onPrefsReset();
          pushToast("warning", "Preferences reset", "Default channel matrix restored (unsaved until you press Save).");
          onClose();
        }}
      />
    </div>
  );
}
