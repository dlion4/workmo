/* J-4 services for Oscar Kipkania — eight facilitation services with per-worker
   state, live requests, training progress, the document pipeline, his training
   accommodation and a service history. Dates are EAT. */

import type { Accommodation, PipelineStage, ServiceHistoryItem, ServiceRequest, TrainingAssignment, WorkerService } from "@/types/app";

export const WORKER_SERVICES: WorkerService[] = [
  { slug: "airport-transport", name: "Airport transport", icon: "bi-truck", blurb: "Named driver meets you at JKIA, checks you in and drives you to your employer or housing.", priceKes: 5000, unit: "per trip", coveredBy: ["total-cover", "half-half", "customizable"], state: "eligible", stateNote: "Covered under Total Cover when your visa is stamped", eta: "Booked 72h before departure", lineItem: "Transport" },
  { slug: "skills-training", name: "Skills training", icon: "bi-mortarboard", blurb: "Sector courses in Nairobi, Mombasa, Eldoret and Kakamega — workplace safety, worker rights and role skills.", priceKes: 18000, unit: "per course", coveredBy: ["total-cover", "half-half", "customizable", "endowment"], state: "in-progress", stateNote: "Gulf cultural orientation in progress", eta: "Next session 3 Dec 2026", lineItem: "Training" },
  { slug: "training-accommodation", name: "Training accommodation", icon: "bi-house-heart", blurb: "Clean shared housing near your training centre, with water, power and Wi-Fi included.", priceKes: 12000, unit: "per week", coveredBy: ["total-cover", "customizable"], state: "in-progress", stateNote: "Staying at Kakamega hub annexe until 19 Dec", eta: "Checked in 24 Nov 2026", lineItem: "Accommodation" },
  { slug: "document-processing", name: "Document processing", icon: "bi-folder2-open", blurb: "Passport, police clearance, offer letter and contract checks, tracked in your vault with expiry alerts.", priceKes: 15000, unit: "handling", coveredBy: ["total-cover", "half-half", "customizable"], state: "in-progress", stateNote: "3 of 6 documents ready", eta: "Medical due 4 Dec 2026", lineItem: "Offer-letter processing" },
  { slug: "visa-permit", name: "Visa & permit support", icon: "bi-stamp", blurb: "Embassy and sponsor paperwork, interview prep and a check against your offer letter before booking flights.", priceKes: 45000, unit: "filing", coveredBy: ["total-cover", "customizable", "sponsored"], state: "eligible", stateNote: "Files once your medical clears", eta: "2–6 weeks after medical", lineItem: "Visa & embassy" },
  { slug: "medical-bookings", name: "Medical bookings", icon: "bi-heart-pulse", blurb: "Gulf-approved clinic bookings with transport to the centre and re-test support if you fail.", priceKes: 8500, unit: "per test", coveredBy: ["total-cover", "half-half", "customizable"], state: "eligible", stateNote: "Wafid clinic slot held for 3 Dec 2026", eta: "Attend 3 Dec 2026", lineItem: "Medical" },
  { slug: "sos-coverage", name: "SOS coverage", icon: "bi-life-preserver", blurb: "24/7 line to a named agent, emergency medical fund and consulate liaison while abroad.", priceKes: 500, unit: "per month", coveredBy: ["total-cover", "endowment", "half-half"], state: "in-progress", stateNote: "Standard tier active · KES 4,200 in your fund", eta: "Next contribution 5 Dec 2026", lineItem: "SOS fund" },
  { slug: "repatriation", name: "Repatriation", icon: "bi-airplane", blurb: "If you must come home early: flight, escort, exit paperwork and a fund claim — no upfront fee.", priceKes: 0, unit: "claim-based", coveredBy: ["total-cover", "endowment"], state: "not-eligible", stateNote: "Available only once you are deployed abroad", eta: "Case opened ≤ 4h when needed", lineItem: "Repatriation" },
];

