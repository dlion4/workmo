/* WORKMO — H-7 Contact (Phase-1 local mock). Phase 2: GET /api/contact → getContactPage() */

import type { Channel, IntakeCard, Office } from "@/types";
import { CHANNELS, CONTACT_FAQ, INTAKE, OFFICES } from "@/data/contact";
import { fakeLatency } from "@/data/format";

export interface ContactPageContent {
  channels: Channel[];
  intake: IntakeCard[];
  offices: Office[];
  faq: { q: string; a: string }[];
}

export async function getContactPage(): Promise<ContactPageContent> {
  await fakeLatency();
  return { channels: CHANNELS, intake: INTAKE, offices: OFFICES, faq: CONTACT_FAQ };
}
