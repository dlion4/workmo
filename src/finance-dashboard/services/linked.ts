import { initialLinkedDashboard } from "@/finance-dashboard/data/linked";
import type {
  AddLinkedAccountInput,
  LinkedAccount,
  LinkedAccountsDashboardData,
  LinkedAuditEvent,
  LinkedType,
  LinkedUse,
  LinkedVerificationItem,
  MpesaLinkage,
} from "@/finance-dashboard/types/finance";

const dashboard: LinkedAccountsDashboardData = structuredClone(initialLinkedDashboard);
let idCounter = 12;
let verifyCounter = 412;
let mpesaCounter = 0;
const SIMULATED_MICRO_DEPOSITS = ["0.37", "0.52"];

const latency = (ms = 480) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function stamp(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date()).replace(" ", "T") + "+03:00";
}

function log(action: string, detail: string, ref: string, tone: LinkedAuditEvent["tone"] = "blue") {
  dashboard.audit = [
    { id: `AUD-LNK-${7200 + dashboard.audit.length}`, at: stamp(), actor: "Oscar Kipkania", action, detail, ref, tone },
    ...dashboard.audit,
  ].slice(0, 40);
}

function recount() {
  const live = dashboard.accounts.filter((a) => a.status !== "removed");
  dashboard.summary = {
    ...dashboard.summary,
    linkedCount: live.length,
    verifiedCount: live.filter((a) => a.verified).length,
    defaultPayoutLabel: live.find((a) => a.isDefaultPayout)?.label ?? "Not set",
    defaultRepaymentLabel: live.find((a) => a.isDefaultRepayment)?.label ?? "Not set",
    updatedAt: stamp(),
  };
}

function maskFor(type: LinkedType, identifier: string): string {
  const cleaned = identifier.replace(/\s/g, "");
  if (type === "mpesa" || type === "airtel") return `${cleaned.slice(0, 7)} ••• ${cleaned.slice(-3)}`;
  if (type === "bank") return `•••• ${cleaned.slice(-4)}`;
  return cleaned;
}

export async function getLinkedAccountsDashboard(): Promise<LinkedAccountsDashboardData> {
  await latency(520);
  return structuredClone(dashboard);
}

export async function addLinkedAccount(input: AddLinkedAccountInput): Promise<LinkedAccount> {
  await latency(680);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to link an account.");
  if (input.identifier.replace(/\D/g, "").length < 4) throw new Error("Enter a valid account, phone or paybill number.");
  if (dashboard.accounts.some((a) => a.status !== "removed" && a.maskedNumber === maskFor(input.type, input.identifier))) {
    throw new Error("This account is already linked to your profile.");
  }
  idCounter += 1;
  const now = stamp();
  const needsCoSign = input.setAsDefaultPayout;
  const account: LinkedAccount = {
    id: `LNK-${input.type.toUpperCase()}-${String(idCounter).padStart(3, "0")}`,
    type: input.type,
    label: input.label.trim() || input.provider,
    provider: input.provider,
    maskedNumber: maskFor(input.type, input.identifier),
    accountName: input.accountName.trim(),
    status: "pending",
    verified: false,
    isDefaultPayout: false,
    isDefaultRepayment: false,
    isDefaultDeposit: false,
    repaymentLocked: false,
    addedAt: now,
    dailyLimitKes: input.type === "bank" ? 100_000 : 50_000,
    perTxLimitKes: input.type === "bank" ? 50_000 : 20_000,
    monthlyLimitKes: input.type === "bank" ? 250_000 : 100_000,
    usedMonthKes: 0,
    note: needsCoSign ? "Default payout requires Finance co-sign" : "Awaiting verification",
  };
  verifyCounter += 1;
  const verification: LinkedVerificationItem = {
    id: `VER-LNK-${String(verifyCounter).padStart(4, "0")}`,
    accountId: account.id,
    label: account.label,
    type: account.type,
    method: input.method,
    submittedAt: now,
    step: input.method === "stk-push" ? "awaiting-code" : input.method === "otp" ? "awaiting-code" : "micro-deposit-sent",
    attempts: 0,
    expiresAt: now.replace(/T\d{2}:\d{2}:\d{2}/, "T23:59:00"),
    note: input.method === "micro-deposit"
      ? `Two SIMULATED micro-deposits: KES ${SIMULATED_MICRO_DEPOSITS.join(" and KES ")}`
      : input.method === "stk-push"
        ? "SIMULATED STK consent prompt — no handset message sent"
        : "SIMULATED OTP — no SMS was sent",
  };
  dashboard.accounts = [account, ...dashboard.accounts];
  dashboard.verifications = [verification, ...dashboard.verifications];
  recount();
  log("Account added · verification started", `${account.label} · ${account.maskedNumber}`, account.id, "blue");
  if (needsCoSign) log("Co-sign requested", `${account.label} queued as payout default (4-eyes)`, verification.id, "gold");
  return structuredClone(account);
}

