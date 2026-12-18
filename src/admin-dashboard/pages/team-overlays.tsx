/** AD-11 URL-driven drawers, wizards and guarded decisions. */
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ACCOUNTS, COSIGNERS, DEMO_2FA } from "@/admin-dashboard/data/mock";
import {
  effectivePermissions, PERMISSION_GROUPS, PERMISSIONS, TEAM_ROLES, TEAMS, roleName,
} from "@/admin-dashboard/data/teams";
import type { PermissionKey } from "@/admin-dashboard/data/teams";
import type { Role } from "@/admin-dashboard/lib/types";
import { fmtDate, fmtDateTime, kes, maskPhone, relativeTime } from "@/admin-dashboard/lib/format";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { Avatar, ConfirmFlow, Drawer, Empty, Modal, Steps, useToast } from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { MemberStatus, Person, RoleLabel, TeamIcon } from "./team-shared";
import { useTeamNav, useTeamSearch } from "./team-nav";

export default function TeamOverlays() {
  return <>
    <MemberDrawer />
    <TeamDrawer />
    <RequestDrawer />
    <RuleDrawer />
    <AuditDrawer />
    <GrantWizard />
    <MatrixEditor />
    <InviteWizard />
    <ThresholdDialog />
    <AccessPreview />
    <AuditExport />
    <DecisionDialogs />
  </>;
}

const SIGNERS = (actor: string) => COSIGNERS.filter((c) => c.name !== actor);
const teamLabel = (key: string) => TEAMS.find((t) => t.id === key)?.name ?? "Command";
const permissionLabel = (key: PermissionKey) => PERMISSIONS.find((p) => p.key === key)?.label ?? key;

function MemberDrawer() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db } = useData();
  const { role, matrix } = useRole();
  const member = db.teamMembers.find((m) => m.id === search.member);
  if (!member || (role !== "super" && member.role !== role)) return null;
  const tab = ["profile", "permissions", "activity"].includes(search.tab ?? "") ? search.tab! : "profile";
  const permissions = effectivePermissions(member, matrix);
  const audit = db.audit.filter((a) => a.entityId === member.id || a.entity === member.name)
    .sort((a, b) => b.at.localeCompare(a.at));
  const requests = db.accessRequests.filter((r) => r.memberId === member.id);
  return <Drawer open label={`Team member ${member.name}`} large onClose={nav.close}>
    <div className="wm-drawer-head">
      <div className="wm-team-drawer-headline">
        <Avatar name={member.name} size="lg" />
        <div><h2>{member.name}</h2><span>{member.id} · {member.email}</span>
          <div className="d-flex gap-2 flex-wrap mt-1"><RoleLabel role={member.role} /><MemberStatus status={member.status} /></div>
        </div>
        <button className="btn-close ms-auto" onClick={nav.close} aria-label="Close member details" />
      </div>
      <div className="wm-tabs mt-3" role="tablist" aria-label="Member details">
        {[{ id: "profile", name: "Profile" }, { id: "permissions", name: "Permissions" }, { id: "activity", name: "Activity" }].map((t) =>
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`wm-tab ${tab === t.id ? "is-active" : ""}`} onClick={() => nav.tab(t.id)}>
            {t.name}{t.id === "permissions" && <span className="wm-badge wm-badge--slate ms-1">{permissions.length}</span>}
          </button>)}
      </div>
    </div>
    <div className="wm-drawer-body wm-scroll">
      {tab === "profile" && <>
        <div className="wm-team-drawer-stats">
          <div><strong>{permissions.length}</strong><small>Permissions</small></div>
          <div><strong>{requests.filter((r) => r.status === "pending").length}</strong><small>Open requests</small></div>
          <div><strong>{member.twoFactor ? "On" : "Off"}</strong><small>2FA</small></div>
        </div>
        <dl className="wm-def mt-4">
          <dt>Team</dt><dd>{teamLabel(member.team)}</dd>
          <dt>Operating scope</dt><dd>{member.scope}</dd>
          <dt>Email</dt><dd>{member.email}</dd>
          <dt>Phone</dt><dd>{maskPhone(member.phone)}</dd>
          <dt>Joined</dt><dd>{fmtDate(member.joinedAt)} EAT</dd>
          <dt>Last active</dt><dd>{fmtDateTime(member.lastSeen)} EAT · {relativeTime(member.lastSeen)}</dd>
          <dt>Access status</dt><dd><MemberStatus status={member.status} /></dd>
        </dl>
        {member.note && <div className="wm-team-context mt-3"><i className="bi bi-info-circle" /> {member.note}</div>}
        <div className="wm-team-context mt-3"><i className="bi bi-shield-lock" />
          Identity is bound to this named administrator. Suspended accounts lose access immediately; no permission is rendered as a disabled control.
        </div>
      </>}
      {tab === "permissions" && <>
        <div className="wm-team-drawer-lead"><strong>{roleName(member.role)} / {member.scope}</strong><small>Inherited from role defaults, then narrowed or extended per person.</small></div>
        {PERMISSION_GROUPS.map((group) => <div className="wm-team-perm-group" key={group.label}>
          <h3>{group.label}</h3>
          {group.permissions.map((key) => {
            const allowed = permissions.includes(key);
            const custom = member.overrides[key] !== undefined;
            return <div className="wm-team-perm-line" key={key}>
              <span className={`wm-team-perm-mark ${allowed ? "is-yes" : "is-no"}`}><i className={`bi ${allowed ? "bi-check-lg" : "bi-dash"}`} /></span>
              <span>{permissionLabel(key)}</span>
              <small className="ms-auto">{custom ? "Individual override" : "Role default"}</small>
            </div>;
          })}
        </div>)}
      </>}
      {tab === "activity" && <>
        <h3 className="wm-team-drawer-subtitle">Access history</h3>
        {audit.length === 0 && <Empty icon="bi-journal-check" title="No access changes recorded" sub="Future changes to this account will appear here." />}
        {audit.map((a) => <button key={a.id} className="wm-team-activity-row" onClick={() => nav.open({ dialog: "audit", subject: a.id })}>
          <i className="bi bi-shield-check" /><span><strong>{a.action}</strong><small>{a.reason ?? a.after}</small>
            <small>{fmtDateTime(a.at)} EAT · {a.actor}</small></span><i className="bi bi-chevron-right ms-auto" />
        </button>)}
        <h3 className="wm-team-drawer-subtitle mt-4">Access requests</h3>
        {requests.length === 0 && <p className="wm-muted-text">No requests filed by this member.</p>}
        {requests.map((r) => <button key={r.id} className="wm-team-activity-row" onClick={() => nav.open({ request: r.id })}>
          <i className="bi bi-inbox" /><span><strong>{permissionLabel(r.permission)}</strong><small>{r.id} · {r.status}</small></span><i className="bi bi-chevron-right ms-auto" />
        </button>)}
      </>}
    </div>
    {role === "super" && member.role !== "super" && member.status !== "removed" && <div className="wm-drawer-foot wm-team-drawer-actions">
      <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "grant", subject: member.id })}><i className="bi bi-shield-plus me-1" /> Edit permissions</button>
      {member.status === "suspended" ? <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `reinstate:${member.id}` })}><i className="bi bi-arrow-counterclockwise me-1" /> Reinstate</button>
        : <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `suspend:${member.id}` })}><i className="bi bi-slash-circle me-1" /> Suspend</button>}
      <button className="btn wm-btn-danger btn-sm ms-auto" onClick={() => nav.open({ confirm: `remove:${member.id}` })}><i className="bi bi-person-x me-1" /> Remove</button>
    </div>}
  </Drawer>;
}

