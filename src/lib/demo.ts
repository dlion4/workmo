/* Demo sign-in helpers: put a demo member's session into this browser and
   return where that role lands. Phase 1 only — nothing reaches a server. */

import { MEMBERS, type Member, type Role } from "@/data/members";
import { roleHome } from "@/data/onboarding";
import { writeContext, writeSession } from "@/lib/storage";

export function demoAccount(role: Role): Member {
  return MEMBERS.find((m) => m.role === role) ?? MEMBERS[0];
}

export function startDemoSession(role: Role): string {
  const m = demoAccount(role);
  writeSession({ memberId: m.id, name: m.name, phone: m.phone, role: m.role, twoFactor: m.twoFactor }, true);
  writeContext({
    defaultDashboard: role === "recruiter" ? "recruiter" : role === "staff" ? "admin" : "jobs",
    quickTour: false,
  });
  return roleHome(role);
}
