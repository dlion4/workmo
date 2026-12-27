/**
 * WORKMO · AD-14 mock datasets — financial, operational, compliance reports,
 * payout-cycle summaries, custom presets, scheduled deliveries, and audit entries.
 * All Kenyan names, counties, banks/paybills, KES amounts, EAT timestamps.
 */
import type { AuditEntry } from "./mock";
import type { Role } from "@/admin-dashboard/lib/types";

export type ReportCategory = "financial" | "operational" | "compliance" | "payout" | "custom";
export type ReportFormat = "CSV" | "JSON";
export type Cadence = "daily" | "weekly" | "monthly";
export type JobStatus = "completed" | "running" | "queued" | "failed";

export interface ReportDefinition {
  id: string;
  name: string;
  category: ReportCategory;
  description: string;
  format: ReportFormat;
  badge?: string;
  owner: string;
  records: number;
  lastRunAt?: string;
  lastDigest?: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  allowedRoles: Role[];
  icon: string;
  tone: "blue" | "gold" | "green" | "purple" | "red" | "navy";
  columns: string[];
  sampleRows: Record<string, string | number>[];
}

export interface ScheduledReport {
  id: string;
  name: string;
  reportId: string;
  reportName: string;
  category: ReportCategory;
  cadence: Cadence;
  timeEat: string;
  dayLabel: string;
  format: ReportFormat;
  recipients: string[];
  hmacSigned: boolean;
  status: "active" | "paused";
  nextRunAt: string;
  lastRunAt?: string;
  lastStatus: "sent" | "failed" | "pending";
  owner: string;
  createdAt: string;
}

export interface ReportJob {
  id: string;
  reportId: string;
  reportName: string;
  category: ReportCategory;
  format: ReportFormat;
  status: JobStatus;
  requestedBy: string;
  startedAt: string;
  finishedAt?: string;
  records: number;
  digest?: string;
  durationMs: number;
}

export interface CustomPreset {
  id: string;
  name: string;
  dataset: "audit" | "financial" | "operational" | "compliance" | "payouts";
  dimensions: string[];
  metrics: string[];
  range: "7" | "30" | "90" | "all";
  format: ReportFormat;
  createdBy: string;
  createdAt: string;
}

/* ---------------- Financial Time-Series (Recharts) ---------------- */

export interface MonthlyFinancePoint {
  month: string;
  disbursements: number;
  repayments: number;
  advances: number;
  commissions: number;
  sosFund: number;
}

export const MONTHLY_FINANCE_SERIES: MonthlyFinancePoint[] = [
  { month: "Sep 25", disbursements: 3420000, repayments: 2180000, advances: 540000, commissions: 128000, sosFund: 380000 },
  { month: "Oct 25", disbursements: 3890000, repayments: 2540000, advances: 615000, commissions: 146500, sosFund: 410000 },
  { month: "Nov 25", disbursements: 4210000, repayments: 2910000, advances: 580000, commissions: 162000, sosFund: 455000 },
  { month: "Dec 25", disbursements: 4680000, repayments: 3180000, advances: 710000, commissions: 184500, sosFund: 520000 },
  { month: "Jan 26", disbursements: 4950000, repayments: 3560000, advances: 645000, commissions: 196000, sosFund: 575000 },
  { month: "Feb 26", disbursements: 5340000, repayments: 3890000, advances: 690000, commissions: 214500, sosFund: 640000 },
];

export const PLACEMENTS_BY_REGION = [
  { region: "Gulf (SA/AE/QA)", placed: 184, target: 200, slaHrs: 42 },
  { region: "Local Kenya", placed: 146, target: 150, slaHrs: 18 },
  { region: "Europe (PL/DE)", placed: 64, target: 75, slaHrs: 56 },
  { region: "UK", placed: 38, target: 40, slaHrs: 51 },
  { region: "Canada", placed: 29, target: 35, slaHrs: 63 },
  { region: "Japan", placed: 22, target: 30, slaHrs: 68 },
];

export const PLACEMENTS_BY_SECTOR = [
  { region: "Hospitality", placed: 112, target: 120, slaHrs: 32 },
  { region: "Domestic", placed: 98, target: 100, slaHrs: 28 },
  { region: "Construction", placed: 86, target: 95, slaHrs: 44 },
  { region: "Healthcare", placed: 71, target: 80, slaHrs: 49 },
  { region: "Driver / Logistics", placed: 63, target: 70, slaHrs: 36 },
  { region: "Factory / Agri", placed: 53, target: 65, slaHrs: 41 },
];

/* ---------------- Report Definitions (S3 Financial, S4 Ops, S5 Compliance) ---------------- */

