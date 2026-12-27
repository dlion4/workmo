export type SosCategory = "war" | "violence" | "death" | "court-order" | "illegal-stay" | "employer-abuse" | "medical";

export type SosSeverity = "critical" | "high" | "medium";

export type SosIncidentStatus =
  | "triggered"
  | "acknowledged"
  | "agent-dispatched"
  | "in-extraction"
  | "repatriated"
  | "resolved";

export type SosIncident = {
  id: string;
  ref: string;
  category: SosCategory;
  categoryLabel: string;
  severity: SosSeverity;
  status: SosIncidentStatus;
  country: string;
  city: string;
  worker: string;
  agent: string;
  agentDesk: string;
  started: string;
  resolvedAt: string | null;
  outcome: string;
  familyNotified: boolean;
  consulateNotified: boolean;
  eta: string | null;
  fundClaimKes: number;
  summary: string;
};

export type EmergencyContact = {
  id: string;
  name: string;
  relation: string;
  phone: string;
  channel: "Call" | "WhatsApp" | "SMS";
  group: "kin" | "workmo" | "consulate";
  country?: string;
  note: string;
  simulated: boolean;
};

export type CheckIn = {
  id: string;
  at: string;
  place: string;
  method: "App" | "WhatsApp" | "SMS";
  status: "confirmed" | "missed" | "late";
  note: string;
};

export type FundEntry = {
  id: string;
  at: string;
  amount: number;
  method: string;
  type: "contribution" | "claim" | "top-up";
  balanceAfter: number;
};

export type Repatriation = {
  id: string;
  status: "arranged" | "in-transit" | "arrived";
  transport: string;
  pickup: string;
  destination: string;
  eta: string;
  agent: string;
  flight: string;
  note: string;
};

export const sosCategories: { key: SosCategory; label: string; icon: string; severity: SosSeverity; detail: string }[] = [
  { key: "war", label: "War / conflict zone", icon: "bi-globe2", severity: "critical", detail: "Active conflict, bombing or evacuation orders around you." },
  { key: "violence", label: "Violence / threat", icon: "bi-exclamation-octagon", severity: "critical", detail: "Physical attack, armed threat or being held against your will." },
  { key: "death", label: "Death / serious injury", icon: "bi-heart-pulse", severity: "critical", detail: "A death or life-threatening injury in your household or workplace." },
  { key: "court-order", label: "Court order / arrest", icon: "bi-gavel", severity: "high", detail: "Arrest, detention or a court order you must respond to." },
  { key: "illegal-stay", label: "Illegal stay / papers", icon: "bi-card-text", severity: "high", detail: "Overstay, lost papers, cancelled visa or employer holding documents." },
  { key: "employer-abuse", label: "Employer abuse", icon: "bi-building-exclamation", severity: "high", detail: "Unpaid wages, threats, unsafe work or contract breach you cannot resolve." },
  { key: "medical", label: "Medical emergency", icon: "bi-hospital", severity: "medium", detail: "Illness or injury needing a hospital or evacuation." },
];

export const statusOrder: SosIncidentStatus[] = ["triggered", "acknowledged", "agent-dispatched", "in-extraction", "repatriated", "resolved"];

export const activeIncident: SosIncident = {
  id: "sos-active-01",
  ref: "WM-SOS-2025-0148",
  category: "employer-abuse",
  categoryLabel: "Employer abuse",
  severity: "high",
  status: "agent-dispatched",
  country: "Saudi Arabia",
  city: "Riyadh — Al Noor housing",
  worker: "Oscar Kipkania",
  agent: "Sarah Njeri",
  agentDesk: "Riyadh desk · Gulf ops",
  started: "02 Feb 2025 · 19:12 EAT",
  resolvedAt: null,
  outcome: "Live — agent en route to your housing",
  familyNotified: true,
  consulateNotified: true,
  eta: "38 min",
  fundClaimKes: 0,
  summary:
    "Wages withheld for 3 months and documents retained. WORKMO contacted the employer's HR and requested your passport and ticket; an agent is dispatched to your housing.",
};

