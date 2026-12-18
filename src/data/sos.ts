import type { DispatchStage, FundTier, SafetyProtocol, SosScenario } from "@/types";

/* H-10 SOS & safety content — scenarios, dispatch lifecycle, the contributory
   SOS fund, safety protocols and the 24/7 line. Calm, serious tone. */

export const SCENARIOS: SosScenario[] = [
  { id: "sc-war", icon: "bi-broadcast-pin", title: "War or armed conflict", body: "Fighting, air raids or civil unrest near your workplace or housing.", firstAction: "Move to the employer's designated safe room, then call 0700 112 911.", severity: "critical" },
  { id: "sc-violence", icon: "bi-exclamation-octagon", title: "Violence or assault", body: "Physical or sexual violence, threats with a weapon, or a violent mob at your site.", firstAction: "Get to a public place or police post first; call the line when you are safe.", severity: "critical" },
  { id: "sc-death", icon: "bi-flower1", title: "Death of a worker", body: "A colleague or you have been in a fatal incident, or a family member abroad has died.", firstAction: "Call the line. WORKMO notifies next of kin and starts repatriation of remains.", severity: "critical" },
  { id: "sc-detention", icon: "bi-building-lock", title: "Court order or detention", body: "Arrest, detention, a summons, or immigration holding you at an airport or port.", firstAction: "Do not sign anything. Call the line so a lawyer and the consulate are notified.", severity: "critical" },
  { id: "sc-visa", icon: "bi-hourglass-split", title: "Illegal stay or visa lapse", body: "Your visa expired, the employer did not renew it, or your iqama was cancelled.", firstAction: "Call within 7 days. We regularise status or arrange a safe, legal departure.", severity: "urgent" },
  { id: "sc-abuse", icon: "bi-shield-exclamation", title: "Employer abuse", body: "Withheld wages, passport taken, locked in accommodation, or forced to work beyond contract.", firstAction: "Call or WhatsApp. WORKMO files with the labour office and the consulate.", severity: "urgent" },
  { id: "sc-medical", icon: "bi-hospital", title: "Medical emergency abroad", body: "Accident, serious illness, or a condition needing evacuation to Kenya.", firstAction: "Call the line immediately — the SOS fund covers emergency care and evacuation.", severity: "critical" },
];

export const DISPATCH: DispatchStage[] = [
  { id: "st-trigger", num: 1, icon: "bi-telephone-inbound-fill", title: "You trigger SOS", who: "Worker", within: "immediately", body: "Call 0700 112 911, tap the SOS button in your dashboard, or WhatsApp the support line. Any channel opens the same incident." },
  { id: "st-incident", num: 2, icon: "bi-clipboard2-pulse", title: "Incident created", who: "WORKMO SOS ops", within: "≤ 2 minutes", body: "An incident is opened (WM-SOS-…) with your location, category, severity and the people already on the case." },
  { id: "st-notify", num: 3, icon: "bi-megaphone-fill", title: "Everyone notified at once", who: "Ops · assigned agent · emergency contact · consulate", within: "≤ 5 minutes", body: "Your named agent, your emergency contact at home, and the Kenyan embassy or consulate in your country are alerted in parallel — SMS, WhatsApp and phone." },
  { id: "st-plan", num: 4, icon: "bi-map-fill", title: "Response plan agreed", who: "Assigned agent", within: "≤ 30 minutes", body: "Safe room, medical evacuation, police or labour-office referral, or legal representation — chosen against your incident and written to the thread." },
  { id: "st-repatriate", num: 5, icon: "bi-airplane-fill", title: "Repatriation coordinated", who: "Ops + travel desk", within: "same day where possible", body: "Flights, escorts and exit paperwork are booked. Costs are drawn from the SOS fund, not billed to you upfront." },
  { id: "st-safe", num: 6, icon: "bi-house-check-fill", title: "You are extracted safely", who: "Worker home", within: "24–72 hours typical", body: "You are met at JKIA, your family is updated, and a post-incident report is filed within 7 days." },
];

export const FUND_TIERS: FundTier[] = [
  { id: "tier-basic", label: "Basic", contributionKes: 300, cadence: "monthly", coverKes: 150000, includes: ["Emergency medical up to KES 150,000", "Repatriation flight to JKIA", "24/7 line and named agent"] },
  { id: "tier-standard", label: "Standard", contributionKes: 500, cadence: "monthly", coverKes: 350000, includes: ["Everything in Basic", "Medical evacuation up to KES 350,000", "Consulate and labour-office filing", "Legal referral (first consultation)"] },
  { id: "tier-plus", label: "Plus", contributionKes: 250, cadence: "2-weekly", coverKes: 700000, includes: ["Everything in Standard", "Evacuation cover up to KES 700,000", "Lawyer representation in detention cases", "Family travel to visit you if hospitalised"] },
];