function TeamDrawer() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db } = useData();
  const { role, matrix } = useRole();
  const team = TEAMS.find((t) => t.id === search.team);
  if (!team || (role !== "super" && role !== team.id)) return null;
  const members = db.teamMembers.filter((m) => m.team === team.id && m.status !== "removed");
  const permissions = matrix[team.id];
  const tab = ["overview", "members", "scope"].includes(search.tab ?? "") ? search.tab! : "overview";
  return <Drawer open label={`${team.name} team`} large onClose={nav.close}>
    <div className="wm-drawer-head"><div className="wm-team-drawer-headline">
      <TeamIcon id={team.id} size="lg" />
      <div><h2>{team.name}</h2><span>{team.mission}</span></div>
      <button className="btn-close ms-auto" aria-label="Close team details" onClick={nav.close} />
    </div><div className="wm-tabs mt-3" role="tablist" aria-label="Team details">
      {[{ id: "overview", name: "Overview" }, { id: "members", name: "Members" }, { id: "scope", name: "Role scope" }].map((t) =>
        <button key={t.id} role="tab" aria-selected={tab === t.id} className={`wm-tab ${tab === t.id ? "is-active" : ""}`} onClick={() => nav.tab(t.id)}>{t.name}</button>)}
    </div></div>
    <div className="wm-drawer-body wm-scroll">
      {tab === "overview" && <>
        <div className="wm-team-drawer-stats">
          <div><strong>{members.length}</strong><small>Members</small></div>
          <div><strong>{members.filter((m) => m.status === "online").length}</strong><small>Online</small></div>
          <div><strong>{permissions.length}</strong><small>Role defaults</small></div>
        </div>
        <dl className="wm-def mt-4"><dt>Team lead</dt><dd>{team.lead}</dd><dt>Mandate</dt><dd>{team.mission}</dd>
          <dt>Scope</dt><dd>{team.scope}</dd><dt>2FA posture</dt><dd>{members.every((m) => m.twoFactor) ? "Required for every member" : "Review required"}</dd></dl>
        <h3 className="wm-team-drawer-subtitle mt-4">People on this team</h3>
        {members.map((m) => <button key={m.id} className="wm-team-activity-row" onClick={() => nav.open({ member: m.id })}>
          <Avatar name={m.name} size="sm" /><span><strong>{m.name}</strong><small>{m.scope}</small></span>
          <MemberStatus status={m.status} /><i className="bi bi-chevron-right" />
        </button>)}
      </>}
      {tab === "members" && <div className="wm-team-detail-list">
        {members.map((m) => <button key={m.id} className="wm-team-detail-member" onClick={() => nav.open({ member: m.id })}>
          <Person member={m} /><span className="ms-auto"><MemberStatus status={m.status} /></span><small>{effectivePermissions(m, matrix).length} permissions · {m.scope}</small>
        </button>)}
      </div>}
      {tab === "scope" && <>
        <div className="wm-team-context"><i className="bi bi-info-circle" /> Role defaults affect new and existing members unless an individual override narrows or expands them.</div>
        {PERMISSION_GROUPS.map((g) => <div key={g.label} className="wm-team-perm-group"><h3>{g.label}</h3>
          {g.permissions.map((key) => <div key={key} className="wm-team-perm-line">
            <span className={`wm-team-perm-mark ${permissions.includes(key) ? "is-yes" : "is-no"}`}><i className={`bi ${permissions.includes(key) ? "bi-check-lg" : "bi-dash"}`} /></span>
            {permissionLabel(key)}<small className="ms-auto">{permissions.includes(key) ? "Included" : "Not included"}</small>
          </div>)}
        </div>)}
      </>}
    </div>
    {role === "super" && <div className="wm-drawer-foot wm-team-drawer-actions">
      <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "matrix", role: team.id })}><i className="bi bi-pencil-square me-1" /> Edit role matrix</button>
      <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "grant", subject: members[0]?.id })}><i className="bi bi-person-lock me-1" /> Delegate to a member</button>
    </div>}
  </Drawer>;
}

function RequestDrawer() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db } = useData();
  const { role, matrix } = useRole();
  const r = db.accessRequests.find((item) => item.id === search.request);
  const member = db.teamMembers.find((m) => m.id === r?.memberId);
  if (!r || !member || (role !== "super" && member.role !== role)) return null;
  const permission = PERMISSIONS.find((p) => p.key === r.permission)!;
  const before = effectivePermissions(member, matrix).includes(r.permission);
  return <Drawer open label={`Access request ${r.id}`} onClose={nav.close}>
    <div className="wm-drawer-head"><div className="wm-team-drawer-headline">
      <div className="wm-team-symbol wm-team-symbol--gold wm-team-symbol--lg"><i className="bi bi-inbox" /></div>
      <div><h2>Access request</h2><span>{r.id} · {fmtDateTime(r.submittedAt)} EAT</span></div>
      <button className="btn-close ms-auto" onClick={nav.close} aria-label="Close access request" />
    </div></div>
    <div className="wm-drawer-body wm-scroll">
      <div className="wm-team-request-context"><Person member={member} /><span className={`wm-badge ${r.status === "pending" ? "wm-badge--gold" : r.status === "approved" ? "wm-badge--green" : "wm-badge--red"}`}>{r.status}</span></div>
      <h3 className="wm-team-drawer-subtitle mt-4">Requested permission</h3>
      <div className="wm-team-request-ask"><i className={`bi ${permission.risk === "high" ? "bi-shield-lock" : "bi-shield-check"}`} />
        <div><strong>{permission.label}</strong><small>{permission.description}</small></div></div>
      <dl className="wm-def mt-3"><dt>Requested scope</dt><dd>{r.scope}</dd><dt>Current access</dt><dd>{before ? "Included in current policy" : "Not currently granted"}</dd>
        <dt>Submitted</dt><dd>{fmtDateTime(r.submittedAt)} EAT · {relativeTime(r.submittedAt)}</dd>
        {r.reviewer && <><dt>Reviewed by</dt><dd>{r.reviewer}</dd><dt>Decision</dt><dd>{r.decisionReason}</dd></>}
      </dl>
      <h3 className="wm-team-drawer-subtitle mt-4">Business justification</h3>
      <p className="wm-team-quote">{r.reason}</p>
      <div className="wm-team-context"><i className="bi bi-shield-lock" />
        {permission.risk === "high" ? "Sensitive scope: verify duty separation before approving." : "Approval changes the effective member policy immediately."} Every decision is reasoned, verified with 2FA and logged.
      </div>
    </div>
    {role === "super" && r.status === "pending" && <div className="wm-drawer-foot wm-team-drawer-actions">
      <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `decline-request:${r.id}` })}><i className="bi bi-x-circle me-1" /> Decline</button>
      <button className="btn wm-btn-primary btn-sm ms-auto" onClick={() => nav.open({ confirm: `approve-request:${r.id}` })}><i className="bi bi-shield-check me-1" /> Approve & grant</button>
    </div>}
  </Drawer>;
}

