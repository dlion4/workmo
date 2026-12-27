import type {
  SupportAttachment,
  SupportAuditEvent,
  SupportDashboardData,
  SupportFaq,
  SupportGuide,
  SupportTicket,
  SupportTransaction,
  TicketEvent,
} from "@/finance-dashboard/types/finance";

const at = (day: number, hour: number, minute: number) =>
  `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`;

const event = (id: string, time: string, actor: string, action: string, detail: string): TicketEvent => ({ id, at: time, actor, action, detail });

export const supportAttachments: SupportAttachment[] = [
  { id: "SUP-ATT-001", name: "WM-STM-2026-0111-wallet-nov.pdf", kind: "statement", sizeKb: 342, ref: "WM-STM-2026-0111", sharedAt: at(10, 18, 10), byMe: false },
  { id: "SUP-ATT-002", name: "WM-TXN-2026-01845-receipt.pdf", kind: "receipt", sizeKb: 88, ref: "WM-TXN-2026-01845", sharedAt: at(11, 9, 20), byMe: true },
  { id: "SUP-ATT-003", name: "WM-TXN-2026-01816-airtel-receipt.pdf", kind: "receipt", sizeKb: 96, ref: "WM-TXN-2026-01816", sharedAt: at(5, 9, 44), byMe: false },
  { id: "SUP-ATT-004", name: "WM-LON-2025-00123-schedule.pdf", kind: "schedule", sizeKb: 214, ref: "WM-LON-2025-00123", sharedAt: at(6, 8, 35), byMe: false },
  { id: "SUP-ATT-005", name: "WM-STM-2026-0109-loan-nov.pdf", kind: "statement", sizeKb: 188, ref: "WM-STM-2026-0109", sharedAt: at(9, 12, 20), byMe: false },
  { id: "SUP-ATT-006", name: "advance-eligibility-letter.pdf", kind: "other", sizeKb: 74, ref: "WM-ADV-2026-00087", sharedAt: at(8, 14, 25), byMe: false },
  { id: "SUP-ATT-007", name: "SOS-certificate-00081.pdf", kind: "other", sizeKb: 122, ref: "WM-SOS-CERT-00081", sharedAt: at(2, 9, 5), byMe: true },
  { id: "SUP-ATT-008", name: "equity-account-4190-summary.pdf", kind: "statement", sizeKb: 206, ref: "LNK-EQ-4190", sharedAt: at(7, 15, 45), byMe: true },
  { id: "SUP-ATT-009", name: "wallet-error-screenshot.png", kind: "screenshot", sizeKb: 164, ref: "WM-WAL-0001", sharedAt: at(4, 13, 18), byMe: true },
  { id: "SUP-ATT-010", name: "restructure-request-draft.pdf", kind: "other", sizeKb: 68, ref: "WM-LON-2025-00123", sharedAt: at(11, 8, 5), byMe: true },
];

const ticket = (
  id: string,
  category: SupportTicket["category"],
  subject: string,
  message: string,
  priority: SupportTicket["priority"],
  status: SupportTicket["status"],
  createdAt: string,
  updatedAt: string,
  assignedTo: string,
  assignedRole: string,
  channel: SupportTicket["channel"],
  attachmentIds: string[],
  relatedRef?: string,
): SupportTicket => ({
  id,
  category,
  subject,
  message,
  priority,
  status,
  createdAt,
  updatedAt,
  dueAt: status === "resolved" || status === "closed" ? updatedAt : at(13, 17, 0),
  assignedTo,
  assignedRole,
  channel,
  attachments: supportAttachments.filter((attachment) => attachmentIds.includes(attachment.id)),
  relatedRef,
  timeline: [
    event(`${id}-1`, createdAt, "Oscar Kipkania", "Ticket opened", message),
    event(`${id}-2`, updatedAt, assignedTo, status === "awaiting-member" ? "More information requested" : "Finance review updated", status === "resolved" || status === "closed" ? "Case resolved and linked to the ledger record." : "The finance desk is reviewing the supplied references."),
  ],
});

