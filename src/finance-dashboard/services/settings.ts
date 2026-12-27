import { initialSettingsData } from "@/finance-dashboard/data/settings";
import type {
  ChangePinInput,
  FinanceSettingsData,
  IntegrationStatus,
  RepaymentDefaults,
  SecuritySettings,
  SetTwoFactorInput,
  SettingsAuditEvent,
  SettingsChannelPref,
} from "@/finance-dashboard/types/finance";

const settings: FinanceSettingsData = structuredClone(initialSettingsData);
let auditCounter = 9110;
const OTP = "123456";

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

function log(action: string, detail: string, ref: string, tone: SettingsAuditEvent["tone"] = "blue") {
  settings.audit = [
    { id: `AUD-SET-${String(auditCounter++).padStart(4, "0")}`, at: stamp(), actor: "Oscar Kipkania", action, detail, ref, tone },
    ...settings.audit,
  ].slice(0, 40);
  settings.updatedAt = stamp();
}

export async function getFinanceSettings(): Promise<FinanceSettingsData> {
  await latency(500);
  return structuredClone(settings);
}

export async function changeWalletPin(input: ChangePinInput): Promise<{ ok: boolean; coSignRef: string }> {
  await latency(700);
  if (!/^\d{4}$/.test(input.currentPin)) throw new Error("Enter your current 4-digit PIN.");
  if (!/^\d{4}$/.test(input.newPin)) throw new Error("New PIN must be exactly 4 digits.");
  if (input.newPin === input.currentPin) throw new Error("New PIN must differ from the current PIN.");
  if (/^(\d)\1{3}$/.test(input.newPin)) throw new Error("Choose a PIN that is not four identical digits.");
  if (input.otp !== OTP) throw new Error("Use demo OTP 123456 in this simulated preview.");
  const coSignRef = `PIN-ROT-${String(auditCounter).padStart(4, "0")}`;
  settings.security = { ...settings.security, pinChangedAt: stamp(), pinSet: true };
  log(
    input.adminCoSign ? "Wallet PIN rotated (4-eyes SIMULATED)" : "Wallet PIN rotated (SIMULATED)",
    "PIN changed locally. No real credential was stored.",
    coSignRef,
    "green",
  );
  return { ok: true, coSignRef };
}

export async function setTwoFactor(input: SetTwoFactorInput): Promise<SecuritySettings> {
  await latency(640);
  if (input.otp !== OTP) throw new Error("Use demo OTP 123456 in this simulated preview.");
  settings.security = {
    ...settings.security,
    twoFactorEnabled: input.enabled,
    twoFactorMethod: input.enabled ? input.method : "none",
  };
  log(
    input.enabled ? `2FA enabled · ${input.method}` : "2FA disabled (SIMULATED)",
    input.enabled ? "Payouts and settings changes now require a second factor." : "Wallet PIN is still required for every money action.",
    "2FA-SET",
    input.enabled ? "green" : "gold",
  );
  return structuredClone(settings.security);
}

export async function saveSecurityLimits(input: {
  dailyLimitKes: number;
  perTxLimitKes: number;
  monthlyLimitKes: number;
  whitelistEnforced: boolean;
  newPayeeHoldHours: number;
  pin: string;
}): Promise<SecuritySettings> {
  await latency(620);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to change limits.");
  if (input.perTxLimitKes > input.dailyLimitKes) throw new Error("Per-transaction cap cannot exceed the daily cap.");
  if (input.dailyLimitKes > input.monthlyLimitKes) throw new Error("Daily cap cannot exceed the monthly cap.");
  if (input.whitelistEnforced && input.newPayeeHoldHours < 24) {
    throw new Error("Whitelisted payouts require at least a 24-hour hold.");
  }
  settings.security = {
    ...settings.security,
    dailyLimitKes: input.dailyLimitKes,
    perTxLimitKes: input.perTxLimitKes,
    monthlyLimitKes: input.monthlyLimitKes,
    whitelistEnforced: input.whitelistEnforced,
    newPayeeHoldHours: input.newPayeeHoldHours,
  };
  log("Transaction limits updated", `Daily KES ${input.dailyLimitKes.toLocaleString("en-KE")} · hold ${input.newPayeeHoldHours}h`, "LIM-SET", "gold");
  return structuredClone(settings.security);
}

export async function saveRepaymentDefaults(input: RepaymentDefaults): Promise<RepaymentDefaults> {
  await latency(560);
  if (input.graceDays < 0 || input.graceDays > 14) throw new Error("Grace period must be between 0 and 14 days.");
  if (input.earlyClearBonusPct < 0 || input.earlyClearBonusPct > 10) throw new Error("Early-clear bonus must be 0–10%.");
  settings.repayment = { ...input, channelLocked: true };
  log("Repayment defaults updated", `${input.model} · ${input.graceDays}d grace · ${input.earlyClearPreference}`, "REP-MODEL-01", "blue");
  return structuredClone(settings.repayment);
}

export async function requestRepaymentChannelChange(input: {
  channelId: string;
  channelLabel: string;
  pin: string;
  otp: string;
  reason: string;
}): Promise<{ ref: string; status: "pending-admin" }> {
  await latency(720);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN.");
  if (input.otp !== OTP) throw new Error("Use demo OTP 123456 in this simulated preview.");
  if (input.reason.trim().length < 8) throw new Error("Give a reason of at least 8 characters for the change.");
  const ref = `RCH-REQ-${String(auditCounter).padStart(4, "0")}`;
  log("Repayment channel change requested (admin-gated)", `${input.channelLabel} · ${input.reason.trim()}`, ref, "gold");
  return { ref, status: "pending-admin" };
}