function RuleDrawer() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db } = useData();
  const { role } = useRole();
  const rule = db.guardrails.find((g) => g.id === search.rule);
  if (!rule || role !== "super") return null;
  const audit = db.audit.filter((a) => a.entityId === rule.id || a.entity === rule.action);
  return <Drawer open label={`Four-eyes rule ${rule.action}`} onClose={nav.close}>
    <div className="wm-drawer-head"><div className="wm-team-drawer-headline">
      <div className="wm-team-symbol wm-team-symbol--red wm-team-symbol--lg"><i className={`bi ${rule.icon}`} /></div>
      <div><h2>{rule.action}</h2><span>{rule.id} · mandatory control</span></div>
      <button className="btn-close ms-auto" onClick={nav.close} aria-label="Close four-eyes rule" />
    </div></div>
    <div className="wm-drawer-body wm-scroll">
      <div className="wm-team-rule-status"><span className="wm-dot wm-dot--green" /><strong>Enforced</strong><span>Policy cannot be disabled in the UI</span></div>
      <dl className="wm-def mt-4"><dt>Applies to</dt><dd>{rule.scope}</dd><dt>Trigger</dt><dd>{rule.thresholdKes ? `Above ${kes(rule.thresholdKes)}` : "Every change"}</dd>
        <dt>Second signer</dt><dd>{rule.signer}</dd><dt>Authentication</dt><dd>2FA + distinct co-signer</dd>
        <dt>Last checked</dt><dd>{fmtDateTime(rule.lastCheck)} EAT</dd><dt>Audit</dt><dd>Actor, action, before / after, reason, IP / UA</dd></dl>
      <div className="wm-team-context mt-4"><i className="bi bi-lock-fill" /> A second named admin must co-sign before the change is recorded. Frontend simulation only; the production server will enforce this independently.</div>
      <h3 className="wm-team-drawer-subtitle mt-4">Related trail</h3>
      {audit.length ? audit.map((a) => <button key={a.id} className="wm-team-activity-row" onClick={() => nav.open({ dialog: "audit", subject: a.id })}>
        <i className="bi bi-journal-check" /><span><strong>{a.action}</strong><small>{a.reason}</small></span><i className="bi bi-chevron-right ms-auto" />
      </button>) : <p className="wm-muted-text">No policy changes in the sample window.</p>}
    </div>
    {rule.thresholdKes !== undefined && <div className="wm-drawer-foot"><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "threshold", subject: rule.id })}>
      <i className="bi bi-sliders me-1" /> Adjust threshold (2FA + 4-eyes)
    </button></div>}
  </Drawer>;
}

function AuditDrawer() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db } = useData();
  const { role } = useRole();
  const entry = search.dialog === "audit" ? db.audit.find((a) => a.id === search.subject) : undefined;
  if (!entry || role !== "super") return null;
  return <Drawer open label={`Audit event ${entry.id}`} onClose={nav.close}>
    <div className="wm-drawer-head"><div className="wm-team-drawer-headline">
      <div className="wm-team-symbol wm-team-symbol--navy wm-team-symbol--lg"><i className="bi bi-journal-lock" /></div>
      <div><h2>Audit event</h2><span>{entry.id} · immutable record</span></div>
      <button className="btn-close ms-auto" onClick={nav.close} aria-label="Close audit event" />
    </div></div>
    <div className="wm-drawer-body wm-scroll">
      <div className="wm-team-request-ask"><i className="bi bi-shield-check" /><div><strong>{entry.action}</strong><small>{entry.entity}</small></div></div>
      <dl className="wm-def mt-4"><dt>Actor</dt><dd>{entry.actor} · {entry.role}</dd><dt>Entity</dt><dd>{entry.entityId ?? entry.entity}</dd>
        <dt>Timestamp</dt><dd>{fmtDateTime(entry.at)} EAT</dd><dt>IP stub</dt><dd className="wm-code">{entry.ip}</dd>
        <dt>User agent</dt><dd className="wm-code">{entry.ua}</dd></dl>
      {(entry.before || entry.after) && <><h3 className="wm-team-drawer-subtitle mt-4">Before / after</h3>
        <div className="wm-diff"><span className="wm-diff-cell wm-diff-before">{entry.before ?? "No previous state"}</span><i className="bi bi-arrow-right wm-diff-arrow" /><span className="wm-diff-cell wm-diff-after">{entry.after ?? "No replacement"}</span></div>
      </>}
      <h3 className="wm-team-drawer-subtitle mt-4">Recorded reason</h3><p className="wm-team-quote">{entry.reason ?? "System event"}</p>
      <div className="wm-team-context"><i className="bi bi-lock-fill" /> Append-only record. It cannot be edited or removed from this command center.</div>
    </div>
  </Drawer>;
}

// Wizards and confirmation flows are implemented below; each is URL-addressable.

const grantSchema = z.object({
  memberId: z.string().min(1, "Choose a team member."),
  role: z.enum(["jobs", "finance", "verification", "recruitment", "sos", "compliance"]),
  scope: z.string().trim().min(4, "Enter a specific operating scope."),
  reason: z.string().trim().min(8, "Give a reason of at least 8 characters."),
  code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter the 6-digit demo authenticator code."),
  signer: z.string().min(1, "A second approver is required."),
});
type GrantForm = z.infer<typeof grantSchema>;