export const supportTickets: SupportTicket[] = [
  ticket("WM-SUP-2026-0181", "dispute", "Duplicate Airtel data charge", "Two KES 750 debits appeared for one bundle on 4 Dec. I need the duplicate reviewed.", "high", "pending-finance", at(5, 9, 20), at(9, 11, 45), "Grace Njeri", "Finance Support · rail disputes", "whatsapp", ["SUP-ATT-003"], "SIM-PAY-03J776"),
  ticket("WM-SUP-2026-0180", "repayment", "Move December instalment date", "Please review moving the 14 Dec collection to 20 Dec before travel.", "normal", "awaiting-member", at(11, 8, 2), at(11, 9, 40), "Wanjiku Mwangi", "Finance Officer · Nairobi HQ", "whatsapp", ["SUP-ATT-010"], "WM-LON-2025-00123"),
  ticket("WM-SUP-2026-0179", "wallet-virtual", "Withdrawal pending beyond ETA", "Equity transfer WM-TXN-2026-01844 is still processing after the displayed ETA.", "high", "open", at(10, 16, 10), at(11, 7, 30), "Amani Ochieng", "Treasury Escalations", "inapp", ["SUP-ATT-002"], "WM-TXN-2026-01844"),
  ticket("WM-SUP-2026-0178", "statement", "November statement signature", "Please confirm the HMAC on my November wallet statement.", "low", "resolved", at(10, 18, 20), at(11, 8, 5), "Wanjiku Mwangi", "Finance Officer · records", "email", ["SUP-ATT-001"], "WM-STM-2026-0111"),
  ticket("WM-SUP-2026-0177", "advance", "Advance disbursement account", "Confirm whether the approved advance can settle into my virtual account.", "normal", "resolved", at(8, 14, 10), at(8, 14, 25), "Peter Kariuki", "Advance Officer · Gulf corridor", "inapp", ["SUP-ATT-006"], "WM-ADV-2026-00087"),
  ticket("WM-SUP-2026-0176", "linked-account", "Faith Chebet M-Pesa verification", "The new family line is awaiting first-use verification.", "normal", "awaiting-member", at(10, 9, 15), at(10, 9, 35), "Grace Njeri", "Linked Accounts Desk", "whatsapp", ["SUP-ATT-008"], "LNK-MPS-043"),
  ticket("WM-SUP-2026-0175", "sos-fund", "SOS claim balance after clinic", "Please confirm the balance after the Riyadh clinic claim.", "normal", "resolved", at(9, 16, 0), at(9, 16, 20), "Salim Bakari", "SOS Ops · Riyadh Desk", "whatsapp", ["SUP-ATT-007"], "WM-SOS-2026-00109"),
  ticket("WM-SUP-2026-0174", "wallet-virtual", "Salary redirect start date", "My employer changed payroll dates. When will salary redirect take effect?", "normal", "pending-finance", at(7, 10, 12), at(8, 8, 15), "Wanjiku Mwangi", "Finance Officer · salary desk", "email", ["SUP-ATT-001"], "WM-VAC-000123"),
  ticket("WM-SUP-2026-0173", "security", "Wallet PIN reset while abroad", "I need help completing PIN rotation with 2FA from Riyadh.", "urgent", "resolved", at(6, 20, 10), at(6, 20, 35), "Amani Wanjiku", "Security & Compliance", "whatsapp", [], "PIN-ROT-0041"),
  ticket("WM-SUP-2026-0172", "repayment", "Early-clear bonus calculation", "Please calculate the settlement figure if I clear the cover loan this month.", "normal", "closed", at(4, 12, 0), at(4, 14, 30), "Wanjiku Mwangi", "Finance Officer · loans", "inapp", ["SUP-ATT-004"], "WM-LON-2025-00123"),
  ticket("WM-SUP-2026-0171", "statement", "Missing October bank credit", "One Equity credit is missing from the October virtual-account statement.", "high", "resolved", at(3, 9, 10), at(3, 15, 45), "Amani Ochieng", "Treasury Reconciliation", "email", ["SUP-ATT-008"], "WM-STM-2026-0106"),
  ticket("WM-SUP-2026-0170", "linked-account", "NCBA payout co-sign status", "Please confirm the Finance co-sign for my NCBA payout destination.", "normal", "closed", at(2, 10, 55), at(2, 15, 10), "WORKMO Finance", "Payout Controls", "inapp", ["SUP-ATT-008"], "VER-LNK-0409"),
];

