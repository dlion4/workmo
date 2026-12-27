import { feeFor } from "@/finance-dashboard/data/format";
import { initialWithdrawalsDashboard } from "@/finance-dashboard/data/withdrawals";
import type {
  AddDestinationInput,
  CreateWithdrawalInput,
  DestinationKind,
  SafetyControls,
  Withdrawal,
  WithdrawalDestination,
  WithdrawalStatus,
  WithdrawalsDashboardData,
} from "@/finance-dashboard/types/finance";

const SIMULATED_OTP = "123456";
const dashboard = copyDashboard(initialWithdrawalsDashboard);
let generatedNumber = 18_460;
let destinationNumber = 1;

function copyDashboard(value: WithdrawalsDashboardData): WithdrawalsDashboardData {
  return {
    ...value,
    summary: { ...value.summary },
    sources: value.sources.map((source) => ({ ...source })),
    rails: value.rails.map((rail) => ({ ...rail, sourceSupport: [...rail.sourceSupport] })),
    destinations: value.destinations.map((destination) => ({ ...destination })),
    safety: { ...value.safety },
    withdrawals: value.withdrawals.map((withdrawal) => ({ ...withdrawal, timeline: withdrawal.timeline.map((event) => ({ ...event })) })),
    audit: value.audit.map((event) => ({ ...event })),
  };
}

function latency(ms = 480): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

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

function nextId(): string {
  generatedNumber += 1;
  return `WM-TXN-2026-${String(generatedNumber).padStart(5, "0")}`;
}

function audit(action: string, detail: string, ref: string, tone: "blue" | "gold" | "green" | "red" = "blue") {
  dashboard.audit = [
    {
      id: `AUD-WD-${String(5_200 + dashboard.audit.length).padStart(4, "0")}`,
      at: stamp(),
      actor: "Oscar Kipkania",
      action,
      detail,
      ref,
      tone,
    },
    ...dashboard.audit,
  ].slice(0, 20);
}

function maskDestination(kind: DestinationKind, value: string): string {
  if (kind === "mpesa" || kind === "airtel") {
    const cleaned = value.replace(/\s/g, "");
    return `${cleaned.slice(0, 7)} ••• ${cleaned.slice(-3)}`;
  }
  if (kind === "bank") return `•••• ${value.slice(-4)}`;
  return "WM-WAL-0001";
}

function getStatusLabel(status: WithdrawalStatus): string {
  return status.replace(/-/g, " ");
}

export async function getWithdrawalsDashboard(): Promise<WithdrawalsDashboardData> {
  await latency(520);
  return copyDashboard(dashboard);
}

export async function getWithdrawalById(id: string): Promise<Withdrawal | undefined> {
  await latency(360);
  const withdrawal = dashboard.withdrawals.find((item) => item.id === id);
  return withdrawal ? { ...withdrawal, timeline: withdrawal.timeline.map((event) => ({ ...event })) } : undefined;
}

export async function verifySimulatedOtp(code: string): Promise<{ ok: boolean; mode: "simulated"; note: string }> {
  await latency(420);
  const ok = code === SIMULATED_OTP;
  return {
    ok,
    mode: "simulated",
    note: ok
      ? "Demo code accepted locally. No SMS or authenticator request was sent."
      : "Use demo code 123456 in this simulated preview.",
  };
}

export async function createWithdrawal(input: CreateWithdrawalInput): Promise<Withdrawal> {
  await latency(680);

  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to continue.");
  if (input.otp !== SIMULATED_OTP) throw new Error("The simulated OTP code is 123456.");

  const source = dashboard.sources.find((item) => item.id === input.source);
  const rail = dashboard.rails.find((item) => item.id === input.rail);
  const destination = dashboard.destinations.find((item) => item.id === input.destinationId);
  if (!source || !rail || !destination) throw new Error("Choose a valid source, rail, and destination.");
  if (destination.status !== "active" || !destination.verified) {
    throw new Error("This destination is not ready. Finish its review or 24-hour hold first.");
  }
  const feeKes = feeFor(input.amountKes, input.rail);
  if (input.amountKes + feeKes > source.availableKes) throw new Error(`Amount plus fee exceeds the available balance of ${source.availableKes.toLocaleString("en-KE")} KES.`);
  if (input.amountKes > rail.capKes) throw new Error(`This rail is capped at ${rail.capKes.toLocaleString("en-KE")} KES per request.`);

  const createdAt = stamp();
  const id = nextId();
  const manualRoute = rail.status === "manual-flow" || !rail.sourceSupport.includes(source.id);
  const status: WithdrawalStatus = "submitted";
  const withdrawal: Withdrawal = {
    id,
    createdAt,
    source: input.source,
    rail: input.rail,
    amountKes: input.amountKes,
    feeKes,
    destinationId: destination.id,
    destinationLabel: `${destination.provider} · ${destination.accountName}`,
    destinationMasked: destination.maskedValue,
    status,
    brokerRef: `SIM-${input.rail.toUpperCase()}-${String(id.slice(-5))}`,
    ledgerRef: `WM-LED-${String(7_200 + generatedNumber - 18_460).padStart(6, "0")}`,
    eta: manualRoute ? "Manual review · up to 1 business day" : rail.eta,
    timeline: [
      { label: "Requested", detail: "Withdrawal details confirmed locally", at: createdAt, state: "complete" },
      { label: "OTP verified", detail: "SIMULATED code accepted; no SMS was sent", at: createdAt, state: "complete" },
      { label: "Submitted", detail: "SIMULATED rail request; no funds moved", at: createdAt, state: "current" },
      { label: manualRoute ? "Manual review" : "Processing", detail: "Production settlement is not connected", at: createdAt, state: "waiting" },
    ],
  };

  dashboard.withdrawals = [withdrawal, ...dashboard.withdrawals];
  dashboard.summary = {
    ...dashboard.summary,
    pendingKes: dashboard.summary.pendingKes + input.amountKes,
    availableKes: Math.max(0, dashboard.summary.availableKes - input.amountKes - feeKes),
    updatedAt: createdAt,
  };
  dashboard.sources = dashboard.sources.map((item) => item.id === source.id
    ? { ...item, balanceKes: Math.max(0, item.balanceKes - input.amountKes - feeKes), availableKes: Math.max(0, item.availableKes - input.amountKes - feeKes) }
    : item);
  audit("Withdrawal submitted", `${input.amountKes.toLocaleString("en-KE")} KES to ${destination.maskedValue}`, id, "gold");
  return { ...withdrawal, timeline: withdrawal.timeline.map((event) => ({ ...event })) };
}

