/* H-7 Contact content — channels, support intake, FAQ, office hours (EAT). */

import type { Channel, IntakeCard, Office } from "@/types";

export const OFFICES: Office[] = [
  {
    id: "off-nairobi", name: "Nairobi HQ", kind: "hq", county: "Nairobi County",
    address: "4th Floor, Kimathi Way House, Kimathi Way, Nairobi CBD",
    landmark: "Two minutes from Kenyatta Avenue · lifts and step-free access",
    phone: "+254 20 765 4321", email: "nairobi@workmo.co.ke",
    lead: "Daniel Milimo", leadRole: "Head of Operations",
    lon: 36.82, lat: -1.29,
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:00", close: "17:30" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:00–17:30", "Sat · 09:00–13:00", "SOS desk · 24/7"],
    services: ["Walk-in registration", "Verification desk", "Pre-departure training centre", "SOS command desk"],
    label: { side: "right", dy: 0 },
  },
  {
    id: "off-mombasa", name: "Mombasa hub", kind: "hub", county: "Mombasa County",
    address: "2nd Floor, Jubilee Arcade, Moi Avenue, Mombasa",
    landmark: "Short walk from the Moi Avenue tusks",
    phone: "+254 41 223 4567", email: "mombasa@workmo.co.ke",
    lead: "Rehema Milimo", leadRole: "Hub Manager · Coast",
    lon: 39.67, lat: -4.04,
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:30", close: "17:00" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:30–17:00", "Sat · 09:00–13:00"],
    services: ["Gulf departures desk", "Wafid (GCC) medical referrals", "WhatsApp support centre (Swahili & Arabic)", "Document drop-off"],
    label: { side: "left", dy: 0 },
  },
  {
    id: "off-kisumu", name: "Kisumu hub", kind: "hub", county: "Kisumu County",
    address: "Mega Plaza, Oginga Odinga Street, Kisumu",
    landmark: "Five minutes' walk from the Kisumu bus park",
    phone: "+254 57 202 3344", email: "kisumu@workmo.co.ke",
    lead: "Achieng Odhiambo", leadRole: "Hub Manager · Nyanza",
    lon: 34.76, lat: -0.09, pin: { lon: 34.76, lat: -0.24 },
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:30", close: "17:00" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:30–17:00", "Sat · 09:00–13:00"],
    services: ["Recruiter onboarding", "Document checks", "Local jobs desk (First-Month-Cover)", "Family information sessions"],
    label: { side: "left", dy: 6 },
  },
  {
    id: "off-eldoret", name: "Eldoret hub", kind: "hub", county: "Uasin Gishu County",
    address: "Zion Mall, Uganda Road, Eldoret",
    landmark: "Along Uganda Road, opposite the main matatu stage",
    phone: "+254 53 203 1188", email: "eldoret@workmo.co.ke",
    lead: "Kiprono Rotich", leadRole: "Hub Manager · North Rift",
    lon: 35.27, lat: 0.51, pin: { lon: 35.47, lat: 0.62 },
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:30", close: "17:00" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:30–17:00", "Sat · 09:00–13:00"],
    services: ["Recruiter onboarding", "Driver & security screening", "Trans-Nzoia & Uasin Gishu outreach", "Medical test bookings"],
    label: { side: "right", dy: 0 },
  },
  {
    id: "off-kakamega", name: "Kakamega hub", kind: "hub", county: "Kakamega County",
    address: "Kakamega Business Centre, Canon Awori Street, Kakamega",
    landmark: "Two minutes from Muliro Gardens",
    phone: "+254 56 203 0761", email: "kakamega@workmo.co.ke",
    lead: "Faith Chebet", leadRole: "Hub Manager · Western",
    lon: 34.75, lat: 0.28, pin: { lon: 34.75, lat: 0.45 },
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:30", close: "17:00" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:30–17:00", "Sat · 09:00–13:00"],
    services: ["Recruiter onboarding (Kakamega & Bungoma)", "Endowment applications desk", "Walk-in registration", "Family information sessions"],
    label: { side: "left", dy: -6 },
  },
];

