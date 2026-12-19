// src/data/mockComms.ts — R-7 Communications datasets (≥10 realistic Kenyan records each, EAT timestamps)
import type {
  CommAttachment,
  CommBroadcast,
  CommCategory,
  CommChannel,
  CommChannelPrefs,
  CommMessage,
  CommTemplate,
  CommThread,
} from "../types/workmo";

const att = (name: string, sizeLabel: string, kind: CommAttachment["kind"]): CommAttachment => ({
  id: `att-${name.replace(/\W+/g, "-").toLowerCase()}`,
  name,
  sizeLabel,
  kind,
});

const msg = (
  id: string,
  direction: CommMessage["direction"],
  body: string,
  at: string,
  channel: CommChannel,
  status: CommMessage["status"],
  attachments?: CommAttachment[],
  ref?: string
): CommMessage => ({ id, direction, body, at, channel, status, attachments, ref });

export const ATTACHMENT_LIBRARY: (CommAttachment & { description: string })[] = [
  { ...att("WORKMO-Field-Poster-A4.pdf", "1.4 MB", "pdf"), description: "Print-ready A4 field poster with your QR slot and WM-REF code." },
  { ...att("Gulf-Eligibility-Cheatsheet.pdf", "210 KB", "pdf"), description: "Gulf age bands, required documents (GAMCA medical, police clearance) and typical timelines." },
  { ...att("Total-Cover-Explainer.pdf", "320 KB", "pdf"), description: "Plain-language explainer of the Total Cover contract: what WORKMO finances and when repayment starts." },
  { ...att("KCB-Statement-Feb-2026.pdf", "88 KB", "pdf"), description: "Account-holder bank statement used for payment-detail change requests (name must match National ID)." },
  { ...att("Kisumu-Drive-Attendance.xlsx", "46 KB", "sheet"), description: "Attendance sheet from the Kondele recruitment briefing (names + consented phone numbers only)." },
  { ...att("National-ID-Upload-Guide.png", "540 KB", "image"), description: "Step-by-step screenshot guide showing recruits how to upload their National ID inside WORKMO." },
];

export const QUICK_REPLIES: Record<CommCategory, string[]> = {
  recruit: [
    "Habari! Just checking in on your WORKMO documents.",
    "Please upload your National ID in the app — we never take cash fees.",
    "Good news — your application moved to the next stage!",
    "When is a good time for a quick call today?",
  ],
  support: [
    "Thanks — please share the ticket reference.",
    "I have attached the requested bank statement.",
    "Please escalate this to Compliance.",
  ],
  finance: [
    "Please confirm the M-Pesa receipt for UAT28X9SIM.",
    "Can you share my KRA withholding-tax stub?",
    "When is the next monthly payout batch?",
  ],
  broadcast: ["Acknowledged — thanks!", "Please share the recruitment kit link again."],
};

