// src/pages/recruiter/communications/CommsDrawers.tsx — 3 deep-linkable tabbed drawers for R-7
import { useMemo } from "react";
import { ATTACHMENT_LIBRARY, renderMergeFields } from "../../../data/mockComms";
import { buildInviteUrl, fmtDate, maskPhone, relativeTime } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import { recruiterService } from "../../../services/recruiterService";
import type {
  CommBroadcast,
  CommTemplate,
  CommThread,
  RecruiterRoute,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { EmptyState, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { ChannelChip } from "./ChannelChip";

export const BROADCAST_META: Record<CommBroadcast["category"], { label: string; icon: string }> = {
  commission: { label: "Commission notice", icon: "bi-cash-coin" },
  policy: { label: "Policy update", icon: "bi-shield-check" },
  jobs: { label: "New jobs to pitch", icon: "bi-briefcase" },
  training: { label: "Training", icon: "bi-mortarboard" },
  safety: { label: "Safety", icon: "bi-exclamation-octagon" },
};

export function CommsDrawers({
  infoThread,
  broadcast,
  template,
  tab,
  onTabChange,
  onCloseInfo,
  onCloseBroadcast,
  onCloseTemplate,
  referralCode,
  onOpenModal,
  onCompose,
  onNavigate,
  onChanged,
}: {
  infoThread: CommThread | null;
  broadcast: CommBroadcast | null;
  template: CommTemplate | null;
  tab: string;
  onTabChange: (t: string) => void;
  onCloseInfo: () => void;
  onCloseBroadcast: () => void;
  onCloseTemplate: () => void;
  referralCode: string;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onCompose: (preset: Record<string, string>) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onChanged: () => void;
}) {
  const { pushToast } = useToast();

  const infoTab = ["overview", "files", "audit"].includes(tab) ? tab : "overview";
  const bTab = ["message", "actions", "audience"].includes(tab) ? tab : "message";
  const tTab = ["preview", "fields", "usage"].includes(tab) ? tab : "preview";

  const threadFiles = useMemo(
    () => (infoThread ? infoThread.messages.flatMap((m) => (m.attachments ?? []).map((a) => ({ a, m }))) : []),
    [infoThread]
  );

  const tplPreview = template
    ? renderMergeFields(template.body, {
        name: "Brian",
        role: "Heavy Truck Driver (Riyadh)",
        refCode: referralCode,
        link: buildInviteUrl(referralCode),
      })
    : "";

  return (
    <div className="page-recr-communications">
      {/* 1. Thread Info Drawer (?info=WM-THR-0001) */}
      <Drawer
        open={Boolean(infoThread)}
        onClose={onCloseInfo}
        wide
        title={infoThread ? infoThread.participantName : "Thread"}
        subtitle={infoThread ? `${infoThread.id} · ${infoThread.participantRole}` : undefined}
        headerBadge={infoThread ? <ChannelChip channel={infoThread.channel} /> : undefined}
        footer={
          infoThread && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                onClick={() => onOpenModal("archive", { target: infoThread.id })}
                disabled={infoThread.archived}
              >
                <i className="bi bi-archive" />
                {infoThread.archived ? "Already archived" : "Archive thread"}
              </button>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onOpenModal("escalate", { target: infoThread.id })}
                >
                  <i className="bi bi-arrow-up-right-circle" />
                  Escalate
                </button>
                {infoThread.leadId && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-primary wm-btn-sm"
                    onClick={() => onNavigate("/recruiter/recruits", { lead: infoThread.leadId! })}
                  >
                    <i className="bi bi-person-badge" />
                    Open in R-3
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {infoThread && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "overview", label: "Overview" },
                { id: "files", label: `Files (${threadFiles.length})` },
                { id: "audit", label: "Audit" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={infoTab === t.id}
                  className={`wm-tab-btn ${infoTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {infoTab === "overview" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-card p-3">
                  <div className="small fw-bold text-uppercase text-secondary mb-1">Subject</div>
                  <div className="fw-semibold">{infoThread.subject}</div>
                </div>
                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Participant</div>
                      <div className="fw-semibold mt-1">{infoThread.participantName}</div>
                      <div className="text-secondary wm-tabular">{infoThread.participantRef ?? "—"}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Phone (masked)</div>
                      <div className="fw-semibold wm-tabular mt-1">
                        {infoThread.phone ? maskPhone(infoThread.phone) : "In-app only"}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Messages</div>
                      <div className="fw-semibold wm-tabular mt-1">{infoThread.messages.length}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Last activity</div>
                      <div className="fw-semibold wm-tabular mt-1">{fmtDate(infoThread.lastAt, true)}</div>
                      <div className="text-secondary" style={{ fontSize: "0.68rem" }}>{relativeTime(infoThread.lastAt)}</div>
                    </div>
                  </div>
                </div>
                {infoThread.escalatedTo && (
                  <div className="p-3 rounded-3 border border-warning small">
                    <i className="bi bi-arrow-up-right-circle me-1 text-warning" />
                    Escalated to <strong className="text-capitalize">{infoThread.escalatedTo}</strong> desk.
                  </div>
                )}
                {infoThread.archived && infoThread.archivedReason && (
                  <div className="p-3 rounded-3 border small">
                    <strong>Archive reason:</strong> {infoThread.archivedReason}
                  </div>
                )}
              </div>
            )}

            {infoTab === "files" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {threadFiles.length === 0 ? (
                  <EmptyState icon="bi-paperclip" title="No attachments in this thread" description="Files shared in this conversation will list here with a preview button." />
                ) : (
                  threadFiles.map(({ a, m }) => (
                    <div key={`${m.id}-${a.id}`} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
                      <div>
                        <div className="fw-semibold"><i className="bi bi-file-earmark-text me-1 text-primary" />{a.name}</div>
                        <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                          {a.sizeLabel} · {m.direction === "inbound" ? "received" : "sent"} {fmtDate(m.at, true)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="wm-btn wm-btn-secondary wm-btn-sm"
                        onClick={() => onOpenModal("attachment", { att: a.name })}
                      >
                        <i className="bi bi-eye" />
                        Preview
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {infoTab === "audit" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                <div className="d-flex justify-content-end">
                  <SimulatedBadge label="HMAC · SIM" />
                </div>
                {infoThread.messages.map((m) => (
                  <div key={m.id} className="wm-card-muted p-3 rounded-3">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <span className="fw-semibold text-capitalize">
                        {m.direction} · {m.channel}
                      </span>
                      <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {fmtDate(m.at, true)}
                      </span>
                    </div>
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                      Status: {m.status.replace("-", " ")}
                      {m.ref ? ` · Ref ${m.ref}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 2. Broadcast Detail Drawer (?broadcast=WM-BRD-2026-00135) */}
      <Drawer
        open={Boolean(broadcast)}
        onClose={onCloseBroadcast}
        wide
        title={broadcast ? broadcast.title : "Broadcast"}
        subtitle={broadcast ? `${broadcast.id} · ${fmtDate(broadcast.at, true)} · ${broadcast.author}` : undefined}
        headerBadge={
          broadcast ? (
            <span className={`wm-pill wm-pill--${broadcast.category}`}>
              <i className={`bi ${BROADCAST_META[broadcast.category].icon}`} />
              {BROADCAST_META[broadcast.category].label}
            </span>
          ) : undefined
        }
        footer={
          broadcast && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={async () => {
                  const res = await recruiterService.toggleBroadcastSaved(broadcast.id);
                  onChanged();
                  pushToast("success", res.saved ? "Broadcast saved" : "Removed from saved", broadcast.title);
                }}
              >
                <i className={`bi ${broadcast.saved ? "bi-bookmark-fill text-warning" : "bi-bookmark"}`} />
                {broadcast.saved ? "Saved" : "Save"}
              </button>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={async () => {
                    await recruiterService.markBroadcastRead(broadcast.id, !broadcast.read);
                    onChanged();
                    pushToast("info", broadcast.read ? "Marked unread" : "Marked read", broadcast.title);
                  }}
                >
                  <i className={`bi ${broadcast.read ? "bi-envelope" : "bi-envelope-open"}`} />
                  Mark {broadcast.read ? "unread" : "read"}
                </button>
                {broadcast.cta && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-primary wm-btn-sm"
                    onClick={() => onNavigate(broadcast.cta!.route)}
                  >
                    {broadcast.cta.label} →
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {broadcast && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "message", label: "Message" },
                { id: "actions", label: "Actions" },
                { id: "audience", label: "Audience & channels" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={bTab === t.id}
                  className={`wm-tab-btn ${bTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {bTab === "message" && (
              <div className="wm-card p-3 wm-reveal" style={{ lineHeight: 1.7 }}>
                <p className="mb-0">{broadcast.body}</p>
              </div>
            )}

            {bTab === "actions" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                <button
                  type="button"
                  className="wm-pick-tile"
                  onClick={() =>
                    onCompose({
                      kind: "recruit",
                      subject: `Update: ${broadcast.title}`.slice(0, 90),
                      body: `Habari! Quick update from WORKMO: ${broadcast.title}. ${broadcast.body.slice(0, 180)}…`,
                    })
                  }
                >
                  <div className="fw-semibold small"><i className="bi bi-share me-1 text-primary" />Share with a recruit</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Opens the compose wizard with this broadcast prefilled.</div>
                </button>
                <button
                  type="button"
                  className="wm-pick-tile"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${broadcast.title}\n${broadcast.body}`).catch(() => {});
                    pushToast("success", "Broadcast text copied", broadcast.id);
                  }}
                >
                  <div className="fw-semibold small"><i className="bi bi-clipboard me-1 text-primary" />Copy full text</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Paste into your field notes or WhatsApp broadcast list.</div>
                </button>
                <button type="button" className="wm-pick-tile" onClick={() => onOpenModal("escalate", { target: "" })}>
                  <div className="fw-semibold small"><i className="bi bi-flag me-1 text-danger" />Report an issue</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Flag inaccurate or suspicious content to Compliance.</div>
                </button>
              </div>
            )}

            {bTab === "audience" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Audience</div>
                  <div className="fw-semibold mt-1">{broadcast.audience}</div>
                </div>
                <div className="wm-card-muted p-3 rounded-3">
                  <div className="text-secondary mb-1" style={{ fontSize: "0.7rem" }}>Delivered via</div>
                  <div className="d-flex gap-1 flex-wrap">
                    {broadcast.channels.map((c) => <ChannelChip key={c} channel={c} />)}
                  </div>
                  <div className="text-secondary mt-2" style={{ fontSize: "0.72rem" }}>
                    Delivery receipts are SIMULATED in Phase 1; real fan-out arrives with Africa&apos;s Talking & WhatsApp Cloud API.
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 3. Template Detail Drawer (?template=WM-TPL-001) */}
      <Drawer
        open={Boolean(template)}
        onClose={onCloseTemplate}
        wide
        title={template ? template.title : "Template"}
        subtitle={template ? `${template.id} · ${template.kind} · ${template.language.toUpperCase()} · ${template.channel}` : undefined}
        headerBadge={template ? <ChannelChip channel={template.channel} /> : undefined}
        footer={
          template && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                onClick={() => onOpenModal("template-delete", { target: template.id })}
              >
                <i className="bi bi-trash" />
                Delete
              </button>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => onOpenModal("template-edit", { target: template.id })}
                >
                  <i className="bi bi-pencil-square" />
                  Edit
                </button>
                <button
                  type="button"
                  className="wm-btn wm-btn-primary wm-btn-sm"
                  onClick={() => onCompose({ kind: "recruit", templateId: template.id })}
                >
                  <i className="bi bi-send" />
                  Use in compose
                </button>
              </div>
            </div>
          )
        }
      >
        {template && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "preview", label: "Preview" },
                { id: "fields", label: "Merge fields" },
                { id: "usage", label: "Usage" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tTab === t.id}
                  className={`wm-tab-btn ${tTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tTab === "preview" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div>
                  <div className="small fw-bold text-uppercase text-secondary mb-1">Rendered for “Brian · Riyadh driver”</div>
                  <div className="wm-code-preview">{tplPreview}</div>
                </div>
                <div className="small text-secondary wm-tabular">
                  {tplPreview.length} characters · {Math.max(1, Math.ceil(tplPreview.length / 160))} SMS part(s)
                </div>
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm align-self-start"
                  onClick={() => {
                    navigator.clipboard?.writeText(tplPreview).catch(() => {});
                    pushToast("success", "Rendered template copied", template.title);
                  }}
                >
                  <i className="bi bi-clipboard" />
                  Copy rendered text
                </button>
              </div>
            )}

            {tTab === "fields" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                {[
                  { f: "{{NAME}}", d: "Recruit's first name (falls back to “Friend”)." },
                  { f: "{{ROLE}}", d: "Target role from the recruit profile (R-3)." },
                  { f: "{{REF_CODE}}", d: `Your invite code — ${referralCode}.` },
                  { f: "{{LINK}}", d: "Tracked signup link stamped with your code and the WM-LEAD ID." },
                ].map((x) => (
                  <div key={x.f} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center gap-2 flex-wrap">
                    <div>
                      <code className="fw-bold">{x.f}</code>
                      <div className="text-secondary">{x.d}</div>
                    </div>
                    <span className={`wm-pill ${template.body.includes(x.f) ? "wm-pill--jobs" : "wm-pill--muted"}`}>
                      {template.body.includes(x.f) ? "used" : "unused"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tTab === "usage" && (
              <div className="d-flex flex-column gap-2 small wm-reveal">
                <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
                  <span className="text-secondary">Times used</span>
                  <strong className="wm-tabular">{template.usageCount}</strong>
                </div>
                <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
                  <span className="text-secondary">Last updated (EAT)</span>
                  <strong className="wm-tabular">{fmtDate(template.updatedAt, true)}</strong>
                </div>
                <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between">
                  <span className="text-secondary">Favourite</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={async () => {
                      await recruiterService.toggleTemplateFavorite(template.id);
                      onChanged();
                      pushToast("success", template.favorite ? "Removed from favourites" : "Added to favourites", template.title);
                    }}
                  >
                    <i className={`bi ${template.favorite ? "bi-star-fill text-warning" : "bi-star"} me-1`} />
                    {template.favorite ? "Yes — click to remove" : "No — click to add"}
                  </button>
                </div>
                <div className="text-secondary">
                  Attachment library available when composing: {ATTACHMENT_LIBRARY.length} files.
                </div>
              </div>
            )}
          </>
        )}
      </Drawer>
    </div>
  );
}
