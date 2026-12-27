export type SupportTopicKey =
  | "applications"
  | "contracts"
  | "documents"
  | "wallet"
  | "sos"
  | "recruiter";

export type TicketCategory =
  | "Application"
  | "Contract & repayment"
  | "Documents & e-sign"
  | "Wallet & virtual account"
  | "SOS & safety"
  | "Employer issue"
  | "Recruiter & referral"
  | "Account & login";

export type TicketPriority = "low" | "normal" | "high" | "urgent";

export type TicketStatus = "open" | "in-progress" | "waiting-you" | "resolved" | "escalated";

export type Ticket = {
  id: string;
  ref: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  opened: string;
  lastReply: string;
  lastReplyBy: string;
  slaDue: string;
  slaState: "on-track" | "due-soon" | "breached" | "met";
  description: string;
  linkedRef?: string;
  attachments: number;
  timeline: { at: string; by: string; text: string }[];
};

export type Faq = {
  id: string;
  topic: SupportTopicKey;
  category: TicketCategory;
  question: string;
  answer: string;
  helpful: number;
  href: string;
  hrefLabel: string;
};

export type Guide = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  icon: string;
  steps: { title: string; detail: string; href: string }[];
};

export type Escalation = {
  level: 1 | 2 | 3;
  title: string;
  owner: string;
  reachable: string;
  sla: string;
  when: string;
};

export const topicMeta: Record<SupportTopicKey, { label: string; icon: string; tone: string; detail: string; href: string }> = {
  applications: { label: "Applications", icon: "bi-clipboard-check", tone: "--brand-primary", detail: "Apply, verify and track your job applications.", href: "/app/status" },
  contracts: { label: "Contracts & repayment", icon: "bi-file-earmark-text", tone: "--contract-half-half", detail: "Choose a contract, understand coverage and repay early.", href: "/app/contracts" },
  documents: { label: "Documents & e-sign", icon: "bi-folder2-open", tone: "--brand-purple", detail: "Upload, sign and renew your travel and identity papers.", href: "/app/documents" },
  wallet: { label: "Wallet & virtual account", icon: "bi-wallet2", tone: "--brand-secondary", detail: "Deposits, withdrawals, transfers and your virtual account.", href: "/finance/wallet" },
  sos: { label: "SOS & safety", icon: "bi-shield-exclamation", tone: "--brand-sos", detail: "Emergency response, check-ins and repatriation.", href: "/app/sos" },
  recruiter: { label: "Recruiter", icon: "bi-people", tone: "--brand-accent", detail: "Referrals, recruiter payouts and commission questions.", href: "/recruiter" },
};