export const SERVICE_REQUESTS: ServiceRequest[] = [
  { id: "SR-2026-0041", slug: "medical-bookings", service: "Medical bookings", status: "scheduled", requestedAt: "2026-11-28T10:20:00+03:00", eta: "2026-12-03T08:30:00+03:00", agent: { name: "Faith Chebet", role: "Hub manager, Kakamega", phone: "+254 711 204 956" }, costKes: 8500, coveredBy: "total-cover", note: "Wafid clinic booking at Kakamega Level 5" },
  { id: "SR-2026-0038", slug: "skills-training", service: "Skills training", status: "in-progress", requestedAt: "2026-11-20T09:00:00+03:00", eta: "2026-12-12T16:30:00+03:00", agent: { name: "Daniel Wekesa", role: "Training facilitator", phone: "+254 722 118 402" }, costKes: 6000, coveredBy: "total-cover", note: "Gulf cultural orientation · 60% complete" },
  { id: "SR-2026-0035", slug: "training-accommodation", service: "Training accommodation", status: "in-progress", requestedAt: "2026-11-18T14:10:00+03:00", eta: "2026-12-19T10:00:00+03:00", agent: { name: "Faith Chebet", role: "Hub manager, Kakamega", phone: "+254 711 204 956" }, costKes: 24000, coveredBy: "total-cover", note: "Kakamega hub annexe, bed A-4" },
  { id: "SR-2026-0029", slug: "document-processing", service: "Document processing", status: "in-progress", requestedAt: "2026-11-24T09:30:00+03:00", eta: "2026-12-09T17:00:00+03:00", agent: { name: "Grace Njeri", role: "Head of verification", phone: "+254 700 112 911" }, costKes: 15000, coveredBy: "total-cover", note: "Passport and bio-data filed; medical open" },
  { id: "SR-2026-0022", slug: "airport-transport", service: "Airport transport", status: "requested", requestedAt: "2026-11-29T08:05:00+03:00", eta: "2026-12-20T05:30:00+03:00", agent: { name: "Zawadi Mutua", role: "Travel desk", phone: "+254 733 500 211" }, costKes: 5000, coveredBy: "total-cover", note: "JKIA pickup held pending visa stamp" },
  { id: "SR-2026-0018", slug: "sos-coverage", service: "SOS coverage", status: "in-progress", requestedAt: "2026-09-02T11:00:00+03:00", eta: "2026-12-05T09:00:00+03:00", agent: { name: "David Mwangi", role: "SOS & safety lead", phone: "+254 700 559 900" }, costKes: 500, coveredBy: "total-cover", note: "Standard tier · next contribution 5 Dec" },
  { id: "SR-2026-0011", slug: "visa-permit", service: "Visa & permit support", status: "scheduled", requestedAt: "2026-11-26T15:40:00+03:00", eta: "2027-01-15T12:00:00+03:00", agent: { name: "Rehema Milimo", role: "Hub manager, Mombasa", phone: "+254 711 204 956" }, costKes: 45000, coveredBy: "total-cover", note: "Saudi work visa file prepared, awaiting medical" },
  { id: "SR-2025-0142", slug: "document-processing", service: "Document processing", status: "completed", requestedAt: "2026-07-14T10:00:00+03:00", eta: "2026-07-28T16:00:00+03:00", agent: { name: "Grace Njeri", role: "Head of verification", phone: "+254 700 112 911" }, costKes: 4000, coveredBy: "self", receiptId: "WM-RCT-2026-0142", note: "Local job file — police clearance and KRA PIN" },
  { id: "SR-2025-0098", slug: "skills-training", service: "Skills training", status: "completed", requestedAt: "2026-06-02T09:00:00+03:00", eta: "2026-06-21T16:00:00+03:00", agent: { name: "Daniel Wekesa", role: "Training facilitator", phone: "+254 722 118 402" }, costKes: 9500, coveredBy: "self", receiptId: "WM-RCT-2026-0098", note: "Construction site safety, Mombasa hub" },
  { id: "SR-2025-0077", slug: "medical-bookings", service: "Medical bookings", status: "completed", requestedAt: "2026-05-11T08:30:00+03:00", eta: "2026-05-16T11:00:00+03:00", agent: { name: "Faith Chebet", role: "Hub manager, Kakamega", phone: "+254 711 204 956" }, costKes: 7500, coveredBy: "self", receiptId: "WM-RCT-2026-0077", note: "Fitness certificate for the Mombasa sales role" },
  { id: "SR-2025-0054", slug: "training-accommodation", service: "Training accommodation", status: "completed", requestedAt: "2026-04-01T10:00:00+03:00", eta: "2026-04-20T10:00:00+03:00", agent: { name: "Faith Chebet", role: "Hub manager, Kakamega", phone: "+254 711 204 956" }, costKes: 12000, coveredBy: "self", receiptId: "WM-RCT-2026-0054", note: "Kakamega annexe, 3 weeks" },
  { id: "SR-2025-0031", slug: "document-processing", service: "Document processing", status: "cancelled", requestedAt: "2026-02-18T12:00:00+03:00", eta: "2026-02-25T12:00:00+03:00", agent: { name: "Grace Njeri", role: "Head of verification", phone: "+254 700 112 911" }, costKes: 0, coveredBy: "self", note: "Cancelled — employer withdrew the vacancy" },
];

