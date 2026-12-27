/** AD-13 · Communications & Broadcasts — Kenyan admin-scope mock evidence. */
import type { AuditEntry } from "./mock";

export type CommChannel = "inapp" | "sms" | "whatsapp" | "email";
export type AudienceId = "all" | "clients-nairobi" | "clients-mombasa" | "clients-upcountry" | "recruiters" | "employers" | "team" | "sos-workers";
export type BroadcastStatus = "draft" | "scheduled" | "sending" | "sent" | "paused" | "failed";
export type ReceiptStatus = "queued" | "sent" | "delivered" | "read" | "failed" | "fallback";
export type ThreadStatus = "open" | "archived" | "sla";
export type CampaignStatus = "active" | "paused" | "draft" | "completed";

export interface Audience { id: AudienceId; label: string; description: string; count: number; tone: string; icon: string }
export interface Recipient {
  id: string; name: string; phone: string; email: string; role: "Client" | "Recruiter" | "Employer" | "Team";
  region: string; county: string; status: "active" | "pending" | "frozen"; consent: Record<CommChannel, boolean>; employer?: string;
}
export interface MessageTemplate {
  id: string; name: string; category: "payment" | "documents" | "sos" | "jobs" | "commission" | "welcome" | "verification" | "policy";
  channel: CommChannel; subject?: string; body: string; description: string; owner: string; updatedAt: string;
  status: "active" | "draft" | "archived"; mergeFields: string[];
}
export interface DeliveryReceipt {
  id: string; broadcastId: string; recipientId: string; recipientName: string; channel: CommChannel;
  status: ReceiptStatus; at: string; ref: string; attempts: number; error?: string; fallbackFrom?: CommChannel;
}
export interface Broadcast {
  id: string; name: string; subject: string; templateId: string; audience: AudienceId; channels: CommChannel[];
  status: BroadcastStatus; createdBy: string; createdAt: string; scheduledAt?: string; sentAt?: string;
  recipientCount: number; delivered: number; read: number; replied: number; failed: number; costKes: number;
  priority: "standard" | "high"; quietHours: boolean; replies: number; tags: string[]; body: string;
}
export interface ThreadMessage {
  id: string; direction: "in" | "out"; channel: CommChannel; at: string; body: string; sender: string;
  status: "sent" | "delivered" | "read" | "failed"; attachment?: string;
}
export interface Thread {
  id: string; contactName: string; contactRole: "Client" | "Recruiter" | "Employer" | "Team"; region: string;
  county: string; phone: string; email: string; channel: CommChannel; unread: number; lastAt: string;
  pinned: boolean; status: ThreadStatus; subject: string; messages: ThreadMessage[];
}
export interface CampaignStep { name: string; channel: CommChannel; offset: string; sent: number; delivered: number; replies: number }
export interface Campaign { id: string; name: string; audience: AudienceId; status: CampaignStatus; description: string; startedAt?: string; nextStepAt?: string; replyRate: number; conversion: number; steps: CampaignStep[] }
export interface CommsSettings {
  quietStart: string; quietEnd: string; timezone: string; dailyCap: number; perRecipientCap: number;
  fallbackChain: CommChannel[]; senderId: string; emailFrom: string; whatsappNumber: string;
  costPerSms: number; costPerWhatsApp: number; costPerEmail: number; consentRequired: boolean; updatedAt: string;
}