/** S5 wizard: role + geographic scope + per-person exceptions, then 2FA/4-eyes. */
function GrantWizard() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db, act } = useData();
  const { role, account, matrix } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  const open = search.dialog === "grant" && role === "super";
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<PermissionKey[]>([]);
  const [selectionError, setSelectionError] = useState("");
  const form = useForm<GrantForm>({ resolver: zodResolver(grantSchema), mode: "onBlur",
    defaultValues: { memberId: "", role: "jobs", scope: "", reason: "", code: "", signer: "" } });
  const { register, watch, trigger, handleSubmit, reset, setValue, formState: { errors } } = form;
  const memberId = watch("memberId");
  const chosenRole = watch("role");
  const chosenMember = db.teamMembers.find((m) => m.id === memberId);

  useEffect(() => {
    if (!open) return;
    const target = db.teamMembers.find((m) => m.id === search.subject && m.role !== "super" && m.status !== "removed");
    if (target) {
      reset({ memberId: target.id, role: target.role as GrantForm["role"], scope: target.scope, reason: "", code: "", signer: "" });
      setSelected(effectivePermissions(target, matrix));
    } else {
      try {
        const draft = JSON.parse(sessionStorage.getItem("wm-team-grant-draft") ?? "null") as { memberId?: string; role?: Role; scope?: string; permissions?: PermissionKey[] } | null;
        const member = db.teamMembers.find((m) => m.id === draft?.memberId && m.role !== "super" && m.status !== "removed");
        if (member && draft?.role && draft.role !== "super") {
          reset({ memberId: member.id, role: draft.role as GrantForm["role"], scope: draft.scope ?? member.scope, reason: "", code: "", signer: "" });
          setSelected(draft.permissions ?? matrix[draft.role]);
        } else {
          reset({ memberId: "", role: "jobs", scope: "", reason: "", code: "", signer: "" });
          setSelected(matrix.jobs);
        }
      } catch { setSelected(matrix.jobs); }
    }
    setStep(0);
    setSelectionError("");
  }, [open, search.subject]); // Initial snapshot; changing the matrix elsewhere is a separate guarded action.

  useEffect(() => {
    if (!open) return;
    try { sessionStorage.setItem("wm-team-grant-draft", JSON.stringify({ memberId, role: chosenRole, scope: watch("scope"), permissions: selected })); }
    catch { /* private browsing */ }
  }, [open, memberId, chosenRole, selected, watch("scope")]);

  const onRoleChange = (value: GrantForm["role"]) => {
    setValue("role", value, { shouldValidate: true });
    setSelected([...matrix[value]]);
  };

  const advance = async () => {
    if (step === 0) {
      if (await trigger(["memberId", "role", "scope"])) setStep(1);
    } else if (selected.length === 0) {
      setSelectionError("At least one permission is required. Use the role defaults or grant a narrower set.");
    } else {
      setSelectionError("");
      setStep(2);
    }
  };

  const submit = (values: GrantForm) => {
    const signer = SIGNERS(account.name).find((s) => s.id === values.signer)?.name ?? "";
    if (!act.grantMember(values.memberId, values.role, values.scope, selected, values.reason, signer)) {
      toast.push({ tone: "danger", title: "Grant was not recorded", msg: "Check the role, scope and distinct co-signer." });
      return;
    }
    try { sessionStorage.removeItem("wm-team-grant-draft"); } catch { /* private mode */ }
    emit(values.memberId, "wm-flash-approved");
    toast.push({ tone: "success", title: `Access updated for ${chosenMember?.name ?? "team member"}`,
      msg: `${roleName(values.role)} · ${selected.length} effective permissions · ${values.scope}. 2FA and 4-eyes recorded (SIMULATED).`,
      action: { label: "Inspect member", onClick: () => nav.open({ member: values.memberId, tab: "permissions" }) } });
    nav.close();
  };

  if (!open) return null;
  return <Modal open title="Grant individual access" icon="bi-shield-plus" tone="navy" size="lg" onClose={nav.close}
    subtitle="Person-specific role, scope and fine-grained permissions. Second signature required."
    footer={<>
      <button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
      {step > 0 && <button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(step - 1)}><i className="bi bi-arrow-left me-1" /> Back</button>}
      {step < 2 ? <button className="btn wm-btn-primary btn-sm" onClick={() => void advance()}>Continue <i className="bi bi-arrow-right ms-1" /></button>
        : <button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Commit grant</button>}
    </>}
  >
    <Steps current={step} labels={["Person & scope", "Permissions", "Authorize"]} />
    {step === 0 && <div className="row g-3">
      <div className="col-12"><label className="wm-team-field-label" htmlFor="wm-grant-member">Team member</label>
        <select id="wm-grant-member" className={`form-select ${errors.memberId ? "is-invalid" : ""}`} {...register("memberId", { onChange: (event) => {
          const member = db.teamMembers.find((m) => m.id === event.target.value);
          if (member && member.role !== "super") {
            setValue("role", member.role as GrantForm["role"]);
            setValue("scope", member.scope);
            setSelected(effectivePermissions(member, matrix));
          }
        } })}>
          <option value="">Select a named administrator...</option>
          {db.teamMembers.filter((m) => m.role !== "super" && m.status !== "removed").map((m) => <option value={m.id} key={m.id}>{m.name} / {roleName(m.role)}</option>)}
        </select>{errors.memberId && <div className="invalid-feedback d-block">{errors.memberId.message}</div>}
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-grant-role">Base role</label>
        <select id="wm-grant-role" className="form-select" value={chosenRole} onChange={(event) => onRoleChange(event.target.value as GrantForm["role"])}>
          {TEAM_ROLES.filter((r) => r.id !== "super").map((r) => <option value={r.id} key={r.id}>{r.label}</option>)}
        </select><small className="wm-muted-text">The Super Admin role cannot be delegated.</small>
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-grant-scope">Operating scope</label>
        <input id="wm-grant-scope" className={`form-control ${errors.scope ? "is-invalid" : ""}`} placeholder="e.g. Gulf + Europe" {...register("scope")} />
        {errors.scope && <div className="invalid-feedback d-block">{errors.scope.message}</div>}
        <small className="wm-muted-text">County, region, workflow or product responsibility.</small>
      </div>
      {chosenMember && <div className="col-12"><div className="wm-team-context"><i className="bi bi-person-badge" />
        Current: {roleName(chosenMember.role)} · {chosenMember.scope} · {effectivePermissions(chosenMember, matrix).length} effective permissions.
      </div></div>}
    </div>}
    {step === 1 && <>
      <div className="wm-team-grant-intro">{chosenMember?.name} will inherit <strong>{roleName(chosenRole)}</strong> defaults. Fine-tune the exact permissions below before committing.</div>
      <div className="row g-3">{PERMISSION_GROUPS.map((group) => <div className="col-12 col-md-4" key={group.label}>
        <h3 className="wm-team-choice-heading">{group.label}</h3>
        {group.permissions.map((key) => {
          const on = selected.includes(key);
          return <button type="button" aria-pressed={on} key={key} className={`wm-team-permission-choice ${on ? "is-on" : ""}`}
            onClick={() => setSelected((current) => on ? current.filter((p) => p !== key) : [...current, key])}>
            <span className="wm-team-choice-tick"><i className={`bi ${on ? "bi-check-lg" : "bi-plus"}`} /></span>
            <span>{permissionLabel(key)}<small>{PERMISSIONS.find((p) => p.key === key)?.risk === "high" ? "Sensitive action" : "Standard access"}</small></span>
          </button>;
        })}
      </div>)}</div>
      <p className="wm-team-selection-note">{selected.length} of {PERMISSIONS.length} permissions selected · {PERMISSIONS.filter((p) => p.risk === "high" && selected.includes(p.key)).length} sensitive</p>
      {selectionError && <div className="text-danger wm-team-form-error">{selectionError}</div>}
    </>}
    {step === 2 && <div className="wm-team-form-stack">
      <div className="wm-team-review-list"><div><span>Administrator</span><strong>{chosenMember?.name}</strong></div>
        <div><span>Role / scope</span><strong>{roleName(chosenRole)} / {watch("scope")}</strong></div>
        <div><span>Effective permissions</span><strong>{selected.length} granted · {PERMISSIONS.length - selected.length} excluded</strong></div>
        <div><span>Policy change</span><strong>Individual override + immutable audit</strong></div></div>
      <div><label className="wm-team-field-label" htmlFor="wm-grant-reason">Reason for delegation</label>
        <textarea id="wm-grant-reason" rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. Cover Gulf verification while the primary admin is away" {...register("reason")} />
        {errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}
      </div>
      <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-grant-code">2FA authenticator code</label>
        <input id="wm-grant-code" inputMode="numeric" maxLength={6} className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} placeholder="000000" {...register("code")} />
        <div className="wm-2fa-hint mt-1">Demo code: <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>
        {errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}
      </div><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-grant-signer">Second approver</label>
        <select id="wm-grant-signer" className={`form-select ${errors.signer ? "is-invalid" : ""}`} {...register("signer")}>
          <option value="">Select distinct co-signer...</option>{SIGNERS(account.name).map((c) => <option value={c.id} key={c.id}>{c.name} / {c.role}</option>)}
        </select>{errors.signer && <div className="invalid-feedback d-block">{errors.signer.message}</div>}
      </div></div>
      <div className="wm-team-context"><i className="bi bi-shield-lock" /> 2FA and co-sign are simulated in this frontend; production RBAC enforcement requires a server.</div>
    </div>}
  </Modal>;
}