export const MOCK_THREADS: CommThread[] = [
  {
    id: "WM-THR-0001",
    category: "recruit",
    subject: "Heavy Truck Driver (Riyadh) — onboarding check",
    participantName: "Brian Otieno Ochieng",
    participantRole: "Recruit · Solid",
    participantRef: "WM-LEAD-0001",
    leadId: "WM-LEAD-0001",
    phone: "+254712345601",
    channel: "whatsapp",
    unread: 2,
    pinned: true,
    archived: false,
    lastAt: "2026-03-02T08:42:00+03:00",
    messages: [
      msg("m-0001-1", "outbound", "Habari Brian! Congratulations on being confirmed solid in Riyadh. How is the first week?", "2026-03-01T17:20:00+03:00", "whatsapp", "read-sim", undefined, "WA-SIM-0001"),
      msg("m-0001-2", "inbound", "Asante sana! The accommodation is good and the employer paid the first transport allowance.", "2026-03-02T08:30:00+03:00", "whatsapp", "received"),
      msg("m-0001-3", "inbound", "Nina wenzangu wawili wa Kondele wanataka kazi ya udereva. Can you send them the link? 🙏", "2026-03-02T08:42:00+03:00", "whatsapp", "received"),
    ],
  },
  {
    id: "WM-THR-0002",
    category: "recruit",
    subject: "Hotel Front Desk (Abu Dhabi) — National ID upload",
    participantName: "Salma Juma Bakari",
    participantRole: "Recruit · New",
    participantRef: "WM-LEAD-0009",
    leadId: "WM-LEAD-0009",
    phone: "+254705667709",
    channel: "whatsapp",
    unread: 1,
    pinned: false,
    archived: false,
    lastAt: "2026-03-02T07:55:00+03:00",
    messages: [
      msg("m-0002-1", "outbound", "Habari Salma, karibu WORKMO! Please upload your National ID to start verification: workmo.co.ke/apply", "2026-02-27T11:08:00+03:00", "whatsapp", "delivered-sim", [att("National-ID-Upload-Guide.png", "540 KB", "image")], "WA-SIM-0002"),
      msg("m-0002-2", "inbound", "Nimeona. Network ni mbaya Kilifi, nitajaribu jioni.", "2026-03-02T07:55:00+03:00", "whatsapp", "received"),
    ],
  },
  {
    id: "WM-THR-0003",
    category: "recruit",
    subject: "Branch Retail Supervisor — guarantor check",
    participantName: "Mercy Nyambura Mwangi",
    participantRole: "Recruit · Active",
    participantRef: "WM-LEAD-0007",
    leadId: "WM-LEAD-0007",
    phone: "+254757889907",
    channel: "sms",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-28T14:10:00+03:00",
    messages: [
      msg("m-0003-1", "outbound", "Hi Mercy, your guarantor must confirm by 28 Feb for the Local First-Month Cover. Reply YES once done.", "2026-02-28T09:00:00+03:00", "sms", "delivered-sim", undefined, "SMS-SIM-0003"),
      msg("m-0003-2", "inbound", "YES — guarantor (my uncle in Nyeri) has confirmed.", "2026-02-28T14:10:00+03:00", "sms", "received"),
    ],
  },
  {
    id: "WM-THR-0004",
    category: "recruit",
    subject: "Site Electrician (Doha) — NITA certificate",
    participantName: "Dennis Barasa Wafula",
    participantRole: "Recruit · Pending",
    participantRef: "WM-LEAD-0008",
    leadId: "WM-LEAD-0008",
    phone: "+254728990008",
    channel: "sms",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-25T16:10:00+03:00",
    messages: [
      msg("m-0004-1", "outbound", "Dennis, please upload your NITA Grade II certificate — verification is waiting on it.", "2026-02-25T16:10:00+03:00", "sms", "queued-sim", undefined, "SMS-SIM-0004"),
    ],
  },
  {
    id: "WM-THR-0005",
    category: "recruit",
    subject: "Hospitality Steward (Dubai) — visa batch",
    participantName: "Hamza Hassan Abdullahi",
    participantRole: "Recruit · Onboarded",
    participantRef: "WM-LEAD-0003",
    leadId: "WM-LEAD-0003",
    phone: "+254700112203",
    channel: "whatsapp",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-26T10:30:00+03:00",
    messages: [
      msg("m-0005-1", "outbound", "Hamza, visa stamping batch departs 04 Mar. Keep your Safaricom line active.", "2026-02-26T10:30:00+03:00", "whatsapp", "read-sim", undefined, "WA-SIM-0005"),
      msg("m-0005-2", "inbound", "Sawa, nimeelewa. Asante kwa ufuatiliaji.", "2026-02-26T11:02:00+03:00", "whatsapp", "received"),
    ],
  },
  {
    id: "WM-THR-0006",
    category: "support",
    subject: "Payment-details change request WM-CR-2026-4417",
    participantName: "WORKMO Support Desk",
    participantRole: "Support · Nairobi HQ",
    participantRef: "WM-SUP-DESK",
    channel: "inapp",
    unread: 1,
    pinned: true,
    archived: false,
    lastAt: "2026-03-01T15:20:00+03:00",
    messages: [
      msg("m-0006-1", "outbound", "Please review my change request for the KCB account — new SIM line after replacement.", "2026-02-28T10:05:00+03:00", "inapp", "read-sim", [att("KCB-Statement-Feb-2026.pdf", "88 KB", "pdf")], "WM-CR-2026-4417"),
      msg("m-0006-2", "system", "Ticket WM-TKT-2026-5120 created · SLA 24h · routed to Compliance (AD-12).", "2026-02-28T10:06:00+03:00", "inapp", "logged"),
      msg("m-0006-3", "inbound", "Hello Nadia, the account name on the statement matches your ID. Compliance co-sign is pending — your old M-Pesa line stays active until approval.", "2026-03-01T15:20:00+03:00", "inapp", "received"),
    ],
  },
  {
    id: "WM-THR-0007",
    category: "support",
    subject: "Verification: Canada food-processing referee",
    participantName: "Verification Desk",
    participantRole: "Verification Team",
    participantRef: "WM-VER-DESK",
    channel: "inapp",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-24T13:40:00+03:00",
    messages: [
      msg("m-0007-1", "inbound", "Amani Wanjiku Kamau (WM-LEAD-0005) still needs a referee phone confirmation from her previous employer.", "2026-02-24T13:40:00+03:00", "inapp", "received"),
    ],
  },
  {
    id: "WM-THR-0008",
    category: "finance",
    subject: "Payout UAT28X9SIM — M-Pesa settlement query",
    participantName: "Finance Desk",
    participantRole: "Finance · Payouts",
    participantRef: "WM-FIN-DESK",
    channel: "inapp",
    unread: 1,
    pinned: false,
    archived: false,
    lastAt: "2026-03-02T09:05:00+03:00",
    messages: [
      msg("m-0008-1", "outbound", "Habari Finance, payout UAT28X9SIM (KES 500, instant-on-solid) still shows pending — please confirm.", "2026-03-01T12:00:00+03:00", "inapp", "read-sim", undefined, "UAT28X9SIM"),
      msg("m-0008-2", "inbound", "Habari Nadia — the Daraja B2C callback is queued for the 17:00 EAT run. No action needed.", "2026-03-02T09:05:00+03:00", "inapp", "received"),
    ],
  },
  {
    id: "WM-THR-0009",
    category: "finance",
    subject: "KRA withholding-tax stub — February 2026",
    participantName: "Finance Desk",
    participantRole: "Finance · Statements",
    participantRef: "WM-FIN-DESK",
    channel: "inapp",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-27T16:45:00+03:00",
    messages: [
      msg("m-0009-1", "outbound", "Please share the Feb 2026 WHT stub for my KRA filing.", "2026-02-27T16:00:00+03:00", "inapp", "read-sim"),
      msg("m-0009-2", "inbound", "Stub KRA-WHT-SIM-2602 is ready in R-4 → Tax Stubs (5% illustrative).", "2026-02-27T16:45:00+03:00", "inapp", "received"),
    ],
  },
  {
    id: "WM-THR-0010",
    category: "broadcast",
    subject: "Recruitment Team — Q1 Kisumu & Kakamega drive",
    participantName: "WORKMO Recruitment Team",
    participantRole: "Regional coordinators",
    participantRef: "WM-REC-TEAM",
    channel: "whatsapp",
    unread: 0,
    pinned: false,
    archived: false,
    lastAt: "2026-02-23T09:00:00+03:00",
    messages: [
      msg("m-0010-1", "inbound", "Kisumu/Kakamega polytechnic drive starts 09 Mar. Bring posters; attendance sheet attached.", "2026-02-23T09:00:00+03:00", "whatsapp", "received", [att("Kisumu-Drive-Attendance.xlsx", "46 KB", "sheet")]),
      msg("m-0010-2", "outbound", "Acknowledged — I will cover Kondele and Webuye.", "2026-02-23T09:20:00+03:00", "whatsapp", "delivered-sim", undefined, "WA-SIM-0010"),
    ],
  },
  {
    id: "WM-THR-0011",
    category: "recruit",
    subject: "Warehouse Forklift Operator — re-engagement",
    participantName: "Victor Mutiso Nzomo",
    participantRole: "Recruit · Inactive",
    participantRef: "WM-LEAD-0010",
    leadId: "WM-LEAD-0010",
    phone: "+254719445510",
    channel: "sms",
    unread: 0,
    pinned: false,
    archived: true,
    archivedReason: "No response after 2 SMS nudges — parked until the Nakuru drive.",
    lastAt: "2026-01-29T10:00:00+03:00",
    messages: [
      msg("m-0011-1", "outbound", "Victor, are you still interested in the Australia forklift role? Reply YES to continue.", "2026-01-22T10:00:00+03:00", "sms", "delivered-sim", undefined, "SMS-SIM-0011"),
      msg("m-0011-2", "outbound", "Reminder: your WORKMO application is waiting. Reply YES or STOP.", "2026-01-29T10:00:00+03:00", "sms", "delivered-sim", undefined, "SMS-SIM-0012"),
    ],
  },
  {
    id: "WM-THR-0012",
    category: "support",
    subject: "Training: SOS protocol walkthrough (closed)",
    participantName: "WORKMO Support Desk",
    participantRole: "Support · Training",
    participantRef: "WM-SUP-DESK",
    channel: "inapp",
    unread: 0,
    pinned: false,
    archived: true,
    archivedReason: "Ticket resolved — SOS safety guide acknowledged.",
    lastAt: "2026-02-04T11:30:00+03:00",
    messages: [
      msg("m-0012-1", "inbound", "Your SOS protocol briefing is complete. Remember: every placed worker has a crimson SOS button.", "2026-02-04T11:30:00+03:00", "inapp", "received"),
    ],
  },
];

