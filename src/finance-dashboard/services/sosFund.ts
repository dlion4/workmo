import { initialSosFundDashboard } from "@/finance-dashboard/data/sosFund";
import type {
  SaveSosMandateInput,
  SosAuditEvent,
  SosClaimRecord,
  SosContribution,
  SosCoverageTierId,
  SosFundDashboardData,
  SosMandate,
  TopUpSosFundInput,
  TriggerSosClaimPreviewInput,
} from "@/finance-dashboard/types/finance";

const dashboard: SosFundDashboardData = structuredClone(initialSosFundDashboard);
let txCounter = 113;
let claimCounter = 20;
let incidentCounter = 110;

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

function tierForBalance(balanceKes: number): SosCoverageTierId {
  if (balanceKes > 10_000) return "full-repatriation";
  if (balanceKes >= 2_000) return "standard";
  return "basic";
}

function fakeHmac(seed: string): string {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hex = hash.toString(16).padStart(8, "0");
  return `hmac:${hex.slice(0, 4)}…${hex.slice(4)}`;
}

function addAudit(action: string, detail: string, ref: string, tone: SosAuditEvent["tone"] = "blue") {
  dashboard.audit = [
    {
      id: `AUD-SOS-${4120 + dashboard.audit.length}`,
      at: stamp(),
      actor: "Oscar Kipkania",
      action,
      detail,
      ref,
      tone,
    },
    ...dashboard.audit,
  ].slice(0, 30);
}

const sourceLabelMap = {
  wallet: "Workmo Wallet · WM-WAL-0001",
  "virtual-account": "Equity Virtual Account · ••••4190",
  mpesa: "M-Pesa · +254 712 ••• 980",
} as const;

const cadenceLabelMap = {
  monthly: "Monthly mandate",
  biweekly: "2-weekly cycle",
  weekly: "Weekly cycle",
} as const;

export async function getSosFundDashboard(): Promise<SosFundDashboardData> {
  await latency(460);
  return structuredClone(dashboard);
}

export async function saveSosMandate(input: SaveSosMandateInput): Promise<SosMandate> {
  await latency(680);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN to confirm the mandate.");
  if (input.amountKes < 200) throw new Error("Minimum SOS contribution is KES 200.");
  if (input.amountKes > 50_000) throw new Error("Per-cycle SOS contribution cap is KES 50,000.");

  const now = stamp();
  dashboard.mandate = {
    ...dashboard.mandate,
    enrolled: true,
    status: "active",
    amountKes: input.amountKes,
    cadence: input.cadence,
    source: input.source,
    sourceMasked: sourceLabelMap[input.source],
    startDate: input.startDate,
    nextContributionAt: `${input.startDate}T08:00:00+03:00`,
    pauseReason: undefined,
    pausedAt: undefined,
    graceEndsAt: undefined,
    emergencyContactName: input.emergencyContactName.trim(),
    emergencyContactPhone: input.emergencyContactPhone.trim(),
    emergencyContactRelation: input.emergencyContactRelation.trim(),
  };
  dashboard.summary = {
    ...dashboard.summary,
    status: "active",
    updatedAt: now,
  };
  addAudit(
    "SOS mandate updated (SIMULATED)",
    `KES ${input.amountKes.toLocaleString("en-KE")} · ${cadenceLabelMap[input.cadence]} via ${sourceLabelMap[input.source]}`,
    dashboard.mandate.id,
    "green",
  );
  return structuredClone(dashboard.mandate);
}

export async function pauseOrResumeSosMandate(input: {
  action: "pause" | "resume" | "deactivate";
  reason: string;
}): Promise<{ mandate: SosMandate; status: SosFundDashboardData["summary"]["status"] }> {
  await latency(520);
  const now = stamp();
  if (input.action === "resume") {
    dashboard.mandate = {
      ...dashboard.mandate,
      enrolled: true,
      status: "active",
      pauseReason: undefined,
      pausedAt: undefined,
      graceEndsAt: undefined,
    };
    dashboard.summary = { ...dashboard.summary, status: "active", updatedAt: now };
    addAudit("SOS mandate resumed", input.reason.trim() || "Auto-contributions reactivated", dashboard.mandate.id, "green");
  } else if (input.action === "pause") {
    if (input.reason.trim().length < 4) throw new Error("Provide a short reason for pausing contributions.");
    dashboard.mandate = {
      ...dashboard.mandate,
      status: "grace",
      pauseReason: input.reason.trim(),
      pausedAt: now,
      graceEndsAt: "2027-01-10T23:59:00+03:00",
    };
    dashboard.summary = { ...dashboard.summary, status: "grace", updatedAt: now };
    addAudit("SOS mandate paused · 30d grace", input.reason.trim(), dashboard.mandate.id, "gold");
  } else {
    if (input.reason.trim().length < 4) throw new Error("Provide a reason before switching coverage to inactive.");
    dashboard.mandate = {
      ...dashboard.mandate,
      enrolled: false,
      status: "inactive",
      pauseReason: input.reason.trim(),
      pausedAt: now,
    };
    dashboard.summary = { ...dashboard.summary, status: "inactive", updatedAt: now };
    addAudit("SOS mandate set inactive", input.reason.trim(), dashboard.mandate.id, "crimson");
  }
  return { mandate: structuredClone(dashboard.mandate), status: dashboard.summary.status };
}