export const incidentHistory: SosIncident[] = [
  {
    id: "sos-h-01",
    ref: "WM-SOS-2024-0312",
    category: "medical",
    categoryLabel: "Medical emergency",
    severity: "high",
    status: "resolved",
    country: "UAE",
    city: "Dubai — Deira",
    worker: "Faith Chebet",
    agent: "Ali Mwangi",
    agentDesk: "Gulf ops",
    started: "14 Nov 2024 · 22:40 EAT",
    resolvedAt: "16 Nov 2024 · 11:05 EAT",
    outcome: "Hospital cover settled",
    familyNotified: true,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 62000,
    summary: "Workplace fall. Ambulance, X-rays and 2 nights in hospital paid from the SOS fund.",
  },
  {
    id: "sos-h-02",
    ref: "WM-SOS-2024-0298",
    category: "illegal-stay",
    categoryLabel: "Illegal stay / papers",
    severity: "high",
    status: "resolved",
    country: "Qatar",
    city: "Doha — Mesaieed",
    worker: "Rehema Milimo",
    agent: "Sarah Njeri",
    agentDesk: "Riyadh desk · Gulf ops",
    started: "02 Oct 2024 · 16:20 EAT",
    resolvedAt: "09 Oct 2024 · 10:30 EAT",
    outcome: "Documents regularised",
    familyNotified: true,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 0,
    summary: "Iqama transfer delayed 6 weeks. WORKMO paid the transfer fee and secured a new sponsor.",
  },
  {
    id: "sos-h-03",
    ref: "WM-SOS-2024-0271",
    category: "employer-abuse",
    categoryLabel: "Employer abuse",
    severity: "high",
    status: "resolved",
    country: "Saudi Arabia",
    city: "Riyadh — Industrial City",
    worker: "Kelvin Mutua",
    agent: "Ali Mwangi",
    agentDesk: "Gulf ops",
    started: "21 Aug 2024 · 09:15 EAT",
    resolvedAt: "04 Sep 2024 · 14:40 EAT",
    outcome: "Arrears recovered",
    familyNotified: true,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 48000,
    summary: "4 months of unpaid wages. Case taken to the labour office; KES 118,000 recovered and repatriation paid.",
  },
  {
    id: "sos-h-04",
    ref: "WM-SOS-2024-0244",
    category: "violence",
    categoryLabel: "Violence / threat",
    severity: "critical",
    status: "resolved",
    country: "Japan",
    city: "Nagoya — Aichi",
    worker: "Grace Njeri",
    agent: "Zainab Noor",
    agentDesk: "Japan desk",
    started: "09 Jul 2024 · 23:50 EAT",
    resolvedAt: "10 Jul 2024 · 08:15 EAT",
    outcome: "Relocated to safe dorm",
    familyNotified: true,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 0,
    summary: "Assault outside the dorm. Police report filed same night; worker moved to a secured dorm.",
  },
  {
    id: "sos-h-05",
    ref: "WM-SOS-2024-0198",
    category: "death",
    categoryLabel: "Death / serious injury",
    severity: "critical",
    status: "resolved",
    country: "Kenya",
    city: "Mombasa — Likoni",
    worker: "Dennis Kiprop",
    agent: "Grace Wambui",
    agentDesk: "Nairobi desk",
    started: "12 May 2024 · 14:05 EAT",
    resolvedAt: "22 May 2024 · 16:30 EAT",
    outcome: "Family support settled",
    familyNotified: true,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 150000,
    summary: "Death in the household. Funeral transport and 1 month of support released from the SOS fund.",
  },
  {
    id: "sos-h-06",
    ref: "WM-SOS-2024-0166",
    category: "court-order",
    categoryLabel: "Court order / arrest",
    severity: "high",
    status: "resolved",
    country: "Kenya",
    city: "Nairobi — Milimani",
    worker: "Esther Nafula",
    agent: "Grace Wambui",
    agentDesk: "Nairobi desk",
    started: "03 Apr 2024 · 08:40 EAT",
    resolvedAt: "28 Apr 2024 · 12:00 EAT",
    outcome: "Legal aid secured",
    familyNotified: false,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 25000,
    summary: "Landlord dispute notice. Legal aid referred through the Nairobi desk and a settlement agreed.",
  },
  {
    id: "sos-h-07",
    ref: "WM-SOS-2023-0142",
    category: "medical",
    categoryLabel: "Medical emergency",
    severity: "high",
    status: "resolved",
    country: "Germany",
    city: "Berlin — Mitte",
    worker: "Mercy Wanjiru",
    agent: "Dennis Kiplagat",
    agentDesk: "Europe desk",
    started: "18 Dec 2023 · 21:10 EAT",
    resolvedAt: "20 Dec 2023 · 09:45 EAT",
    outcome: "Insurance claim opened",
    familyNotified: true,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 84000,
    summary: "Acute appendicitis. Emergency admission and surgery; insurance claim of KES 240,000 opened.",
  },
  {
    id: "sos-h-08",
    ref: "WM-SOS-2023-0119",
    category: "war",
    categoryLabel: "War / conflict zone",
    severity: "critical",
    status: "resolved",
    country: "Sudan",
    city: "Port Sudan — transit",
    worker: "Peter Kamau",
    agent: "Ali Mwangi",
    agentDesk: "Gulf ops",
    started: "27 Sep 2023 · 06:30 EAT",
    resolvedAt: "04 Oct 2023 · 18:00 EAT",
    outcome: "Evacuated — 3 workers",
    familyNotified: true,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 210000,
    summary: "Conflict escalation in transit. Convoy to Port Sudan and onward flights funded for 3 WORKMO workers.",
  },
  {
    id: "sos-h-09",
    ref: "WM-SOS-2023-0097",
    category: "employer-abuse",
    categoryLabel: "Employer abuse",
    severity: "high",
    status: "resolved",
    country: "Saudi Arabia",
    city: "Jeddah — Sharafiyah",
    worker: "Samuel Ochieng",
    agent: "Ali Mwangi",
    agentDesk: "Gulf ops",
    started: "11 Jul 2023 · 11:25 EAT",
    resolvedAt: "25 Jul 2023 · 13:10 EAT",
    outcome: "Passport recovered",
    familyNotified: true,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 0,
    summary: "Employer retained passports. Passport returned after consular contact; worker transferred to a new employer.",
  },
  {
    id: "sos-h-10",
    ref: "WM-SOS-2022-0084",
    category: "medical",
    categoryLabel: "Medical emergency",
    severity: "high",
    status: "resolved",
    country: "Canada",
    city: "Leamington — Ontario",
    worker: "Aisha Noor",
    agent: "Kevin Omondi",
    agentDesk: "Canada desk",
    started: "05 May 2022 · 17:55 EAT",
    resolvedAt: "12 May 2022 · 10:20 EAT",
    outcome: "Repatriation funded",
    familyNotified: true,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 180000,
    summary: "Severe injury on the greenhouse line. Air ambulance arranged and repatriation paid from the fund.",
  },
  {
    id: "sos-h-11",
    ref: "WM-SOS-2022-0061",
    category: "violence",
    categoryLabel: "Violence / threat",
    severity: "critical",
    status: "resolved",
    country: "Kenya",
    city: "Kisumu — Nyalenda",
    worker: "Oscar Kipkania",
    agent: "Grace Wambui",
    agentDesk: "Nairobi desk",
    started: "19 Feb 2022 · 20:15 EAT",
    resolvedAt: "21 Feb 2022 · 09:00 EAT",
    outcome: "Case closed by police",
    familyNotified: true,
    consulateNotified: false,
    eta: null,
    fundClaimKes: 0,
    summary: "Robbery attempt on the way home. Statement taken and the police case closed.",
  },
  {
    id: "sos-h-12",
    ref: "WM-SOS-2021-0043",
    category: "illegal-stay",
    categoryLabel: "Illegal stay / papers",
    severity: "high",
    status: "resolved",
    country: "Japan",
    city: "Tokyo — Shinjuku",
    worker: "Zainab Ali",
    agent: "Zainab Noor",
    agentDesk: "Japan desk",
    started: "08 Nov 2021 · 10:40 EAT",
    resolvedAt: "19 Nov 2021 · 15:25 EAT",
    outcome: "Status corrected",
    familyNotified: false,
    consulateNotified: true,
    eta: null,
    fundClaimKes: 0,
    summary: "Residence status lapse after employer bankruptcy. Immigration extension secured and contract continued.",
  },
];

