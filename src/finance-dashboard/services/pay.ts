import { initialPayDashboard } from "@/finance-dashboard/data/pay";
import type {
  AddPayeeInput,
  CreatePayInput,
  CreateScheduledPaymentInput,
  CreateSplitPaymentInput,
  PayDashboardData,
  PayTransaction,
  Payee,
  ScheduledPayment,
  SplitPaymentBatch,
} from "@/finance-dashboard/types/finance";

const dashboard = copyDashboard(initialPayDashboard);
let generatedNumber = 18_620;
let payeeNumber = 1;
let scheduleNumber = 7;
let batchNumber = 1;

function copyDashboard(value: PayDashboardData): PayDashboardData {
  return {
    ...value,
    summary: { ...value.summary },
    sources: value.sources.map((source) => ({ ...source })),
    payees: value.payees.map((payee) => ({ ...payee })),
    transactions: value.transactions.map((transaction) => ({ ...transaction, timeline: transaction.timeline.map((event) => ({ ...event })) })),
    scheduled: value.scheduled.map((schedule) => ({ ...schedule })),
    services: value.services.map((service) => ({ ...service })),
    splitBatches: value.splitBatches.map((batch) => ({ ...batch, items: batch.items.map((item) => ({ ...item })) })),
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
      id: `AUD-PAY-${String(6_300 + dashboard.audit.length).padStart(4, "0")}`,
      at: stamp(),
      actor: "Oscar Kipkania",
      action,
      detail,
      ref,
      tone,
    },
    ...dashboard.audit,
  ].slice(0, 24);
}

function maskIdentifier(kind: Payee["kind"], identifier: string): string {
  const cleaned = identifier.trim();
  if (kind === "paybill") return `Paybill ${cleaned}`;
  if (kind === "till") return `Till ${cleaned}`;
  if (kind === "member" || kind === "airtime") return `${cleaned.slice(0, 7)} ••• ${cleaned.slice(-3)}`;
  return cleaned;
}

export async function getPayDashboard(): Promise<PayDashboardData> {
  await latency(520);
  return copyDashboard(dashboard);
}

export async function getPayTransactionById(id: string): Promise<PayTransaction | undefined> {
  await latency(340);
  const transaction = dashboard.transactions.find((item) => item.id === id);
  return transaction ? { ...transaction, timeline: transaction.timeline.map((event) => ({ ...event })) } : undefined;
}

export async function createPay(input: CreatePayInput): Promise<PayTransaction> {
  await latency(680);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to continue.");
  const source = dashboard.sources.find((item) => item.id === input.source);
  const payee = dashboard.payees.find((item) => item.id === input.payeeId);
  if (!source || !payee) throw new Error("Choose a valid source and payee.");
  if (payee.status !== "active" || !payee.verified) throw new Error("This payee is not ready. Finish its review first.");
  if (input.amountKes < 50) throw new Error("Minimum payment is KES 50.");
  if (input.amountKes > source.availableKes) throw new Error(`Available after protection is ${source.availableKes.toLocaleString("en-KE")} KES.`);
  if (input.amountKes > payee.monthlyLimitKes) throw new Error(`This payee limit is ${payee.monthlyLimitKes.toLocaleString("en-KE")} KES.`);

  const createdAt = stamp();
  const id = nextId();
  const transaction: PayTransaction = {
    id,
    createdAt,
    payeeId: payee.id,
    payeeName: payee.name,
    payeeKind: payee.kind,
    category: input.category,
    amountKes: input.amountKes,
    feeKes: 0,
    source: input.source,
    status: "processing",
    reference: `SIM-PAY-${id.slice(-5)}`,
    ledgerRef: `WM-LED-${String(7_300 + generatedNumber - 18_620).padStart(6, "0")}`,
    accountRef: input.accountRef?.trim() || payee.maskedIdentifier,
    note: input.note?.trim() || "Wallet payment",
    timeline: [
      { label: "Requested", detail: "Payment details confirmed locally", at: createdAt, state: "complete" },
      { label: "Wallet PIN checked", detail: "Local demo PIN accepted; no credential stored", at: createdAt, state: "complete" },
      { label: "Submitted", detail: "SIMULATED payment rail request; no funds moved", at: createdAt, state: "current" },
      { label: "Processing", detail: "Production settlement is not connected", at: createdAt, state: "waiting" },
    ],
  };

  dashboard.transactions = [transaction, ...dashboard.transactions];
  dashboard.summary = {
    ...dashboard.summary,
    pendingKes: dashboard.summary.pendingKes + input.amountKes,
    availableKes: Math.max(0, dashboard.summary.availableKes - input.amountKes),
    updatedAt: createdAt,
  };
  dashboard.sources = dashboard.sources.map((item) => item.id === source.id
    ? { ...item, balanceKes: Math.max(0, item.balanceKes - input.amountKes), availableKes: Math.max(0, item.availableKes - input.amountKes) }
    : item);
  audit("Payment submitted", `${input.amountKes.toLocaleString("en-KE")} KES to ${payee.name}`, id, "gold");
  return { ...transaction, timeline: transaction.timeline.map((event) => ({ ...event })) };
}