export const TRAINING: TrainingAssignment[] = [
  {
    moduleId: "trn-gulf", title: "Gulf cultural orientation & Arabic basics", icon: "bi-compass",
    venue: "Kakamega hub, Canon Awori Street", startsAt: "2026-11-24T09:00:00+03:00", endsAt: "2026-12-12T15:00:00+03:00",
    days: 3, progressPct: 60, attendedDays: 2, certificate: "pending",
    sessions: [
      { id: "TS-1", date: "2026-11-24T09:00:00+03:00", topic: "Customs, dress and prayer times", attendance: "present" },
      { id: "TS-2", date: "2026-11-28T09:00:00+03:00", topic: "Workplace hierarchy and speaking to supervisors", attendance: "present" },
      { id: "TS-3", date: "2026-12-03T09:00:00+03:00", topic: "60 Arabic phrases for work and safety", attendance: "upcoming" },
      { id: "TS-4", date: "2026-12-12T09:00:00+03:00", topic: "Reaching WORKMO SOS from abroad", attendance: "upcoming" },
    ],
  },
  {
    moduleId: "trn-construction", title: "Construction site safety", icon: "bi-hammer",
    venue: "Mombasa hub, Jubilee Arcade", startsAt: "2026-06-02T08:00:00+03:00", endsAt: "2026-06-21T16:00:00+03:00",
    days: 5, progressPct: 100, attendedDays: 5, certificate: "issued",
    sessions: [
      { id: "TS-5", date: "2026-06-02T08:00:00+03:00", topic: "PPE and working at height", attendance: "present" },
      { id: "TS-6", date: "2026-06-09T08:00:00+03:00", topic: "Scaffold and ladder inspection", attendance: "present" },
      { id: "TS-7", date: "2026-06-21T08:00:00+03:00", topic: "Incident reporting and first aid", attendance: "present" },
    ],
  },
];

export const PIPELINE: PipelineStage[] = [
  { id: "passport", label: "Passport", icon: "bi-file-earmark-person", status: "done", at: "2026-11-21T10:00:00+03:00", note: "Valid to Feb 2031 · copy in vault", docId: "DOC-0000-01" },
  { id: "medical", label: "Medical", icon: "bi-heart-pulse", status: "active", note: "Wafid clinic booked for 3 Dec 2026", docId: "DOC-0412-01" },
  { id: "visa", label: "Visa", icon: "bi-stamp", status: "pending", note: "Files once the medical clears", docId: "DOC-0412-03" },
  { id: "offer", label: "Offer letter", icon: "bi-file-earmark-text", status: "blocked", note: "Awaiting your e-signature by 3 Dec", docId: "DOC-0412-03" },
  { id: "ticket", label: "Air ticket", icon: "bi-airplane", status: "pending", note: "Issued after the visa stamp" },
  { id: "clearance", label: "Police clearance", icon: "bi-shield-check", status: "active", note: "DCI certificate in verification", docId: "DOC-0412-02" },
];

export const ACCOMMODATION: Accommodation = {
  id: "ACC-0007",
  name: "Kakamega hub annexe",
  address: "Canon Awori Street, behind the Kakamega Business Centre",
  county: "Kakamega",
  checkIn: "2026-11-24T16:00:00+03:00",
  checkOut: "2026-12-19T10:00:00+03:00",
  room: "Bed A-4, shared room (4 beds)",
  amenities: ["Bedding and linen", "Water and power included", "Wi-Fi (10 Mbps)", "Meals on training days", "Lockable wardrobe", "24h security guard"],
  rules: ["Curfew 22:00 unless on an evening class", "No visitors in the rooms", "Keep the shared kitchen clean", "Report faults to the house lead the same day"],
  houseLead: { name: "Achieng Odhiambo", phone: "+254 711 300 442" },
  status: "staying",
  monthlyKes: 12000,
  inspection: { at: "2026-11-22T11:00:00+03:00", by: "Faith Chebet", score: 4.6 },
};

