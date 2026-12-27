import type {
  CommsAuditEvent,
  CommsBroadcast,
  CommsChannelPreference,
  CommsDashboardData,
  CommsMessage,
  CommsQuickAction,
  CommsThread,
} from "@/finance-dashboard/types/finance";

const at = (day: number, hour: number, minute: number) =>
  `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`;

const msg = (
  id: string,
  threadId: string,
  direction: CommsMessage["direction"],
  author: string,
  body: string,
  atValue: string,
  channel: CommsMessage["channel"],
  read: boolean,
  attachments?: CommsMessage["attachments"],
): CommsMessage => ({ id, threadId, direction, author, body, at: atValue, channel, read, attachments });

export const commsThreads: CommsThread[] = [
  {
    id: "THR-FO-001",
    kind: "finance-officer",
    title: "Repayment schedule · Dec",
    participant: "Wanjiku Mwangi",
    participantRole: "Finance Officer · Nairobi HQ",
    channel: "whatsapp",
    unread: 2,
    lastPreview: "Start the restructure from F-3 and I will co-sign the same day.",
    lastAt: at(11, 9, 40),
    escalated: false,
    messages: [
      msg("MSG-4011", "THR-FO-001", "in", "Wanjiku Mwangi", "Habari Oscar. Your November repayment of KES 15,000 from Equity ••••4190 posted cleanly on 5 Nov.", at(6, 8, 12), "whatsapp", true),
      msg("MSG-4012", "THR-FO-001", "out", "Oscar Kipkania", "Asante. I want to confirm the December collection date before I travel.", at(6, 8, 31), "inapp", true),
      msg("MSG-4013", "THR-FO-001", "in", "Wanjiku Mwangi", "14 Dec 2026 at 07:00 EAT. Grace runs to 19 Dec with no penalty on the fixed model.", at(6, 8, 34), "whatsapp", true),
      msg("MSG-4014", "THR-FO-001", "in", "Wanjiku Mwangi", "Updated schedule attached for your records.", at(6, 8, 35), "whatsapp", true, [{ id: "ATT-101", name: "WM-LON-2025-00123-schedule.pdf", kind: "schedule", sizeKb: 214, ref: "WM-LON-2025-00123" }]),
      msg("MSG-4015", "THR-FO-001", "out", "Oscar Kipkania", "Received. Can the December instalment move to the 20th instead?", at(11, 8, 2), "inapp", false),
      msg("MSG-4016", "THR-FO-001", "in", "Wanjiku Mwangi", "A date move needs a restructure request. Start it from F-3 and I will co-sign the same day.", at(11, 9, 40), "whatsapp", false),
    ],
  },
  {
    id: "THR-TS-002",
    kind: "treasury",
    title: "Settlement reconciliation",
    participant: "WORKMO Treasury Desk",
    participantRole: "Settlements · double-entry ledger",
    channel: "inapp",
    unread: 0,
    lastPreview: "Ledger balanced. No exception on your December entries.",
    lastAt: at(10, 16, 5),
    escalated: false,
    messages: [
      msg("MSG-4021", "THR-TS-002", "in", "Treasury Desk", "Daily reconciliation for 10 Dec closed with 24 wallet entries and 3 bank entries.", at(10, 15, 40), "inapp", true),
      msg("MSG-4022", "THR-TS-002", "out", "Oscar Kipkania", "Was my withdrawal WM-TXN-2026-01845 matched?", at(10, 15, 58), "inapp", true),
      msg("MSG-4023", "THR-TS-002", "in", "Treasury Desk", "Yes — WM-LED-007118 balanced against the M-Pesa B2C callback. Ledger balanced, no exception.", at(10, 16, 5), "inapp", true),
    ],
  },
  {
    id: "THR-SU-003",
    kind: "support",
    title: "Disputed airtime charge",
    participant: "Grace Njeri",
    participantRole: "Finance Support · WhatsApp desk",
    channel: "whatsapp",
    unread: 1,
    lastPreview: "I have raised the reversal with the rail team — expect an answer by 13 Dec.",
    lastAt: at(9, 11, 45),
    escalated: true,
    messages: [
      msg("MSG-4031", "THR-SU-003", "out", "Oscar Kipkania", "I was billed KES 750 twice on 4 Dec for the Airtel data bundle.", at(5, 9, 20), "whatsapp", true),
      msg("MSG-4032", "THR-SU-003", "in", "Grace Njeri", "I can see SIM-PAY-03J776 and a duplicate. Sharing the receipt for your records.", at(5, 9, 44), "whatsapp", true, [{ id: "ATT-102", name: "WM-TXN-2026-01816-receipt.pdf", kind: "receipt", sizeKb: 96, ref: "WM-TXN-2026-01816" }]),
      msg("MSG-4033", "THR-SU-003", "in", "Grace Njeri", "I have raised the reversal with the rail team — expect an answer by 13 Dec.", at(9, 11, 45), "whatsapp", false),
    ],
  },
  {
    id: "THR-RR-004",
    kind: "repayment-reminders",
    title: "Automated repayment reminders",
    participant: "Repayment Bot",
    participantRole: "Automated · inapp + SMS",
    channel: "sms",
    unread: 3,
    lastPreview: "Reminder: KES 15,000 due 14 Dec 2026. Balance after: KES 137,750.",
    lastAt: at(11, 6, 0),
    escalated: false,
    messages: [
      msg("MSG-4041", "THR-RR-004", "in", "Repayment Bot", "Reminder: KES 15,000 due 14 Dec 2026. Balance after: KES 137,750.", at(1, 6, 0), "sms", false),
      msg("MSG-4042", "THR-RR-004", "in", "Repayment Bot", "Your SOS contribution of KES 1,500 posted on 1 Dec. Fund balance KES 84,600.", at(1, 6, 5), "inapp", false),
      msg("MSG-4043", "THR-RR-004", "in", "Repayment Bot", "3 days to instalment. Reply PAUSE to hold reminders while abroad.", at(11, 6, 0), "sms", false),
    ],
  },
  {
    id: "THR-AO-005",
    kind: "advance-officer",
    title: "Advance eligibility review",
    participant: "Peter Kariuki",
    participantRole: "Advance Officer · Gulf corridor",
    channel: "inapp",
    unread: 1,
    lastPreview: "You now qualify for KES 25,000 over 3 months at 0% fee.",
    lastAt: at(8, 14, 20),
    escalated: false,
    messages: [
      msg("MSG-4051", "THR-AO-005", "in", "Peter Kariuki", "Your 9 clean months and salary consistency clear you for the standard tier.", at(8, 14, 10), "inapp", true),
      msg("MSG-4052", "THR-AO-005", "out", "Oscar Kipkania", "What is the largest amount I can take right now?", at(8, 14, 15), "inapp", true),
      msg("MSG-4053", "THR-AO-005", "in", "Peter Kariuki", "You now qualify for KES 25,000 over 3 months at 0% fee. Start from F-5.", at(8, 14, 20), "inapp", false),
    ],
  },
  {
    id: "THR-TE-006",
    kind: "treasury",
    title: "Archive · Q3 wallet reconciliation",
    participant: "Amani Ochieng",
    participantRole: "Treasury Escalations",
    channel: "email",
    unread: 0,
    lastPreview: "Q3 closed. All 84 wallet transactions reconciled.",
    lastAt: at(3, 11, 37),
    escalated: false,
    messages: [
      msg("MSG-4061", "THR-TE-006", "in", "Amani Ochieng", "Q3 closed with 84 wallet transactions reconciled and zero drift.", at(3, 11, 30), "email", true),
      msg("MSG-4062", "THR-TE-006", "out", "Oscar Kipkania", "Thank you. Please archive this thread.", at(3, 11, 35), "email", true),
      msg("MSG-4063", "THR-TE-006", "in", "Amani Ochieng", "Archived. Reopen any time from F-13 search.", at(3, 11, 37), "email", true),
    ],
  },
];