export const supportFaqs: SupportFaq[] = [
  { id: "FAQ-01", topic: "repayment", question: "When is my instalment collected?", answer: "Your fixed instalment is collected on the schedule date at 07:00 EAT. Your current channel and next date are shown in F-3 Repayment.", relatedTo: "/finance/repayment", helpful: 48 },
  { id: "FAQ-02", topic: "repayment", question: "Can I repay early without a penalty?", answer: "Yes. Request an early-clear figure first. Any applicable bonus is shown before you confirm; no payment is taken by reading the guide.", relatedTo: "/finance/repayment", helpful: 37 },
  { id: "FAQ-03", topic: "wallet", question: "Why is part of my wallet unavailable?", answer: "The loan guard protects your next instalment and any required minimum balance. Available balance is shown after those protections.", relatedTo: "/finance/wallet", helpful: 62 },
  { id: "FAQ-04", topic: "wallet", question: "How long does an Equity Virtual Account credit take?", answer: "Salary credits usually appear after the partner-bank batch posts. If a credit is missing, open a ticket with the value date and employer reference.", relatedTo: "/finance/account", helpful: 29 },
  { id: "FAQ-05", topic: "advances", question: "Who qualifies for a salary advance?", answer: "Eligibility uses salary consistency, repayment history and current obligations. Your available amount and 1–3 month terms appear in F-5.", relatedTo: "/finance/advances", helpful: 34 },
  { id: "FAQ-06", topic: "statements", question: "What does broker-verified mean?", answer: "Those statement lines were matched against available M-Pesa or bank history. The HMAC signature lets you verify the exported record.", relatedTo: "/finance/statements", helpful: 41 },
  { id: "FAQ-07", topic: "sos-fund", question: "Does my SOS balance limit emergency help?", answer: "Your tier sets coverage and response targets. The pooled SOS reserve can cover verified costs above your personal balance up to the tier cap.", relatedTo: "/finance/sos-fund", helpful: 56 },
  { id: "FAQ-08", topic: "linked-accounts", question: "Why is a new payout account on hold?", answer: "New destinations have a 24-hour cooling period. First use may also need Finance co-sign before money can move.", relatedTo: "/finance/linked", helpful: 45 },
  { id: "FAQ-09", topic: "linked-accounts", question: "Can I change my repayment account?", answer: "Yes, through an admin-gated request. Your PIN, OTP and a reason are required so collections cannot be silently redirected.", relatedTo: "/finance/settings", helpful: 52 },
  { id: "FAQ-10", topic: "repayment", question: "What happens if a collection fails?", answer: "You receive an alert with the failure reason and grace period. Do not pay twice; check the transaction status or dispute the specific reference.", relatedTo: "/finance/notifications", helpful: 39 },
];

export const supportGuides: SupportGuide[] = [
  {
    id: "GUIDE-REPAY",
    title: "How repayment works",
    summary: "Understand instalments, collection channels and grace.",
    duration: "4 min",
    topic: "repayment",
    icon: "bi-calendar2-check",
    relatedTo: "/finance/repayment",
    relatedLabel: "Open repayment",
    steps: [
      { title: "Check the schedule", detail: "Open F-3 and confirm the amount, due date and model for each active loan." },
      { title: "Confirm collection channel", detail: "The locked auto-collect channel is shown before the due date." },
      { title: "Watch for confirmation", detail: "A received notification and ledger reference appear when the instalment posts." },
      { title: "Use grace correctly", detail: "If collection fails, contact finance before making a second manual payment." },
    ],
  },
  {
    id: "GUIDE-EARLY",
    title: "How to repay early",
    summary: "Request a settlement figure and clear safely.",
    duration: "3 min",
    topic: "repayment",
    icon: "bi-cash-coin",
    relatedTo: "/finance/repayment",
    relatedLabel: "Review settlement",
    steps: [
      { title: "Request the figure", detail: "Ask finance for the current principal, accrued interest and any early-clear bonus." },
      { title: "Check the expiry", detail: "Settlement figures are time-limited because interest continues to accrue." },
      { title: "Choose one source", detail: "Pay once from your wallet or virtual account and keep the receipt." },
      { title: "Confirm loan-free status", detail: "Wait for the settled status before closing the loan record." },
    ],
  },
  {
    id: "GUIDE-STATEMENT",
    title: "How to read a statement",
    summary: "Opening, money in, money out, fees and closing.",
    duration: "5 min",
    topic: "statements",
    icon: "bi-file-earmark-text",
    relatedTo: "/finance/statements",
    relatedLabel: "Open statements",
    steps: [
      { title: "Start with opening balance", detail: "This should match the previous period's closing balance." },
      { title: "Reconcile each section", detail: "Deposits increase the balance; withdrawals, repayments and fees reduce it." },
      { title: "Check closing balance", detail: "Opening + deposits − withdrawals − repayments − fees = closing." },
      { title: "Verify the signature", detail: "Use the statement HMAC to confirm the exported record was not changed." },
    ],
  },
  {
    id: "GUIDE-SALARY",
    title: "How to set up salary redirect",
    summary: "Route payroll into your Equity Virtual Account.",
    duration: "6 min",
    topic: "wallet",
    icon: "bi-bank",
    relatedTo: "/finance/account",
    relatedLabel: "Open virtual account",
    steps: [
      { title: "Copy account details", detail: "Use the bank name, account name and masked account reference from F-4." },
      { title: "Give payroll the instruction", detail: "Ask your employer to pay into that account from the agreed salary date." },
      { title: "Keep the confirmation", detail: "Save the payroll acknowledgement or redirect form with your records." },
      { title: "Check the first credit", detail: "Confirm the value date and reference, then raise a ticket if anything is missing." },
    ],
  },
];