function MatrixEditor() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { role, account, matrix } = useRole();
  const { act } = useData();
  const toast = useToast();
  const { emit } = useFlash();
  const open = search.dialog === "matrix" && role === "super";
  const target = TEAM_ROLES.find((r) => r.id === search.role && r.id !== "super")?.id ?? "jobs";
  const [selected, setSelected] = useState<PermissionKey[]>([]);
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [signer, setSigner] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSelected([...matrix[target]]); setStep(0); setReason(""); setCode(""); setSigner(""); setError("");
    }
  }, [open, target]);

  if (!open) return null;
  const current = matrix[target];
  const added = selected.filter((p) => !current.includes(p));
  const removed = current.filter((p) => !selected.includes(p));
  const toggle = (key: PermissionKey) => setSelected((list) => list.includes(key) ? list.filter((p) => p !== key) : [...list, key]);
  const next = () => {
    if (!added.length && !removed.length) { setError("Change at least one permission before requesting approval."); return; }
    if (selected.length === 0) { setError("A role must retain at least one permission."); return; }
    setError(""); setStep(1);
  };
  const commit = () => {
    if (reason.trim().length < 8) { setError("A reason of at least 8 characters is required."); return; }
    if (code !== DEMO_2FA) { setError("The demo 2FA code is 493021."); return; }
    const cosigner = SIGNERS(account.name).find((c) => c.id === signer)?.name;
    if (!cosigner) { setError("Select a second approver; you cannot co-sign your own change."); return; }
    if (act.updateRoleMatrix(target, selected, reason.trim(), cosigner)) {
      emit(`matrix:${target}`, "wm-flash-approved");
      toast.push({ tone: "success", title: `${roleName(target)} matrix updated`,
        msg: `${added.length} granted, ${removed.length} revoked. 2FA + ${cosigner} co-sign recorded (SIMULATED).` });
      nav.close();
    } else setError("No change was recorded. Review the selection and approver.");
  };

  return <Modal open onClose={nav.close} title={`Edit matrix / ${roleName(target)}`} subtitle="Changes affect every member who inherits this role." icon="bi-grid-3x3-gap" tone="navy" size="lg"
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
      {step === 1 && <button className="btn wm-btn-ghost btn-sm" onClick={() => { setStep(0); setError(""); }}><i className="bi bi-arrow-left me-1" /> Back</button>}
      <button className="btn wm-btn-primary btn-sm" onClick={step === 0 ? next : commit}>
        {step === 0 ? <>Review changes <i className="bi bi-arrow-right ms-1" /></> : <><i className="bi bi-shield-lock me-1" /> Commit matrix</>}
      </button></>}
  >
    <Steps current={step} labels={["Set role permissions", "Authorize change"]} />
    {step === 0 ? <>
      <div className="wm-team-editor-roles" aria-label="Choose role to edit">
        {TEAM_ROLES.filter((r) => r.id !== "super").map((r) => <button key={r.id} className={target === r.id ? "is-active" : ""}
          onClick={() => nav.replace({ dialog: "matrix", role: r.id })}>{r.short}</button>)}
      </div>
      {search.subject && <p className="wm-team-focus-note"><i className="bi bi-crosshair me-1" /> Editing {permissionLabel(search.subject as PermissionKey)} for {roleName(target)}.</p>}
      <div className="row g-3 mt-1">{PERMISSION_GROUPS.map((group) => <div className="col-12 col-md-4" key={group.label}>
        <h3 className="wm-team-choice-heading">{group.label}</h3>
        {group.permissions.map((key) => <button key={key} aria-pressed={selected.includes(key)} className={`wm-team-permission-choice ${selected.includes(key) ? "is-on" : ""} ${search.subject === key ? "is-focused" : ""}`}
          onClick={() => toggle(key)}><span className="wm-team-choice-tick"><i className={`bi ${selected.includes(key) ? "bi-check-lg" : "bi-plus"}`} /></span>
          <span>{permissionLabel(key)}<small>{PERMISSIONS.find((p) => p.key === key)?.risk === "high" ? "Sensitive action" : "Standard access"}</small></span>
        </button>)}
      </div>)}</div>
      <div className="wm-team-editor-delta"><span><i className="bi bi-plus-circle me-1" /> {added.length} to grant</span><span><i className="bi bi-dash-circle me-1" /> {removed.length} to revoke</span></div>
    </> : <div className="wm-team-form-stack">
      <div className="wm-team-review-list"><div><span>Role</span><strong>{roleName(target)}</strong></div>
        <div><span>Grant</span><strong>{added.map(permissionLabel).join(", ") || "No additions"}</strong></div>
        <div><span>Revoke</span><strong>{removed.map(permissionLabel).join(", ") || "No removals"}</strong></div></div>
      <div><label className="wm-team-field-label" htmlFor="wm-matrix-reason">Reason for matrix change</label>
        <textarea id="wm-matrix-reason" rows={2} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is the role default changing for the entire team?" /></div>
      <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-matrix-code">2FA authenticator code</label>
        <input id="wm-matrix-code" className="form-control wm-2fa-input" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" />
        <div className="wm-2fa-hint mt-1">Demo code: <button onClick={() => setCode(DEMO_2FA)} type="button">{DEMO_2FA}</button></div>
      </div><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-matrix-signer">Second approver</label>
        <select id="wm-matrix-signer" className="form-select" value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select co-signer...</option>
          {SIGNERS(account.name).map((c) => <option key={c.id} value={c.id}>{c.name} / {c.role}</option>)}
        </select></div></div>
      <div className="wm-team-context"><i className="bi bi-lock-fill" /> Role-wide access cannot change without a separate named signer. Production enforcement is server-side.</div>
    </div>}
    {error && <div className="text-danger wm-team-form-error mt-3"><i className="bi bi-exclamation-circle me-1" /> {error}</div>}
  </Modal>;
}