export async function addPayee(input: AddPayeeInput): Promise<Payee> {
  await latency(560);
  const id = `payee-new-${String(payeeNumber++).padStart(4, "0")}`;
  const payee: Payee = {
    id,
    name: input.name.trim(),
    kind: input.kind,
    category: input.category,
    provider: input.provider.trim(),
    identifier: input.identifier.trim(),
    maskedIdentifier: maskIdentifier(input.kind, input.identifier),
    status: "review",
    verified: false,
    addedAt: stamp(),
    note: input.note.trim() || "Awaiting first-use review",
    monthlyLimitKes: input.monthlyLimitKes,
  };
  dashboard.payees = [payee, ...dashboard.payees];
  dashboard.summary = { ...dashboard.summary, merchantsAvailable: dashboard.summary.merchantsAvailable + 1, updatedAt: stamp() };
  audit("Payee added", `${payee.name} placed in review`, id, "gold");
  return { ...payee };
}

export async function removePayee(id: string): Promise<void> {
  await latency(420);
  const payee = dashboard.payees.find((item) => item.id === id);
  if (!payee) throw new Error("Payee was not found.");
  if (payee.isDefault) throw new Error("Set another default payee before removing this account.");
  dashboard.payees = dashboard.payees.map((item) => item.id === id ? { ...item, status: "inactive" } : item);
  dashboard.scheduled = dashboard.scheduled.map((item) => item.payeeId === id ? { ...item, status: "review" } : item);
  audit("Payee removed", `${payee.name} removed from new payments`, id, "red");
}

export async function createScheduledPayment(input: CreateScheduledPaymentInput): Promise<ScheduledPayment> {
  await latency(580);
  const payee = dashboard.payees.find((item) => item.id === input.payeeId);
  const source = dashboard.sources.find((item) => item.id === input.source);
  if (!payee || !source) throw new Error("Choose a valid payee and source.");
  if (input.amountKes < 50) throw new Error("Minimum scheduled payment is KES 50.");
  if (input.amountKes > source.availableKes) throw new Error(`Available after protection is ${source.availableKes.toLocaleString("en-KE")} KES.`);
  const schedule: ScheduledPayment = {
    id: `SCH-PAY-${String(scheduleNumber++).padStart(3, "0")}`,
    payeeId: payee.id,
    payeeName: payee.name,
    category: payee.category,
    amountKes: input.amountKes,
    source: input.source,
    cadence: input.cadence,
    nextDueAt: input.nextDueAt,
    status: payee.status === "active" && payee.verified ? "active" : "review",
    note: input.note.trim() || "Recurring wallet payment",
  };
  dashboard.scheduled = [schedule, ...dashboard.scheduled];
  dashboard.summary = { ...dashboard.summary, scheduledNextKes: dashboard.summary.scheduledNextKes + input.amountKes, updatedAt: stamp() };
  audit("Scheduled payment created", `${schedule.payeeName} · ${input.amountKes.toLocaleString("en-KE")} KES`, schedule.id, "blue");
  return { ...schedule };
}

export async function updateScheduledPaymentStatus(id: string, status: ScheduledPayment["status"]): Promise<ScheduledPayment> {
  await latency(460);
  const existing = dashboard.scheduled.find((item) => item.id === id);
  if (!existing) throw new Error("Scheduled payment was not found.");
  const updated = { ...existing, status };
  dashboard.scheduled = dashboard.scheduled.map((item) => item.id === id ? updated : item);
  audit(status === "paused" ? "Scheduled payment paused" : status === "active" ? "Scheduled payment resumed" : "Scheduled payment sent to review", `${existing.payeeName} · ${existing.amountKes.toLocaleString("en-KE")} KES`, id, status === "paused" ? "gold" : "blue");
  return { ...updated };
}

export async function deleteScheduledPayment(id: string): Promise<void> {
  await latency(440);
  const existing = dashboard.scheduled.find((item) => item.id === id);
  if (!existing) throw new Error("Scheduled payment was not found.");
  dashboard.scheduled = dashboard.scheduled.filter((item) => item.id !== id);
  dashboard.summary = { ...dashboard.summary, scheduledNextKes: Math.max(0, dashboard.summary.scheduledNextKes - existing.amountKes) };
  audit("Scheduled payment removed", `${existing.payeeName} · ${existing.amountKes.toLocaleString("en-KE")} KES`, id, "red");
}