export const commsBroadcasts: CommsBroadcast[] = [
  { id: "BRD-2026-118", kind: "payment-due", title: "Instalment due · 14 Dec", body: "KES 15,000 will be collected from Equity ••••4190 on 14 Dec 2026 at 07:00 EAT. Grace to 19 Dec.", sentAt: at(11, 6, 0), channels: ["inapp", "sms"], audience: "Repaying members · fixed model", actionable: { label: "Open repayment plan", overlay: "loan" }, acknowledged: false },
  { id: "BRD-2026-117", kind: "statement-ready", title: "November statement ready", body: "Your wallet and virtual-account statements for November are signed and ready to download.", sentAt: at(10, 18, 2), channels: ["inapp", "email"], audience: "All members", actionable: { label: "Open statements", overlay: "statement" }, acknowledged: false },
  { id: "BRD-2026-116", kind: "advance-eligible", title: "Advance limit raised", body: "You now qualify for KES 25,000 over 3 months at 0% fee after 9 clean repayment months.", sentAt: at(8, 14, 20), channels: ["inapp"], audience: "Eligible members · Gulf corridor", actionable: { label: "Open advances", overlay: "advance" }, acknowledged: false },
  { id: "BRD-2026-115", kind: "rate-change", title: "Interest rate update", body: "Total Cover loans move from 12% to 11.5% p.a. from 1 Jan 2027. Existing schedules are unaffected.", sentAt: at(7, 9, 15), channels: ["inapp", "email"], audience: "All financed members", actionable: { label: "Review settings", overlay: "rate" }, acknowledged: true },
  { id: "BRD-2026-114", kind: "payment-due", title: "SOS contribution posted", body: "KES 1,500 contribution posted 1 Dec. Fund balance KES 84,600 — Full Repatriation tier active.", sentAt: at(1, 8, 2), channels: ["inapp", "whatsapp"], audience: "SOS enrolled members", actionable: null, acknowledged: true },
  { id: "BRD-2026-113", kind: "statement-ready", title: "Loan statement signed", body: "Statement WM-STM-2026-0109 for WM-LON-2025-00123 carries a verified HMAC signature.", sentAt: at(9, 12, 14), channels: ["email"], audience: "Members with active loans", actionable: { label: "Open statements", overlay: "statement" }, acknowledged: true },
  { id: "BRD-2026-112", kind: "advance-eligible", title: "Advance officer assigned", body: "Peter Kariuki is your advance officer for the Gulf corridor. Message him from this page.", sentAt: at(6, 11, 0), channels: ["inapp"], audience: "Newly eligible members", actionable: { label: "Open advances", overlay: "advance" }, acknowledged: true },
  { id: "BRD-2026-111", kind: "rate-change", title: "Bank EFT fee update", body: "PesaLink transfers to Co-operative Bank now settle in 2 business hours instead of 4.", sentAt: at(5, 10, 30), channels: ["inapp", "sms"], audience: "Members using bank payouts", actionable: { label: "Review settings", overlay: "rate" }, acknowledged: true },
  { id: "BRD-2026-110", kind: "payment-due", title: "Second instalment · local cover", body: "KES 15,000 due 5 Jan 2027 for WM-LON-2026-00241 (Mombasa Port Logistics).", sentAt: at(4, 8, 0), channels: ["sms"], audience: "Local first-month-cover members", actionable: { label: "Open repayment plan", overlay: "loan" }, acknowledged: true },
  { id: "BRD-2026-109", kind: "statement-ready", title: "Q3 wallet statement archived", body: "The Q3 statement is archived with 84 reconciled transactions and an HMAC footer.", sentAt: at(3, 11, 37), channels: ["email"], audience: "All members", actionable: { label: "Open statements", overlay: "statement" }, acknowledged: true },
];