export async function verifyLinkedAccount(input: { verificationId: string; code: string }): Promise<LinkedAccount> {
  await latency(620);
  const verification = dashboard.verifications.find((v) => v.id === input.verificationId);
  if (!verification) throw new Error("Verification request was not found.");
  const account = dashboard.accounts.find((a) => a.id === verification.accountId);
  if (!account) throw new Error("Linked account was not found.");
  const expected = verification.method === "micro-deposit" ? SIMULATED_MICRO_DEPOSITS.join(",") : "123456";
  const provided = verification.method === "micro-deposit" ? input.code.replace(/\s/g, "") : input.code;
  const isMatch = verification.method === "micro-deposit" ? provided === expected : provided === expected;
  if (!isMatch) {
    dashboard.verifications = dashboard.verifications.map((v) => v.id === verification.id ? { ...v, attempts: v.attempts + 1 } : v);
    if (verification.attempts + 1 >= 3) throw new Error("Too many attempts. Request a new verification.");
    throw new Error("Code did not match. Demo code for OTP is 123456; micro-deposits are 0.37 and 0.52.");
  }
  const now = stamp();
  const updated: LinkedAccount = { ...account, status: "verified", verified: true, verifiedAt: now, note: "Verified in SIMULATED mode" };
  dashboard.accounts = dashboard.accounts.map((a) => (a.id === account.id ? updated : a));
  dashboard.verifications = dashboard.verifications.filter((v) => v.id !== verification.id);
  recount();
  log("Account verified (SIMULATED)", `${account.label} · ${account.maskedNumber}`, account.id, "green");
  return structuredClone(updated);
}

export async function setDefaultChannel(input: { accountId: string; use: LinkedUse; pin: string }): Promise<LinkedAccount> {
  await latency(560);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to change defaults.");
  const account = dashboard.accounts.find((a) => a.id === input.accountId);
  if (!account || account.status === "removed") throw new Error("Choose an active linked account.");
  if (!account.verified) throw new Error("Verify this account before making it a default.");
  if (input.use === "repayment" && account.repaymentLocked === false && dashboard.defaults.find((d) => d.use === "repayment")?.gated) {
    throw new Error("Repayment destination is admin-gated. Raise a change request in F-15 settings.");
  }
  const gated = input.use === "repayment";
  const field = input.use === "payout" ? "isDefaultPayout" : input.use === "repayment" ? "isDefaultRepayment" : "isDefaultDeposit";
  dashboard.accounts = dashboard.accounts.map((a) => ({ ...a, [field]: a.id === account.id }));
  dashboard.defaults = dashboard.defaults.map((d) =>
    d.use === input.use
      ? { use: input.use, accountId: account.id, label: account.label, changedAt: stamp(), gated, gateNote: gated ? "Admin co-sign required for repayment channel" : "Changed by member" }
      : d,
  );
  recount();
  log(
    gated ? "Repayment default change requested (4-eyes)" : `Default ${input.use} changed`,
    `${account.label} · ${account.maskedNumber}`,
    account.id,
    gated ? "gold" : "green",
  );
  return structuredClone(account);
}