export const MOCK_BROADCASTS: CommBroadcast[] = [
  { id: "WM-BRD-2026-00131", category: "commission", title: "Commission credit notice · Faith Chebet Korir turned SOLID", body: "KES 500 has been credited to wallet WM-WAL-0412 for WM-LEAD-0002 (Senior Care Assistant, Leeds). Instant-on-solid payouts settle on the 17:00 EAT B2C run.", at: "2026-02-21T08:12:00+03:00", read: true, saved: false, audience: "Recruiters with solid placements", channels: ["inapp", "whatsapp"], cta: { label: "Open R-4 Wallet", route: "/recruiter/wallet" }, author: "Commission Engine" },
  { id: "WM-BRD-2026-00135", category: "policy", title: "Policy update · Zero-bribe & cash-fee reminder", body: "Recruiters must never collect cash, passports or deposits from candidates. All WORKMO financing is digital and tracked. Violations trigger immediate clawback and suspension under the Code of Conduct.", at: "2026-02-24T09:00:00+03:00", read: false, saved: true, audience: "All recruiters", channels: ["inapp", "sms"], cta: { label: "Review terms in R-1", route: "/recruiter/onboard" }, author: "Compliance (AD-12)" },
  { id: "WM-BRD-2026-00138", category: "jobs", title: "New jobs to pitch · 40 Gulf hospitality & driving roles", body: "Dubai & Abu Dhabi hotels are hiring stewards, front-desk and bell staff. Riyadh logistics needs 18 heavy-truck drivers. Total Cover and Half-Half contracts eligible. Pitch kit updated.", at: "2026-02-25T10:30:00+03:00", read: false, saved: false, audience: "Gulf-focus recruiters", channels: ["inapp", "whatsapp"], cta: { label: "Add a recruit", route: "/recruiter/recruits" }, author: "Jobs Team" },
  { id: "WM-BRD-2026-00140", category: "training", title: "Training · Handling 'Is this real?' questions from families", body: "New 12-minute module with Kiswahili scripts: how to explain Work-Now-Pay-Later, when repayment starts, and what the SOS Fund covers. Complete it before the Kisumu drive on 9 March.", at: "2026-02-26T08:15:00+03:00", read: false, saved: false, audience: "Recruiters in Nyanza & Western", channels: ["inapp"], author: "Recruitment Team" },
  { id: "WM-BRD-2026-00142", category: "safety", title: "Safety · SOS line verified for Gulf placements", body: "The 24/7 SOS desk (+254 800 721 911) and Gulf WhatsApp desk are verified. Remind every placed worker: the crimson SOS button is in their dashboard top bar.", at: "2026-02-27T07:45:00+03:00", read: true, saved: true, audience: "All recruiters", channels: ["inapp", "whatsapp", "sms"], author: "SOS Ops" },
  { id: "WM-BRD-2026-00144", category: "commission", title: "Monthly cycle · Last-Friday payout batch locked for 27 Mar", body: "Recurring (KES 350/mo) and referral (KES 50/client) credits will settle on Friday 27 March at 17:00 EAT. Cut-off for new credits is 25 March.", at: "2026-02-28T12:00:00+03:00", read: false, saved: false, audience: "Monthly-cycle recruiters", channels: ["inapp", "email"], cta: { label: "View payout schedule", route: "/recruiter/wallet" }, author: "Finance Team" },
  { id: "WM-BRD-2026-00146", category: "policy", title: "DPA 2019 · Do not share candidate IDs on WhatsApp groups", body: "Never post ID scans, passports or phone lists in public groups. Use the in-app invite link so candidates upload documents securely. Exports from R-3/R-6 are masked by default.", at: "2026-03-01T09:30:00+03:00", read: false, saved: false, audience: "All recruiters", channels: ["inapp", "sms"], author: "Compliance (AD-12)" },
  { id: "WM-BRD-2026-00148", category: "jobs", title: "Canada food-processing intake reopens in Ontario", body: "Referee confirmations are now required before LMIA submission. Candidates in Kiambu, Thika and Machakos should have previous-employer phone numbers ready.", at: "2026-03-01T14:00:00+03:00", read: true, saved: false, audience: "Canada-focus recruiters", channels: ["inapp"], author: "Jobs Team" },
  { id: "WM-BRD-2026-00150", category: "training", title: "Referral programme · How KES 50 credits recur", body: "Credits recur each monthly cycle while the referred recruiter's client stays active. Self-referrals and duplicate SIMs are reversed automatically. Practice with the R-5 income estimator.", at: "2026-03-02T08:00:00+03:00", read: false, saved: false, audience: "Recruiters with referrals", channels: ["inapp", "whatsapp"], cta: { label: "Open R-5 Referrals", route: "/recruiter/referrals" }, author: "Recruitment Team" },
  { id: "WM-BRD-2026-00152", category: "safety", title: "Safety · Beware of fake WORKMO agents on social media", body: "Only recruiters with a valid WM-REF code and verified R-1 profile represent WORKMO. Report impostors through R-8 Support — never pay anyone claiming to 'fast-track' visas.", at: "2026-03-02T09:10:00+03:00", read: false, saved: false, audience: "All recruiters", channels: ["inapp", "whatsapp", "sms"], cta: { label: "Report in R-8", route: "/recruiter/support" }, author: "Compliance (AD-12)" },
];