export const commsQuickActions: CommsQuickAction[] = [
  { id: "QA-1", label: "Ask about my loan", icon: "bi-cash-stack", threadKind: "finance-officer", template: "Please confirm my next instalment amount, date and remaining balance.", tone: "blue" },
  { id: "QA-2", label: "Request advance", icon: "bi-cash-coin", threadKind: "advance-officer", template: "I would like to request a salary advance. Please confirm my eligibility and terms.", tone: "green" },
  { id: "QA-3", label: "Dispute a transaction", icon: "bi-shield-exclamation", threadKind: "support", template: "I want to dispute a transaction on my wallet. Reference: ", tone: "crimson" },
  { id: "QA-4", label: "Restructure repayment", icon: "bi-calendar2-check", threadKind: "finance-officer", template: "I need to restructure my repayment schedule because ", tone: "gold" },
];

export const commsAttachments: Array<{ id: string; name: string; kind: NonNullable<CommsMessage["attachments"]>[number]["kind"]; sizeKb: number; ref: string; threadId: string; sharedAt: string; byMe: boolean }> = [
  { id: "ATT-101", name: "WM-LON-2025-00123-schedule.pdf", kind: "schedule", sizeKb: 214, ref: "WM-LON-2025-00123", threadId: "THR-FO-001", sharedAt: at(6, 8, 35), byMe: false },
  { id: "ATT-102", name: "WM-TXN-2026-01816-receipt.pdf", kind: "receipt", sizeKb: 96, ref: "WM-TXN-2026-01816", threadId: "THR-SU-003", sharedAt: at(5, 9, 44), byMe: false },
  { id: "ATT-103", name: "WM-STM-2026-0111-wallet-nov.pdf", kind: "statement", sizeKb: 342, ref: "WM-STM-2026-0111", threadId: "THR-TS-002", sharedAt: at(10, 18, 10), byMe: false },
  { id: "ATT-104", name: "WM-STM-2026-0109-loan-nov.pdf", kind: "statement", sizeKb: 188, ref: "WM-STM-2026-0109", threadId: "THR-RR-004", sharedAt: at(9, 12, 20), byMe: false },
  { id: "ATT-105", name: "advance-eligibility-letter.pdf", kind: "policy", sizeKb: 74, ref: "WM-ADV-2026-00087", threadId: "THR-AO-005", sharedAt: at(8, 14, 25), byMe: false },
  { id: "ATT-106", name: "SOS-certificate-00081.pdf", kind: "policy", sizeKb: 122, ref: "WM-SOS-CERT-00081", threadId: "THR-RR-004", sharedAt: at(2, 9, 5), byMe: true },
  { id: "ATT-107", name: "WM-TXN-2026-01845-receipt.pdf", kind: "receipt", sizeKb: 88, ref: "WM-TXN-2026-01845", threadId: "THR-TS-002", sharedAt: at(11, 9, 20), byMe: true },
  { id: "ATT-108", name: "q3-wallet-reconciliation.csv", kind: "statement", sizeKb: 56, ref: "BATCH-2026-11", threadId: "THR-TE-006", sharedAt: at(3, 11, 32), byMe: false },
  { id: "ATT-109", name: "WM-STM-2026-0107-wallet-oct.pdf", kind: "statement", sizeKb: 310, ref: "WM-STM-2026-0107", threadId: "THR-FO-001", sharedAt: at(7, 10, 12), byMe: false },
  { id: "ATT-110", name: "restructure-request-draft.pdf", kind: "policy", sizeKb: 68, ref: "WM-LON-2025-00123", threadId: "THR-FO-001", sharedAt: at(11, 8, 5), byMe: true },
];

