import { Avatar, StatusBadge } from "@/admin-dashboard/components/ui";
import type { TeamMember, TeamStatus } from "@/admin-dashboard/data/teams";
import { TEAM_ROLES, TEAMS } from "@/admin-dashboard/data/teams";
import type { Role } from "@/admin-dashboard/lib/types";

const STATUS_META: Record<TeamStatus, { label: string; cls: string; icon?: string }> = {
  online: { label: "Online", cls: "wm-badge--green", icon: "bi-circle-fill" },
  away: { label: "Away", cls: "wm-badge--gold", icon: "bi-circle-fill" },
  offline: { label: "Offline", cls: "wm-badge--slate", icon: "bi-circle-fill" },
  suspended: { label: "Suspended", cls: "wm-badge--red", icon: "bi-slash-circle" },
  removed: { label: "Removed", cls: "wm-badge--slate", icon: "bi-x-circle" },
};

export function MemberStatus({ status }: { status: TeamStatus }) {
  return <StatusBadge meta={STATUS_META[status]} />;
}

export function RoleLabel({ role }: { role: Role }) {
  const r = TEAM_ROLES.find((item) => item.id === role)!;
  return <span className={`wm-badge ${role === "super" ? "wm-badge--navy" : "wm-badge--slate"}`}>
    <i className={`bi ${r.icon}`} /> {r.label}
  </span>;
}

export function TeamIcon({ id, size = "md" }: { id: string; size?: "md" | "lg" }) {
  const team = TEAMS.find((item) => item.id === id);
  return <span className={`wm-team-symbol wm-team-symbol--${team?.tone ?? "navy"} ${size === "lg" ? "wm-team-symbol--lg" : ""}`}>
    <i className={`bi ${team?.icon ?? "bi-shield-fill-check"}`} />
  </span>;
}

export function Person({ member, compact = false }: { member: TeamMember; compact?: boolean }) {
  return <span className="wm-person d-inline-flex align-items-center gap-2">
    <Avatar name={member.name} size="sm" />
    <span className="wm-person-copy">
      <strong>{member.name}</strong>
      {!compact && <small>{member.id} · {member.email}</small>}
    </span>
  </span>;
}