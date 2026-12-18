import type { TermDef, TermsSection } from "@/types";

/* H-8 Terms of Service — the public terms for workers, recruiters, employers and
   sponsors. Versioned; the version is what acceptance records. */

export const TERMS_META = {
  version: "2.1",
  effectiveFrom: "2026-09-01T00:00:00+03:00",
  lastUpdated: "2026-08-18T00:00:00+03:00",
  reviewedBy: "Grace Njeri, Head of Verification",
  companyNo: "PVT-7LUQ2B9X",
  kraPin: "P052147893K",
};

export const DEFINITIONS: TermDef[] = [
  { term: "WORKMO", means: "WORKMO Limited, a private company incorporated in Kenya (PVT-7LUQ2B9X), trading as WORKMO." },
  { term: "Member", means: "Any person with a WORKMO account — a Worker, a Recruiter, or a staff user." },
  { term: "Worker", means: "A Member seeking or placed in a job, locally or abroad, through WORKMO." },
  { term: "Recruiter", means: "A ground employee who registers Workers and is paid a commission by WORKMO." },
  { term: "Sponsor", means: "A third party — a person, NGO or Employer — who pays a Worker's placement costs under a Sponsored contract." },
  { term: "Employer", means: "An organisation vetted by WORKMO that offers a job to a Worker." },
  { term: "Contract", means: "One of the financing agreements: Total Cover, Half-Half, Customizable, User-Covers-All, Sponsored, Endowment or Local First-Month-Cover." },
  { term: "Loan", means: "The amount WORKMO finances for a Worker, repayable from salary once the Worker is earning." },
  { term: "SOS Fund", means: "The emergency fund that covers repatriation and emergency medical costs for Workers abroad." },
  { term: "Platform", means: "The WORKMO website, apps and dashboards, including the wallet and virtual account." },
];

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: "eligibility", num: "3", title: "Eligibility & account",
    clauses: [
      { heading: "Age", body: "You must be 18 or older to open an account. WORKMO does not place minors." },
      { heading: "KYC", body: "Before any financing, you complete know-your-customer checks: national ID or passport matched to the government registry, a selfie, and two referees. We may refuse or suspend an account that fails these checks." },
      { heading: "One account", body: "One person, one account. Duplicate accounts are merged or closed. You may not let anyone else use your account." },
      { heading: "Your responsibilities", body: "You keep your login, OTP and 4-digit wallet PIN secret, keep your phone number current, and give us accurate information. You tell us within 7 days if your passport, ID or phone number changes." },
    ],
  },
  {
    id: "wnpl", num: "4", title: "Work-Now-Pay-Later terms",
    clauses: [
      { heading: "What we finance", body: "Under a financed Contract, WORKMO pays agreed line items — passport, medical, visa, air ticket, training, accommodation, transport and processing — before the job is secured. The exact split is shown in your coverage breakdown before you sign." },
      { heading: "Your repayment obligation", body: "You repay the financed amount plus the stated interest (reducing balance) from salary once you are earning. Total Cover 12%, Customizable 10%, Half-Half 8%, Sponsored 6%, Local First-Month-Cover 5%. Endowment carries no interest; User-Covers-All is a one-off KES 15,000 fee." },
      { heading: "When repayment starts", body: "Repayment starts only after your first salary is paid. Abroad, the first instalment is due in month 2 of work. For Local First-Month-Cover, in months 2–4. Nothing is due while you wait for a visa or a flight." },
      { heading: "If you are not placed", body: "If the visa is refused or the Employer withdraws before you travel, the financed amount is written off. Any amount you paid yourself is refunded to M-Pesa within 14 days." },
      { heading: "If you default", body: "A missed instalment is marked overdue. After 30 days we may pause new financing, and after 90 days we may restrict the wallet to repayment only. We do not use debt collectors and we do not report you without first writing to you." },
      { heading: "Repatriation cost recovery", body: "If the SOS Fund pays for your repatriation or emergency medical care, that cost is added to your Loan balance and repaid on the same schedule, unless the incident was caused by the Employer." },
    ],
  },
  {
    id: "recruiter", num: "5", title: "Recruiter terms",
    clauses: [
      { heading: "Commission", body: "WORKMO pays you KES 500 per Worker you place (status Solid), or KES 150 per month for each active abroad client if you elect recurring at onboarding. You also earn KES 50 per month per active client brought by a recruiter you referred." },
      { heading: "Who pays", body: "Commission is paid by WORKMO from its own revenue. It is never added to a Worker's Loan and never deducted from a Worker's salary." },
      { heading: "Payment details locked", body: "Your payout account (M-Pesa, bank or wallet) is locked after onboarding. Changing it needs a verified change request with a reason and an OTP, approved by an admin." },
      { heading: "Conduct", body: "You may not charge a Worker any fee, hold a passport, or misrepresent a job. A fraudulent placement is clawed back in full and reported to the National Employment Authority." },
    ],
  },
  {
    id: "employer", num: "6", title: "Employer & sponsor terms",
    clauses: [
      { heading: "Vetting", body: "An Employer is listed only after licence, reference and on-site accommodation checks. WORKMO may suspend an Employer that fails a repeat check." },
      { heading: "Placement", body: "WORKMO introduces vetted Workers. The Employer decides whom to hire and issues the offer letter, which must state salary, hours, housing and leave. WORKMO does not guarantee a placement to any Worker." },
      { heading: "Payment", body: "The Employer pays the Worker directly, on time, in the currency stated in the offer letter. WORKMO is not the Worker's employer and does not hold wages." },
      { heading: "Sponsors", body: "A Sponsor pays the agreed costs under a signed sponsor agreement and passes a legitimacy check (identity, source of funds). A Sponsor may not reclaim costs directly from the Worker." },
    ],
  },
  {
    id: "suspension", num: "7", title: "Suspension & termination",
    clauses: [
      { heading: "Lock", body: "We may lock an account for suspected fraud, a failed KYC check, or a security incident. A locked account can sign in but cannot move money." },
      { heading: "Freeze", body: "We may freeze an account under a legal order, an active dispute, or while a default over 90 days is reviewed. A freeze stops all transactions." },
      { heading: "Mark complete", body: "A placement is marked complete when the Contract term ends and the Worker has been paid. The record stays on your timeline." },
      { heading: "Mark loan-free", body: "A Loan is marked loan-free when the balance reaches zero, including any restructured or repatriation amounts. We confirm this in writing." },
      { heading: "Your right to close", body: "You may close your account any time, provided no Loan balance is outstanding. We keep records for 7 years as required by law." },
    ],
  },
];

/** plain text for the download button */
export function termsText(): string {
  const lines = [
    `WORKMO LIMITED — TERMS OF SERVICE  v${TERMS_META.version}`,
    `Effective ${TERMS_META.effectiveFrom.slice(0, 10)} · Company no. ${TERMS_META.companyNo} · KRA PIN ${TERMS_META.kraPin}`,
    "",
    "2. DEFINITIONS",
    ...DEFINITIONS.map((d) => `${d.term}: ${d.means}`),
  ];
  for (const s of TERMS_SECTIONS) {
    lines.push("", `${s.num}. ${s.title.toUpperCase()}`);
    for (const c of s.clauses) lines.push(`${c.heading}. ${c.body}`);
  }
  lines.push("", "Governing law: Republic of Kenya. Disputes: Nairobi courts, after good-faith negotiation.");
  return lines.join("\n");
}