export const commsPreferences: CommsChannelPreference[] = [
  { id: "PREF-1", topic: "Repayments & instalments", primary: "whatsapp", fallback: "sms", quietHours: false, note: "Money-in reminders are never muted." },
  { id: "PREF-2", topic: "Statements & records", primary: "email", fallback: "inapp", quietHours: true, note: "Batched once per statement cycle." },
  { id: "PREF-3", topic: "Advances & eligibility", primary: "inapp", fallback: "sms", quietHours: false, note: "Officer replies arrive in-app first." },
  { id: "PREF-4", topic: "Rate & fee changes", primary: "email", fallback: "inapp", quietHours: true, note: "Policy updates only, no marketing." },
  { id: "PREF-5", topic: "SOS & emergencies", primary: "whatsapp", fallback: "sms", quietHours: false, note: "All channels fire regardless of preference." },
];

export const commsAudit: CommsAuditEvent[] = [
  { id: "AUD-CM-8101", at: at(11, 9, 40), actor: "Wanjiku Mwangi", action: "Message received", detail: "Restructure guidance on THR-FO-001", ref: "MSG-4016", tone: "blue" },
  { id: "AUD-CM-8100", at: at(10, 18, 2), actor: "WORKMO finance", action: "Broadcast sent", detail: "November statements ready · inapp + email", ref: "BRD-2026-117", tone: "green" },
  { id: "AUD-CM-8099", at: at(9, 11, 45), actor: "Grace Njeri", action: "Escalation opened", detail: "Duplicate Airtel charge raised to rail team", ref: "THR-SU-003", tone: "crimson" },
  { id: "AUD-CM-8098", at: at(8, 14, 20), actor: "Peter Kariuki", action: "Eligibility confirmed", detail: "KES 25,000 advance at 0% fee", ref: "MSG-4053", tone: "green" },
  { id: "AUD-CM-8097", at: at(7, 9, 15), actor: "WORKMO compliance", action: "Policy broadcast", detail: "Interest rate update · 12% → 11.5% p.a.", ref: "BRD-2026-115", tone: "gold" },
  { id: "AUD-CM-8096", at: at(5, 9, 44), actor: "Grace Njeri", action: "Attachment shared", detail: "Receipt for disputed transaction", ref: "ATT-102", tone: "blue" },
  { id: "AUD-CM-8095", at: at(3, 11, 37), actor: "Oscar Kipkania", action: "Thread archived", detail: "Q3 wallet reconciliation closed", ref: "THR-TE-006", tone: "gold" },
  { id: "AUD-CM-8094", at: at(2, 9, 5), actor: "Oscar Kipkania", action: "Attachment shared", detail: "SOS certificate uploaded", ref: "ATT-106", tone: "blue" },
  { id: "AUD-CM-8093", at: at(1, 6, 5), actor: "Repayment Bot", action: "Automated reminder", detail: "SOS contribution confirmation", ref: "MSG-4042", tone: "blue" },
  { id: "AUD-CM-8092", at: at(1, 7, 0), actor: "Oscar Kipkania", action: "Preference updated", detail: "Statements moved to email primary", ref: "PREF-2", tone: "gold" },
];

export const initialCommsDashboard: CommsDashboardData = {
  summary: {
    openThreads: 5,
    unreadTotal: 7,
    broadcastsMonth: 10,
    attachmentsShared: 10,
    updatedAt: at(11, 9, 40),
  },
  threads: commsThreads,
  broadcasts: commsBroadcasts,
  quickActions: commsQuickActions,
  attachments: commsAttachments,
  preferences: commsPreferences,
  audit: commsAudit,
};