export const faqs: Faq[] = [
  { id: "faq-01", topic: "applications", category: "Application", question: "How long does verification take?", answer: "Complete local applications are verified the same working day. Abroad applications need the employer's written confirmation, which usually takes 3–5 working days. You see every stage on your timeline.", helpful: 186, href: "/app/status", hrefLabel: "Track my application" },
  { id: "faq-02", topic: "applications", category: "Application", question: "Can I change my job after I apply?", answer: "Yes, before the employer confirms. Save the new role, select it and submit a change request from the application page. Changing after confirmation needs a case handler's approval.", helpful: 142, href: "/app/jobs", hrefLabel: "Browse jobs" },
  { id: "faq-03", topic: "applications", category: "Application", question: "Why was my application rejected?", answer: "Rejections list the factor that failed — identity, references, expense legitimacy, prior defaults or employer confirmation. You can add evidence and re-apply without paying a fee.", helpful: 118, href: "/app/timeline", hrefLabel: "See the reason" },
  { id: "faq-04", topic: "contracts", category: "Contract & repayment", question: "Which contract is cheapest for me?", answer: "Total Cover costs you nothing up front and WORKMO carries the cost. Half-Half and Customizable split costs. Sponsored is free if a third party pays. Compare the line items on the Contracts page.", helpful: 231, href: "/app/contracts", hrefLabel: "Compare contracts" },
  { id: "faq-05", topic: "contracts", category: "Contract & repayment", question: "Can I repay my loan early?", answer: "Yes — there is no early repayment penalty on any WORKMO contract. Pay the remaining balance from the repayment page, or switch to a lump sum. The schedule updates immediately.", helpful: 204, href: "/finance/repayment", hrefLabel: "Open repayment" },
  { id: "faq-06", topic: "contracts", category: "Contract & repayment", question: "What happens if I miss an instalment?", answer: "A reminder goes out 3 days before the due date. If you miss it, you get a 7-day grace period with no penalty. After grace, a case handler contacts you to agree a plan.", helpful: 167, href: "/finance/repayment", hrefLabel: "Plan a payment" },
  { id: "faq-07", topic: "contracts", category: "Contract & repayment", question: "Do I pay interest on local first-month cover?", answer: "No. The first-month cover has 0% interest and no arrangement fee. You repay the amount in three equal instalments from month two.", helpful: 139, href: "/app/local-jobs", hrefLabel: "Local jobs" },
  { id: "faq-08", topic: "documents", category: "Documents & e-sign", question: "Is my e-signature legally valid?", answer: "Yes, under Kenya's Kenya Information and Communications Act. Each signature stores a hash, a timestamp in EAT and the signer's name. Certified providers are connected in Phase 2.", helpful: 97, href: "/app/documents", hrefLabel: "Open the vault" },
  { id: "faq-09", topic: "documents", category: "Documents & e-sign", question: "What if my passport is held by my employer?", answer: "That is an employer-abuse case. Trigger SOS from the SOS console or message your case handler. WORKMO contacts the employer and the consulate for your country.", helpful: 256, href: "/app/sos", hrefLabel: "Open SOS" },
  { id: "faq-10", topic: "documents", category: "Documents & e-sign", question: "How do I renew an expiring document?", answer: "Open the vault, select the document and choose Renew. WORKMO can procure medical, police and attestation documents for you — allow 5 working days.", helpful: 113, href: "/app/services", hrefLabel: "Request a renewal" },
  { id: "faq-11", topic: "wallet", category: "Wallet & virtual account", question: "How do I deposit money to my wallet?", answer: "Use M-Pesa Paybill 400200 with your WM account number, or transfer from any Kenyan bank to your virtual account number. Deposits usually appear within minutes.", helpful: 178, href: "/finance/deposits", hrefLabel: "Open deposits" },
  { id: "faq-12", topic: "wallet", category: "Wallet & virtual account", question: "What are the withdrawal limits?", answer: "Standard limits are KES 150,000 per day and KES 500,000 per month. Limits can be raised after a repayment track record. Withdrawals to M-Pesa are instant during banking hours.", helpful: 92, href: "/finance/withdrawals", hrefLabel: "Withdraw" },
  { id: "faq-13", topic: "wallet", category: "Wallet & virtual account", question: "Why is my virtual account showing a different name?", answer: "Virtual accounts carry the name on your national ID. If it differs, update your details in Settings before you deposit. Mismatched names delay credits.", helpful: 64, href: "/app/settings", hrefLabel: "Update my name" },
  { id: "faq-14", topic: "sos", category: "SOS & safety", question: "How quickly will someone respond to SOS?", answer: "Critical incidents are acknowledged within 60 seconds by the SOS duty officer. Your assigned agent is paged in the same minute. High-severity incidents are acknowledged within 10 minutes.", helpful: 301, href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "faq-15", topic: "sos", category: "SOS & safety", question: "Who is told when I trigger SOS?", answer: "WORKMO SOS ops, your assigned agent, your emergency contact and — for incidents abroad — your country's consulate. Each channel is labelled SIMULATED in this build.", helpful: 175, href: "/app/sos", hrefLabel: "See dispatch" },
  { id: "faq-16", topic: "sos", category: "SOS & safety", question: "Who pays for repatriation?", answer: "The SOS fund pays for repatriation when your contributions are up to date. Fund claims are settled from the fund; any balance above the claim stays in your fund.", helpful: 149, href: "/finance/sos-fund", hrefLabel: "Open SOS fund" },
  { id: "faq-17", topic: "recruiter", category: "Recruiter & referral", question: "Can I refer a friend to WORKMO?", answer: "Yes. Share your referral link. When they become an active client, you earn KES 50 per month they remain active. Commissions appear in your recruiter wallet.", helpful: 83, href: "/recruiter", hrefLabel: "Recruiter dashboard" },
  { id: "faq-18", topic: "recruiter", category: "Recruiter & referral", question: "Why did my referral commission not arrive?", answer: "Commissions post after the referred client's first verified transaction. Check the referral's status on the recruiter dashboard — pending referrals show the blocking step.", helpful: 57, href: "/recruiter", hrefLabel: "Check referrals" },
  { id: "faq-19", topic: "applications", category: "Account & login", question: "I forgot my password. What now?", answer: "Use Forgot password on the sign-in page. We send a 6-digit OTP to your registered phone. If you no longer have that number, ask support to re-verify you with your national ID.", helpful: 210, href: "/auth/forgot-password", hrefLabel: "Reset password" },
  { id: "faq-20", topic: "wallet", category: "Account & login", question: "How do I change my wallet PIN?", answer: "Your wallet PIN is separate from your login password. Change it in Settings → Security. You need your current PIN and an authenticator code.", helpful: 71, href: "/app/settings", hrefLabel: "Open settings" },
];