export const CHANNELS: Channel[] = [
  { id: "ch-call", name: "Call the office", icon: "bi-telephone-fill", value: "+254 20 765 4321", detail: "Mon–Fri 08:00–17:30 EAT · Sat 09:00–13:00", action: { kind: "tel", href: "tel:+254207654321", label: "Call now" } },
  { id: "ch-wa", name: "WhatsApp", icon: "bi-whatsapp", value: "+254 712 345 678", detail: "Replies in under 2 hours, 07:00–22:00 EAT · Swahili & English", action: { kind: "whatsapp", href: "https://wa.me/254712345678?text=Hello%20WORKMO%2C%20I%27d%20like%20help%20with", label: "Open WhatsApp" } },
  { id: "ch-sms", name: "SMS", icon: "bi-chat-square-text", value: "22445", detail: "Text HELP or your member ID · charged at your network rate", action: { kind: "sms", href: "sms:22445?body=HELP", label: "Send SMS" } },
  { id: "ch-email", name: "Email", icon: "bi-envelope-fill", value: "hello@workmo.co.ke", detail: "Statements & documents: documents@workmo.co.ke · reply within 1 business day", action: { kind: "mailto", href: "mailto:hello@workmo.co.ke", label: "Write email" } },
  { id: "ch-visit", name: "Visit an office", icon: "bi-geo-alt-fill", value: "Nairobi · Mombasa · Kisumu · Eldoret · Kakamega", detail: "Walk in with your ID — no appointment needed", action: { kind: "link", href: "#offices", label: "See offices" } },
];

export const INTAKE: IntakeCard[] = [
  { id: "in-job", icon: "bi-briefcase-fill", title: "I need a job", body: "Local or abroad. Sign up free, save jobs and pick a financing contract.", cta: "Create free account", href: "/auth/signup?intent=contact" },
  { id: "in-abroad", icon: "bi-life-preserver", title: "I'm abroad and need help", body: "SOS line, repatriation, passport or wage problems — how the 24/7 line works.", cta: "SOS & safety", href: "/sos" },
  { id: "in-recruiter", icon: "bi-people-fill", title: "I'm a recruiter", body: "Earn KES 500 per placement or KES 150/month recurring — register as a ground recruiter.", cta: "Recruiter signup", href: "/auth/signup?intent=recruiter" },
  { id: "in-partner", icon: "bi-buildings", title: "Partner with us", body: "Employers, NGOs and sponsors: place workers, fund placements or sponsor a cohort.", cta: "Talk to partnerships", openForm: { topic: "Employer partnership", message: "Hello WORKMO — we'd like to discuss partnering on placements." } },
  { id: "in-repay", icon: "bi-cash-coin", title: "I have a repayment question", body: "Instalments, early clearing, restructuring or a missed payment.", cta: "Ask finance", openForm: { topic: "Repayment / wallet / virtual account", message: "Hello — I have a question about my repayment." } },
  { id: "in-media", icon: "bi-newspaper", title: "Press & media", body: "Interviews, data on labour migration, comment on worker welfare.", cta: "Media enquiry", openForm: { topic: "Press & media", message: "Hello — I'm a journalist and would like to speak with WORKMO." } },
];

export const CONTACT_FAQ = [
  { q: "How do the contracts work?", a: "You pick one contract when you apply: Total Cover (we pay everything), Half-Half, Customizable (you choose what to pay), Sponsored, Endowment or User-Covers-All. The coverage breakdown is shown before you sign. Full comparison on the contracts page." },
  { q: "When does repayment start?", a: "Only after your first salary lands — month 2 of work for abroad jobs, months 2–4 for Local First-Month-Cover. Nothing is due while you wait for a visa or flight." },
  { q: "Is my data safe?", a: "Yes. WORKMO is registered with the Office of the Data Protection Commissioner (DPA 2019). Your data is stored in Kenya, encrypted in transit and at rest, and never sold. You can request access or deletion any time." },
  { q: "Which number should I use from abroad?", a: "WhatsApp +254 712 345 678 works on any network abroad. For emergencies, call the 24/7 SOS line 0700 112 911 — it is answered by a named agent." },
  { q: "How fast will I hear back?", a: "Forms and emails: one business day. WhatsApp: under 2 hours between 07:00 and 22:00 EAT. SOS: immediately, any time." },
];
