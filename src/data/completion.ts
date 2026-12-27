/* End of Contract Center (J-page · /app/completion) — everything from the final
   three months to "back home and settled". Dates derive from the placement
   (start 15 Jan 2027 + 24 months = 15 Jan 2029); nothing is hard-coded per row. */

import { CONTRACT_END_ISO, daysUntil } from "@/data/placement";
import { PLACEMENT } from "@/data/app-status";
import { LEGACY_LOAN } from "@/data/loans";

export const CONTRACT_END = CONTRACT_END_ISO;

export function daysToContractEnd(now: Date = new Date()): number {
  return daysUntil(CONTRACT_END_ISO, now);
}

export type CompletionPhase = {
  id: string;
  label: string;
  detail: string;
  state: "active" | "future";
};

export const PHASES: CompletionPhase[] = [
  { id: "PH-1", label: "Active", detail: "Working your 24 months · page tracks everything", state: "active" },
  { id: "PH-2", label: "Notice period", detail: "60-day notice if not renewing (from month 23)", state: "future" },
  { id: "PH-3", label: "Clearance", detail: "Employer signs off dues, documents and conduct", state: "future" },
  { id: "PH-4", label: "Repatriation", detail: "Exit visa + flight home arranged and paid by employer", state: "future" },
  { id: "PH-5", label: "Returned", detail: "Back in Kenya · certificate of service issued", state: "future" },
  { id: "PH-6", label: "Settled", detail: "Wallet wind-down, cover closes, next chapter", state: "future" },
];

export type ClearanceRow = {
  id: string;
  item: string;
  owner: "Employer" | "Workmo" | "Worker" | "Embassy";
  status: "done" | "in-progress" | "pending" | "locked";
  due: string;
  detail: string;
};

export const CLEARANCE_CHECKLIST: ClearanceRow[] = [
  { id: "CL-01", item: "No-dues clearance certificate", owner: "Employer", status: "locked", due: "Final month", detail: "Employer confirms no outstanding obligations · unlocks your exit visa." },
  { id: "CL-02", item: "Final salary + end-of-service dues", owner: "Employer", status: "locked", due: "Last pay cycle", detail: "Final month salary, unused leave and gratuity paid to your Workmo wallet." },
  { id: "CL-03", item: "Exit visa & repatriation ticket", owner: "Employer", status: "locked", due: "Final month", detail: "Employer books and pays the return flight per contract clause 14." },
  { id: "CL-04", item: "Certificate of service", owner: "Workmo", status: "pending", due: "On return", detail: "Workmo issues the certified record for your next application." },
  { id: "CL-05", item: "Embassy welfare sign-out", owner: "Embassy", status: "pending", due: "Final month", detail: "Kenya Embassy Riyadh closes your welfare registration." },
  { id: "CL-06", item: "Workmo closure form", owner: "Worker", status: "pending", due: "Final month", detail: "Confirm contacts, wallet payout and family notification preferences." },
];

export const SETTLEMENT = {
  rows: [
    { label: "Final month salary (prorate)", amountKes: 96_000, note: "Paid on the last cycle" },
    { label: "Unused leave · 21 days", amountKes: 67_200, note: "21 × KES 3,200/day" },
    { label: "End-of-service gratuity", amountKes: 96_000, note: "Half month per year × 2 years (Saudi EOS)" },
  ],
  estimatedTotalKes: 259_200,
  payoutTo: "Workmo wallet",
  note: "Estimate — final figures are computed by payroll during clearance.",
};

export const RENEWAL_OFFER = {
  status: "not-yet-due" as const,
  windowOpens: "15 Nov 2028 (month 22)",
  responseDue: "15 Dec 2028",
  employerOption: "Same role, same compound · salary review proposed at renewal",
  raisePct: 5,
  note: "You will get the employer's offer here — accept, decline, or counter. Declining switches this page to the repatriation path.",
};

export const BACK_HOME_CHECKLIST = [
  { id: "BH-01", icon: "bi-file-earmark-check", title: "Certificate of service", detail: "Certified work record for your next Workmo application or employer.", href: "/app/documents", cta: "Preview document" },
  { id: "BH-02", icon: "bi-sim", title: "Close Saudi SIM & bank card", detail: "Iqama cancellation includes SIM/bank closure — checklist opens in month 23.", href: "/app/placement", cta: "See placement" },
  { id: "BH-03", icon: "bi-heart-pulse", title: "Restart NHIF/SHIF & NSSF at home", detail: "Your Kenya contributions paused on departure — resume within 30 days of return.", href: "/app/services", cta: "Open services" },
  { id: "BH-04", icon: "bi-briefcase", title: "Apply for your next job", detail: "Verified returnee badge boosts your JobBag ranking.", href: "/app/jobs", cta: "Browse jobs" },
  { id: "BH-05", icon: "bi-bank2", title: "Loan repayment continues", detail: `${LEGACY_LOAN.id} instalments continue on the same day-14 schedule until settled.`, href: "/finance/repayment", cta: "Open repayment" },
];

export const WIND_DOWN = {
  items: [
    { id: "WD-01", icon: "bi-wallet2", title: "Wallet sweep", detail: "Settlement lands in your wallet — withdraw or remit before leaving the site.", href: "/finance/wallet" },
    { id: "WD-02", icon: "bi-shield-check", title: "Insurance cover end", detail: "Medical + injury cover runs to contract end + 30 days grace.", href: "/finance/protection" },
    { id: "WD-03", icon: "bi-life-preserver", title: "SOS availability", detail: "SOS stays live until you land in Kenya; fund balance stays yours.", href: "/app/sos" },
    { id: "WD-04", icon: "bi-people", title: "Notify family", detail: "Send your return date and pickup plan to your beneficiaries.", href: "/finance/salary" },
  ],
};

export const RENEWAL_EMPLOYER = PLACEMENT.employerName;