const inviteSchema = z.object({
  name: z.string().trim().min(3, "Enter the administrator's full name."),
  email: z.email("Enter a valid WORKMO email address.").refine((v) => v.endsWith("@workmo.co.ke"), "Use a @workmo.co.ke email."),
  phone: z.string().regex(/^\+254 7\d{2} \d{3} \d{3}$/, "Use +254 7XX XXX XXX."),
  role: z.enum(["jobs", "finance", "verification", "recruitment", "sos", "compliance"]),
  scope: z.string().trim().min(4, "Give this person a clear operating scope."),
  reason: z.string().trim().min(8, "Tell the audit trail why this person is being added."),
  code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo 2FA code 493021."),
  signer: z.string().min(1, "Select a second approver."),
});
type InviteForm = z.infer<typeof inviteSchema>;

function InviteWizard() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db, act } = useData();
  const { role, account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  const open = search.dialog === "invite" && role === "super";
  const [step, setStep] = useState(0);
  const [duplicate, setDuplicate] = useState("");
  const form = useForm<InviteForm>({ resolver: zodResolver(inviteSchema), mode: "onBlur",
    defaultValues: { name: "", email: "", phone: "+254 7", role: "jobs", scope: "", reason: "", code: "", signer: "" } });
  const { register, watch, trigger, setValue, reset, handleSubmit, formState: { errors } } = form;
  useEffect(() => { if (!open) { setStep(0); setDuplicate(""); reset(); } }, [open, reset]);
  if (!open) return null;

  const next = async () => {
    const valid = await trigger(["name", "email", "phone", "role", "scope"]);
    if (!valid) return;
    if (db.teamMembers.some((m) => m.email.toLowerCase() === watch("email").toLowerCase())) {
      setDuplicate("This WORKMO email already belongs to an administrator. Open their profile to change access.");
      return;
    }
    setDuplicate(""); setStep(1);
  };
  const submit = (values: InviteForm) => {
    const signer = SIGNERS(account.name).find((s) => s.id === values.signer)?.name ?? "";
    const newMember = act.inviteTeamMember({ name: values.name, email: values.email, phone: values.phone,
      role: values.role, team: values.role, scope: values.scope }, values.reason, signer);
    if (!newMember) { setDuplicate("Invite not recorded. Check the email, scope and distinct approver."); return; }
    emit(newMember.id, "wm-flash-approved");
    toast.push({ tone: "success", title: `${newMember.name} added to ${teamLabel(newMember.team)}`,
      msg: `Invitation recorded as ${newMember.id}. Delivery is simulated; no email or SMS was sent.`,
      action: { label: "View record", onClick: () => nav.open({ member: newMember.id }) } });
    nav.close();
  };

  return <Modal open title="Invite a team administrator" subtitle="Create a named account with a scoped role and required 2FA." icon="bi-person-plus" tone="blue" size="lg" onClose={nav.close}
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
      {step === 1 && <button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(0)}><i className="bi bi-arrow-left me-1" /> Back</button>}
      <button className="btn wm-btn-primary btn-sm" onClick={() => step === 0 ? void next() : void handleSubmit(submit)()}>
        {step === 0 ? <>Continue <i className="bi bi-arrow-right ms-1" /></> : <><i className="bi bi-shield-check me-1" /> Record invitation</>}
      </button></>}
  >
    <Steps current={step} labels={["Identity & scope", "Authorize invitation"]} />
    {step === 0 ? <div className="row g-3">
      <div className="col-12"><label className="wm-team-field-label" htmlFor="wm-invite-name">Full name</label>
        <input id="wm-invite-name" className={`form-control ${errors.name ? "is-invalid" : ""}`} placeholder="e.g. Janet Auma" {...register("name")} />
        {errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-email">WORKMO email</label>
        <input id="wm-invite-email" type="email" className={`form-control ${errors.email ? "is-invalid" : ""}`} placeholder="janet.auma@workmo.co.ke" {...register("email")} />
        {errors.email && <div className="invalid-feedback d-block">{errors.email.message}</div>}
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-phone">Phone</label>
        <input id="wm-invite-phone" type="tel" className={`form-control ${errors.phone ? "is-invalid" : ""}`} placeholder="+254 7XX XXX XXX" {...register("phone")} />
        {errors.phone && <div className="invalid-feedback d-block">{errors.phone.message}</div>}
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-role">Assigned team / role</label>
        <select id="wm-invite-role" className="form-select" {...register("role")}>
          {TEAM_ROLES.filter((r) => r.id !== "super").map((r) => <option value={r.id} key={r.id}>{r.label}</option>)}
        </select>
      </div>
      <div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-scope">Operating scope</label>
        <input id="wm-invite-scope" className={`form-control ${errors.scope ? "is-invalid" : ""}`} placeholder="e.g. Coast + Western" {...register("scope")} />
        {errors.scope && <div className="invalid-feedback d-block">{errors.scope.message}</div>}
      </div>
      {duplicate && <div className="col-12 text-danger wm-team-form-error">{duplicate}</div>}
      <div className="col-12"><div className="wm-team-context"><i className="bi bi-lock-fill" /> The invite is stored locally as SIMULATED. Production requires an identity provider and a verified delivery channel.</div></div>
    </div> : <div className="wm-team-form-stack">
      <div className="wm-team-review-list"><div><span>Name</span><strong>{watch("name")}</strong></div><div><span>Role / team</span><strong>{roleName(watch("role"))}</strong></div>
        <div><span>Scope</span><strong>{watch("scope")}</strong></div><div><span>2FA posture</span><strong>Required before first sign-in</strong></div></div>
      <div><label className="wm-team-field-label" htmlFor="wm-invite-reason">Why this person needs access</label>
        <textarea id="wm-invite-reason" rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. Add an on-call agent for Gulf incident response" {...register("reason")} />
        {errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}
      </div>
      <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-code">2FA code</label>
        <input id="wm-invite-code" inputMode="numeric" maxLength={6} className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} placeholder="000000" {...register("code")} />
        <div className="wm-2fa-hint mt-1">Demo code: <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>
        {errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}
      </div><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-invite-signer">Second approver</label>
        <select id="wm-invite-signer" className={`form-select ${errors.signer ? "is-invalid" : ""}`} {...register("signer")}>
          <option value="">Select co-signer...</option>{SIGNERS(account.name).map((c) => <option key={c.id} value={c.id}>{c.name} / {c.role}</option>)}
        </select>{errors.signer && <div className="invalid-feedback d-block">{errors.signer.message}</div>}
      </div></div>
      {duplicate && <div className="text-danger wm-team-form-error">{duplicate}</div>}
    </div>}
  </Modal>;
}

const thresholdSchema = z.object({
  amount: z.number().min(10000, "Minimum is KES 10,000.").max(5000000, "Maximum is KES 5,000,000."),
  reason: z.string().trim().min(8, "A reason of at least 8 characters is required."),
  code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021."),
  signer: z.string().min(1, "Select a second approver."),
});
type ThresholdForm = z.infer<typeof thresholdSchema>;