export const MOCK_TEMPLATES: CommTemplate[] = [
  { id: "WM-TPL-001", kind: "pitch", title: "30-second WhatsApp pitch (Kiswahili)", language: "sw", channel: "whatsapp", body: "Habari {{NAME}}! Unatafuta kazi ya {{ROLE}} bila pesa ya mbele ya visa na tiketi? Kupitia WORKMO (Work Now, Pay Later) kampuni inagharamia, na unalipa ukianza mshahara. Jisajili bure: {{LINK}} (code {{REF_CODE}}). Hakuna rushwa!", favorite: true, usageCount: 38, updatedAt: "2026-02-20T09:00:00+03:00" },
  { id: "WM-TPL-002", kind: "pitch", title: "30-second WhatsApp pitch (English)", language: "en", channel: "whatsapp", body: "Hello {{NAME}}! Looking for a verified {{ROLE}} job without paying upfront for visa or air ticket? WORKMO (Work Now, Pay Later) finances your costs and you repay once earning. Start free: {{LINK}} — invite code {{REF_CODE}}.", favorite: true, usageCount: 27, updatedAt: "2026-02-20T09:05:00+03:00" },
  { id: "WM-TPL-003", kind: "pitch", title: "SMS short pitch (160 chars, Swahili)", language: "sw", channel: "sms", body: "WORKMO: Kazi {{ROLE}} bila malipo ya mbele. Jisajili {{LINK}} code {{REF_CODE}}", favorite: false, usageCount: 14, updatedAt: "2026-02-18T14:20:00+03:00" },
  { id: "WM-TPL-004", kind: "pitch", title: "Gulf hospitality pitch (English SMS)", language: "en", channel: "sms", body: "Hi {{NAME}}, Dubai/Abu Dhabi hotels hiring now. WORKMO covers visa+ticket. Apply: {{LINK}} code {{REF_CODE}}", favorite: false, usageCount: 9, updatedAt: "2026-02-25T10:40:00+03:00" },
  { id: "WM-TPL-005", kind: "follow-up", title: "Missing National ID reminder (English)", language: "en", channel: "whatsapp", body: "Hi {{NAME}}, quick reminder: please upload your National ID in the WORKMO app so verification for {{ROLE}} can continue. We never take cash — all steps are inside the app: {{LINK}}", favorite: true, usageCount: 52, updatedAt: "2026-02-22T11:10:00+03:00" },
  { id: "WM-TPL-006", kind: "follow-up", title: "Rudisha mawasiliano (Kiswahili re-engage)", language: "sw", channel: "whatsapp", body: "Habari {{NAME}}, bado unatafuta kazi ya {{ROLE}}? WORKMO bado inakusubiri. Kumbuka kuna SOS 24/7 ukiwa ng'ambo. Jibu hapa au fungua {{LINK}}.", favorite: false, usageCount: 21, updatedAt: "2026-02-19T16:30:00+03:00" },
  { id: "WM-TPL-007", kind: "follow-up", title: "Documents pending SMS (English)", language: "en", channel: "sms", body: "WORKMO: {{NAME}}, your {{ROLE}} application needs 1 more document. Upload via {{LINK}}. Zero cash fees.", favorite: false, usageCount: 33, updatedAt: "2026-02-21T08:50:00+03:00" },
  { id: "WM-TPL-008", kind: "follow-up", title: "Congratulations — solid placement (English)", language: "en", channel: "whatsapp", body: "Congratulations {{NAME}} on securing {{ROLE}}! 🎉 Wishing you a safe journey. If you know trusted friends looking for work, share my WORKMO code {{REF_CODE}}.", favorite: true, usageCount: 11, updatedAt: "2026-02-24T15:00:00+03:00" },
  { id: "WM-TPL-009", kind: "invite", title: "Invite a fellow recruiter (Kiswahili)", language: "sw", channel: "whatsapp", body: "Habari {{NAME}}! Jiunge kama mwakilishi wa WORKMO ukitumia code yangu {{REF_CODE}}. Unapata KES 500 kwa kila mtu anayepata kazi, na mimi napata KES 50 kwa kila mteja active. Anza hapa: {{LINK}}", favorite: true, usageCount: 18, updatedAt: "2026-02-26T09:45:00+03:00" },
  { id: "WM-TPL-010", kind: "invite", title: "Invite a fellow recruiter (English)", language: "en", channel: "whatsapp", body: "Hello {{NAME}}! Join WORKMO as a ground recruiter with my code {{REF_CODE}}. Earn KES 500 per solid placement — onboard free: {{LINK}}", favorite: false, usageCount: 7, updatedAt: "2026-02-26T09:50:00+03:00" },
  { id: "WM-TPL-011", kind: "invite", title: "Polytechnic coordinator invite (SMS)", language: "en", channel: "sms", body: "Hi {{NAME}}, WORKMO is recruiting ground agents at TVET colleges. Code {{REF_CODE}} · {{LINK}}", favorite: false, usageCount: 4, updatedAt: "2026-02-27T13:15:00+03:00" },
];