export const guides: Guide[] = [
  {
    id: "g-apply",
    title: "How to apply for a job abroad",
    summary: "From a saved job to a verified application in six steps.",
    minutes: 6,
    icon: "bi-send-check",
    steps: [
      { title: "Save the job", detail: "Open a listing and tap Save. Saved roles stay in your job bag.", href: "/app/jobs" },
      { title: "Check the requirements", detail: "The checklist shows documents you still need. Request missing ones.", href: "/app/services" },
      { title: "Choose a contract", detail: "Compare contract coverage before you commit to one.", href: "/app/contracts" },
      { title: "Submit the application", detail: "Confirm your details and submit. You get a reference immediately.", href: "/app/status" },
      { title: "Watch verification", detail: "Each stage updates on your timeline with the actor who moved it.", href: "/app/timeline" },
      { title: "Sign your contract", detail: "Once verified, sign the offer and contract in the document vault.", href: "/app/documents" },
    ],
  },
  {
    id: "g-contract",
    title: "How to choose a financing contract",
    summary: "Match the contract to what you can afford up front.",
    minutes: 4,
    icon: "bi-sliders",
    steps: [
      { title: "Estimate your upfront money", detail: "Add visa, medical, ticket and attestation costs for your destination.", href: "/app/services" },
      { title: "Open the contract comparison", detail: "Look at the coverage line-item table, not just the headline rate.", href: "/app/contracts" },
      { title: "Check eligibility", detail: "Each contract lists the checks it needs — KYC, sponsor or endowment review.", href: "/app/contracts" },
      { title: "Pick and confirm", detail: "Select the contract. Your application keeps the choice on record.", href: "/app/contracts" },
    ],
  },
  {
    id: "g-esign",
    title: "How to e-sign a document",
    summary: "Sign offers, contracts and agreements in under two minutes.",
    minutes: 2,
    icon: "bi-vector-pen",
    steps: [
      { title: "Open the document", detail: "Go to Documents and select the file marked awaiting signature.", href: "/app/documents" },
      { title: "Read the summary", detail: "Check the parties, amounts and dates before you sign.", href: "/app/documents" },
      { title: "Type your full name", detail: "Use the name on your national ID exactly as printed.", href: "/app/documents" },
      { title: "Confirm and sign", detail: "A hash and EAT timestamp are stored with the signed copy.", href: "/app/documents" },
    ],
  },
  {
    id: "g-repay",
    title: "How to repay your loan early",
    summary: "Clear the balance sooner — no penalty, no surprises.",
    minutes: 3,
    icon: "bi-cash-coin",
    steps: [
      { title: "Open the repayment plan", detail: "See the remaining balance and the next instalment date.", href: "/finance/repayment" },
      { title: "Choose a lump sum or instalment", detail: "Pay any amount. Lump sums reduce the final instalment first.", href: "/finance/repayment" },
      { title: "Pay from your wallet", detail: "Use wallet balance, M-Pesa STK or your virtual account.", href: "/finance/pay" },
      { title: "Confirm the new schedule", detail: "The schedule updates immediately and appears on your timeline.", href: "/app/timeline" },
    ],
  },
  {
    id: "g-sos",
    title: "How to trigger SOS",
    summary: "What happens in the first minute, and what to say.",
    minutes: 2,
    icon: "bi-shield-exclamation",
    steps: [
      { title: "Tap Trigger SOS", detail: "The button is always visible in the top bar and on the SOS page.", href: "/app/sos" },
      { title: "Choose the category", detail: "Pick the closest match — war, violence, employer abuse, medical and more.", href: "/app/sos" },
      { title: "Confirm your location", detail: "Give the street and building. Live GPS fills in if you allow it.", href: "/app/sos" },
      { title: "Say if it is safe to call", detail: "If not, choose message only. Agents never call when it puts you at risk.", href: "/app/sos" },
    ],
  },
];