function ThresholdDialog() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db, act } = useData();
  const { role, account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  const rule = db.guardrails.find((g) => g.id === search.subject && g.thresholdKes !== undefined);
  const open = search.dialog === "threshold" && role === "super" && !!rule;
  const form = useForm<ThresholdForm>({ resolver: zodResolver(thresholdSchema), mode: "onBlur",
    defaultValues: { amount: rule?.thresholdKes ?? 250000, reason: "", code: "", signer: "" } });
  const { register, reset, handleSubmit, setValue, watch, formState: { errors } } = form;
  useEffect(() => { if (open && rule) reset({ amount: rule.thresholdKes, reason: "", code: "", signer: "" }); }, [open, rule?.id]);
  if (!open || !rule) return null;
  const submit = (values: ThresholdForm) => {
    const cosigner = SIGNERS(account.name).find((c) => c.id === values.signer)?.name ?? "";
    if (act.changeGuardrail(rule.id, values.amount, values.reason, cosigner)) {
      emit(rule.id, "wm-flash-posted");
      toast.push({ tone: "success", title: "Disbursement threshold updated",
        msg: `${kes(rule.thresholdKes!)} to ${kes(values.amount)}. 2FA + ${cosigner} co-sign recorded (SIMULATED).` });
      nav.close();
    } else toast.push({ tone: "warning", title: "No threshold change", msg: "Choose a new amount and a distinct co-signer." });
  };
  return <Modal open title="Adjust co-sign threshold" subtitle={`${rule.action} / ${rule.id}`} icon="bi-sliders" tone="gold" size="md" onClose={nav.close}
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
      <button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Record change</button></>}
  >
    <div className="wm-team-form-stack">
      <div className="wm-diff"><span className="wm-diff-cell wm-diff-before">{kes(rule.thresholdKes!)}</span><i className="bi bi-arrow-right wm-diff-arrow" />
        <span className="wm-diff-cell wm-diff-after">{kes(Number(watch("amount")) || 0)}</span></div>
      <div><label className="wm-team-field-label" htmlFor="wm-threshold-value">New threshold (KES)</label>
        <input id="wm-threshold-value" type="number" min={10000} max={5000000} className={`form-control ${errors.amount ? "is-invalid" : ""}`} {...register("amount", { valueAsNumber: true })} />
        {errors.amount && <div className="invalid-feedback d-block">{errors.amount.message}</div>}
      </div>
      <div><label className="wm-team-field-label" htmlFor="wm-threshold-reason">Reason</label>
        <textarea id="wm-threshold-reason" rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="e.g. Treasury reviewed the loan disbursement risk ceiling" {...register("reason")} />
        {errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}
      </div>
      <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-threshold-code">2FA code</label>
        <input id="wm-threshold-code" inputMode="numeric" maxLength={6} className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} placeholder="000000" {...register("code")} />
        <div className="wm-2fa-hint mt-1">Demo code: <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>
        {errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}
      </div><div className="col-12 col-md-6"><label className="wm-team-field-label" htmlFor="wm-threshold-signer">Second approver</label>
        <select id="wm-threshold-signer" className={`form-select ${errors.signer ? "is-invalid" : ""}`} {...register("signer")}>
          <option value="">Select co-signer...</option>{SIGNERS(account.name).map((c) => <option key={c.id} value={c.id}>{c.name} / {c.role}</option>)}
        </select>{errors.signer && <div className="invalid-feedback d-block">{errors.signer.message}</div>}
      </div></div>
      <div className="wm-team-context"><i className="bi bi-lock-fill" /> Four-eyes enforcement stays on at any threshold. Only the amount can be adjusted.</div>
    </div>
  </Modal>;
}

/** A permission preview also exercises the top-bar RBAC role switch. */
function AccessPreview() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { role, account, matrix, signIn } = useRole();
  const toast = useToast();
  const open = search.dialog === "preview";
  const selected = role === "super" ? TEAM_ROLES.find((r) => r.id === search.role)?.id ?? "jobs" : role;
  if (!open) return null;
  const granted = matrix[selected];
  return <Modal open title="Effective role preview" subtitle="What this role can see and do in the command center." icon="bi-eye" tone="blue" size="md" onClose={nav.close}
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Close</button>
      {role === "super" && selected !== "super" && <button className="btn wm-btn-primary btn-sm" onClick={() => {
        const next = ACCOUNTS.find((a) => a.role === selected);
        if (!next) return;
        nav.close(); signIn(next);
        toast.push({ tone: "info", title: `Signed in as ${next.label}`,
          msg: "Only this team's people and permitted surfaces remain visible. Switch back with the top-bar role chip." });
      }}><i className="bi bi-person-check me-1" /> Try this role</button>}
    </>}
  >
    {role === "super" && <div className="wm-team-editor-roles mb-3">
      {TEAM_ROLES.map((r) => <button key={r.id} className={selected === r.id ? "is-active" : ""}
        onClick={() => nav.replace({ dialog: "preview", role: r.id })}>{r.short}</button>)}
    </div>}
    <div className="wm-team-preview-head"><span className="wm-team-symbol wm-team-symbol--navy"><i className={`bi ${TEAM_ROLES.find((r) => r.id === selected)?.icon}`} /></span>
      <span><strong>{roleName(selected)}</strong><small>{granted.length} granted / {PERMISSIONS.length} defined · {account.name} viewing</small></span>
    </div>
    {PERMISSION_GROUPS.map((group) => <div className="wm-team-perm-group" key={group.label}><h3>{group.label}</h3>
      {group.permissions.map((key) => <div className="wm-team-perm-line" key={key}>
        <span className={`wm-team-perm-mark ${granted.includes(key) ? "is-yes" : "is-no"}`}><i className={`bi ${granted.includes(key) ? "bi-check-lg" : "bi-dash"}`} /></span>
        <span>{permissionLabel(key)}</span><small className="ms-auto">{granted.includes(key) ? "Available" : "Hidden"}</small>
      </div>)}
    </div>)}
    <div className="wm-team-context mt-3"><i className="bi bi-eye-slash" /> Unauthorized controls are not rendered as disabled buttons. Individual exceptions can narrow or extend these defaults.</div>
  </Modal>;
}