export const CHANNELS: { id: CommChannel; label: string; icon: string; cost: number; note: string }[] = [
  { id: "inapp", label: "In-app", icon: "bi-app-indicator", cost: 0, note: "No charge · instant" },
  { id: "sms", label: "SMS", icon: "bi-chat-dots", cost: 1.2, note: "Africa's Talking · SIMULATED" },
  { id: "whatsapp", label: "WhatsApp", icon: "bi-whatsapp", cost: 2.4, note: "Cloud API · SIMULATED" },
  { id: "email", label: "Email", icon: "bi-envelope", cost: 0.8, note: "Resend · SIMULATED" },
];
export const AUDIENCES: Audience[] = [
  { id: "all", label: "Everyone", description: "All clients, recruiters, employers and team", count: 1480, tone: "navy", icon: "bi-people" },
  { id: "clients-nairobi", label: "Clients · Nairobi", description: "Nairobi & Kiambu placement network", count: 286, tone: "blue", icon: "bi-geo-alt" },
  { id: "clients-mombasa", label: "Clients · Coast", description: "Mombasa, Kilifi and Kwale", count: 174, tone: "gold", icon: "bi-geo-alt" },
  { id: "clients-upcountry", label: "Clients · Upcountry", description: "Western, Rift Valley, Nyanza & Central", count: 462, tone: "purple", icon: "bi-geo-alt" },
  { id: "recruiters", label: "Ground recruiters", description: "Active recruiters and pending onboarders", count: 13, tone: "green", icon: "bi-person-badge" },
  { id: "employers", label: "Partner employers", description: "Vetted and review-stage employer contacts", count: 12, tone: "red", icon: "bi-building" },
  { id: "team", label: "Admin team", description: "WORKMO operations and compliance leads", count: 16, tone: "navy", icon: "bi-shield-check" },
  { id: "sos-workers", label: "SOS watchlist", description: "Abroad workers with active incident coverage", count: 42, tone: "red", icon: "bi-exclamation-octagon" },
];
export const RECIPIENTS: Recipient[] = [
  { id: "WM-MBR-0001", name: "Oscar Kipkania", phone: "+254 715 220 841", email: "oscar.kipkania@example.co.ke", role: "Client", region: "Nairobi", county: "Kisumu", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true }, employer: "Al Noor Facilities LLC" },
  { id: "WM-MBR-0002", name: "Faith Chebet", phone: "+254 733 908 214", email: "faith.chebet@example.co.ke", role: "Client", region: "Nairobi", county: "Uasin Gishu", status: "active", consent: { inapp: true, sms: true, whatsapp: false, email: true }, employer: "Gulf Horizon Contracting" },
  { id: "WM-MBR-0003", name: "Rehema Milimo", phone: "+254 701 552 883", email: "hamza.hassan@example.co.ke", role: "Client", region: "Coast", county: "Mombasa", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: false }, employer: "Doha Hospitality Services" },
  { id: "WM-MBR-0004", name: "Zawadi Mutua", phone: "+254 745 119 602", email: "zawadi.mutua@example.co.ke", role: "Client", region: "Upcountry", county: "Kitui", status: "active", consent: { inapp: true, sms: false, whatsapp: true, email: true }, employer: "Sakura Care Partners" },
  { id: "WM-MBR-0005", name: "Amani Wanjiku", phone: "+254 728 447 915", email: "amani.wanjiku@example.co.ke", role: "Client", region: "Nairobi", county: "Nairobi", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true }, employer: "Maple Leaf Senior Care" },
  { id: "WM-MBR-0006", name: "Kevin Omondi", phone: "+254 715 220 842", email: "kevin.omondi@example.co.ke", role: "Client", region: "Nairobi", county: "Kisumu", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true }, employer: "Al Noor Facilities LLC" },
  { id: "WM-MBR-0007", name: "Lucy Wambui", phone: "+254 739 480 112", email: "lucy.wambui@example.co.ke", role: "Client", region: "Coast", county: "Nyeri", status: "active", consent: { inapp: true, sms: true, whatsapp: false, email: true }, employer: "Warsaw Manufacturing Group" },
  { id: "WM-MBR-0008", name: "Rashid Salim", phone: "+254 707 993 456", email: "rashid.salim@example.co.ke", role: "Client", region: "Coast", county: "Mombasa", status: "pending", consent: { inapp: true, sms: true, whatsapp: true, email: false }, employer: "Gulf Horizon Contracting" },
  { id: "WM-MBR-0009", name: "Jane Njeri", phone: "+254 726 554 780", email: "jane.njeri@example.co.ke", role: "Client", region: "Upcountry", county: "Nairobi", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true }, employer: "Sakura Care Partners" },
  { id: "WM-MBR-0010", name: "Beatrice Achieng", phone: "+254 731 408 225", email: "beatrice.achieng@example.co.ke", role: "Client", region: "Upcountry", county: "Kisumu", status: "active", consent: { inapp: true, sms: false, whatsapp: false, email: true }, employer: "Doha Hospitality Services" },
  { id: "WM-RCT-0001", name: "Oscar Kipkania", phone: "+254 712 334 501", email: "recruiter.brian@workmo.co.ke", role: "Recruiter", region: "Nyanza", county: "Kisumu", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-RCT-0002", name: "Faith Chebet", phone: "+254 733 908 214", email: "recruiter.faith@workmo.co.ke", role: "Recruiter", region: "Rift Valley", county: "Uasin Gishu", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-RCT-0005", name: "Amani Wanjiku", phone: "+254 728 447 915", email: "recruiter.amani@workmo.co.ke", role: "Recruiter", region: "Nairobi", county: "Nairobi", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-RCT-0006", name: "Collins Kiprop", phone: "+254 719 260 348", email: "recruiter.collins@workmo.co.ke", role: "Recruiter", region: "Western", county: "Kakamega", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: false } },
  { id: "WM-EMP-001", name: "Al Noor Facilities LLC", phone: "+966 11 555 0140", email: "placements@alnoor.sa", role: "Employer", region: "Saudi Arabia", county: "Riyadh", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-EMP-002", name: "Gulf Horizon Contracting", phone: "+971 4 555 0182", email: "hr@gulfhorizon.ae", role: "Employer", region: "UAE", county: "Dubai", status: "active", consent: { inapp: true, sms: true, whatsapp: false, email: true } },
  { id: "WM-EMP-003", name: "Sakura Care Partners", phone: "+81 3 5550 0182", email: "recruit@sakura.jp", role: "Employer", region: "Japan", county: "Osaka", status: "active", consent: { inapp: true, sms: false, whatsapp: false, email: true } },
  { id: "WM-ADM-002", name: "Kevin Ochieng", phone: "+254 710 836 214", email: "jobs@workmo.co.ke", role: "Team", region: "Nairobi", county: "Nairobi", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-ADM-011", name: "Wanjiru Njoroge", phone: "+254 728 913 430", email: "recruitment@workmo.co.ke", role: "Team", region: "Nairobi", county: "Kiambu", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
  { id: "WM-ADM-015", name: "Susan Wafula", phone: "+254 720 639 144", email: "compliance@workmo.co.ke", role: "Team", region: "Nairobi", county: "Nairobi", status: "active", consent: { inapp: true, sms: true, whatsapp: true, email: true } },
];

export const TEMPLATES: MessageTemplate[] = [
  { id: "WM-TPL-C01", name: "Payment due reminder", category: "payment", channel: "sms", subject: "WORKMO repayment due", description: "Gentle due-date reminder with amount and M-Pesa paybill.", owner: "Susan Wafula", updatedAt: "2026-02-17T10:20:00+03:00", status: "active", mergeFields: ["first_name", "amount", "due_date", "paybill"], body: "Hi {{first_name}}, your WORKMO repayment of {{amount}} is due on {{due_date}}. Pay via M-Pesa Paybill 400200, Account {{member_id}}. Reply HELP for support. — WORKMO" },
  { id: "WM-TPL-C02", name: "Document deadline", category: "documents", channel: "whatsapp", subject: "Complete your placement documents", description: "Nudge for passport, medical, police clearance or offer letter.", owner: "Sylvia Muthoni", updatedAt: "2026-02-16T09:10:00+03:00", status: "active", mergeFields: ["first_name", "document", "deadline", "portal_link"], body: "Hi {{first_name}}, your {{document}} is still outstanding. Upload it by {{deadline}} to keep your placement on track: {{portal_link}}. Your verification team can help. — WORKMO" },
  { id: "WM-TPL-C03", name: "SOS advisory", category: "sos", channel: "whatsapp", subject: "WORKMO SOS advisory", description: "High-priority safety notice with agent and consulate details.", owner: "Farah Noor", updatedAt: "2026-02-18T08:10:00+03:00", status: "active", mergeFields: ["first_name", "country", "agent_name", "incident_id"], body: "{{first_name}}, WORKMO SOS is monitoring an incident in {{country}}. Your assigned agent is {{agent_name}}. Keep your phone reachable and follow official instructions. Reference {{incident_id}}. Call 0800 723 400 now. — WORKMO SOS" },
  { id: "WM-TPL-C04", name: "New jobs this week", category: "jobs", channel: "email", subject: "New verified roles for you, {{first_name}}", description: "Curated job-feed update for active clients and recruiters.", owner: "Kevin Ochieng", updatedAt: "2026-02-15T14:40:00+03:00", status: "active", mergeFields: ["first_name", "job_count", "region", "feed_link"], body: "Hello {{first_name}}, {{job_count}} new verified roles are open in {{region}} this week. Review the shortlist and apply through your WORKMO dashboard: {{feed_link}}. Every listing has been vetted by our jobs team." },
  { id: "WM-TPL-C05", name: "Commission credit", category: "commission", channel: "whatsapp", subject: "Commission credited", description: "Recruiter commission credit notice with payout schedule.", owner: "Wanjiru Njoroge", updatedAt: "2026-02-17T12:30:00+03:00", status: "active", mergeFields: ["first_name", "amount", "trigger", "payout_date"], body: "Congratulations {{first_name}}! {{amount}} has been credited to your recruiter ledger for {{trigger}}. It will appear in the {{payout_date}} payout run. View details in your Recruiter dashboard. — WORKMO" },
  { id: "WM-TPL-C06", name: "Welcome & verification", category: "welcome", channel: "sms", subject: "Welcome to WORKMO", description: "Welcome sequence with next-step verification guidance.", owner: "Sylvia Muthoni", updatedAt: "2026-02-14T10:00:00+03:00", status: "active", mergeFields: ["first_name", "dashboard", "support_number"], body: "Karibu WORKMO, {{first_name}}! Your {{dashboard}} is ready. Complete verification to unlock jobs and financing. Need help? Call {{support_number}}. Reply STOP to opt out." },
  { id: "WM-TPL-C07", name: "Verification approved", category: "verification", channel: "email", subject: "Your verification is approved", description: "Approved verification status with next financing step.", owner: "Sylvia Muthoni", updatedAt: "2026-02-12T11:00:00+03:00", status: "active", mergeFields: ["first_name", "application_id", "next_step"], body: "Hello {{first_name}}, your application {{application_id}} is verified and approved. Next step: {{next_step}}. Your documents are stored securely in WORKMO Vault. — Verification Team" },
  { id: "WM-TPL-C08", name: "Recruiter commission disclosure", category: "policy", channel: "email", subject: "Your commission terms", description: "Fair-recruitment disclosure for per-head, recurring and referral credits.", owner: "Susan Wafula", updatedAt: "2026-02-10T09:00:00+03:00", status: "active", mergeFields: ["first_name", "rate", "payout_schedule"], body: "Dear {{first_name}}, this notice confirms your commission terms: {{rate}} per eligible credit, with the {{payout_schedule}} payout schedule. Clawbacks require a reasoned review. Your rights under the recruiter terms are attached. — WORKMO Compliance" },
  { id: "WM-TPL-C09", name: "Gulf medical advisory", category: "sos", channel: "sms", subject: "Gulf medical advisory", description: "Country-specific medical and consulate advisory.", owner: "Farah Noor", updatedAt: "2026-02-09T16:20:00+03:00", status: "draft", mergeFields: ["first_name", "country", "clinic", "hotline"], body: "{{first_name}}, a medical advisory is active for {{country}}. Use the approved clinic {{clinic}} for urgent care and call WORKMO SOS on {{hotline}}. Keep your documents with you. — WORKMO SOS" },
  { id: "WM-TPL-C10", name: "Payout pending notice", category: "commission", channel: "inapp", subject: "Payout scheduled", description: "In-app notification that a payout run is scheduled.", owner: "Daniel Korir", updatedAt: "2026-02-08T13:20:00+03:00", status: "active", mergeFields: ["first_name", "amount", "payout_date", "run_id"], body: "{{first_name}}, {{amount}} is included in payout run {{run_id}} scheduled for {{payout_date}}. Your channel is locked; contact support to request a change. — WORKMO Finance" },
];

const BROADCAST_SEEDS: Array<[string, string, string, AudienceId, CommChannel[], BroadcastStatus, string, number, number, number, number, number, number]> = [
  ["Feb payroll reminder", "Repayment reminder · Nairobi", "WM-TPL-C01", "clients-nairobi", ["sms", "whatsapp"], "sent", "2026-02-17T08:30:00+03:00", 286, 271, 188, 34, 6, 686.4],
  ["Document deadline · Gulf", "Your documents are blocking travel", "WM-TPL-C02", "all", ["whatsapp", "inapp"], "sent", "2026-02-16T11:15:00+03:00", 1480, 1389, 1022, 121, 12, 3552],
  ["SOS watch · Riyadh", "Safety advisory for Riyadh workers", "WM-TPL-C03", "sos-workers", ["whatsapp", "sms"], "sent", "2026-02-18T07:55:00+03:00", 42, 42, 38, 9, 0, 151.2],
  ["New roles · Gulf & Europe", "24 new verified roles", "WM-TPL-C04", "all", ["email", "inapp"], "sent", "2026-02-15T15:20:00+03:00", 1480, 1404, 1119, 88, 4, 1184],
  ["Recruiter commission notice", "February commission credits", "WM-TPL-C05", "recruiters", ["whatsapp"], "sent", "2026-02-14T12:00:00+03:00", 13, 13, 13, 7, 0, 31.2],
  ["Coast welcome sequence", "Karibu WORKMO Coast", "WM-TPL-C06", "clients-mombasa", ["sms"], "scheduled", "2026-02-19T09:00:00+03:00", 174, 0, 0, 0, 0, 208.8],
  ["Verification approved · Jan", "You're verified — next step", "WM-TPL-C07", "clients-upcountry", ["email"], "sent", "2026-02-13T10:30:00+03:00", 462, 431, 312, 45, 5, 369.6],
  ["Commission disclosure", "Your commission terms", "WM-TPL-C08", "recruiters", ["email"], "sent", "2026-02-12T09:00:00+03:00", 13, 13, 12, 3, 0, 10.4],
  ["Gulf medical advisory", "Medical advisory · Saudi Arabia", "WM-TPL-C09", "sos-workers", ["sms", "whatsapp"], "paused", "2026-02-11T14:10:00+03:00", 42, 31, 22, 2, 1, 75.6],
  ["Employer onboarding", "Welcome to WORKMO partners", "WM-TPL-C04", "employers", ["email"], "sent", "2026-02-10T11:00:00+03:00", 12, 12, 10, 4, 0, 9.6],
  ["Payout pending · Feb", "February payouts scheduled", "WM-TPL-C10", "recruiters", ["inapp"], "draft", "", 13, 0, 0, 0, 0, 0],
  ["Team compliance briefing", "DPA 2019 control review", "WM-TPL-C08", "team", ["email"], "failed", "2026-02-09T08:30:00+03:00", 16, 0, 0, 0, 16, 12.8],
];
export const BROADCASTS: Broadcast[] = BROADCAST_SEEDS.map(([name, subject, templateId, audience, channels, status, sentAt, recipientCount, delivered, read, replied, failed, costKes], i) => ({
  id: `WM-BC-2026-${String(101 + i).padStart(3, "0")}`, name, subject, templateId, audience, channels, status,
  createdBy: i % 4 === 0 ? "Susan Wafula" : i % 3 === 0 ? "Kevin Ochieng" : "Achieng' Kamau",
  createdAt: `2026-02-${String(9 + i % 9).padStart(2, "0")}T08:30:00+03:00`,
  sentAt: sentAt || undefined, scheduledAt: status === "scheduled" ? "2026-02-19T09:00:00+03:00" : undefined,
  recipientCount, delivered, read, replied, failed, costKes, priority: i === 2 || i === 8 ? "high" : "standard",
  quietHours: i === 2, replies: replied, tags: i === 2 ? ["SOS", "high priority"] : i % 3 === 0 ? ["operations"] : ["clients"],
  body: TEMPLATES.find((t) => t.id === templateId)?.body ?? "",
}));

const threadSeed: Array<[string, string, string, string, string, string, CommChannel, number, string]> = [
  ["Oscar Kipkania", "Client", "Nairobi", "Kisumu", "Al Noor Facilities LLC", "Repayment plan", "whatsapp", 2, "2026-02-18T09:35:00+03:00"],
  ["Faith Chebet", "Client", "Nairobi", "Uasin Gishu", "Gulf Horizon Contracting", "Document deadline", "whatsapp", 1, "2026-02-18T09:12:00+03:00"],
  ["Rehema Milimo", "Client", "Coast", "Mombasa", "Doha Hospitality Services", "SOS check-in", "sms", 0, "2026-02-18T08:50:00+03:00"],
  ["Wanjiru Njoroge", "Team", "Nairobi", "Kiambu", "Recruitment", "Commission payout", "inapp", 1, "2026-02-18T08:25:00+03:00"],
  ["Al Noor Facilities LLC", "Employer", "Saudi Arabia", "Riyadh", "Al Noor Facilities LLC", "March intake", "email", 0, "2026-02-17T17:40:00+03:00"],
  ["Zawadi Mutua", "Client", "Upcountry", "Kitui", "Sakura Care Partners", "Offer letter", "whatsapp", 0, "2026-02-17T16:05:00+03:00"],
  ["Amani Wanjiku", "Client", "Nairobi", "Nairobi", "Maple Leaf Senior Care", "Payout question", "inapp", 0, "2026-02-17T14:30:00+03:00"],
  ["Collins Kiprop", "Recruiter", "Western", "Kakamega", "Recruitment", "New recruits", "whatsapp", 1, "2026-02-17T12:15:00+03:00"],
  ["Gulf Horizon Contracting", "Employer", "UAE", "Dubai", "Gulf Horizon Contracting", "Visa status", "email", 0, "2026-02-16T15:45:00+03:00"],
  ["Sylvia Muthoni", "Team", "Nairobi", "Nairobi", "Verification", "KYC backlog", "inapp", 0, "2026-02-16T11:20:00+03:00"],
];
const THREAD_BODIES: Array<[string, string, "in" | "out", CommChannel, string]> = [
  ["Hi Oscar, your KES 12,500 repayment is due 20 Feb. Can you confirm the M-Pesa channel?", "Achieng' Kamau", "out", "whatsapp", "delivered"],
  ["Yes admin, I'll pay via Paybill 400200 before Friday.", "Oscar Kipkania", "in", "whatsapp", "read"],
  ["Good. I've noted the receipt in your ledger. Keep the confirmation SMS.", "Achieng' Kamau", "out", "whatsapp", "delivered"],
  ["Faith, your medical certificate expires 22 Feb. Upload the renewal to keep the Doha placement moving.", "Sylvia Muthoni", "out", "whatsapp", "read"],
  ["I've uploaded the new certificate. Please check when you can.", "Faith Chebet", "in", "whatsapp", "read"],
  ["Received, Faith. It's in verification; I'll update you today.", "Sylvia Muthoni", "out", "whatsapp", "delivered"],
  ["Rehema, our Riyadh agent Farah has your case. Are you safe right now?", "Farah Noor", "out", "sms", "read"],
  ["I'm safe. The employer has given me a new room.", "Rehema Milimo", "in", "sms", "read"],
  ["Good. Keep this number active. We'll check in again at 17:00 EAT.", "Farah Noor", "out", "sms", "delivered"],
  ["Wanjiru, the February payout batch is at KES 3,800. Can you confirm the recruiter list before 15:00?", "Daniel Korir", "out", "inapp", "read"],
  ["Confirmed. Three recruiters have pending change requests; don't release their amounts until approved.", "Wanjiru Njoroge", "in", "inapp", "read"],
  ["Understood. I'll hold those amounts and release the rest.", "Daniel Korir", "out", "inapp", "delivered"],
  ["Hello Omar, the March intake can take 12 workers. We need the updated salary and accommodation terms.", "Kevin Ochieng", "out", "email", "read"],
  ["Dear WORKMO, attached is the revised offer. Accommodation is now employer-provided with no deduction.", "Omar Al-Saud", "in", "email", "read"],
  ["Thanks Omar. Our compliance team will review and revert within one working day.", "Kevin Ochieng", "out", "email", "delivered"],
  ["Zawadi, your offer letter has been verified. Your next step is the Japan COE.", "Sylvia Muthoni", "out", "whatsapp", "read"],
  ["Thank you admin. I have an appointment for the COE on Tuesday.", "Zawadi Mutua", "in", "whatsapp", "read"],
  ["Amani, the payout reference QH72ZD5M9V shows as settled. Check the wallet activity in R-4.", "Wanjiru Njoroge", "out", "inapp", "delivered"],
  ["I see it now. Thank you for the quick resolution.", "Amani Wanjiku", "in", "inapp", "read"],
  ["Collins, we have two new recruits from Kakamega. Please confirm their IDs before submission.", "Wanjiru Njoroge", "out", "whatsapp", "read"],
  ["I'll verify both this afternoon and send the reference notes.", "Collins Kiprop", "in", "whatsapp", "read"],
  ["Dear WORKMO, the Dubai medical results are attached. Please confirm receipt.", "Mariam Al-Farsi", "in", "email", "read"],
  ["Received, thank you. Verification will review them today.", "Sylvia Muthoni", "out", "email", "delivered"],
  ["Sylvia, the KYC queue is at 12 cases. I can cover the Gulf applications if you assign them.", "Peter Mwangi", "in", "inapp", "read"],
  ["Assigned. Please use the high-risk checklist for any sponsor-backed application.", "Sylvia Muthoni", "out", "inapp", "delivered"],
];
export const THREADS: Thread[] = threadSeed.map(([contactName, contactRole, region, county, _employer, subject, channel, unread, lastAt], i) => {
  const start = i * 2; const messages = THREAD_BODIES.slice(start, start + 2).map(([body, sender, direction, ch, status], j) => ({
    id: `WM-MSG-${String(1001 + start + j)}`, direction, channel: ch, at: `2026-02-${String(17 - (i % 3)).padStart(2, "0")}T${String(9 + j).padStart(2, "0")}:20:00+03:00`, body, sender, status: status as ThreadMessage["status"],
  }));
  return { id: `WM-THR-${String(401 + i)}`, contactName, contactRole: contactRole as Thread["contactRole"], region, county, phone: `+254 7${String(120000000 + i * 7321).slice(0, 8)}`, email: `${contactName.toLowerCase().replace(/[^a-z]+/g, ".")}@example.co.ke`, channel, unread, lastAt, pinned: i < 2, status: i === 8 ? "sla" : i === 9 ? "archived" : "open", subject, messages };
});
export const CAMPAIGNS: Campaign[] = [
  { id: "WM-CMP-01", name: "Welcome → verify → first placement", audience: "clients-upcountry", status: "active", description: "A 4-touch onboarding sequence for new upcountry clients.", startedAt: "2026-02-03T09:00:00+03:00", nextStepAt: "2026-02-19T09:00:00+03:00", replyRate: 38, conversion: 22, steps: [{ name: "Welcome", channel: "sms", offset: "Day 0", sent: 462, delivered: 448, replies: 172 }, { name: "Verify documents", channel: "whatsapp", offset: "Day 2", sent: 448, delivered: 431, replies: 158 }, { name: "Job shortlist", channel: "email", offset: "Day 5", sent: 431, delivered: 412, replies: 96 }, { name: "Placement nudge", channel: "whatsapp", offset: "Day 10", sent: 412, delivered: 402, replies: 74 }] },
  { id: "WM-CMP-02", name: "Recruiter payout reminder", audience: "recruiters", status: "active", description: "Payout-ready reminders and bank-detail change requests.", startedAt: "2026-02-10T08:00:00+03:00", nextStepAt: "2026-02-20T08:00:00+03:00", replyRate: 54, conversion: 41, steps: [{ name: "Payout scheduled", channel: "inapp", offset: "Day 0", sent: 13, delivered: 13, replies: 9 }, { name: "Confirm channel", channel: "whatsapp", offset: "Day 1", sent: 13, delivered: 12, replies: 7 }, { name: "Settlement receipt", channel: "inapp", offset: "Day 3", sent: 12, delivered: 12, replies: 4 }] },
  { id: "WM-CMP-03", name: "SOS check-in · Gulf", audience: "sos-workers", status: "active", description: "Daily safety check-in for workers in active incident regions.", startedAt: "2026-02-18T07:00:00+03:00", nextStepAt: "2026-02-18T17:00:00+03:00", replyRate: 91, conversion: 0, steps: [{ name: "Morning safety", channel: "whatsapp", offset: "07:00 EAT", sent: 42, delivered: 42, replies: 38 }, { name: "Evening check-in", channel: "sms", offset: "17:00 EAT", sent: 0, delivered: 0, replies: 0 }] },
  { id: "WM-CMP-04", name: "Employer vetting follow-up", audience: "employers", status: "paused", description: "Licence, references and terms follow-up sequence.", startedAt: "2026-02-05T09:00:00+03:00", nextStepAt: undefined, replyRate: 67, conversion: 33, steps: [{ name: "Licence request", channel: "email", offset: "Day 0", sent: 12, delivered: 12, replies: 8 }, { name: "Terms review", channel: "email", offset: "Day 3", sent: 12, delivered: 11, replies: 6 }] },
  { id: "WM-CMP-05", name: "Document recovery", audience: "clients-mombasa", status: "completed", description: "Recover expired medical and police clearance documents.", startedAt: "2026-01-20T08:00:00+03:00", replyRate: 72, conversion: 61, steps: [{ name: "Deadline reminder", channel: "sms", offset: "Day 0", sent: 174, delivered: 169, replies: 126 }, { name: "WhatsApp nudge", channel: "whatsapp", offset: "Day 2", sent: 169, delivered: 165, replies: 109 }, { name: "Final warning", channel: "sms", offset: "Day 5", sent: 165, delivered: 162, replies: 92 }] },
  { id: "WM-CMP-06", name: "Local jobs first-month cover", audience: "clients-nairobi", status: "draft", description: "Explain local first-month cover and three-month repayment.", replyRate: 0, conversion: 0, steps: [{ name: "Cover explainer", channel: "email", offset: "Day 0", sent: 0, delivered: 0, replies: 0 }, { name: "Apply prompt", channel: "inapp", offset: "Day 2", sent: 0, delivered: 0, replies: 0 }] },
];
export const SETTINGS: CommsSettings = {
  quietStart: "20:00", quietEnd: "07:00", timezone: "Africa/Nairobi (EAT, UTC+3)", dailyCap: 18000, perRecipientCap: 3,
  fallbackChain: ["whatsapp", "sms", "inapp"], senderId: "WORKMO", emailFrom: "notifications@workmo.co.ke",
  whatsappNumber: "+254 700 000 100", costPerSms: 1.2, costPerWhatsApp: 2.4, costPerEmail: 0.8,
  consentRequired: true, updatedAt: "2026-02-17T18:10:00+03:00",
};
export const COMMS_AUDIT: AuditEntry[] = [
  { id: "WM-AUD-5701", at: "2026-02-18T08:30:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "broadcast.sent", entity: "SOS watch · Riyadh", entityId: "WM-BC-2026-103", before: "draft", after: "sent / 42 recipients / SIMULATED", reason: "Safety advisory for workers in active incident region", ip: "41.90.12.7", ua: "Chrome 133 / macOS" },
  { id: "WM-AUD-5702", at: "2026-02-17T17:55:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "quiet-hours.updated", entity: "Comms quiet hours", before: "21:00–07:00", after: "20:00–07:00", reason: "DPA consent review — reduce evening messaging", ip: "41.90.64.90", ua: "Safari 18 / macOS" },
  { id: "WM-AUD-5703", at: "2026-02-17T10:25:00+03:00", actor: "Kevin Ochieng", role: "Jobs Admin", action: "template.updated", entity: "New jobs this week", entityId: "WM-TPL-C04", before: "v3", after: "v4 / verified-feed language", reason: "Add destination and salary disclosure", ip: "197.232.48.21", ua: "Chrome 133 / macOS" },
  { id: "WM-AUD-5704", at: "2026-02-16T12:10:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "broadcast.failed", entity: "Team compliance briefing", entityId: "WM-BC-2026-112", before: "sending", after: "failed / email bounce", reason: "Two stale team addresses removed; retry queued", ip: "41.90.12.7", ua: "Chrome 133 / macOS" },
  { id: "WM-AUD-5705", at: "2026-02-15T09:40:00+03:00", actor: "Wanjiru Njoroge", role: "Recruitment Admin", action: "campaign.launched", entity: "Recruiter payout reminder", entityId: "WM-CMP-02", before: "draft", after: "active", reason: "February payout cycle", ip: "197.232.48.21", ua: "Chrome 133 / macOS" },
  { id: "WM-AUD-5706", at: "2026-02-14T16:20:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "delivery.exported", entity: "Document deadline · Gulf", entityId: "WM-BC-2026-102", before: "receipts", after: "HMAC demo manifest", reason: "Monthly consent and delivery evidence", ip: "41.90.64.90", ua: "Safari 18 / macOS" },
];
export function audienceFor(id: AudienceId) { return AUDIENCES.find((a) => a.id === id) ?? AUDIENCES[0]!; }
export function recipientsFor(audience: AudienceId): Recipient[] {
  if (audience === "all") return RECIPIENTS;
  if (audience === "recruiters") return RECIPIENTS.filter((r) => r.role === "Recruiter");
  if (audience === "employers") return RECIPIENTS.filter((r) => r.role === "Employer");
  if (audience === "team") return RECIPIENTS.filter((r) => r.role === "Team");
  if (audience === "sos-workers") return RECIPIENTS.filter((r) => r.role === "Client").slice(0, 6);
  if (audience === "clients-nairobi") return RECIPIENTS.filter((r) => r.role === "Client" && r.region === "Nairobi");
  if (audience === "clients-mombasa") return RECIPIENTS.filter((r) => r.role === "Client" && r.region === "Coast");
  return RECIPIENTS.filter((r) => r.role === "Client" && r.region === "Upcountry");
}
export function channelCost(channel: CommChannel, settings: CommsSettings) {
  if (channel === "sms") return settings.costPerSms;
  if (channel === "whatsapp") return settings.costPerWhatsApp;
  if (channel === "email") return settings.costPerEmail;
  return 0;
}
export function statusMeta(status: BroadcastStatus) {
  return status === "sent" ? { label: "Sent", cls: "wm-badge--green", icon: "bi-check-circle-fill" }
    : status === "scheduled" ? { label: "Scheduled", cls: "wm-badge--blue", icon: "bi-clock" }
    : status === "sending" ? { label: "Sending", cls: "wm-badge--gold", icon: "bi-arrow-repeat", pulse: true }
    : status === "paused" ? { label: "Paused", cls: "wm-badge--slate", icon: "bi-pause-circle" }
    : status === "failed" ? { label: "Failed", cls: "wm-badge--red", icon: "bi-exclamation-triangle-fill", pulse: true }
    : { label: "Draft", cls: "wm-badge--slate", icon: "bi-file-earmark" };
}
export function receiptMeta(status: ReceiptStatus) {
  return status === "read" ? { label: "Read", cls: "wm-badge--green", icon: "bi-check2-all" }
    : status === "delivered" ? { label: "Delivered", cls: "wm-badge--blue", icon: "bi-check2" }
    : status === "sent" ? { label: "Sent", cls: "wm-badge--gold", icon: "bi-send" }
    : status === "fallback" ? { label: "Fallback", cls: "wm-badge--purple", icon: "bi-arrow-left-right" }
    : status === "failed" ? { label: "Failed", cls: "wm-badge--red", icon: "bi-x-circle" }
    : { label: "Queued", cls: "wm-badge--slate", icon: "bi-hourglass-split" };
}
