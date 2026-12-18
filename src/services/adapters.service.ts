/* WORKMO — integration adapters (workmoMO.md §3). Phase 1: every adapter is
   "ready-ui" and resolves to a designed SIMULATED state — never a fake "Sent".
   Phase 2 wires the real APIs behind the same signatures. */

import type { SimResult } from "@/types";
import { fakeLatency, simRef } from "@/data/format";

export type AdapterId =
  | "mpesa" | "airtel" | "bank-eft" | "virtual-account" | "sms-at"
  | "whatsapp" | "email-resend" | "esign" | "employer-feed" | "sos-dispatch";

export interface AdapterInfo {
  id: AdapterId;
  label: string;
  category: "money-in" | "money-out" | "transfer" | "messaging" | "documents" | "identity" | "emergency";
  status: "ready-ui";
  icon: string;
}

export async function listAdapters(): Promise<AdapterInfo[]> {
  await fakeLatency();
  return [
    { id: "mpesa", label: "M-Pesa Daraja (STK · B2C · B2B)", category: "money-in", status: "ready-ui", icon: "bi-phone-fill" },
    { id: "airtel", label: "Airtel Money", category: "money-in", status: "ready-ui", icon: "bi-phone" },
    { id: "bank-eft", label: "Bank EFT / RTGS (KCB 522522 · Equity 247247 · Coop 400200 · NCBA 885100)", category: "transfer", status: "ready-ui", icon: "bi-bank" },
    { id: "virtual-account", label: "Virtual bank account", category: "transfer", status: "ready-ui", icon: "bi-wallet2" },
    { id: "sms-at", label: "Africa's Talking SMS / OTP", category: "messaging", status: "ready-ui", icon: "bi-chat-square-text" },
    { id: "whatsapp", label: "WhatsApp Cloud API", category: "messaging", status: "ready-ui", icon: "bi-whatsapp" },
    { id: "email-resend", label: "Resend email", category: "messaging", status: "ready-ui", icon: "bi-envelope" },
    { id: "esign", label: "E-sign service", category: "documents", status: "ready-ui", icon: "bi-pen" },
    { id: "employer-feed", label: "Employer job feeds", category: "documents", status: "ready-ui", icon: "bi-rss" },
    { id: "sos-dispatch", label: "SOS dispatch bus", category: "emergency", status: "ready-ui", icon: "bi-telephone-inbound-fill" },
  ];
}

/** WhatsApp support CTA — SIMULATED open of the support chat. */
export async function openWhatsappSupport(): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("WA"),
    note: "SIMULATED — in Phase 2 this opens a WhatsApp Cloud API thread with WORKMO support (+254 700 112 911). No message was sent.",
  };
}

/** SOS line CTA — SIMULATED incident intake. */
export async function callSosLine(): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("SOS"),
    note: "SIMULATED — in Phase 2 this calls the 24/7 SOS line (0700 112 911) and opens incident WM-SOS-… with ops, your agent, emergency contact and consulate. Nothing was dispatched.",
  };
}

/** M-Pesa top-up CTA on integration surfaces — SIMULATED STK push. */
export async function mpesaStkSimulated(amountKes: number, phone: string): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("MP"),
    note: `SIMULATED — an STK push of KES ${amountKes.toLocaleString("en-KE")} to ${phone} would appear on your phone now. No money moved.`,
  };
}