export async function saveChannelPref(input: SettingsChannelPref): Promise<SettingsChannelPref> {
  await latency(460);
  if (input.primary === input.fallback) throw new Error("Choose a different fallback channel.");
  if (input.topic.startsWith("SOS") && input.primary !== "whatsapp") {
    throw new Error("SOS class keeps WhatsApp as primary delivery.");
  }
  settings.channels = settings.channels.map((c) => (c.id === input.id ? { ...input } : c));
  log("Channel preference updated", `${input.topic} · ${input.primary} → ${input.fallback}`, input.id, "blue");
  return structuredClone(input);
}

export async function checkIntegration(id: string): Promise<IntegrationStatus> {
  await latency(640);
  const integration = settings.integrations.find((i) => i.id === id);
  if (!integration) throw new Error("Integration was not found.");
  const latencyMs = 180 + Math.floor(Math.random() * 360);
  const updated: IntegrationStatus = {
    ...integration,
    latencyMs,
    lastCheckedAt: stamp(),
    note:
      integration.id === "email-resend"
        ? "Sandbox soft bounce reproduced (SIMULATED). Live delivery stays disabled."
        : "Healthy UI adapter (SIMULATED). No external call was made.",
  };
  settings.integrations = settings.integrations.map((i) => (i.id === id ? updated : i));
  return structuredClone(updated);
}

export async function configureIntegration(id: string, reference: string): Promise<IntegrationStatus> {
  await latency(620);
  if (reference.trim().length < 4) throw new Error("Enter a sandbox reference of at least 4 characters.");
  const integration = settings.integrations.find((i) => i.id === id);
  if (!integration) throw new Error("Integration was not found.");
  const updated: IntegrationStatus = {
    ...integration,
    status: "configured",
    lastCheckedAt: stamp(),
    note: "Sandbox reference saved locally (SIMULATED). Nothing was provisioned.",
  };
  settings.integrations = settings.integrations.map((i) => (i.id === id ? updated : i));
  log("Integration configured (SIMULATED)", `${integration.label} · sandbox reference saved`, id, "green");
  return structuredClone(updated);
}

export async function exportFinanceData(includeAudit: boolean): Promise<{ fileName: string; content: string; signature: string }> {
  await latency(680);
  const lines: string[] = [
    "WORKMO finance data export (SIMULATED)",
    `Member,Oscar Kipkania · WM-MBR-00001`,
    `Exported EAT,${stamp()}`,
    `Wallet PIN set,${settings.security.pinSet}`,
    `2FA method,${settings.security.twoFactorMethod}`,
    `Daily cap KES,${settings.security.dailyLimitKes}`,
    `Repayment model,${settings.repayment.model}`,
    `Auto-collect channel,${settings.repayment.autoCollectLabel}`,
    `Grace days,${settings.repayment.graceDays}`,
    "",
    "Consent ID,Time EAT,Purpose,Scope,Granted,Policy version",
    ...settings.consents.map((c) => [c.id, c.at, c.purpose, c.scope, c.granted, c.policyVersion].join(",")),
  ];
  if (includeAudit) {
    lines.push("", "Audit ID,Time EAT,Actor,Action,Detail,Reference");
    settings.audit.forEach((e) => lines.push([e.id, e.at, e.actor, e.action, e.detail, e.ref].join(",")));
  }
  const signature = `hmac:${(settings.consents.length * 7919 + settings.audit.length).toString(16)}`;
  log("Finance data exported", `${lines.length} lines · ${signature}`, "EXP-FIN-CSV", "green");
  return { fileName: "workmo-finance-data-export.csv", content: lines.join("\r\n"), signature };
}

export async function requestWalletFreeze(input: { freeze: boolean; reason: string; pin: string; otp: string }): Promise<SecuritySettings> {
  await latency(700);
  if (input.reason.trim().length < 8) throw new Error("Give a reason of at least 8 characters.");
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN.");
  if (input.otp !== OTP) throw new Error("Use demo OTP 123456 in this simulated preview.");
  settings.security = { ...settings.security, walletFrozen: input.freeze };
  log(
    input.freeze ? "Wallet freeze requested (SIMULATED)" : "Wallet unfreeze requested (SIMULATED)",
    input.reason.trim(),
    "FRZ-WALLET-01",
    input.freeze ? "red" : "green",
  );
  return structuredClone(settings.security);
}

export async function requestAccountClosure(input: { confirmText: string; reason: string; otp: string }): Promise<{ ref: string }> {
  await latency(780);
  if (input.confirmText !== "CLOSE") throw new Error('Type CLOSE in capital letters to confirm.');
  if (input.reason.trim().length < 12) throw new Error("Give a reason of at least 12 characters.");
  if (input.otp !== OTP) throw new Error("Use demo OTP 123456 in this simulated preview.");
  const ref = `CLS-REQ-${String(auditCounter).padStart(4, "0")}`;
  log("Finance account closure requested (admin review)", input.reason.trim(), ref, "red");
  return { ref };
}