function AuditExport() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db, act } = useData();
  const { role } = useRole();
  const toast = useToast();
  const [range, setRange] = useState("all");
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [digest, setDigest] = useState("");
  const [busy, setBusy] = useState(false);
  const open = search.dialog === "export" && role === "super";
  const entries = useMemo(() => {
    const reference = Math.max(Date.now(), new Date("2026-02-18T09:42:00+03:00").getTime());
    const cutoff = range === "all" ? 0 : reference - Number(range) * 86400000;
    return db.audit.filter((a) => /^(rbac\.|team\.|access\.|guardrail\.)/.test(a.action) && new Date(a.at).getTime() >= cutoff);
  }, [db.audit, range]);
  if (!open) return null;

  const exportNow = async () => {
    setBusy(true);
    try {
      const payload = JSON.stringify(entries);
      const encoder = new TextEncoder();
      // Demo key lives in the client; production must keep its signing key on the server.
      const key = await crypto.subtle.importKey("raw", encoder.encode("WORKMO_PHASE1_HMAC_DEMO_KEY_ONLY"),
        { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
      const hmac = Array.from(new Uint8Array(signed)).map((b) => b.toString(16).padStart(2, "0")).join("");
      const manifest = { algorithm: "HMAC-SHA256", keyId: "WM-DEMO-01", mode: "SIMULATED / CLIENT-SIDE",
        signedAt: new Date().toISOString(), recordCount: entries.length, digest: hmac };
      const csv = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""')}"`;
      const content = format === "json" ? JSON.stringify({ manifest, records: entries }, null, 2)
        : ["# WORKMO HMAC-SHA256 / SIMULATED / key WM-DEMO-01", `# digest,${hmac}`,
          "id,at,actor,role,action,entity,before,after,reason,ip,ua",
          ...entries.map((a) => [a.id, a.at, a.actor, a.role, a.action, a.entity, a.before, a.after, a.reason, a.ip, a.ua].map(csv).join(","))].join("\n");
      const url = URL.createObjectURL(new Blob([content], { type: format === "json" ? "application/json" : "text/csv" }));
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `workmo-teams-audit-${range}-${Date.now()}.${format}`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      act.logTeamExport(`${entries.length} events / ${format.toUpperCase()} / HMAC-SHA256 ${hmac.slice(0, 16)}... / demo key WM-DEMO-01`);
      setDigest(hmac);
      toast.push({ tone: "success", title: "HMAC audit file downloaded", msg: `${entries.length} access events · ${format.toUpperCase()} · demo key, client-side SIMULATED` });
    } catch {
      toast.push({ tone: "danger", title: "Export could not be signed", msg: "Web Crypto requires a secure origin. Retry on HTTPS or localhost." });
    } finally { setBusy(false); }
  };

  return <Modal open onClose={nav.close} title="Export permission audit" subtitle="HMAC-signed event trail with actor, reason, before / after and IP / UA." icon="bi-file-earmark-lock" tone="navy" size="md"
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Close</button>
      <button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void exportNow()}>
        <i className="bi bi-download me-1" /> {busy ? "Signing..." : "Sign & download"}
      </button></>}
  >
    <div className="wm-team-form-stack">
      <div className="row g-3"><div className="col-12 col-sm-6"><label className="wm-team-field-label" htmlFor="wm-export-range">Time window</label>
        <select id="wm-export-range" className="form-select" value={range} onChange={(e) => { setRange(e.target.value); setDigest(""); }}>
          <option value="all">Full access trail</option><option value="90">Last 90 days</option><option value="30">Last 30 days</option><option value="7">Last 7 days</option>
        </select>
      </div><div className="col-12 col-sm-6"><label className="wm-team-field-label" htmlFor="wm-export-format">File format</label>
        <select id="wm-export-format" className="form-select" value={format} onChange={(e) => { setFormat(e.target.value as "json" | "csv"); setDigest(""); }}>
          <option value="json">JSON / manifest</option><option value="csv">CSV / regulator</option>
        </select>
      </div></div>
      <div className="wm-team-review-list"><div><span>Matching events</span><strong>{entries.length}</strong></div>
        <div><span>Algorithm</span><strong>HMAC-SHA256 (Web Crypto)</strong></div>
        <div><span>Retention</span><strong>7 years / Kenya DPA 2019</strong></div></div>
      {digest && <div className="wm-team-digest"><small>File digest / verify against downloaded manifest</small><code>{digest}</code></div>}
      <div className="wm-team-context"><i className="bi bi-info-circle" /> This is a client-side signing demonstration using a public demo key, not a regulator-grade seal. Production exports require a server-held key.</div>
    </div>
  </Modal>;
}

function DecisionDialogs() {
  const search = useTeamSearch();
  const nav = useTeamNav();
  const { db, act } = useData();
  const { role, account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  if (!search.confirm || role !== "super") return null;
  const [kind, id] = search.confirm.split(":");
  const member = db.teamMembers.find((m) => m.id === id && m.role !== "super" && m.status !== "removed");
  const request = db.accessRequests.find((r) => r.id === id && r.status === "pending");
  const requestMember = db.teamMembers.find((m) => m.id === request?.memberId);

  if (member && (kind === "suspend" || kind === "reinstate" || kind === "remove")) {
    const isSuspend = kind === "suspend";
    const isRemove = kind === "remove";
    const newStatus = isRemove ? "removed" : isSuspend ? "suspended" : "online";
    return <ConfirmFlow key={search.confirm} open onClose={nav.close} config={{
      title: isRemove ? "Remove administrator" : isSuspend ? "Suspend administrator" : "Reinstate administrator",
      icon: isRemove ? "bi-person-x" : isSuspend ? "bi-slash-circle" : "bi-arrow-counterclockwise",
      tone: isRemove || isSuspend ? "red" : "green", entity: `${member.name} / ${member.id}`,
      entitySub: `${roleName(member.role)} / ${member.scope}`,
      before: `status: ${member.status}`, after: `status: ${newStatus}`,
      reasonPlaceholder: isRemove ? "e.g. End of assignment; transfer pending cases before removal" : isSuspend ? "e.g. Unexpected login from an unrecognized device" : "e.g. Security review passed; restore access to assigned scope",
      submitLabel: isRemove ? "Remove from team" : isSuspend ? "Suspend access" : "Reinstate access",
      requireCosign: isRemove, excludedSigner: account.name,
    }} onSubmit={(reason, cosigner) => {
      if (act.setTeamStatus(member.id, newStatus, reason, cosigner ?? undefined)) {
        emit(member.id, isSuspend || isRemove ? "wm-flash-overdue" : "wm-flash-approved");
        toast.push({ tone: isSuspend || isRemove ? "warning" : "success", title: `${member.name}: ${newStatus}`,
          msg: isRemove ? "Access archived; historic actions and audit records are retained." : isSuspend ? "Active access revoked immediately (SIMULATED)." : "Scoped access restored." });
        nav.close();
      }
    }} />;
  }

  if (request && requestMember && (kind === "approve-request" || kind === "decline-request")) {
    const approved = kind === "approve-request";
    return <ConfirmFlow key={search.confirm} open onClose={nav.close} config={{
      title: approved ? "Approve access request" : "Decline access request",
      icon: approved ? "bi-shield-plus" : "bi-shield-x", tone: approved ? "green" : "red",
      entity: `${requestMember.name} / ${request.id}`,
      entitySub: `${permissionLabel(request.permission)} / ${request.scope}`,
      before: "request: pending", after: approved ? `${request.permission}: granted for scope` : "request: declined; access unchanged",
      reasonPlaceholder: approved ? "e.g. Temporary regional coverage approved after duty-separation review" : "e.g. Duty separation: treasury collection cannot also settle payouts",
      submitLabel: approved ? "Approve & grant" : "Decline request",
      requireCosign: approved, excludedSigner: account.name,
    }} onSubmit={(reason, cosigner) => {
      if (act.decideRequest(request.id, approved ? "approved" : "declined", reason, cosigner ?? undefined)) {
        emit(requestMember.id, approved ? "wm-flash-approved" : "wm-flash-posted");
        toast.push({ tone: approved ? "success" : "warning", title: `${request.id} ${approved ? "approved" : "declined"}`,
          msg: `${requestMember.name} / ${permissionLabel(request.permission)}. Reason and 2FA recorded.` });
        nav.close();
      }
    }} />;
  }
  return null;
}