export const REPORT_DEFINITIONS: ReportDefinition[] = [
  // S3 — Financial (7 reports)
  {
    id: "WM-FIN-01",
    name: "Loan Portfolio Summary",
    category: "financial",
    description: "Active principal, total repaid, outstanding balance, contract split and repayment models.",
    format: "CSV",
    badge: "IFRS-ready",
    owner: "Daniel Korir",
    records: 483,
    lastRunAt: "2026-02-18T07:10:00+03:00",
    lastDigest: "9c4a2e1f8b03d5a7c12e4f8a90b3d2c1",
    keyMetricLabel: "Outstanding",
    keyMetricValue: "KES 18,420,000",
    allowedRoles: ["super", "finance", "compliance"],
    icon: "bi-briefcase-fill",
    tone: "navy",
    columns: ["Loan ID", "Member", "Contract", "Model", "Principal (KES)", "Repaid (KES)", "Balance (KES)", "Status"],
    sampleRows: [
      { "Loan ID": "WM-LON-2026-0101", Member: "Oscar Kipkania", Contract: "Total Cover", Model: "Fixed 18m", "Principal (KES)": 185000, "Repaid (KES)": 61600, "Balance (KES)": 123400, Status: "Repaying" },
      { "Loan ID": "WM-LON-2026-0102", Member: "Faith Chebet", Contract: "Half-Half", Model: "PAYG 20%", "Principal (KES)": 92000, "Repaid (KES)": 46000, "Balance (KES)": 46000, Status: "Repaying" },
      { "Loan ID": "WM-LON-2026-0103", Member: "Rehema Milimo", Contract: "Endowment", Model: "Grant", "Principal (KES)": 160000, "Repaid (KES)": 0, "Balance (KES)": 0, Status: "Settled" },
      { "Loan ID": "WM-LON-2026-0104", Member: "Zawadi Mutua", Contract: "Local First-Mo", Model: "Fixed 3m", "Principal (KES)": 32000, "Repaid (KES)": 32000, "Balance (KES)": 0, Status: "Settled" },
      { "Loan ID": "WM-LON-2026-0105", Member: "Kevin Omondi", Contract: "Total Cover", Model: "Fixed 24m", "Principal (KES)": 210000, "Repaid (KES)": 35000, "Balance (KES)": 175000, Status: "Overdue" },
      { "Loan ID": "WM-LON-2026-0106", Member: "Amani Wanjiku", Contract: "Customizable", Model: "Lump-Sum", "Principal (KES)": 118000, "Repaid (KES)": 59000, "Balance (KES)": 59000, Status: "Repaying" },
    ],
  },
  {
    id: "WM-FIN-02",
    name: "Disbursements Ledger",
    category: "financial",
    description: "Every loan & advance release by M-Pesa B2C, Equity/KCB EFT and virtual bank account.",
    format: "CSV",
    owner: "Daniel Korir",
    records: 142,
    lastRunAt: "2026-02-17T18:00:00+03:00",
    lastDigest: "71d8f4a2e0b6c391a82e4d5f6c10b9e2",
    keyMetricLabel: "Feb Released",
    keyMetricValue: "KES 5,340,000",
    allowedRoles: ["super", "finance"],
    icon: "bi-arrow-up-right-circle",
    tone: "blue",
    columns: ["Ref", "Date (EAT)", "Recipient", "Channel", "Paybill / Bank", "Amount (KES)", "Status"],
    sampleRows: [
      { Ref: "QJN4K8PW2R", "Date (EAT)": "17 Feb 2026", Recipient: "Kevin Omondi", Channel: "M-Pesa B2C", "Paybill / Bank": "400200", "Amount (KES)": 210000, Status: "Settled" },
      { Ref: "EFT-88412", "Date (EAT)": "16 Feb 2026", Recipient: "Lucy Wambui", Channel: "Bank EFT", "Paybill / Bank": "Equity 247247", "Amount (KES)": 145000, Status: "Settled" },
      { Ref: "WM-WAL-991", "Date (EAT)": "15 Feb 2026", Recipient: "Rashid Salim", Channel: "Virtual Acct", "Paybill / Bank": "KCB 522522", "Amount (KES)": 168000, Status: "Settled" },
      { Ref: "QHT2M5LP8K", "Date (EAT)": "14 Feb 2026", Recipient: "Beatrice Achieng", Channel: "M-Pesa B2C", "Paybill / Bank": "400200", "Amount (KES)": 34000, Status: "Settled" },
      { Ref: "EFT-88213", "Date (EAT)": "13 Feb 2026", Recipient: "Mercy Akinyi", Channel: "Bank EFT", "Paybill / Bank": "KCB 522522", "Amount (KES)": 52000, Status: "Failed" },
    ],
  },
  {
    id: "WM-FIN-03",
    name: "Repayments & Collections",
    category: "financial",
    description: "Instalment inflows, early lump-sum clearances, STK Push receipts and salary deductions.",
    format: "CSV",
    owner: "Ruth Njeri",
    records: 618,
    lastRunAt: "2026-02-18T06:30:00+03:00",
    lastDigest: "a2e4c9f8b103d7e5c6a8b4f2109d3e7c",
    keyMetricLabel: "Feb Collected",
    keyMetricValue: "KES 3,890,000",
    allowedRoles: ["super", "finance"],
    icon: "bi-arrow-down-left-circle",
    tone: "green",
    columns: ["Receipt", "Member", "Loan ID", "Method", "Allocated", "Amount (KES)"],
    sampleRows: [
      { Receipt: "TK48LM90QW", Member: "Oscar Kipkania", "Loan ID": "WM-LON-2026-0101", Method: "M-Pesa STK", Allocated: "Period 6", "Amount (KES)": 12500 },
      { Receipt: "NCBA-20194", Member: "Jane Njeri", "Loan ID": "WM-LON-2026-0118", Method: "Virtual Salary", Allocated: "Period 9", "Amount (KES)": 18400 },
      { Receipt: "EQ-774109", Member: "Zawadi Mutua", "Loan ID": "WM-LON-2026-0104", Method: "Lump-Sum", Allocated: "Full clear", "Amount (KES)": 21300 },
      { Receipt: "TK48PL12XY", Member: "Faith Chebet", "Loan ID": "WM-LON-2026-0102", Method: "M-Pesa STK", Allocated: "Period 5", "Amount (KES)": 9200 },
    ],
  },
  {
    id: "WM-FIN-04",
    name: "NPL & Arrears Aging",
    category: "financial",
    description: "Buckets at 1–30, 31–60, 61–90 and 90+ days overdue, write-off flags and recovery owners.",
    format: "CSV",
    badge: "Risk watch",
    owner: "Ruth Njeri",
    records: 29,
    lastRunAt: "2026-02-17T16:45:00+03:00",
    lastDigest: "f12c9a8b4e30d712c5a6b8e9f01234ab",
    keyMetricLabel: "NPL Ratio (90d+)",
    keyMetricValue: "2.4%",
    allowedRoles: ["super", "finance", "compliance"],
    icon: "bi-exclamation-diamond",
    tone: "red",
    columns: ["Loan ID", "Member", "County", "Days Past Due", "Bucket", "Overdue (KES)", "Owner"],
    sampleRows: [
      { "Loan ID": "WM-LON-2025-0041", Member: "Peter Karanja", County: "Kiambu", "Days Past Due": 94, Bucket: "90+ days", "Overdue (KES)": 28400, Owner: "Ruth Njeri" },
      { "Loan ID": "WM-LON-2025-0068", Member: "Ali Juma", County: "Mombasa", "Days Past Due": 47, Bucket: "31–60 days", "Overdue (KES)": 14200, Owner: "Daniel Korir" },
      { "Loan ID": "WM-LON-2026-0105", Member: "Kevin Omondi", County: "Kisumu", "Days Past Due": 19, Bucket: "1–30 days", "Overdue (KES)": 11800, Owner: "Josephine Wairimu" },
      { "Loan ID": "WM-LON-2025-0083", Member: "Samuel Kipchoge", County: "Trans-Nzoia", "Days Past Due": 64, Bucket: "61–90 days", "Overdue (KES)": 21600, Owner: "Ruth Njeri" },
    ],
  },
  {
    id: "WM-FIN-05",
    name: "Treasury & Wallet Pool",
    category: "financial",
    description: "Float reconciliation across M-Pesa B2C paybill, KCB/Equity settlement accounts and member wallets.",
    format: "JSON",
    owner: "Daniel Korir",
    records: 18,
    lastRunAt: "2026-02-18T08:00:00+03:00",
    lastDigest: "c48b2d1e9a0f7341b62e8c5d901a4f7e",
    keyMetricLabel: "Wallet Pool",
    keyMetricValue: "KES 12,845,000",
    allowedRoles: ["super", "finance"],
    icon: "bi-safe2",
    tone: "navy",
    columns: ["Account", "Institution", "Ledger (KES)", "Statement (KES)", "Variance", "State"],
    sampleRows: [
      { Account: "B2C Float", Institution: "Safaricom 400200", "Ledger (KES)": 3420000, "Statement (KES)": 3420000, Variance: 0, State: "SYNCED" },
      { Account: "Settlement EFT", Institution: "Equity 247247", "Ledger (KES)": 5810000, "Statement (KES)": 5810000, Variance: 0, State: "SYNCED" },
      { Account: "Virtual Pool", Institution: "KCB 522522", "Ledger (KES)": 2975000, "Statement (KES)": 2975000, Variance: 0, State: "SYNCED" },
      { Account: "SOS Escrow", Institution: "NCBA 885100", "Ledger (KES)": 640000, "Statement (KES)": 640000, Variance: 0, State: "SYNCED" },
    ],
  },
  {
    id: "WM-FIN-06",
    name: "Commissions Expense",
    category: "financial",
    description: "Per-head 500 KES, monthly recurring, 50 KES referral credits and fraud clawback reversals.",
    format: "CSV",
    owner: "Wanjiru Njoroge",
    records: 214,
    lastRunAt: "2026-02-17T15:20:00+03:00",
    lastDigest: "5d3e8f1a0b2c9467d8e1a2b3c4d5e6f7",
    keyMetricLabel: "Feb Accrued",
    keyMetricValue: "KES 214,500",
    allowedRoles: ["super", "finance", "recruitment"],
    icon: "bi-coin",
    tone: "gold",
    columns: ["Trigger", "Count", "Unit / Avg (KES)", "Total (KES)", "Clawbacks", "Net (KES)"],
    sampleRows: [
      { Trigger: "Per-head (solid)", Count: 284, "Unit / Avg (KES)": 500, "Total (KES)": 142000, Clawbacks: -500, "Net (KES)": 141500 },
      { Trigger: "Monthly recurring", Count: 186, "Unit / Avg (KES)": 340, "Total (KES)": 63240, Clawbacks: 0, "Net (KES)": 63240 },
      { Trigger: "Referral (active client)", Count: 195, "Unit / Avg (KES)": 50, "Total (KES)": 9760, Clawbacks: 0, "Net (KES)": 9760 },
    ],
  },
  {
    id: "WM-FIN-07",
    name: "SOS Emergency Fund Pool",
    category: "financial",
    description: "Worker contributions, coverage tiers, active repatriation claims and reserve ratio.",
    format: "JSON",
    owner: "Farah Noor",
    records: 312,
    lastRunAt: "2026-02-16T14:00:00+03:00",
    lastDigest: "8b9c0d1e2f3a45678901bcdef2345678",
    keyMetricLabel: "Fund Reserve",
    keyMetricValue: "KES 640,000",
    allowedRoles: ["super", "finance", "sos"],
    icon: "bi-heart-pulse",
    tone: "red",
    columns: ["Tier", "Enrolled", "Monthly (KES)", "Pool Share (KES)", "Active Claims"],
    sampleRows: [
      { Tier: "Bronze (Local)", Enrolled: 148, "Monthly (KES)": 250, "Pool Share (KES)": 162000, "Active Claims": 0 },
      { Tier: "Silver (Gulf)", Enrolled: 112, "Monthly (KES)": 500, "Pool Share (KES)": 268000, "Active Claims": 1 },
      { Tier: "Gold (Global)", Enrolled: 52, "Monthly (KES)": 900, "Pool Share (KES)": 210000, "Active Claims": 1 },
    ],
  },

  // S4 — Operational (4 reports)
  {
    id: "WM-OPS-01",
    name: "Placements by Region & Sector",
    category: "operational",
    description: "Abroad vs local placements across Gulf, Europe, UK, Canada, Japan and Kenya counties.",
    format: "CSV",
    owner: "Kevin Ochieng",
    records: 483,
    lastRunAt: "2026-02-18T08:15:00+03:00",
    lastDigest: "1a2b3c4d5e6f7890abcd1234ef567890",
    keyMetricLabel: "Total Placed",
    keyMetricValue: "483 workers",
    allowedRoles: ["super", "jobs", "recruitment", "compliance"],
    icon: "bi-globe-americas",
    tone: "blue",
    columns: ["Region", "Top Sector", "Placed", "Target", "Attainment", "Avg SLA (hrs)"],
    sampleRows: PLACEMENTS_BY_REGION.map((r, i) => ({
      Region: r.region,
      "Top Sector": PLACEMENTS_BY_SECTOR[i]?.region ?? "General",
      Placed: r.placed,
      Target: r.target,
      Attainment: `${Math.round((r.placed / r.target) * 100)}%`,
      "Avg SLA (hrs)": r.slaHrs,
    })),
  },
  {
    id: "WM-OPS-02",
    name: "Verification SLA Report",
    category: "operational",
    description: "Application turnaround from submission → verified → approved → contracted across all teams.",
    format: "CSV",
    owner: "Sylvia Muthoni",
    records: 248,
    lastRunAt: "2026-02-17T17:00:00+03:00",
    lastDigest: "2b3c4d5e6f789012bcde2345fa678901",
    keyMetricLabel: "Median Turnaround",
    keyMetricValue: "26.4 hrs",
    allowedRoles: ["super", "verification", "jobs", "compliance"],
    icon: "bi-stopwatch",
    tone: "purple",
    columns: ["Stage", "Volume", "Median (hrs)", "Target (hrs)", "Breach %"],
    sampleRows: [
      { Stage: "Identity KYC", Volume: 248, "Median (hrs)": 4.2, "Target (hrs)": 6, "Breach %": "3.1%" },
      { Stage: "Employer Confirmation", Volume: 214, "Median (hrs)": 12.8, "Target (hrs)": 24, "Breach %": "6.4%" },
      { Stage: "Local-Cover Legitimacy", Volume: 92, "Median (hrs)": 7.5, "Target (hrs)": 12, "Breach %": "2.2%" },
      { Stage: "Sponsor / Endowment", Volume: 41, "Median (hrs)": 19.6, "Target (hrs)": 24, "Breach %": "9.8%" },
    ],
  },
  {
    id: "WM-OPS-03",
    name: "Recruiter Ground Performance",
    category: "operational",
    description: "Conversion funnel, solid-rate %, active abroad clients and county coverage per recruiter.",
    format: "CSV",
    owner: "Wanjiru Njoroge",
    records: 13,
    lastRunAt: "2026-02-18T07:45:00+03:00",
    lastDigest: "3c4d5e6f78901234cdef3456ab789012",
    keyMetricLabel: "Avg Solid Rate",
    keyMetricValue: "59.4%",
    allowedRoles: ["super", "recruitment", "finance"],
    icon: "bi-trophy",
    tone: "gold",
    columns: ["Recruiter", "Region", "Recruits", "Solid", "Solid Rate", "Active Abroad"],
    sampleRows: [
      { Recruiter: "Oscar Kipkania", Region: "Nyanza", Recruits: 34, Solid: 22, "Solid Rate": "65%", "Active Abroad": 12 },
      { Recruiter: "Amani Wanjiku", Region: "Nairobi", Recruits: 31, Solid: 20, "Solid Rate": "65%", "Active Abroad": 17 },
      { Recruiter: "Faith Chebet", Region: "Rift Valley", Recruits: 29, Solid: 18, "Solid Rate": "62%", "Active Abroad": 14 },
      { Recruiter: "Rehema Milimo", Region: "Coast", Recruits: 26, Solid: 15, "Solid Rate": "58%", "Active Abroad": 9 },
      { Recruiter: "Collins Kiprop", Region: "Western", Recruits: 24, Solid: 14, "Solid Rate": "58%", "Active Abroad": 8 },
    ],
  },
  {
    id: "WM-OPS-04",
    name: "SOS Response Time Report",
    category: "operational",
    description: "Incident acknowledgement time, agent dispatch SLA, consulate engagement and resolution.",
    format: "JSON",
    badge: "24/7 Ops",
    owner: "Farah Noor",
    records: 19,
    lastRunAt: "2026-02-18T08:40:00+03:00",
    lastDigest: "4d5e6f7890123456def04567bc890123",
    keyMetricLabel: "Avg Ack Time",
    keyMetricValue: "11 mins",
    allowedRoles: ["super", "sos", "compliance"],
    icon: "bi-exclamation-octagon",
    tone: "red",
    columns: ["Incident", "Severity", "Country", "Ack (min)", "Agent", "Status"],
    sampleRows: [
      { Incident: "WM-SOS-2026-0093", Severity: "Critical", Country: "Saudi Arabia", "Ack (min)": 6, Agent: "Farah Noor", Status: "Agent dispatched" },
      { Incident: "WM-SOS-2026-0094", Severity: "High", Country: "UAE", "Ack (min)": 12, Agent: "Farah Noor", Status: "Consulate engaged" },
      { Incident: "WM-SOS-2026-0089", Severity: "Medium", Country: "Qatar", "Ack (min)": 18, Agent: "Musa Abdullahi", Status: "Resolved" },
      { Incident: "WM-SOS-2026-0084", Severity: "Low", Country: "Local · Mombasa", "Ack (min)": 9, Agent: "Musa Abdullahi", Status: "Resolved" },
    ],
  },

  // S5 — Compliance / Regulator (4 reports)
  {
    id: "WM-REG-01",
    name: "KYC Verification Register",
    category: "compliance",
    description: "National ID, passport checks, clearance certificates and reviewer decisions (7-year retention).",
    format: "CSV",
    badge: "NEA Ready",
    owner: "Susan Wafula",
    records: 483,
    lastRunAt: "2026-02-16T09:00:00+03:00",
    lastDigest: "5e6f789012345678ef015678cd901234",
    keyMetricLabel: "Verified Rate",
    keyMetricValue: "96.2%",
    allowedRoles: ["super", "compliance", "verification"],
    icon: "bi-person-check-fill",
    tone: "green",
    columns: ["Case ID", "Member", "County", "Risk", "ID Check", "Clearance", "Decision"],
    sampleRows: [
      { "Case ID": "WM-KYC-2026-0081", Member: "Oscar Kipkania", County: "Kisumu", Risk: "Medium", "ID Check": "Passed", Clearance: "Passed", Decision: "Verified" },
      { "Case ID": "WM-KYC-2026-0085", Member: "Amani Wanjiku", County: "Nairobi", Risk: "Low", "ID Check": "Passed", Clearance: "Passed", Decision: "Verified" },
      { "Case ID": "WM-KYC-2026-0083", Member: "Rehema Milimo", County: "Mombasa", Risk: "High", "ID Check": "Passed", Clearance: "Passed", Decision: "Review" },
      { "Case ID": "WM-KYC-2026-0088", Member: "Rashid Salim", County: "Mombasa", Risk: "High", "ID Check": "Failed", Clearance: "Failed", Decision: "Rejected" },
    ],
  },
  {
    id: "WM-REG-02",
    name: "AML Watchlist Screening Log",
    category: "compliance",
    description: "Simulated sanctions / PEP screening timestamps, provider references and escalated alerts.",
    format: "JSON",
    badge: "SIMULATED",
    owner: "Susan Wafula",
    records: 483,
    lastRunAt: "2026-02-17T08:20:00+03:00",
    lastDigest: "6f78901234567890f0126789de012345",
    keyMetricLabel: "Clear Results",
    keyMetricValue: "481 / 483",
    allowedRoles: ["super", "compliance"],
    icon: "bi-radar",
    tone: "blue",
    columns: ["Screening Ref", "Member", "Adapter", "Score", "Outcome", "Escalated To"],
    sampleRows: [
      { "Screening Ref": "SIM-AML-9041", Member: "Oscar Kipkania", Adapter: "PEP/OFAC stub", Score: 0, Outcome: "Clear", "Escalated To": "—" },
      { "Screening Ref": "SIM-AML-9042", Member: "Rehema Milimo", Adapter: "PEP/OFAC stub", Score: 32, Outcome: "EDD Review", "Escalated To": "Susan Wafula" },
      { "Screening Ref": "SIM-AML-9043", Member: "Rashid Salim", Adapter: "PEP/OFAC stub", Score: 71, Outcome: "Hold / ID mismatch", "Escalated To": "Compliance Desk" },
    ],
  },
  {
    id: "WM-REG-03",
    name: "Data Access & Vault Audit",
    category: "compliance",
    description: "Every admin document view, e-sign export, RBAC change and sensitive field lookup.",
    format: "JSON",
    badge: "ODPC DPA 2019",
    owner: "Susan Wafula",
    records: 1284,
    lastRunAt: "2026-02-18T06:00:00+03:00",
    lastDigest: "7089a1b2c3d4e5f60123789aef123456",
    keyMetricLabel: "Vault Reads (30d)",
    keyMetricValue: "1,284 events",
    allowedRoles: ["super", "compliance"],
    icon: "bi-journal-lock",
    tone: "navy",
    columns: ["Event ID", "Actor", "Role", "Resource", "Purpose", "Timestamp (EAT)"],
    sampleRows: [
      { "Event ID": "WM-AUD-5601", Actor: "Susan Wafula", Role: "Compliance Admin", Resource: "WM-KYC-2026-0081", Purpose: "Verification review", "Timestamp (EAT)": "18 Feb, 10:20 am" },
      { "Event ID": "WM-AUD-5603", Actor: "Esther Chelangat", Role: "Compliance Admin", Resource: "WM-TPL-001", Purpose: "Template v2.4 publish", "Timestamp (EAT)": "17 Feb, 10:20 am" },
      { "Event ID": "WM-AUD-5519", Actor: "Achieng' Kamau", Role: "Super Admin", Resource: "Wanjiru Njoroge", Purpose: "RBAC delegation", "Timestamp (EAT)": "14 Feb, 04:05 pm" },
    ],
  },
  {
    id: "WM-REG-04",
    name: "Consent & DPA 2019 Register",
    category: "compliance",
    description: "Purpose-limited consent grants, withdrawals, messaging opt-outs and Kenya residency attestation.",
    format: "CSV",
    badge: "DPA 2019",
    owner: "Sylvia Muthoni",
    records: 1480,
    lastRunAt: "2026-02-15T12:00:00+03:00",
    lastDigest: "819ab2c3d4e5f607123489abf0234567",
    keyMetricLabel: "Active Consents",
    keyMetricValue: "98.8%",
    allowedRoles: ["super", "compliance"],
    icon: "bi-shield-check",
    tone: "purple",
    columns: ["Consent ID", "Member", "Purpose", "Channel", "Version", "Status"],
    sampleRows: [
      { "Consent ID": "WM-CNS-0301", Member: "Oscar Kipkania", Purpose: "Placement verification", Channel: "WhatsApp", Version: "DPA-1.3", Status: "Granted" },
      { "Consent ID": "WM-CNS-0303", Member: "Rehema Milimo", Purpose: "Optional WhatsApp updates", Channel: "Web form", Version: "DPA-1.3", Status: "Withdrawn" },
      { "Consent ID": "WM-CNS-0307", Member: "Beatrice Achieng", Purpose: "Employer doc sharing", Channel: "SMS OTP", Version: "DPA-1.3", Status: "Pending" },
    ],
  },
];