export const emergencyContacts: EmergencyContact[] = [
  { id: "ec-01", name: "Esther Otieno", relation: "Mother · next of kin", phone: "+254 733 240 176", channel: "Call", group: "kin", note: "First emergency contact on file", simulated: false },
  { id: "ec-02", name: "Samuel Ochieng", relation: "Brother", phone: "+254 722 118 904", channel: "WhatsApp", group: "kin", note: "Receives check-in copies", simulated: false },
  { id: "ec-03", name: "Mercy Wanjiru", relation: "Spouse", phone: "+254 711 902 448", channel: "SMS", group: "kin", note: "Notified on every incident", simulated: false },
  { id: "ec-04", name: "Al Noor HR desk", relation: "Employer emergency line", phone: "+966 11 488 2210", channel: "Call", group: "workmo", note: "Contacted by WORKMO only", simulated: true },
  { id: "ec-05", name: "WORKMO SOS line", relation: "24/7 emergency line", phone: "+254 800 720 000", channel: "Call", group: "workmo", note: "Always answered within 60 seconds", simulated: true },
  { id: "ec-06", name: "WORKMO WhatsApp", relation: "Chat with a handler", phone: "+254 711 000 111", channel: "WhatsApp", group: "workmo", note: "Send your location when you cannot speak", simulated: true },
  { id: "ec-07", name: "Kenya Consulate, Riyadh", relation: "Consulate", phone: "+966 11 488 3223", channel: "Call", group: "consulate", country: "Saudi Arabia", note: "Notified automatically for Gulf incidents", simulated: true },
  { id: "ec-08", name: "Kenyan Embassy, Abu Dhabi", relation: "Embassy", phone: "+971 2 666 6635", channel: "Call", group: "consulate", country: "UAE", note: "Consular assistance for UAE incidents", simulated: true },
  { id: "ec-09", name: "Kenya Embassy, Doha", relation: "Embassy", phone: "+974 4483 6633", channel: "Call", group: "consulate", country: "Qatar", note: "Consular assistance for Qatar incidents", simulated: true },
  { id: "ec-10", name: "Kenya Consulate, Tokyo", relation: "Consulate", phone: "+81 3 5411 4478", channel: "Call", group: "consulate", country: "Japan", note: "Consular assistance for Japan incidents", simulated: true },
  { id: "ec-11", name: "Kenyan High Commission, Ottawa", relation: "High commission", phone: "+1 613 789 1171", channel: "Call", group: "consulate", country: "Canada", note: "Consular assistance for Canada incidents", simulated: true },
];

