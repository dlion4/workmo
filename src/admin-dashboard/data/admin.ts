import type { AdminApplication, AdminDashboard, AdminIncident, AdminRecord, AdminRecruiter, AdminTeam } from "@/admin-dashboard/types/admin";

const names = ["Oscar Kipkania", "Faith Chebet", "Rehema Milimo", "Zawadi Mutua", "Amani Wanjiku", "Kelvin Barasa", "Grace Njeri", "Peter Kariuki", "Salim Bakari", "Mercy Wambui", "David Onyango", "Linet Achieng"];
const counties = ["Kakamega", "Bungoma", "Nairobi", "Mombasa", "Kisumu", "Trans-Nzoia", "Uasin Gishu", "Nyeri"];
const regions = ["Saudi Arabia", "UAE", "Kenya", "Japan", "Germany", "Canada", "Qatar", "USA"];
const date = (n: number) => `2026-12-${String(11 - (n % 9)).padStart(2, "0")}T${String(8 + (n % 8)).padStart(2, "0")}:20:00+03:00`;

export const adminMembers: AdminRecord[] = names.map((name, i) => ({
  id: `WM-MBR-${String(1201 + i).padStart(5, "0")}`, name, county: counties[i % counties.length], region: regions[i % regions.length],
  status: i === 8 ? "suspended" : "active", amountKes: 18_450 + i * 7_250,
  phone: `+254 7${String(12 + i).padStart(2, "0")} ${String(230 + i * 7).padStart(3, "0")} ${String(401 + i * 37).padStart(3, "0")}`, updatedAt: date(i),
}));
const stages: AdminApplication["stage"][] = ["submitted", "verifying", "verifying", "approved", "rejected", "contracted", "secured", "submitted", "verifying", "approved", "contracted", "secured"];
const jobs = ["Riyadh hospitality", "Dubai domestic care", "Mombasa Port Logistics", "Tokyo nursing assistant", "Berlin engineering", "Toronto care aide", "Doha security", "Texas truck driver"];
export const adminApplications: AdminApplication[] = adminMembers.map((m, i) => ({
  ...m, id: `WM-APP-2026-${String(123 + i).padStart(5, "0")}`, job: jobs[i % jobs.length],
  contract: ["Total Cover", "Half-Half", "Local First", "Sponsored"][i % 4], stage: stages[i],
  status: stages[i], amountKes: 48_000 + i * 15_000,
}));
export const adminLoans: AdminRecord[] = adminMembers.map((m, i) => ({
  ...m, id: `WM-LON-2026-${String(100 + i).padStart(5, "0")}`, status: i === 3 || i === 9 ? "overdue" : i === 7 ? "settled" : "repaying",
  amountKes: 42_000 + i * 21_500,
}));
export const adminIncidents: AdminIncident[] = adminMembers.slice(0, 10).map((m, i) => ({
  ...m, id: `WM-SOS-2026-${String(301 + i).padStart(5, "0")}`, region: ["Saudi Arabia", "UAE", "Qatar", "Kenya", "Japan"][i % 5],
  severity: i < 2 ? "critical" : i < 5 ? "high" : "moderate", agent: ["Salim Bakari", "Amani Wanjiku", "Kelvin Barasa", "Grace Njeri"][i % 4],
  eta: i < 2 ? "12 min" : `${18 + i * 4} min`, category: ["Passport held", "Medical evacuation", "Employer violence", "Legal aid", "Safe house"][i % 5],
  status: i < 2 ? "unacknowledged" : i < 6 ? "agent dispatched" : "monitoring", amountKes: 8_500 + i * 9_000,
}));
export const adminRecruiters: AdminRecruiter[] = adminMembers.slice(0, 10).map((m, i) => ({
  ...m, id: `WM-RCT-${String(i + 1).padStart(4, "0")}`, placements: 16 - i,
  pendingPayoutKes: (16 - i) * 500 + (i % 3) * 1_250, commissionKes: (16 - i) * 950 + (i % 4) * 500,
  status: i === 8 ? "pending payout" : "active",
}));
export const adminTeams: AdminTeam[] = [
  { id: "TEAM-JOBS", name: "Jobs Team", role: "Jobs Admin", domain: "jobs", online: true, queue: 12 },
  { id: "TEAM-FIN", name: "Finance Desk", role: "Finance Admin", domain: "finance", online: true, queue: 8 },
  { id: "TEAM-VER", name: "Verification", role: "Verification Admin", domain: "verification", online: true, queue: 24 },
  { id: "TEAM-REC", name: "Recruitment", role: "Recruitment Admin", domain: "recruitment", online: true, queue: 6 },
  { id: "TEAM-SOS", name: "SOS Ops", role: "SOS Operator", domain: "sos", online: true, queue: 2 },
  { id: "TEAM-CMP", name: "Compliance", role: "Compliance Admin", domain: "compliance", online: true, queue: 5 },
  { id: "TEAM-TRS", name: "Treasury", role: "Finance Admin", domain: "finance", online: false, queue: 4 },
];
export const initialAdminDashboard: AdminDashboard = {
  ribbon: { clients: 8_412, verifying: 24, activeLoansKes: 152_750_000, walletPoolKes: 48_260_000, sos: 2, recruiters: 186, online: 6 },
  kpis: { members: 10_284, placed: 6_841, financedKes: 1_204_800_000, repaidKes: 821_300_000, outstandingKes: 152_750_000, advancesKes: 24_550_000, sosPoolKes: 84_600_000, commissionsKes: 1_845_500 },
  applications: adminApplications, incidents: adminIncidents, recruiters: adminRecruiters, members: adminMembers, loans: adminLoans, teams: adminTeams,
  alerts: [
    { id: "AL-VER", title: "Verification backlog", detail: "24 applications awaiting identity and employer checks", domain: "verification", severity: "warning", count: 24, route: "/admin/applications" },
    { id: "AL-LOAN", title: "Overdue repayments", detail: "8 loans passed the grace window; finance follow-up required", domain: "finance", severity: "warning", count: 8, route: "/admin/loans" },
    { id: "AL-DISB", title: "Failed disbursements", detail: "3 M-Pesa B2C exceptions pending reconciliation", domain: "finance", severity: "critical", count: 3, route: "/admin/treasury" },
    { id: "AL-SOS", title: "SOS unacknowledged", detail: "2 Gulf incidents need immediate agent acknowledgement", domain: "sos", severity: "critical", count: 2, route: "/admin/sos" },
    { id: "AL-CMP", title: "Compliance gaps", detail: "5 KYC documents expire before 20 Dec", domain: "compliance", severity: "warning", count: 5, route: "/admin/compliance" },
    { id: "AL-COM", title: "Commission payout run", detail: "KES 1,845,500 due for recruiter cycle", domain: "recruitment", severity: "info", count: 18, route: "/admin/recruiters" },
  ],
  audit: Array.from({ length: 12 }, (_, i) => ({
    id: `WM-AUD-${String(7180 + i).padStart(6, "0")}`, actor: i % 3 ? "Njeri Kamau · Super Admin" : "Amani Wanjiku · Compliance",
    action: ["Verified application", "Approved loan", "Dispatched SOS", "Updated permissions", "Corrected wallet ledger", "Released commission"][i % 6],
    entity: [adminApplications[i].id, adminLoans[i].id, adminIncidents[i % 10].id][i % 3], before: "pending", after: "reviewed",
    reason: "Verified against member and ledger records", at: date(i), ip: "197.248.21.***", userAgent: "WORKMO Admin · Chrome / Kenya",
  })),
  flow: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, i) => ({
    month, disbursements: 14_000_000 + i * 1_370_000 + (i % 3) * 1_100_000, repayments: 9_000_000 + i * 1_540_000,
    advances: 1_700_000 + i * 280_000, commissions: 420_000 + i * 47_000,
  })),
};