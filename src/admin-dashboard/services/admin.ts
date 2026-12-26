import { initialAdminDashboard } from "@/admin-dashboard/data/admin";
import type { AdminAction, AdminAudit, AdminDashboard, AdminRecord, ExecuteAdminActionInput } from "@/admin-dashboard/types/admin";

const state: AdminDashboard = structuredClone(initialAdminDashboard);
let sequence = 7300;
const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const stamp = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()).replace(" ", "T") + "+03:00";

const sensitive = new Set<AdminAction>(["approve-loan", "pay-commission", "delegate", "correct", "freeze", "loan-free", "dispatch-sos"]);
const fourEyes = new Set<AdminAction>(["approve-loan", "pay-commission", "delegate", "correct", "loan-free", "dispatch-sos"]);
export async function getAdminDashboard(): Promise<AdminDashboard> {
  await pause(520);
  return structuredClone(state);
}
export async function executeAdminAction(input: ExecuteAdminActionInput): Promise<{ reference: string; action: AdminAction; note: string; audit: AdminAudit }> {
  await pause(650);
  if (input.reason.trim().length < 8) throw new Error("Add an audit reason of at least 8 characters.");
  if (sensitive.has(input.action) && (!/^\d{4}$/.test(input.pin) || input.otp !== "123456")) throw new Error("Enter any 4-digit demo PIN and OTP 123456 for this simulated action.");
  if (fourEyes.has(input.action) && !input.coSign) throw new Error("A second approver must co-sign this action.");
  if (input.action === "correct" && (!Number.isFinite(input.figureKes) || (input.figureKes ?? 0) < 0)) throw new Error("Enter a valid corrected KES figure.");

  const reference = `WM-AUD-${String(sequence++).padStart(6, "0")}`;
  const targets: AdminRecord[] = [...state.members, ...state.loans, ...state.applications, ...state.recruiters, ...state.incidents];
  const target = targets.find((record) => record.id === input.entityId);
  const before = target?.status ?? "not created";
  const after: Record<string, string> = { lock: "login locked", freeze: "wallet frozen", suspend: "suspended", reinstate: "active", complete: "completed", "loan-free": "loan-free", "approve-loan": "approved", "dispatch-sos": "agent dispatched", correct: "figure corrected", delete: "removed", onboard: "onboarding", "post-job": "published", "pay-commission": "payout queued", delegate: "permission queued", duplicate: "copy recorded" };
  const next = after[input.action] ?? "recorded";
  const update = <T extends AdminRecord>(list: T[]): T[] => list.map((record) => record.id === input.entityId ? { ...record, status: next, amountKes: input.action === "correct" ? (input.figureKes ?? record.amountKes) : record.amountKes, updatedAt: stamp() } : record);
  state.members = update(state.members);
  state.loans = update(state.loans);
  state.applications = update(state.applications);
  state.incidents = update(state.incidents);
  state.recruiters = update(state.recruiters);
  if (input.action === "onboard" && !target) {
    state.members = [{ id: input.entityId, name: input.entityId, county: "Nairobi", region: "Kenya", status: "onboarding", amountKes: 0, phone: "+254 712 364 980", updatedAt: stamp() }, ...state.members];
    state.kpis.members += 1;
    state.ribbon.clients += 1;
  }
  if (input.action === "dispatch-sos") state.ribbon.sos = Math.max(0, state.ribbon.sos - 1);
  const audit: AdminAudit = { id: reference, actor: "Njeri Kamau · Super Admin", action: input.action, entity: input.entityId, before, after: next, reason: input.reason.trim(), at: stamp(), ip: "197.248.21.***", userAgent: "WORKMO Admin · Chrome / Kenya" };
  state.audit = [audit, ...state.audit];
  return { reference, action: input.action, note: `SIMULATED ${input.action.replace(/-/g, " ")} recorded locally. No money, message or SOS dispatch was sent.`, audit: structuredClone(audit) };
}
export async function exportAdminAudit(): Promise<{ fileName: string; content: string; signature: string }> {
  await pause(480);
  const rows = [["ID", "Actor", "Action", "Entity", "Before", "After", "Reason", "Time EAT", "IP", "User Agent"], ...state.audit.map((a) => [a.id, a.actor, a.action, a.entity, a.before, a.after, a.reason, a.at, a.ip, a.userAgent])];
  const content = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  let hash = 0;
  for (const char of content) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const signature = `SIM-HMAC-${hash.toString(16).padStart(8, "0")}`;
  return { fileName: "workmo-admin-audit.csv", content: `${content}\r\n"Signature","${signature}"`, signature };
}