export async function addWithdrawalDestination(
  input: AddDestinationInput,
  otp: string,
): Promise<WithdrawalDestination> {
  await latency(580);
  if (otp !== SIMULATED_OTP) throw new Error("Use demo code 123456 in this simulated preview.");
  const id = `dst-new-${String(destinationNumber++).padStart(4, "0")}`;
  const destination: WithdrawalDestination = {
    id,
    label: input.note.trim() || `${input.provider} destination`,
    kind: input.kind,
    provider: input.provider,
    accountName: input.accountName.trim(),
    maskedValue: maskDestination(input.kind, input.value),
    status: "cooling",
    verified: true,
    addedAt: stamp(),
    note: "OTP verified locally. First-use hold and admin co-sign are still required.",
  };
  dashboard.destinations = [destination, ...dashboard.destinations];
  audit("Destination added", `${destination.provider} ${destination.maskedValue} placed on a 24-hour hold`, id, "gold");
  return { ...destination };
}

export async function removeWithdrawalDestination(id: string): Promise<void> {
  await latency(420);
  const destination = dashboard.destinations.find((item) => item.id === id);
  if (!destination) throw new Error("Destination was not found.");
  if (destination.isDefault) throw new Error("Set another destination as default before removing this account.");
  dashboard.destinations = dashboard.destinations.map((item) => item.id === id ? { ...item, status: "inactive" } : item);
  audit("Destination removed", `${destination.provider} ${destination.maskedValue} removed from new payouts`, id, "red");
}

export async function updateWithdrawalSafety(
  input: SafetyControls,
  pin: string,
  otp: string,
): Promise<SafetyControls> {
  await latency(610);
  if (!/^\d{4}$/.test(pin)) throw new Error("Enter the 4-digit wallet PIN to update safety settings.");
  if (otp !== SIMULATED_OTP) throw new Error("Use demo code 123456 in this simulated preview.");
  if (input.perTransactionCapKes > input.dailyCapKes) throw new Error("The per-transaction cap cannot exceed the daily cap.");
  dashboard.safety = { ...input, twoFactorEnabled: true };
  audit("Safety controls updated", `Daily cap ${input.dailyCapKes.toLocaleString("en-KE")} KES · new destinations held ${input.newDestinationHoldHours} hours`, "SEC-SAFETY-01", "green");
  return { ...dashboard.safety };
}

export async function cancelWithdrawal(id: string): Promise<Withdrawal> {
  await latency(520);
  const existing = dashboard.withdrawals.find((item) => item.id === id);
  if (!existing) throw new Error("Withdrawal request was not found.");
  if (existing.status !== "requested" && existing.status !== "otp-verified") {
    throw new Error("This request has already been submitted. A cancellation review must be raised with support.");
  }
  const now = stamp();
  const updated: Withdrawal = {
    ...existing,
    status: "reversed",
    eta: "Cancelled before rail submission · simulated",
    timeline: [
      ...existing.timeline.map((event) => ({ ...event, state: "complete" as const })),
      { label: "Reversed", detail: "Cancelled locally before submission; no funds moved", at: now, state: "error" },
    ],
  };
  dashboard.withdrawals = dashboard.withdrawals.map((item) => item.id === id ? updated : item);
  dashboard.summary = { ...dashboard.summary, pendingKes: Math.max(0, dashboard.summary.pendingKes - existing.amountKes) };
  audit("Withdrawal cancelled", `${existing.id} cancelled before rail submission`, existing.id, "red");
  return { ...updated, timeline: updated.timeline.map((event) => ({ ...event })) };
}

export async function exportWithdrawalHistory(options: {
  includeAudit: boolean;
  range: "30-days" | "90-days" | "all";
}): Promise<{ csv: string; fileName: string; mode: "local-export" }> {
  await latency(540);
  const headings = ["Reference", "Date EAT", "Source", "Rail", "Amount KES", "Fee KES", "Destination", "Status", "Broker reference", "Ledger reference"];
  const rows = dashboard.withdrawals.map((row) => [
    row.id,
    row.createdAt,
    row.source,
    row.rail,
    String(row.amountKes),
    String(row.feeKes),
    row.destinationMasked,
    getStatusLabel(row.status),
    row.brokerRef,
    row.ledgerRef,
  ]);
  if (options.includeAudit) {
    rows.push(["AUDIT LOG", "", "", "", "", "", "", "", "", ""]);
    dashboard.audit.forEach((event) => rows.push([event.id, event.at, event.actor, event.action, "", "", event.detail, "", event.ref, ""]));
  }
  const csv = [headings, ...rows]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  return { csv, fileName: `workmo-withdrawals-${options.range}-2026-12.csv`, mode: "local-export" };
}