export const escalationLevels: Escalation[] = [
  { level: 1, title: "Case handler", owner: "Grace Wambui · Nairobi desk", reachable: "Support thread", sla: "4 working hours", when: "Any open ticket" },
  { level: 2, title: "Supervisor review", owner: "Support supervisor · Eldoret", reachable: "Escalation form", sla: "1 working day", when: "Unresolved after 2 replies" },
  { level: 3, title: "Operations director", owner: "WORKMO operations", reachable: "24/7 line", sla: "Same working day", when: "Unfair decision or money dispute" },
];

export const tickets: Ticket[] = [
  {
    id: "tk-01",
    ref: "WM-TKT-2025-0198",
    subject: "Employer confirmation still missing on warehouse role",
    category: "Application",
    priority: "high",
    status: "in-progress",
    opened: "25 Jan 2025 · 09:12 EAT",
    lastReply: "02 Feb 2025 · 18:40 EAT",
    lastReplyBy: "Grace Wambui",
    slaDue: "03 Feb 2025 · 13:00 EAT",
    slaState: "due-soon",
    description: "Kilimanjaro Logistics confirmed the role in writing but not the start date. Verification is stuck on factor five.",
    linkedRef: "WM-APP-2025-0512-LOCAL",
    attachments: 1,
    timeline: [
      { at: "25 Jan 2025 · 09:12 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "25 Jan 2025 · 14:30 EAT", by: "Support", text: "Assigned to case handler Grace Wambui." },
      { at: "01 Feb 2025 · 11:40 EAT", by: "Grace Wambui", text: "Expense legitimacy cleared. Waiting on start date from employer." },
      { at: "02 Feb 2025 · 18:40 EAT", by: "Grace Wambui", text: "Your employer-county form is with the verifier. I will confirm tomorrow." },
    ],
  },
  {
    id: "tk-02",
    ref: "WM-TKT-2025-0187",
    subject: "Instalment 2 — can I pay early?",
    category: "Contract & repayment",
    priority: "normal",
    status: "resolved",
    opened: "28 Jan 2025 · 10:02 EAT",
    lastReply: "28 Jan 2025 · 14:20 EAT",
    lastReplyBy: "Mercy Wanjiru",
    slaDue: "29 Jan 2025 · 10:02 EAT",
    slaState: "met",
    description: "Asked whether instalment 2 of the Mombasa cover loan can be paid before 05 February.",
    linkedRef: "WM-APP-2024-0881-LOCAL",
    attachments: 0,
    timeline: [
      { at: "28 Jan 2025 · 10:02 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "28 Jan 2025 · 14:20 EAT", by: "Mercy Wanjiru", text: "Yes — pay early from the repayment page. No penalty applies." },
    ],
  },
  {
    id: "tk-03",
    ref: "WM-TKT-2025-0172",
    subject: "Offer letter signing link expired",
    category: "Documents & e-sign",
    priority: "normal",
    status: "resolved",
    opened: "12 Jan 2025 · 08:55 EAT",
    lastReply: "12 Jan 2025 · 11:05 EAT",
    lastReplyBy: "Samuel Ochieng",
    slaDue: "13 Jan 2025 · 08:55 EAT",
    slaState: "met",
    description: "The signing link in the vault expired before I could sign the Al Noor offer letter.",
    linkedRef: "WM-APP-2025-0412",
    attachments: 0,
    timeline: [
      { at: "12 Jan 2025 · 08:55 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "12 Jan 2025 · 11:05 EAT", by: "Samuel Ochieng", text: "New signing link issued. Signed copy is in your vault." },
    ],
  },
  {
    id: "tk-04",
    ref: "WM-TKT-2025-0161",
    subject: "Mobile deposit not reflected in wallet",
    category: "Wallet & virtual account",
    priority: "high",
    status: "waiting-you",
    opened: "21 Jan 2025 · 16:20 EAT",
    lastReply: "23 Jan 2025 · 09:10 EAT",
    lastReplyBy: "Support",
    slaDue: "24 Jan 2025 · 16:20 EAT",
    slaState: "breached",
    description: "Sent KES 8,000 via M-Pesa on 21 January. Wallet shows the old balance.",
    attachments: 1,
    timeline: [
      { at: "21 Jan 2025 · 16:20 EAT", by: "Oscar Kipkania", text: "Ticket opened with M-Pesa confirmation." },
      { at: "23 Jan 2025 · 09:10 EAT", by: "Support", text: "Please share the M-Pesa transaction code so we can match the credit." },
    ],
  },
  {
    id: "tk-05",
    ref: "WM-TKT-2025-0144",
    subject: "Employer keeping my passport",
    category: "SOS & safety",
    priority: "urgent",
    status: "escalated",
    opened: "02 Feb 2025 · 18:55 EAT",
    lastReply: "02 Feb 2025 · 19:12 EAT",
    lastReplyBy: "SOS duty officer",
    slaDue: "02 Feb 2025 · 19:00 EAT",
    slaState: "met",
    description: "Riyadh employer holding my passport since December. Moved to SOS operations.",
    linkedRef: "WM-SOS-2025-0148",
    attachments: 0,
    timeline: [
      { at: "02 Feb 2025 · 18:55 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "02 Feb 2025 · 19:00 EAT", by: "Support", text: "Escalated to SOS operations — incident WM-SOS-2025-0148." },
      { at: "02 Feb 2025 · 19:12 EAT", by: "SOS duty officer", text: "Agent dispatched. Consulate notified." },
    ],
  },
  {
    id: "tk-06",
    ref: "WM-TKT-2025-0139",
    subject: "Referral commission missing for Rehema Milimo",
    category: "Recruiter & referral",
    priority: "normal",
    status: "resolved",
    opened: "18 Dec 2024 · 09:40 EAT",
    lastReply: "19 Dec 2024 · 11:20 EAT",
    lastReplyBy: "Recruiter desk",
    slaDue: "20 Dec 2024 · 09:40 EAT",
    slaState: "met",
    description: "Rehema completed his first verified transaction but the commission has not posted.",
    linkedRef: "WM-REF-2024-0071",
    attachments: 0,
    timeline: [
      { at: "18 Dec 2024 · 09:40 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "19 Dec 2024 · 11:20 EAT", by: "Recruiter desk", text: "Referral confirmed — KES 50 commission credited." },
    ],
  },
  {
    id: "tk-07",
    ref: "WM-TKT-2025-0133",
    subject: "Need certified copy of my timeline for a visa file",
    category: "Documents & e-sign",
    priority: "normal",
    status: "in-progress",
    opened: "30 Jan 2025 · 13:15 EAT",
    lastReply: "31 Jan 2025 · 10:00 EAT",
    lastReplyBy: "Records desk",
    slaDue: "03 Feb 2025 · 13:15 EAT",
    slaState: "due-soon",
    description: "The embassy wants a certified timeline export for January 2025.",
    attachments: 0,
    timeline: [
      { at: "30 Jan 2025 · 13:15 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "31 Jan 2025 · 10:00 EAT", by: "Records desk", text: "Certification in progress — two working days." },
    ],
  },
  {
    id: "tk-08",
    ref: "WM-TKT-2024-1287",
    subject: "Account locked after wrong PIN",
    category: "Account & login",
    priority: "high",
    status: "resolved",
    opened: "08 Dec 2024 · 07:50 EAT",
    lastReply: "08 Dec 2024 · 08:30 EAT",
    lastReplyBy: "Support",
    slaDue: "08 Dec 2024 · 11:50 EAT",
    slaState: "met",
    description: "Wallet PIN entered wrong three times. Account locked on my phone.",
    attachments: 0,
    timeline: [
      { at: "08 Dec 2024 · 07:50 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "08 Dec 2024 · 08:30 EAT", by: "Support", text: "Unlocked after identity check. Use the PIN reset in Settings." },
    ],
  },
  {
    id: "tk-09",
    ref: "WM-TKT-2024-1244",
    subject: "Employer overtime not in payslip",
    category: "Employer issue",
    priority: "normal",
    status: "resolved",
    opened: "14 Nov 2024 · 15:25 EAT",
    lastReply: "02 Dec 2024 · 12:10 EAT",
    lastReplyBy: "WORKMO compliance",
    slaDue: "18 Nov 2024 · 15:25 EAT",
    slaState: "met",
    description: "October overtime hours are missing from the Al Noor payslip.",
    linkedRef: "WM-ISS-2024-1244",
    attachments: 2,
    timeline: [
      { at: "14 Nov 2024 · 15:25 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "02 Dec 2024 · 12:10 EAT", by: "WORKMO compliance", text: "Corrected in the December payroll with back pay." },
    ],
  },
  {
    id: "tk-10",
    ref: "WM-TKT-2024-1198",
    subject: "Cannot find Local First-Month cover in my contract list",
    category: "Contract & repayment",
    priority: "low",
    status: "resolved",
    opened: "22 Oct 2024 · 11:00 EAT",
    lastReply: "22 Oct 2024 · 13:45 EAT",
    lastReplyBy: "Support",
    slaDue: "24 Oct 2024 · 11:00 EAT",
    slaState: "met",
    description: "The cover option appeared only after I picked a local role.",
    attachments: 0,
    timeline: [
      { at: "22 Oct 2024 · 11:00 EAT", by: "Oscar Kipkania", text: "Ticket opened." },
      { at: "22 Oct 2024 · 13:45 EAT", by: "Support", text: "Correct — local cover appears on local listings only. Explained in the FAQ." },
    ],
  },
  {
    id: "tk-11",
    ref: "WM-TKT-2025-0108",
    subject: "Medical certificate renewal — panel clinic location",
    category: "Documents & e-sign",
    priority: "normal",
    status: "open",
    opened: "24 Jan 2025 · 08:20 EAT",
    lastReply: "24 Jan 2025 · 08:20 EAT",
    lastReplyBy: "Oscar Kipkania",
    slaDue: "29 Jan 2025 · 08:20 EAT",
    slaState: "breached",
    description: "Which panel clinic in Nairobi accepts the renewal for my Gulf file?",
    attachments: 0,
    timeline: [{ at: "24 Jan 2025 · 08:20 EAT", by: "Oscar Kipkania", text: "Ticket opened." }],
  },
  {
    id: "tk-12",
    ref: "WM-TKT-2025-0092",
    subject: "Japan visa slot date change",
    category: "Application",
    priority: "normal",
    status: "open",
    opened: "18 Jan 2025 · 14:10 EAT",
    lastReply: "18 Jan 2025 · 14:10 EAT",
    lastReplyBy: "Oscar Kipkania",
    slaDue: "21 Jan 2025 · 14:10 EAT",
    slaState: "breached",
    description: "Can the Tokyo visa slot of 14 February be moved if my start date changes?",
    linkedRef: "WM-APP-2025-0377",
    attachments: 0,
    timeline: [{ at: "18 Jan 2025 · 14:10 EAT", by: "Oscar Kipkania", text: "Ticket opened." }],
  },
];

export const ticketCategories: TicketCategory[] = [
  "Application",
  "Contract & repayment",
  "Documents & e-sign",
  "Wallet & virtual account",
  "SOS & safety",
  "Employer issue",
  "Recruiter & referral",
  "Account & login",
];

export const supportHours = {
  live: "Mon–Sat 07:00–20:00 EAT",
  sos: "24 hours · 7 days",
  whatsapp: "+254 711 000 111",
  sosLine: "+254 800 720 000",
  email: "help@workmo.co.ke",
};