export const FUND_RULES = [
  { icon: "bi-person-plus", title: "Self-enroll", body: "Enrol any time from the Finance dashboard. No medical exam and no waiting period for accidents." },
  { icon: "bi-arrow-repeat", title: "Your cadence", body: "Choose monthly or every two weeks. Contributions are collected from your wallet, M-Pesa or virtual account." },
  { icon: "bi-shield-check", title: "What it pays for", body: "Repatriation flights and escorts, emergency medical care, agents on the ground, lawyers and legal support." },
  { icon: "bi-wallet2", title: "Your balance, your claim", body: "Contributions are held in your SOS fund and only drawn for an approved incident. Unused balance stays yours." },
  { icon: "bi-clock-history", title: "30-day cover gap", body: "If a contribution is missed, cover pauses after 30 days and resumes on the next payment. We warn you first." },
  { icon: "bi-file-earmark-medical", title: "Like danger insurance", body: "It works as group cover for the risks of working abroad — not as a savings product you can withdraw." },
];

export const PROTOCOLS: SafetyProtocol[] = [
  { id: "pr-checkin", icon: "bi-calendar-check", title: "Check in on a schedule", body: "A short WhatsApp check-in confirms you are safe and reachable. Miss two and your agent calls you.", cadence: "Weekly for the first 3 months, then monthly", how: "WhatsApp prompt from WORKMO; tap to confirm" },
  { id: "pr-docs", icon: "bi-folder-symlink", title: "Document copies held by WORKMO", body: "Passport, visa, offer letter and contract are in your vault. If originals are taken from you, we can prove your status.", cadence: "At onboarding, and on every renewal", how: "Upload in Documents; WORKMO never holds originals" },
  { id: "pr-embassy", icon: "bi-bank", title: "Embassy or consulate registration", body: "We register you with the Kenyan mission in your country so they know you are there before anything happens.", cadence: "Within 14 days of arrival", how: "WORKMO files it; you get the reference number" },
  { id: "pr-contact", icon: "bi-person-lines-fill", title: "Emergency contact on file", body: "One next of kin who is notified the moment an incident opens, with your location and your agent's number.", cadence: "At signup, reviewed yearly", how: "Settings → Account; changes need an OTP" },
  { id: "pr-safehouse", icon: "bi-house-lock", title: "Know your safe room", body: "Every placement has a designated safe room or shelter. Your agent shows you where it is on arrival.", cadence: "On arrival, refreshed yearly", how: "Walkthrough with your employer and agent" },
  { id: "pr-line", icon: "bi-telephone-outbound", title: "Keep the line in your phone", body: "Save 0700 112 911 and +254 712 345 678 as contacts before you fly — not in a note you cannot reach.", cadence: "Before departure", how: "Pre-departure training checklist" },
];

export const SOS_CONTACTS = {
  line: { display: "0700 112 911", intl: "+254 700 112 911", label: "SOS line · 24/7 · answered by a named agent" },
  whatsapp: { display: "+254 712 345 678", label: "WhatsApp support · 07:00–22:00 EAT · Swahili, English, Arabic" },
  sms: { shortcode: "22445", keyword: "SOS", label: "Text SOS to 22445 if you cannot speak" },
  desk: { label: "SOS command desk", where: "Nairobi HQ, Kimathi Way", hours: "Staffed 24/7" },
};

export const CONSOLES = [
  { country: "Saudi Arabia", city: "Riyadh", mission: "Embassy of Kenya, Diplomatic Quarter", ref: "KE-RUH-SOS-114" },
  { country: "Qatar", city: "Doha", mission: "Embassy of Kenya, West Bay", ref: "KE-DOH-SOS-077" },
  { country: "United Arab Emirates", city: "Dubai", mission: "Consulate General of Kenya, Bur Dubai", ref: "KE-DXB-SOS-203" },
  { country: "Kuwait", city: "Kuwait City", mission: "Embassy of Kenya, Shuwaikh Diplomatic Area", ref: "KE-KWI-SOS-041" },
  { country: "United Kingdom", city: "London", mission: "Kenya High Commission, Portland Place", ref: "KE-LON-SOS-318" },
  { country: "Germany", city: "Berlin", mission: "Embassy of Kenya, Tiergarten", ref: "KE-BER-SOS-126" },
  { country: "United States", city: "Washington DC", mission: "Embassy of Kenya, Massachusetts Avenue", ref: "KE-WAS-SOS-455" },
  { country: "Japan", city: "Tokyo", mission: "Embassy of Kenya, Kojimachi", ref: "KE-TYO-SOS-089" },
  { country: "Canada", city: "Ottawa", mission: "High Commission of Kenya, Wellington Street", ref: "KE-YOW-SOS-162" },
  { country: "Malta", city: "Valletta", mission: "Honorary Consulate of Kenya, Sliema", ref: "KE-MLA-SOS-017" },
];