export async function topUpSosFund(input: TopUpSosFundInput): Promise<SosContribution> {
  await latency(700);
  if (!/^\d{4}$/.test(input.pin)) throw new Error("Enter your 4-digit wallet PIN.");
  if (input.amountKes < 200) throw new Error("Minimum top-up is KES 200.");
  const src = dashboard.sources.find((item) => item.id === input.source);
  if (!src) throw new Error("Choose a valid funding source.");
  if (input.source !== "mpesa" && input.amountKes > src.availableKes) {
    throw new Error(`Amount exceeds ${src.label} available balance of KES ${src.availableKes.toLocaleString("en-KE")}.`);
  }

  txCounter += 1;
  const now = stamp();
  const nextBalance = dashboard.summary.balanceKes + input.amountKes;
  const row: SosContribution = {
    id: `SOS-TX-${String(txCounter).padStart(4, "0")}`,
    date: now,
    amountKes: input.amountKes,
    source: input.source,
    sourceLabel: sourceLabelMap[input.source],
    cadenceLabel: "One-off boost",
    status: "posted",
    ref: input.source === "mpesa" ? `SIM-STK-${txCounter}K` : `WM-TXN-2026-019${txCounter}`,
    ledgerRef: `WM-LED-0074${txCounter}`,
    balanceAfterKes: nextBalance,
    note: input.note.trim() || "Voluntary SOS reserve boost (SIMULATED)",
  };

  dashboard.contributions = [row, ...dashboard.contributions];
  dashboard.summary = {
    ...dashboard.summary,
    balanceKes: nextBalance,
    contributionsToDateKes: dashboard.summary.contributionsToDateKes + input.amountKes,
    tierId: tierForBalance(nextBalance),
    updatedAt: now,
  };
  if (input.source !== "mpesa") {
    dashboard.sources = dashboard.sources.map((item) =>
      item.id === input.source ? { ...item, availableKes: Math.max(0, item.availableKes - input.amountKes) } : item,
    );
  }
  dashboard.balanceSeries = dashboard.balanceSeries.map((pt, idx, arr) =>
    idx === arr.length - 1
      ? { ...pt, balanceKes: nextBalance, contributedKes: pt.contributedKes + input.amountKes }
      : pt,
  );
  addAudit(
    "SOS reserve boost posted (SIMULATED)",
    `KES ${input.amountKes.toLocaleString("en-KE")} via ${sourceLabelMap[input.source]}`,
    row.id,
    "green",
  );
  return structuredClone(row);
}

export async function retrySosContribution(id: string): Promise<SosContribution> {
  await latency(580);
  const existing = dashboard.contributions.find((item) => item.id === id);
  if (!existing) throw new Error("Contribution record was not found.");
  if (existing.status === "posted") throw new Error("This contribution is already posted.");

  const now = stamp();
  const nextBalance = dashboard.summary.balanceKes + existing.amountKes;
  const updated: SosContribution = {
    ...existing,
    date: now,
    status: "posted",
    ref: `SIM-RETRY-${id.slice(-4)}`,
    balanceAfterKes: nextBalance,
    note: "Retried in SIMULATED mode · posted to ledger",
  };
  dashboard.contributions = dashboard.contributions.map((item) => (item.id === id ? updated : item));
  dashboard.summary = {
    ...dashboard.summary,
    balanceKes: nextBalance,
    contributionsToDateKes: dashboard.summary.contributionsToDateKes + existing.amountKes,
    tierId: tierForBalance(nextBalance),
    updatedAt: now,
  };
  addAudit("Failed contribution retried", `${id} · KES ${existing.amountKes.toLocaleString("en-KE")} posted`, id, "green");
  return structuredClone(updated);
}

