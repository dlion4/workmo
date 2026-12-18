import type { ServiceInfo } from "@/types";

/** Facilitation services (workmoMO.md H-4 / H-1 S6 teaser — 5 chips shown). */
export const SERVICES: ServiceInfo[] = [
  {
    id: "WM-SVC-001", name: "Visa & document processing", icon: "bi-file-earmark-text",
    blurb: "Passport, police clearance, medical, offer letter and visa filing — tracked in your document vault with expiry alerts.",
    priceKes: 15000, simNote: "Phase 1: checklist + document vault; embassy slots booked in Phase 2.",
  },
  {
    id: "WM-SVC-002", name: "Pre-departure training", icon: "bi-mortarboard",
    blurb: "2-week bootcamp in Nairobi: workplace safety, Arabic bio-data basics, money handling abroad and worker rights.",
    priceKes: 25000, simNote: "Curriculum live; in-app video modules land in Phase 4.",
  },
  {
    id: "WM-SVC-003", name: "Accommodation arrangement", icon: "bi-house-heart",
    blurb: "Verified employer housing or vetted shared apartments near your workplace — inspected before you fly.",
    priceKes: 30000,
  },
  {
    id: "WM-SVC-004", name: "Airport transport & pickup", icon: "bi-truck",
    blurb: "JKIA pickup, check-in assistance and a named contact waiting at your destination airport.",
    priceKes: 5000, simNote: "Partner drivers confirmed 72h before departure (SIMULATED in Phase 1).",
  },
  {
    id: "WM-SVC-005", name: "SOS & emergency cover", icon: "bi-telephone-inbound",
    blurb: "24/7 SOS line, emergency repatriation fund, consulate liaison and family support while you're abroad.",
    simNote: "SOS dispatch SIMULATED in Phase 1 — the line, fund and workflow render fully.",
  },
  {
    id: "WM-SVC-006", name: "Air-ticket booking", icon: "bi-airplane",
    blurb: "Negotiated fares on Qatar Airways, Emirates, Kenya Airways and more — payable via your contract.",
    priceKes: 85000, simNote: "Live fares land in Phase 2; contract coverage applies now.",
  },
  {
    id: "WM-SVC-007", name: "Wallet & virtual account", icon: "bi-wallet2",
    blurb: "A Workmo wallet plus a virtual Kenyan bank account that receives your salary and auto-collects repayments.",
    simNote: "Partner-bank API wires in Phase 2; balances and statements render now.",
  },
  {
    id: "WM-SVC-008", name: "Loans, advances & savings", icon: "bi-cash-stack",
    blurb: "Salary advances, quick loans and goal-based savings inside the wallet — with a live repayment calculator.",
  },
];

/** The 5 chips on H-1 S6 (transport · training · accommodation · docs · SOS). */
export const TEASER_SERVICE_IDS = ["WM-SVC-004", "WM-SVC-002", "WM-SVC-003", "WM-SVC-001", "WM-SVC-005"];

export function serviceById(id: string): ServiceInfo | undefined {
  return SERVICES.find((s) => s.id === id);
}