export const SERVICE_HISTORY: ServiceHistoryItem[] = [
  { id: "H-01", service: "Document processing", slug: "document-processing", deliveredAt: "2026-07-28T16:00:00+03:00", costKes: 4000, coveredBy: "self", receiptId: "WM-RCT-2026-0142", rating: 4 },
  { id: "H-02", service: "Construction site safety", slug: "skills-training", deliveredAt: "2026-06-21T16:00:00+03:00", costKes: 9500, coveredBy: "self", receiptId: "WM-RCT-2026-0098", rating: 5 },
  { id: "H-03", service: "Medical bookings", slug: "medical-bookings", deliveredAt: "2026-05-16T11:00:00+03:00", costKes: 7500, coveredBy: "self", receiptId: "WM-RCT-2026-0077", rating: 4 },
  { id: "H-04", service: "Training accommodation", slug: "training-accommodation", deliveredAt: "2026-04-20T10:00:00+03:00", costKes: 12000, coveredBy: "self", receiptId: "WM-RCT-2026-0054", rating: 3 },
  { id: "H-05", service: "Document processing", slug: "document-processing", deliveredAt: "2026-02-26T12:00:00+03:00", costKes: 1500, coveredBy: "self", receiptId: "WM-RCT-2026-0031", rating: 4 },
  { id: "H-06", service: "Skills training", slug: "skills-training", deliveredAt: "2026-01-19T15:00:00+03:00", costKes: 18000, coveredBy: "self", receiptId: "WM-RCT-2026-0019", rating: 5 },
  { id: "H-07", service: "Medical bookings", slug: "medical-bookings", deliveredAt: "2025-11-08T10:00:00+03:00", costKes: 7000, coveredBy: "self", receiptId: "WM-RCT-2025-0884", rating: 3 },
  { id: "H-08", service: "Airport transport", slug: "airport-transport", deliveredAt: "2025-09-30T06:00:00+03:00", costKes: 5000, coveredBy: "self", receiptId: "WM-RCT-2025-0761", rating: 5 },
  { id: "H-09", service: "Document processing", slug: "document-processing", deliveredAt: "2025-08-14T11:00:00+03:00", costKes: 1500, coveredBy: "self", receiptId: "WM-RCT-2025-0702", rating: 4 },
  { id: "H-10", service: "SOS coverage", slug: "sos-coverage", deliveredAt: "2025-07-01T09:00:00+03:00", costKes: 300, coveredBy: "self", receiptId: "WM-RCT-2025-0651", rating: 5 },
  { id: "H-11", service: "Skills training", slug: "skills-training", deliveredAt: "2025-05-22T15:00:00+03:00", costKes: 6000, coveredBy: "self", receiptId: "WM-RCT-2025-0598", rating: 4 },
  { id: "H-12", service: "Training accommodation", slug: "training-accommodation", deliveredAt: "2025-05-20T10:00:00+03:00", costKes: 9000, coveredBy: "self", receiptId: "WM-RCT-2025-0597", rating: 4 },
];

export const SERVICE_FAQ = [
  { q: "Who pays for these services?", a: "It depends on your contract. Total Cover pays for transport, training, accommodation, documents, visa support and medical bookings. Half-Half splits them; Customizable covers whatever you did not elect to pay. The grid shows which of your contracts covers each service." },
  { q: "Can I request a service before I am placed?", a: "Yes. Training, document processing and medical bookings can start as soon as you have a live application. Airport transport and repatriation only apply around departure and deployment." },
  { q: "What happens if I cancel a request?", a: "Cancel free up to 48 hours before a booking. Inside 48 hours, any third-party cost (clinic, driver, ticket) is passed on at cost — we show you the figure before you confirm." },
  { q: "How fast are requests answered?", a: "Standard queue: one business day. Priority: within 24 hours. Express: same day in Nairobi and Mombasa. Your request shows the agent assigned and the ETA." },
  { q: "Do these services come out of my loan?", a: "Only the ones your contract finances. Anything you request under a contract that does not cover it is quoted separately and paid from your wallet or M-Pesa before delivery." },
];