export async function updateEmergencyContact(input: {
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  emergencyContactCounty: string;
  hostCountry: string;
}): Promise<SosMandate> {
  await latency(480);
  dashboard.mandate = {
    ...dashboard.mandate,
    emergencyContactName: input.emergencyContactName.trim(),
    emergencyContactPhone: input.emergencyContactPhone.trim(),
    emergencyContactRelation: input.emergencyContactRelation.trim(),
    emergencyContactCounty: input.emergencyContactCounty.trim(),
    hostCountry: input.hostCountry.trim(),
  };
  addAudit(
    "Emergency contact updated",
    `${dashboard.mandate.emergencyContactName} (${dashboard.mandate.emergencyContactPhone})`,
    "WM-NOK-0081",
    "blue",
  );
  return structuredClone(dashboard.mandate);
}

export async function triggerSimulatedSosClaim(input: TriggerSosClaimPreviewInput): Promise<SosClaimRecord> {
  await latency(720);
  claimCounter += 1;
  incidentCounter += 1;
  const now = stamp();
  const incidentRef = `WM-SOS-2026-${String(incidentCounter).padStart(5, "0")}`;
  const claimId = `CLM-SOS-2026-0${claimCounter}`;
  const record: SosClaimRecord = {
    id: claimId,
    incidentRef,
    date: now,
    country: input.country.trim(),
    city: input.city.trim(),
    category: input.category,
    severity: input.severity,
    disbursedKes: input.estimatedKes,
    coveredSummary: `${input.summary.trim()} (SIMULATED — no live dispatch)`,
    lineItems: [
      { label: "Emergency response & agent coordination", amountKes: Math.round(input.estimatedKes * 0.65) },
      { label: "Safe transit / legal / medical reserve", amountKes: input.estimatedKes - Math.round(input.estimatedKes * 0.65) },
    ],
    balanceAfterKes: dashboard.summary.balanceKes,
    status: "in-review",
    agentAssigned: "SIMULATED · SOS Ops Queue",
    timeline: [
      { label: "SIMULATED incident logged", at: now, detail: "Created in preview mode; no live SMS/agent dispatched" },
      { label: "Fund coverage check passed", at: now, detail: "Full Repatriation tier verified locally" },
    ],
  };

  dashboard.claims = [record, ...dashboard.claims];
  dashboard.summary = { ...dashboard.summary, updatedAt: now };
  addAudit("SIMULATED SOS claim logged", `${incidentRef} · est. KES ${input.estimatedKes.toLocaleString("en-KE")}`, incidentRef, "crimson");

  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    try {
      const bus = new BroadcastChannel("workmo-sos-bus");
      bus.postMessage({ type: "SOS_SIMULATED_INCIDENT", incidentRef, at: now });
      bus.close();
    } catch {
      // BroadcastChannel optional in sandboxed contexts
    }
  }
  return structuredClone(record);
}

export async function exportSosFundRecords(options: {
  includeClaims: boolean;
  includeAudit: boolean;
}): Promise<{ fileName: string; content: string; signature: string }> {
  await latency(540);
  const rows: string[][] = [
    ["WORKMO SOS Emergency Fund Export (SIMULATED)", dashboard.mandate.id],
    ["Balance KES", String(dashboard.summary.balanceKes)],
    ["Coverage Tier", dashboard.summary.tierId],
    ["Status", dashboard.summary.status],
    [],
    ["Contribution ID", "Date EAT", "Amount KES", "Source", "Status", "Ref", "Ledger Ref"],
    ...dashboard.contributions.map((c) => [c.id, c.date, String(c.amountKes), c.sourceLabel, c.status, c.ref, c.ledgerRef]),
  ];
  if (options.includeClaims) {
    rows.push([], ["Claim ID", "Incident Ref", "Date EAT", "Country", "Category", "Disbursed KES", "Status"]);
    dashboard.claims.forEach((cl) =>
      rows.push([cl.id, cl.incidentRef, cl.date, `${cl.country} (${cl.city})`, cl.category, String(cl.disbursedKes), cl.status]),
    );
  }
  if (options.includeAudit) {
    rows.push([], ["Audit ID", "Time EAT", "Actor", "Action", "Detail", "Reference"]);
    dashboard.audit.forEach((ev) => rows.push([ev.id, ev.at, ev.actor, ev.action, ev.detail, ev.ref]));
  }
  const body = rows.map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const signature = fakeHmac(body);
  addAudit("SOS records exported · HMAC", `${signature} · CSV saved locally`, "EXP-SOS-2026", "blue");
  return {
    fileName: "workmo-sos-fund-2026-12.csv",
    content: `${body}\r\n"HMAC Signature","${signature}"`,
    signature,
  };
}
