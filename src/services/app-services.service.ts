/* WORKMO — J-4 services (Phase-1 mutable store).
   Phase-2 signatures:
   GET  /api/app/services                  → getServicesData(memberId)
   POST /api/app/services/requests         → requestService(input)
   POST /api/app/services/requests/:id/cancel | reschedule | feedback
   POST /api/app/accommodation/issues      → reportAccommodationIssue */

import type { ContractType, SimResult } from "@/types";
import type { Accommodation, PipelineStage, ServiceHistoryItem, ServiceRequest, ServicesData, TrainingAssignment, WorkerService } from "@/types/app";
import { ACCOMMODATION, PIPELINE, SERVICE_FAQ, SERVICE_HISTORY, SERVICE_REQUESTS, TRAINING, WORKER_SERVICES } from "@/data/app-services";
import { fakeLatency, simRef } from "@/data/format";

let requests: ServiceRequest[] = [...SERVICE_REQUESTS];
let services: WorkerService[] = [...WORKER_SERVICES];
let history: ServiceHistoryItem[] = [...SERVICE_HISTORY];
let accommodation: Accommodation = { ...ACCOMMODATION };
const pipeline: PipelineStage[] = [...PIPELINE];

export async function getServicesData(): Promise<ServicesData> {
  await fakeLatency();
  return { services, requests, training: TRAINING, pipeline: [...pipeline], accommodation, history, faq: SERVICE_FAQ };
}

const result = (p: string, note: string): SimResult => ({ ok: true, mode: "simulated", ref: simRef(p), note });

export interface ServiceRequestInput {
  slug: string;
  preferredDate: string;
  location: string;
  level: "standard" | "priority" | "express";
  coveredBy: ContractType | "self";
  contactPhone: string;
  note?: string;
}

export async function requestService(input: ServiceRequestInput): Promise<SimResult> {
  await fakeLatency();
  const svc = services.find((s) => s.slug === input.slug);
  const id = `SR-2026-${String(50 + requests.filter((r) => r.id.startsWith("SR-2026")).length).padStart(4, "0")}`;
  const charge = input.level === "express" ? 8000 : input.level === "priority" ? 3000 : 0;
  requests = [{
    id, slug: input.slug, service: svc?.name ?? input.slug, status: "requested",
    requestedAt: new Date().toISOString(), eta: input.preferredDate,
    agent: { name: "Faith Chebet", role: "Hub manager, Kakamega", phone: "+254 711 204 956" },
    costKes: (svc?.priceKes ?? 0) + charge, coveredBy: input.coveredBy,
    note: `${input.level} service · ${input.location}${input.note ? ` · ${input.note}` : ""}`,
  }, ...requests];
  if (svc && svc.state === "eligible") services = services.map((s) => s.slug === svc.slug ? { ...s, state: "in-progress", stateNote: `Requested ${new Date().toISOString().slice(0, 10)}` } : s);
  return result("SVC", `${input.slug} requested for ${input.preferredDate.slice(0, 10)} at ${input.location}. Reference ${id}. Phase 2 dispatches it to the service desk; nothing was sent.`);
}

export async function cancelRequest(id: string, reason: string): Promise<SimResult> {
  await fakeLatency();
  requests = requests.map((r) => r.id === id ? { ...r, status: "cancelled", note: `Cancelled: ${reason}` } : r);
  return result("SVC", `Request ${id} cancelled on this device. Fee-free more than 48h before the booking; inside 48h any third-party cost is passed on at cost.`);
}

export async function rescheduleRequest(id: string, newDate: string, reason: string): Promise<SimResult> {
  await fakeLatency();
  requests = requests.map((r) => r.id === id ? { ...r, status: "scheduled", eta: newDate, note: `Rescheduled to ${newDate.slice(0, 10)} — ${reason}` } : r);
  return result("SVC", `Request ${id} moved to ${newDate.slice(0, 10)}. The assigned agent is notified in Phase 2.`);
}

export async function rateService(historyId: string, rating: 1 | 2 | 3 | 4 | 5, note: string): Promise<SimResult> {
  await fakeLatency();
  history = history.map((h) => h.id === historyId ? { ...h, rating } : h);
  return result("SVC", `Thanks — ${rating}/5 recorded for ${historyId}${note ? `: “${note.slice(0, 50)}”` : ""}. Feedback goes to the service desk only.`);
}

export async function reportAccommodationIssue(kind: string, detail: string): Promise<SimResult> {
  await fakeLatency();
  accommodation = { ...accommodation };
  return result("ACC", `“${kind}” reported for ${accommodation.name}. The house lead is notified in Phase 2 with your note: “${detail.slice(0, 50)}”.`);
}

export async function extendAccommodation(extraDays: number): Promise<SimResult> {
  await fakeLatency();
  const end = new Date(accommodation.checkOut);
  end.setDate(end.getDate() + extraDays);
  accommodation = { ...accommodation, checkOut: end.toISOString(), status: "booked" };
  return result("ACC", `Stay extended by ${extraDays} days to ${end.toISOString().slice(0, 10)}. The extra ${extraDays} nights are quoted against your contract before confirmation.`);
}

export async function bookTrainingSession(moduleId: string, sessionId: string): Promise<SimResult> {
  await fakeLatency();
  return result("TRN", `Seat requested for ${sessionId} in ${moduleId}. Phase 2 holds the seat and texts you the venue and time.`);
}

export async function downloadCertificate(moduleId: string, title: string): Promise<SimResult> {
  await fakeLatency();
  return result("TRN", `Certificate for ${title} queued for download (${moduleId}). Phase 2 issues a signed PDF; this build generates nothing.`);
}