export const COMM_EVENT_DEFS: { key: string; label: string; hint: string; locked?: boolean }[] = [
  { key: "commission.credit", label: "Commission credited (solid / recurring / referral)", hint: "Gold flash + receipt in R-4", locked: false },
  { key: "recruit.status", label: "Recruit status advanced", hint: "new → pending → active → onboarded → solid" },
  { key: "payout.settled", label: "Payout settled / failed", hint: "M-Pesa B2C & bank EFT" },
  { key: "broadcast.received", label: "WORKMO broadcast received", hint: "Policy, jobs, training" },
  { key: "followup.due", label: "Follow-up due today", hint: "Inactive / pending recruits" },
  { key: "support.reply", label: "Support or Finance reply", hint: "R-8 tickets & finance queries" },
  { key: "change-request.decided", label: "Payment-detail change decided", hint: "Admin approval / rejection" },
  { key: "sos.incident", label: "SOS incident for a placed recruit", hint: "Always on every channel", locked: true },
];

export const MOCK_CHANNEL_PREFS: CommChannelPrefs = {
  matrix: {
    "commission.credit": { inapp: true, whatsapp: true, sms: false, email: true },
    "recruit.status": { inapp: true, whatsapp: true, sms: false, email: false },
    "payout.settled": { inapp: true, whatsapp: true, sms: true, email: true },
    "broadcast.received": { inapp: true, whatsapp: false, sms: false, email: false },
    "followup.due": { inapp: true, whatsapp: false, sms: true, email: false },
    "support.reply": { inapp: true, whatsapp: true, sms: false, email: true },
    "change-request.decided": { inapp: true, whatsapp: true, sms: true, email: true },
    "sos.incident": { inapp: true, whatsapp: true, sms: true, email: true },
  },
  quietHoursEnabled: true,
  quietStart: "21:00",
  quietEnd: "06:00",
  fallbackChain: ["whatsapp", "sms", "inapp"],
  defaultChannel: "whatsapp",
  defaultLanguage: "sw",
  smsDailyCap: 60,
  updatedAt: "2026-02-20T09:00:00+03:00",
};

export const SUPPORT_RECIPIENTS = [
  { id: "WM-SUP-DESK", name: "WORKMO Support Desk", role: "Support · Nairobi HQ", category: "support" as CommCategory },
  { id: "WM-FIN-DESK", name: "Finance Desk", role: "Finance · Payouts & statements", category: "finance" as CommCategory },
  { id: "WM-REC-TEAM", name: "WORKMO Recruitment Team", role: "Regional coordinators", category: "broadcast" as CommCategory },
];

export function renderMergeFields(
  body: string,
  ctx: { name?: string; role?: string; refCode: string; link: string }
): string {
  return body
    .replace(/\{\{NAME\}\}/g, ctx.name || "Friend")
    .replace(/\{\{ROLE\}\}/g, ctx.role || "your chosen job")
    .replace(/\{\{REF_CODE\}\}/g, ctx.refCode)
    .replace(/\{\{LINK\}\}/g, ctx.link);
}