/* ---------------- Scheduled Reports (S8 — 10 Kenyan schedules) ---------------- */

export const INITIAL_SCHEDULES: ScheduledReport[] = [
  { id: "WM-SCH-001", name: "Daily Cash & M-Pesa Float", reportId: "WM-FIN-05", reportName: "Treasury & Wallet Pool", category: "financial", cadence: "daily", timeEat: "07:00", dayLabel: "Every day", format: "CSV", recipients: ["finance@workmo.co.ke", "admin@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-02-19T07:00:00+03:00", lastRunAt: "2026-02-18T07:00:00+03:00", lastStatus: "sent", owner: "Daniel Korir", createdAt: "2025-11-12T09:00:00+03:00" },
  { id: "WM-SCH-002", name: "Daily SOS Response Digest", reportId: "WM-OPS-04", reportName: "SOS Response Time Report", category: "operational", cadence: "daily", timeEat: "08:00", dayLabel: "Every day", format: "JSON", recipients: ["sos@workmo.co.ke", "admin@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-02-19T08:00:00+03:00", lastRunAt: "2026-02-18T08:00:00+03:00", lastStatus: "sent", owner: "Farah Noor", createdAt: "2025-12-01T10:00:00+03:00" },
  { id: "WM-SCH-003", name: "Weekly Arrears & NPL Watch", reportId: "WM-FIN-04", reportName: "NPL & Arrears Aging", category: "financial", cadence: "weekly", timeEat: "08:30", dayLabel: "Mondays", format: "CSV", recipients: ["finance@workmo.co.ke", "compliance@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-02-23T08:30:00+03:00", lastRunAt: "2026-02-16T08:30:00+03:00", lastStatus: "sent", owner: "Ruth Njeri", createdAt: "2025-10-18T11:00:00+03:00" },
  { id: "WM-SCH-004", name: "Weekly Placements Snapshot", reportId: "WM-OPS-01", reportName: "Placements by Region & Sector", category: "operational", cadence: "weekly", timeEat: "09:00", dayLabel: "Fridays", format: "CSV", recipients: ["jobs@workmo.co.ke", "recruitment@workmo.co.ke"], hmacSigned: false, status: "active", nextRunAt: "2026-02-20T09:00:00+03:00", lastRunAt: "2026-02-13T09:00:00+03:00", lastStatus: "sent", owner: "Kevin Ochieng", createdAt: "2025-09-20T09:30:00+03:00" },
  { id: "WM-SCH-005", name: "Weekly Verification SLA", reportId: "WM-OPS-02", reportName: "Verification SLA Report", category: "operational", cadence: "weekly", timeEat: "10:00", dayLabel: "Wednesdays", format: "CSV", recipients: ["verification@workmo.co.ke", "admin@workmo.co.ke"], hmacSigned: false, status: "active", nextRunAt: "2026-02-25T10:00:00+03:00", lastRunAt: "2026-02-18T06:00:00+03:00", lastStatus: "sent", owner: "Sylvia Muthoni", createdAt: "2025-11-04T14:00:00+03:00" },
  { id: "WM-SCH-006", name: "Monthly ODPC Compliance Pack", reportId: "WM-REG-04", reportName: "Consent & DPA 2019 Register", category: "compliance", cadence: "monthly", timeEat: "06:00", dayLabel: "1st of month", format: "JSON", recipients: ["compliance@workmo.co.ke", "admin@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-03-01T06:00:00+03:00", lastRunAt: "2026-02-01T06:00:00+03:00", lastStatus: "sent", owner: "Susan Wafula", createdAt: "2025-08-15T08:00:00+03:00" },
  { id: "WM-SCH-007", name: "Monthly Recruiter Commissions", reportId: "WM-FIN-06", reportName: "Commissions Expense", category: "payout", cadence: "monthly", timeEat: "16:00", dayLabel: "28th of month", format: "CSV", recipients: ["recruitment@workmo.co.ke", "finance@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-02-28T16:00:00+03:00", lastRunAt: "2026-01-28T16:00:00+03:00", lastStatus: "sent", owner: "Wanjiru Njoroge", createdAt: "2025-10-01T12:00:00+03:00" },
  { id: "WM-SCH-008", name: "Monthly Board Portfolio Pack", reportId: "WM-FIN-01", reportName: "Loan Portfolio Summary", category: "financial", cadence: "monthly", timeEat: "07:30", dayLabel: "2nd of month", format: "JSON", recipients: ["admin@workmo.co.ke", "finance@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-03-02T07:30:00+03:00", lastRunAt: "2026-02-02T07:30:00+03:00", lastStatus: "sent", owner: "Achieng' Kamau", createdAt: "2025-07-01T09:00:00+03:00" },
  { id: "WM-SCH-009", name: "Weekly AML Screening Export", reportId: "WM-REG-02", reportName: "AML Watchlist Screening Log", category: "compliance", cadence: "weekly", timeEat: "07:15", dayLabel: "Tuesdays", format: "JSON", recipients: ["compliance@workmo.co.ke"], hmacSigned: true, status: "paused", nextRunAt: "2026-02-24T07:15:00+03:00", lastRunAt: "2026-02-10T07:15:00+03:00", lastStatus: "failed", owner: "Susan Wafula", createdAt: "2025-12-10T10:00:00+03:00" },
  { id: "WM-SCH-010", name: "Monthly SOS Fund Actuarial", reportId: "WM-FIN-07", reportName: "SOS Emergency Fund Pool", category: "financial", cadence: "monthly", timeEat: "09:00", dayLabel: "5th of month", format: "CSV", recipients: ["sos@workmo.co.ke", "finance@workmo.co.ke"], hmacSigned: true, status: "active", nextRunAt: "2026-03-05T09:00:00+03:00", lastRunAt: "2026-02-05T09:00:00+03:00", lastStatus: "sent", owner: "Farah Noor", createdAt: "2026-01-04T11:30:00+03:00" },
];

export const INITIAL_JOBS: ReportJob[] = [
  { id: "WM-JOB-941", reportId: "WM-OPS-04", reportName: "SOS Response Time Report", category: "operational", format: "JSON", status: "completed", requestedBy: "Farah Noor", startedAt: "2026-02-18T08:40:00+03:00", finishedAt: "2026-02-18T08:40:03+03:00", records: 19, digest: "4d5e6f7890123456", durationMs: 3120 },
  { id: "WM-JOB-940", reportId: "WM-FIN-05", reportName: "Treasury & Wallet Pool", category: "financial", format: "JSON", status: "completed", requestedBy: "Daniel Korir", startedAt: "2026-02-18T08:00:00+03:00", finishedAt: "2026-02-18T08:00:02+03:00", records: 18, digest: "c48b2d1e9a0f7341", durationMs: 1840 },
  { id: "WM-JOB-939", reportId: "WM-OPS-03", reportName: "Recruiter Ground Performance", category: "operational", format: "CSV", status: "completed", requestedBy: "Wanjiru Njoroge", startedAt: "2026-02-18T07:45:00+03:00", finishedAt: "2026-02-18T07:45:02+03:00", records: 13, digest: "3c4d5e6f78901234", durationMs: 2150 },
  { id: "WM-JOB-938", reportId: "WM-FIN-01", reportName: "Loan Portfolio Summary", category: "financial", format: "CSV", status: "completed", requestedBy: "Achieng' Kamau", startedAt: "2026-02-18T07:10:00+03:00", finishedAt: "2026-02-18T07:10:04+03:00", records: 483, digest: "9c4a2e1f8b03d5a7", durationMs: 4210 },
  { id: "WM-JOB-937", reportId: "WM-REG-02", reportName: "AML Watchlist Screening Log", category: "compliance", format: "JSON", status: "failed", requestedBy: "Susan Wafula", startedAt: "2026-02-10T07:15:00+03:00", finishedAt: "2026-02-10T07:15:06+03:00", records: 0, durationMs: 6040 },
];

export const INITIAL_PRESETS: CustomPreset[] = [
  { id: "WM-PRE-01", name: "Gulf Healthcare Disbursements", dataset: "financial", dimensions: ["Region", "Contract Type", "Month"], metrics: ["Count", "Total KES", "Avg KES"], range: "90", format: "CSV", createdBy: "Daniel Korir", createdAt: "2026-02-12T11:00:00+03:00" },
  { id: "WM-PRE-02", name: "Western Counties Recruiter Funnel", dataset: "operational", dimensions: ["County", "Recruiter", "Status"], metrics: ["Count", "Solid %"], range: "30", format: "CSV", createdBy: "Wanjiru Njoroge", createdAt: "2026-02-15T14:20:00+03:00" },
  { id: "WM-PRE-03", name: "High-Risk 4-Eyes Audit Digest", dataset: "audit", dimensions: ["Role", "Action", "Module"], metrics: ["Count"], range: "30", format: "JSON", createdBy: "Susan Wafula", createdAt: "2026-02-16T16:40:00+03:00" },
];

export const REPORT_AUDIT: AuditEntry[] = [
  { id: "WM-AUD-5801", at: "2026-02-18T08:40:03+03:00", actor: "Farah Noor", role: "SOS Ops", action: "report.generated", entity: "SOS Response Time Report", entityId: "WM-OPS-04", after: "19 rows · JSON · digest 4d5e6f78", reason: "Daily 08:00 EAT command briefing", ip: "41.90.44.18", ua: "Chrome 133 · Windows" },
  { id: "WM-AUD-5802", at: "2026-02-18T08:00:02+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "report.exported", entity: "Treasury & Wallet Pool", entityId: "WM-FIN-05", after: "18 rows · HMAC-SHA256 c48b2d1e", reason: "Morning M-Pesa / Equity float sync", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5803", at: "2026-02-18T07:10:04+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "report.generated", entity: "Loan Portfolio Summary", entityId: "WM-FIN-01", after: "483 rows · KES 18.42M outstanding", reason: "Executive board snapshot", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5804", at: "2026-02-17T16:45:00+03:00", actor: "Ruth Njeri", role: "Finance Admin", action: "schedule.created", entity: "Weekly Arrears & NPL Watch", entityId: "WM-SCH-003", after: "Weekly Mon 08:30 EAT · CSV · HMAC", reason: "Automate arrears tracking for finance team", ip: "41.90.64.118", ua: "Chrome 133 · Windows" },
  { id: "WM-AUD-5805", at: "2026-02-16T09:05:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "report.exported", entity: "KYC Verification Register", entityId: "WM-REG-01", after: "483 rows · NEA Ready · HMAC 5e6f7890", reason: "Quarterly regulator readiness filing", ip: "41.90.64.90", ua: "Safari 18 · macOS" },
  { id: "WM-AUD-5806", at: "2026-02-12T11:02:00+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "preset.saved", entity: "Gulf Healthcare Disbursements", entityId: "WM-PRE-01", after: "financial · 3 dimensions · 90d CSV", reason: "Reusable query for monthly partner settlements", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5807", at: "2026-02-10T07:15:06+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "schedule.paused", entity: "Weekly AML Screening Export", entityId: "WM-SCH-009", before: "active", after: "paused (provider timeout)", reason: "Paused pending simulated watchlist adapter retry", ip: "41.90.64.90", ua: "Safari 18 · macOS" },
  { id: "WM-AUD-5808", at: "2026-02-01T08:15:11+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "audit.chain-verified", entity: "Org-wide immutable ledger", after: "PASS · zero tampered blocks", reason: "Monthly integrity verification (DPA 2019)", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
];

export const BUILDER_DATASETS = [
  { id: "audit", label: "Org Audit Trail", dimensions: ["Actor", "Role", "Module", "Action", "Date"], metrics: ["Count", "Risk Flag Count"] },
  { id: "financial", label: "Financial Portfolio", dimensions: ["Region", "Contract Type", "Model", "Status", "Month"], metrics: ["Count", "Total KES", "Avg KES", "Repaid %"] },
  { id: "operational", label: "Placements & Ops", dimensions: ["Region", "County", "Sector", "Recruiter", "Status"], metrics: ["Count", "Solid %", "Avg SLA hrs"] },
  { id: "compliance", label: "Compliance & KYC", dimensions: ["County", "Risk", "Decision", "Purpose", "Channel"], metrics: ["Count", "Verified %", "Gap Count"] },
  { id: "payouts", label: "Recruiter Payouts", dimensions: ["Channel", "Status", "Recruiter", "Cycle"], metrics: ["Count", "Total KES", "Items"] },
] as const;

export function moduleOfAction(action: string): "finance" | "recruiters" | "teams" | "compliance" | "comms" | "reports" | "system" {
  if (/^(payout|commission|loan|advance|ledger|treasury|guardrail)/.test(action)) return "finance";
  if (/^(recruiter|recruit)\./.test(action)) return "recruiters";
  if (/^(team|rbac|access)\./.test(action)) return "teams";
  if (/^(kyc|employer|consent|policy|retention|esign|document|template)\./.test(action)) return "compliance";
  if (/^(broadcast|thread|campaign|quiet-hours|delivery|comms)\./.test(action)) return "comms";
  if (/^(report|schedule|preset|audit)\./.test(action)) return "reports";
  return "system";
}
