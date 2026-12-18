/* WORKMO — H-2 About services (Phase-1 local mock; Phase 2: GET /api/about). */

import type { AboutModel, Leader, LandingStat, TimelineMilestone, ValueCard } from "@/types";
import { IMPACT, LEADERS, MODEL, TIMELINE, VALUES } from "@/data/about";
import { fakeLatency } from "@/data/format";

export interface AboutContent {
  timeline: TimelineMilestone[];
  model: AboutModel;
  impact: LandingStat[];
  leaders: Leader[];
  values: ValueCard[];
}

export async function getAboutContent(): Promise<AboutContent> {
  await fakeLatency();
  return { timeline: TIMELINE, model: MODEL, impact: IMPACT, leaders: LEADERS, values: VALUES };
}
