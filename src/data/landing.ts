import type { HowStep, LandingStat, NavLink } from "@/types";

/** H-1 S2 — the four count-up stats. */
export const LANDING_STATS: LandingStat[] = [
  {
    id: "placed", label: "Workers placed", value: 10000, suffix: "+", icon: "bi-people-fill",
    blurb: "Across Gulf, Europe, USA, Japan, Canada and Kenya since 2021.",
  },
  {
    id: "countries", label: "Countries covered", value: 38, icon: "bi-globe2",
    blurb: "From Doha and Riyadh to Toronto, London and Osaka.",
  },
  {
    id: "financed", label: "Financed for workers", value: 1.2, prefix: "KES ", suffix: "B", decimals: 1, icon: "bi-cash-coin",
    blurb: "Visas, passports, medicals, tickets and training — paid upfront by WORKMO.",
  },
  {
    id: "dashboards", label: "Dashboards, one account", value: 4, icon: "bi-grid-1x2-fill",
    blurb: "Jobs & Services, Finance, Recruiter and Admin — one login, one ledger.",
  },
];

/** H-1 S3 — 4-step os-draw flow + terminal outcome node. */
export const HOW_STEPS: HowStep[] = [
  {
    step: 1, icon: "bi-person-plus-fill", title: "Sign up",
    body: "Create your free WORKMO account in about 2 minutes — basic details only, no payment, no card.",
    ctaLabel: "Sign up free", ctaHref: "/auth/signup",
  },
  {
    step: 2, icon: "bi-bookmark-heart-fill", title: "Save a job",
    body: "Browse verified local and abroad jobs and save the ones you want into your JobBag.",
    ctaLabel: "Browse jobs", ctaHref: "/jobs",
  },
  {
    step: 3, icon: "bi-ui-checks-grid", title: "Pick a contract",
    body: "Choose Total Cover, Half-Half or any of 5+ contracts — and see exactly what WORKMO covers before you commit.",
    ctaLabel: "See contracts", ctaHref: "/contracts",
  },
  {
    step: 4, icon: "bi-airplane-fill", title: "We finance & place you",
    body: "WORKMO covers visa, passport, medical, air ticket and training — then places you with a verified employer.",
    ctaLabel: "Our services", ctaHref: "/services",
  },
];

export const HOW_OUTCOME = {
  icon: "bi-cash-stack",
  title: "You repay when earning",
  body: "Fixed instalments, pay-as-you-go from your salary, or a lump sum — from your wallet, M-Pesa or virtual account.",
};

/** Marketing nav (H-1 navbar) — every href is a real route (stubs for later steps). */
export const NAV_LINKS: NavLink[] = [
  { label: "About", href: "/about" },
  { label: "Company", href: "/company" },
  { label: "Services", href: "/services" },
  { label: "Jobs", href: "/jobs" },
  { label: "Contracts", href: "/contracts" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_NAV: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Platform",
    links: [
      { label: "Jobs board", href: "/jobs" },
      { label: "Financing contracts", href: "/contracts" },
      { label: "Services", href: "/services" },
      { label: "SOS & safety", href: "/sos" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Company", href: "/company" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Terms of service", href: "/terms" },
      { label: "Policies (privacy · refund · repayment · SOS)", href: "/policies" },
    ],
  },
];

export const SOS_LINE = {
  phone: "+254 700 112 911",
  display: "0700 112 911",
  hours: "24/7 · EAT",
};

export const OFFICE = {
  name: "WORKMO Ltd · Head office",
  address: "Kimathi Way, Nairobi, Kenya",
  phone: "+254 20 765 4321",
  email: "hello@workmo.co.ke",
};
