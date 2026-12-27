import { accountLabels, initialStatementsDashboard } from "@/finance-dashboard/data/statements";
import type {
  GenerateStatementInput,
  Statement,
  StatementAccessEvent,
  StatementsDashboardData,
} from "@/finance-dashboard/types/finance";

const dashboard: StatementsDashboardData = structuredClone(initialStatementsDashboard);
let statementNumber = 112;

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

function log(action: string, ref: string, channel: StatementAccessEvent["channel"], tone: StatementAccessEvent["tone"]) {
  dashboard.access = [
    { id: `ACC-STM-${3100 + dashboard.access.length}`, at: stamp(), actor: "Oscar Kipkania", action, ref, channel, tone },
    ...dashboard.access,
  ].slice(0, 30);
}

function fakeHmac(seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const hex = hash.toString(16).padStart(8, "0");
  return `hmac:${hex.slice(0, 4)}…${hex.slice(4)}`;
}

export async function getStatementsDashboard(): Promise<StatementsDashboardData> {
  await latency(520);
  return structuredClone(dashboard);
}

export async function generateStatement(input: GenerateStatementInput): Promise<Statement> {
  await latency(760);
  if (input.from > input.to) throw new Error("Start date must be before the end date.");
  const base = dashboard.statements.find((item) => item.account === input.account && item.status === "ready") ?? dashboard.statements[1];
  statementNumber += 1;
  const id = `WM-STM-2026-${String(statementNumber).padStart(4, "0")}`;
  const created: Statement = {
    ...structuredClone(base),
    id,
    account: input.account,
    accountLabel: accountLabels[input.account],
    periodLabel: `${input.from} → ${input.to}`,
    from: input.from,
    to: input.to,
    status: "queued",
    generatedAt: stamp(),
    brokerVerified: input.includeVerification && input.account !== "sos-fund",
    hmac: fakeHmac(id + input.from + input.to),
  };
  dashboard.statements = [created, ...dashboard.statements];
  dashboard.summary = { ...dashboard.summary, queued: dashboard.summary.queued + 1, updatedAt: created.generatedAt };
  log(`Generation queued · ${input.format.toUpperCase()}`, id, "web", "gold");
  return structuredClone(created);
}

export async function completeStatement(id: string): Promise<Statement> {
  await latency(900);
  const existing = dashboard.statements.find((item) => item.id === id);
  if (!existing) throw new Error("Statement was not found.");
  const ready: Statement = { ...existing, status: "ready", generatedAt: stamp() };
  dashboard.statements = dashboard.statements.map((item) => (item.id === id ? ready : item));
  dashboard.summary = {
    ...dashboard.summary,
    queued: Math.max(0, dashboard.summary.queued - 1),
    generatedYear: dashboard.summary.generatedYear + 1,
  };
  log("Statement ready · HMAC signed", id, "system", "green");
  return structuredClone(ready);
}

export async function retryStatement(id: string): Promise<Statement> {
  await latency(620);
  const existing = dashboard.statements.find((item) => item.id === id);
  if (!existing) throw new Error("Statement was not found.");
  const queued: Statement = { ...existing, status: "queued", hmac: fakeHmac(id + "retry") };
  dashboard.statements = dashboard.statements.map((item) => (item.id === id ? queued : item));
  dashboard.summary = { ...dashboard.summary, queued: dashboard.summary.queued + 1 };
  log("Generation retried", id, "web", "gold");
  return structuredClone(queued);
}

export async function downloadStatement(id: string, format: "pdf" | "xlsx"): Promise<{ fileName: string; content: string; mime: string }> {
  await latency(540);
  const item = dashboard.statements.find((statement) => statement.id === id);
  if (!item) throw new Error("Statement was not found.");
  if (item.status !== "ready") throw new Error("This statement is not ready yet.");
  const rows = [
    ["WORKMO statement (SIMULATED — not a bank document)", item.id],
    ["Account", item.accountLabel],
    ["Period", `${item.from} to ${item.to}`],
    ...item.lines.map((line) => [line.label, String(line.amountKes)]),
    ["Transactions", String(item.txCount)],
    ["Signature", item.hmac],
  ];
  const content = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  log(`Downloaded ${format.toUpperCase()}`, id, "export", "blue");
  return {
    fileName: `${item.id}-${format === "pdf" ? "summary" : "ledger"}.csv`,
    content,
    mime: "text/csv;charset=utf-8",
  };
}

export async function createShareLink(id: string, hours: number): Promise<{ url: string; expires: string }> {
  await latency(500);
  log(`Share link created · ${hours}h expiry`, id, "share", "gold");
  return { url: `workmo.co.ke/s/${id.slice(-4)}-${hours}h (SIMULATED)`, expires: `${hours} hours` };
}

export async function verifyStatement(id: string, hmac: string): Promise<{ ok: boolean; note: string }> {
  await latency(450);
  const item = dashboard.statements.find((statement) => statement.id === id);
  const ok = Boolean(item && item.hmac === hmac.trim());
  log(ok ? "HMAC signature verified" : "HMAC check failed", id, "system", ok ? "green" : "red");
  return { ok, note: ok ? "Signature matches the WORKMO ledger record." : "Signature does not match this statement." };
}

export async function exportTaxSummary(year: number): Promise<{ fileName: string; content: string }> {
  await latency(600);
  const row = dashboard.taxYears.find((item) => item.year === year);
  if (!row) throw new Error("No tax summary for that year.");
  const content = [
    ["KRA summary (SIMULATED — confirm with a tax adviser)", String(year)],
    ["Interest paid KES", String(row.interestPaidKes)],
    ["Fees paid KES", String(row.feesPaidKes)],
    ["Savings interest KES", String(row.savingsInterestKes)],
    ["Net realized KES", String(row.realizedKes)],
  ].map((r) => r.join(",")).join("\r\n");
  log(`KRA summary exported · ${year}`, `TAX-${year}`, "export", "blue");
  return { fileName: `workmo-kra-summary-${year}.csv`, content };
}

export async function exportAccessLog(): Promise<{ fileName: string; content: string; signature: string }> {
  await latency(520);
  const body = [
    "Event,Time EAT,Actor,Action,Reference,Channel",
    ...dashboard.access.map((event) => [event.id, event.at, event.actor, event.action, event.ref, event.channel].join(",")),
  ].join("\r\n");
  const signature = fakeHmac(body);
  log("Access log exported · HMAC", "AUDIT-LOG", "export", "blue");
  return { fileName: "workmo-statement-access-log.csv", content: `${body}\r\nHMAC,${signature}`, signature };
}