export const checkInHistory: CheckIn[] = [
  { id: "ci-01", at: "02 Feb 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "confirmed", note: "Safe. Incident triggered 12 min later." },
  { id: "ci-02", at: "02 Feb 2025 · 07:00 EAT", place: "Riyadh — Al Noor housing", method: "WhatsApp", status: "confirmed", note: "Normal shift day." },
  { id: "ci-03", at: "01 Feb 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "confirmed", note: "Safe." },
  { id: "ci-04", at: "01 Feb 2025 · 07:00 EAT", place: "Riyadh — Industrial City", method: "App", status: "late", note: "Late by 2h — arrived at shift." },
  { id: "ci-05", at: "31 Jan 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "confirmed", note: "Safe." },
  { id: "ci-06", at: "31 Jan 2025 · 07:00 EAT", place: "Riyadh — Industrial City", method: "App", status: "confirmed", note: "Safe." },
  { id: "ci-07", at: "30 Jan 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "SMS", status: "confirmed", note: "Safe." },
  { id: "ci-08", at: "30 Jan 2025 · 07:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "missed", note: "Missed — auto-alert sent to WORKMO, confirmed 40 min later." },
  { id: "ci-09", at: "29 Jan 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "confirmed", note: "Safe." },
  { id: "ci-10", at: "29 Jan 2025 · 07:00 EAT", place: "Riyadh — Industrial City", method: "WhatsApp", status: "confirmed", note: "Safe." },
  { id: "ci-11", at: "28 Jan 2025 · 19:00 EAT", place: "Riyadh — Al Noor housing", method: "App", status: "confirmed", note: "Safe." },
  { id: "ci-12", at: "28 Jan 2025 · 07:00 EAT", place: "Riyadh — Industrial City", method: "App", status: "confirmed", note: "Safe." },
];

export const fundEntries: FundEntry[] = [
  { id: "fe-01", at: "01 Feb 2025 · 08:05 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 84600 },
  { id: "fe-02", at: "02 Jan 2025 · 08:12 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 83100 },
  { id: "fe-03", at: "04 Dec 2024 · 08:09 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 81600 },
  { id: "fe-04", at: "14 Nov 2024 · 15:40 EAT", amount: -62000, method: "Claim WM-SOS-2024-0312", type: "claim", balanceAfter: 80100 },
  { id: "fe-05", at: "03 Nov 2024 · 08:11 EAT", amount: 25000, method: "One-off top-up", type: "top-up", balanceAfter: 142100 },
  { id: "fe-06", at: "04 Oct 2024 · 08:06 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 117100 },
  { id: "fe-07", at: "02 Sep 2024 · 08:14 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 115600 },
  { id: "fe-08", at: "01 Aug 2024 · 08:08 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 114100 },
  { id: "fe-09", at: "04 Jul 2024 · 08:10 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 112600 },
  { id: "fe-10", at: "03 Jun 2024 · 08:13 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 111100 },
  { id: "fe-11", at: "02 May 2024 · 08:07 EAT", amount: 1500, method: "M-Pesa Paybill 400200", type: "contribution", balanceAfter: 109600 },
  { id: "fe-12", at: "12 May 2024 · 16:30 EAT", amount: -150000, method: "Claim WM-SOS-2024-0198", type: "claim", balanceAfter: 108100 },
];

export const activeRepatriation: Repatriation = {
  id: "rp-active",
  status: "arranged",
  transport: "Commercial flight + airport transfer",
  pickup: "Al Noor housing, Exit 10, Riyadh — agent meets you at the gate",
  destination: "Nairobi JKIA, Terminal 1A",
  eta: "04 Feb 2025 · 21:35 EAT",
  agent: "Sarah Njeri",
  flight: "KQ 533 · Riyadh → Nairobi · 04 Feb 07:40 local",
  note: "Ticket issued by WORKMO. Passport returned by employer HR on 03 Feb — consular receipt filed.",
};

export const pastRepatriations: Repatriation[] = [
  {
    id: "rp-01",
    status: "arrived",
    transport: "Commercial flight",
    pickup: "Employer camp, Mesaieed",
    destination: "Nairobi JKIA",
    eta: "12 May 2022 · 18:10 EAT",
    agent: "Kevin Omondi",
    flight: "ET 801 · Doha → Nairobi",
    note: "Completed — air ambulance settled KES 180,000 from the fund.",
  },
  {
    id: "rp-02",
    status: "arrived",
    transport: "Evacuation convoy + flight",
    pickup: "Port Sudan harbour",
    destination: "Nairobi JKIA",
    eta: "04 Oct 2023 · 18:00 EAT",
    agent: "Ali Mwangi",
    flight: "Charter 12A · Port Sudan → Nairobi",
    note: "Completed — 3 WORKMO workers evacuated safely.",
  },
];

export const safetyTips = [
  { title: "Keep your papers with you", body: "Carry a copy of your passport and visa on your phone, and leave a scanned copy in the WORKMO vault. If an employer holds your originals, that is an incident — trigger SOS." },
  { title: "Share your location once", body: "Send your live location to WORKMO WhatsApp before a night journey. One tap beats a phone call when you cannot speak safely." },
  { title: "Never travel at night alone", body: "Most incidents happen between 21:00 and 05:00. Schedule work travel for daylight and tell a case handler when you cannot." },
  { title: "Keep cash limits low", body: "Hold only what you need for the week. Salary goes to your WORKMO virtual account — robbery risk drops sharply." },
  { title: "Check in on schedule", body: "A missed check-in is not a small thing: it auto-alerts WORKMO and a handler calls you within 15 minutes." },
  { title: "Know your consulate", body: "Your country's consulate is on this page and is notified automatically for Gulf, Japan, Europe and Canada incidents." },
  { title: "Medical kit and insurance", body: "Carry a small kit and know which hospital your employer's insurance covers. WORKMO opens the claim for you in an emergency." },
  { title: "Speak early, not late", body: "Report wage theft, unsafe work or threats the day they start. Early cases resolve in days; late cases take months." },
];

export const fundState = {
  balance: 84600,
  target: 250000,
  monthly: 1500,
  paybill: "M-Pesa Paybill 400200",
  account: "WM-SOS-0081",
  bankPaybill: "Equity Paybill 247247",
  contributors: 1,
  claimsPaid: 454000,
};

export const checkInCadence = {
  whileAbroad: "Every 12 hours",
  windows: ["07:00 EAT", "19:00 EAT"],
  missedAlertAfter: "15 minutes",
  channels: ["App", "WhatsApp", "SMS"],
  lastConfirmed: "02 Feb 2025 · 19:00 EAT",
  nextDue: "03 Feb 2025 · 07:00 EAT",
  streak: 10,
};