export async function removeLinkedAccount(input: { accountId: string; reason: string; pin: string }): Promise<LinkedAccount> {
  await latency(540);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to remove an account.");
  if (input.reason.trim().length < 6) throw new Error("Give a short reason for removal.");
  const account = dashboard.accounts.find((a) => a.id === input.accountId);
  if (!account) throw new Error("Linked account was not found.");
  if (account.isDefaultPayout || account.isDefaultRepayment || account.isDefaultDeposit) {
    throw new Error("Set another default for this account's role before removing it.");
  }
  if (account.repaymentLocked) throw new Error("This account is locked as the repayment destination.");
  const updated: LinkedAccount = { ...account, status: "removed", verified: account.verified, note: `Removed · ${input.reason.trim()}` };
  dashboard.accounts = dashboard.accounts.map((a) => (a.id === account.id ? updated : a));
  dashboard.verifications = dashboard.verifications.filter((v) => v.accountId !== account.id);
  recount();
  log("Account removed", `${account.label} · ${input.reason.trim()}`, account.id, "red");
  return structuredClone(updated);
}

export async function restoreLinkedAccount(accountId: string): Promise<LinkedAccount> {
  await latency(480);
  const account = dashboard.accounts.find((a) => a.id === accountId);
  if (!account || account.status !== "removed") throw new Error("Only removed accounts can be restored.");
  const updated: LinkedAccount = { ...account, status: "verified", note: "Restored · re-verified in SIMULATED mode" };
  dashboard.accounts = dashboard.accounts.map((a) => (a.id === accountId ? updated : a));
  recount();
  log("Account restored", `${account.label} · ${account.maskedNumber}`, accountId, "green");
  return structuredClone(updated);
}

export async function updateAccountLimits(input: {
  accountId: string;
  dailyLimitKes: number;
  perTxLimitKes: number;
  monthlyLimitKes: number;
  pin: string;
}): Promise<LinkedAccount> {
  await latency(560);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to change limits.");
  if (input.perTxLimitKes > input.dailyLimitKes) throw new Error("Per-transaction limit cannot exceed the daily limit.");
  if (input.dailyLimitKes > input.monthlyLimitKes) throw new Error("Daily limit cannot exceed the monthly limit.");
  const account = dashboard.accounts.find((a) => a.id === input.accountId);
  if (!account || account.status === "removed") throw new Error("Choose an active linked account.");
  const updated: LinkedAccount = {
    ...account,
    dailyLimitKes: input.dailyLimitKes,
    perTxLimitKes: input.perTxLimitKes,
    monthlyLimitKes: input.monthlyLimitKes,
  };
  dashboard.accounts = dashboard.accounts.map((a) => (a.id === account.id ? updated : a));
  log("Account limits updated", `${account.label} · daily KES ${input.dailyLimitKes.toLocaleString("en-KE")}`, account.id, "gold");
  return structuredClone(updated);
}

export async function registerMpesaLinkage(input: {
  kind: MpesaLinkage["kind"];
  identifier: string;
  name: string;
  pin: string;
}): Promise<MpesaLinkage> {
  await latency(760);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to register a Daraja linkage.");
  if (input.identifier.replace(/\D/g, "").length < 5) throw new Error("Enter a valid paybill, till or phone number.");
  mpesaCounter += 1;
  const linkage: MpesaLinkage = {
    id: `DAR-${input.kind.toUpperCase().slice(0, 2)}-${input.identifier.replace(/\D/g, "").slice(-6)}-${mpesaCounter}`,
    kind: input.kind,
    identifier: input.identifier.trim(),
    name: input.name.trim() || "Daraja linkage",
    status: "pending",
    registeredAt: stamp(),
    consentScope: input.kind === "stk-consent" ? "Instalment STK pushes (SIMULATED consent)" : "Payments from wallet (SIMULATED registration)",
  };
  dashboard.mpesa = [linkage, ...dashboard.mpesa];
  log("Daraja linkage requested (SIMULATED)", `${linkage.name} · ${linkage.identifier}`, linkage.id, "blue");
  return structuredClone(linkage);
}

export async function exportLinkedAudit(): Promise<{ fileName: string; content: string }> {
  await latency(500);
  const header = ["Event", "Time EAT", "Actor", "Action", "Detail", "Reference"].join(",");
  const rows = dashboard.audit.map((e) => [e.id, e.at, e.actor, e.action, e.detail, e.ref].map((c) => `"${c.replace(/"/g, '""')}"`).join(","));
  log("Audit exported (CSV)", `${rows.length} events`, "AUDIT-LNK", "blue");
  return { fileName: "workmo-linked-accounts-audit.csv", content: [header, ...rows].join("\r\n") };
}