export const supportTransactions: SupportTransaction[] = [
  { id: "WM-TXN-2026-01845", date: at(11, 9, 19), label: "M-Pesa withdrawal · +254 712 ••• 980", amountKes: 6_500, channel: "M-Pesa B2C", status: "settled" },
  { id: "WM-TXN-2026-01844", date: at(10, 15, 44), label: "Equity EFT · account ••••4190", amountKes: 15_000, channel: "Bank EFT", status: "processing" },
  { id: "WM-TXN-2026-01842", date: at(10, 10, 12), label: "M-Pesa withdrawal · awaiting submit", amountKes: 4_500, channel: "M-Pesa B2C", status: "processing" },
  { id: "WM-TXN-2026-01839", date: at(9, 16, 26), label: "Co-op Bank · account ••••9881", amountKes: 8_000, channel: "Bank EFT", status: "settled" },
  { id: "WM-TXN-2026-01834", date: at(8, 12, 2), label: "Airtel Money · Rehema Milimo", amountKes: 3_200, channel: "Airtel Money", status: "processing" },
  { id: "WM-TXN-2026-01830", date: at(7, 17, 21), label: "M-Pesa destination validation", amountKes: 5_000, channel: "M-Pesa B2C", status: "failed" },
  { id: "WM-TXN-2026-01822", date: at(6, 11, 8), label: "KCB Bank · account ••••5225", amountKes: 12_000, channel: "Bank EFT", status: "settled" },
  { id: "WM-TXN-2026-01818", date: at(5, 9, 41), label: "Journey Savings reversal", amountKes: 2_500, channel: "WORKMO ledger", status: "reversed" },
  { id: "WM-TXN-2026-01816", date: at(4, 15, 52), label: "Airtel data bundle", amountKes: 750, channel: "Airtel Money", status: "reversed" },
  { id: "WM-TXN-2026-01812", date: at(4, 14, 15), label: "WORKMO internal wallet transfer", amountKes: 1_500, channel: "Internal ledger", status: "settled" },
];

export const supportAudit: SupportAuditEvent[] = [
  { id: "AUD-SUP-6201", at: at(11, 9, 40), actor: "Wanjiku Mwangi", action: "Member reply requested", detail: "Restructure request needs a reason and proposed date", ref: "WM-SUP-2026-0180", tone: "gold" },
  { id: "AUD-SUP-6200", at: at(11, 9, 20), actor: "Oscar Kipkania", action: "Receipt attached", detail: "Withdrawal receipt linked to the open ticket", ref: "SUP-ATT-002", tone: "blue" },
  { id: "AUD-SUP-6199", at: at(11, 7, 30), actor: "Amani Ochieng", action: "Ticket prioritised", detail: "Pending Equity EFT assigned to Treasury", ref: "WM-SUP-2026-0179", tone: "red" },
  { id: "AUD-SUP-6198", at: at(10, 18, 20), actor: "WORKMO support", action: "Ticket resolved", detail: "Statement signature verified locally", ref: "WM-SUP-2026-0178", tone: "green" },
  { id: "AUD-SUP-6197", at: at(9, 16, 20), actor: "Salim Bakari", action: "SOS balance confirmed", detail: "Claim and remaining fund balance shared", ref: "WM-SUP-2026-0175", tone: "green" },
  { id: "AUD-SUP-6196", at: at(9, 11, 45), actor: "Grace Njeri", action: "Dispute escalated", detail: "Duplicate Airtel charge sent to rail team", ref: "WM-SUP-2026-0181", tone: "red" },
  { id: "AUD-SUP-6195", at: at(8, 14, 25), actor: "Peter Kariuki", action: "Eligibility letter shared", detail: "Advance settlement account confirmed", ref: "SUP-ATT-006", tone: "blue" },
  { id: "AUD-SUP-6194", at: at(6, 20, 35), actor: "Amani Wanjiku", action: "Security case resolved", detail: "PIN rotation completed with 2FA", ref: "WM-SUP-2026-0173", tone: "green" },
  { id: "AUD-SUP-6193", at: at(4, 14, 30), actor: "Wanjiku Mwangi", action: "Settlement figure issued", detail: "Early-clear calculation shared with member", ref: "WM-SUP-2026-0172", tone: "blue" },
  { id: "AUD-SUP-6192", at: at(3, 15, 45), actor: "Amani Ochieng", action: "Reconciliation corrected", detail: "October bank credit matched and statement reissued", ref: "WM-SUP-2026-0171", tone: "green" },
];

export const initialSupportDashboard: SupportDashboardData = {
  summary: { open: 3, awaitingFinance: 3, resolvedMonth: 6, medianFirstResponseHours: 1.4, updatedAt: at(11, 9, 40) },
  tickets: supportTickets,
  faqs: supportFaqs,
  guides: supportGuides,
  transactions: supportTransactions,
  attachments: supportAttachments,
  audit: supportAudit,
};