export async function createSplitPayment(input: CreateSplitPaymentInput): Promise<SplitPaymentBatch & { transactions: PayTransaction[] }> {
  await latency(720);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to continue.");
  if (input.items.length < 2) throw new Error("Add at least two payees to a split payment.");
  const source = dashboard.sources.find((item) => item.id === input.source);
  if (!source) throw new Error("Choose a valid source.");
  const totalKes = input.items.reduce((sum, item) => sum + item.amountKes, 0);
  if (totalKes > source.availableKes) throw new Error(`Batch total exceeds available balance of ${source.availableKes.toLocaleString("en-KE")} KES.`);
  const invalid = input.items.find((item) => {
    const payee = dashboard.payees.find((candidate) => candidate.id === item.payeeId);
    return !payee || payee.status !== "active" || !payee.verified || item.amountKes < 50;
  });
  if (invalid) throw new Error("One split item has an inactive payee or an amount below KES 50.");

  const createdAt = stamp();
  const batchId = `WM-BATCH-2026-${String(batchNumber++).padStart(4, "0")}`;
  const reference = `SIM-BATCH-${batchId.slice(-4)}`;
  const ledgerRef = `WM-LED-${String(7_500 + batchNumber).padStart(6, "0")}`;
  const batch: SplitPaymentBatch = {
    id: batchId,
    createdAt,
    source: input.source,
    items: input.items.map((item) => ({ ...item })),
    totalKes,
    feeKes: 0,
    status: "processing",
    reference,
    ledgerRef,
  };

  const transactions: PayTransaction[] = input.items.map((item, index) => {
    const payee = dashboard.payees.find((candidate) => candidate.id === item.payeeId)!;
    const id = nextId();
    return {
      id,
      createdAt,
      payeeId: payee.id,
      payeeName: payee.name,
      payeeKind: payee.kind,
      category: item.category,
      amountKes: item.amountKes,
      feeKes: 0,
      source: input.source,
      status: "processing",
      reference: `${reference}-${String(index + 1).padStart(2, "0")}`,
      ledgerRef,
      accountRef: payee.maskedIdentifier,
      note: item.note || `Split batch ${batchId}`,
      timeline: [
        { label: "Requested", detail: "Split item confirmed locally", at: createdAt, state: "complete" },
        { label: "Wallet PIN checked", detail: "Local demo PIN accepted", at: createdAt, state: "complete" },
        { label: "Submitted", detail: "SIMULATED batch request; no funds moved", at: createdAt, state: "current" },
        { label: "Processing", detail: "Production settlement is not connected", at: createdAt, state: "waiting" },
      ],
    };
  });

  dashboard.splitBatches = [batch, ...dashboard.splitBatches];
  dashboard.transactions = [...transactions, ...dashboard.transactions];
  dashboard.summary = {
    ...dashboard.summary,
    pendingKes: dashboard.summary.pendingKes + totalKes,
    availableKes: Math.max(0, dashboard.summary.availableKes - totalKes),
    updatedAt: createdAt,
  };
  dashboard.sources = dashboard.sources.map((item) => item.id === source.id
    ? { ...item, balanceKes: Math.max(0, item.balanceKes - totalKes), availableKes: Math.max(0, item.availableKes - totalKes) }
    : item);
  audit("Split payment submitted", `${input.items.length} payees · ${totalKes.toLocaleString("en-KE")} KES`, batchId, "gold");
  return { ...batch, items: batch.items.map((item) => ({ ...item })), transactions };
}

export async function exportPayHistory(options: {
  includeAudit: boolean;
  range: "30-days" | "90-days" | "all";
}): Promise<{ csv: string; fileName: string; mode: "local-export" }> {
  await latency(540);
  const headings = ["Reference", "Date EAT", "Payee", "Category", "Amount KES", "Fee KES", "Source", "Status", "Account reference", "Ledger reference"];
  const rows = dashboard.transactions.map((row) => [
    row.id,
    row.createdAt,
    row.payeeName,
    row.category,
    String(row.amountKes),
    String(row.feeKes),
    row.source,
    row.status,
    row.accountRef,
    row.ledgerRef,
  ]);
  if (options.includeAudit) {
    rows.push(["AUDIT LOG", "", "", "", "", "", "", "", "", ""]);
    dashboard.audit.forEach((event) => rows.push([event.id, event.at, event.actor, event.action, "", "", "", "", event.detail, event.ref]));
  }
  const csv = [headings, ...rows]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  return { csv, fileName: `workmo-pay-${options.range}-2026-12.csv`, mode: "local-export" };
}
