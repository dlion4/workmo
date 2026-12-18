/* WORKMO — H-8 Terms (Phase-1 local mock). Phase 2: GET /api/terms */

import type { TermDef, TermsSection } from "@/types";
import { DEFINITIONS, TERMS_META, TERMS_SECTIONS } from "@/data/terms";
import { fakeLatency } from "@/data/format";

export interface TermsPageContent {
  meta: typeof TERMS_META;
  definitions: TermDef[];
  sections: TermsSection[];
}

export async function getTermsPage(): Promise<TermsPageContent> {
  await fakeLatency();
  return { meta: TERMS_META, definitions: DEFINITIONS, sections: TERMS_SECTIONS };
}
