/* J-2 job listings — the worker's matching profile + saved filter seed. */

import type { SavedFilterSet, WorkerProfile } from "@/types/app";

/** Brian's onboarding preferences (would come from the A-3 draft in Phase 2). */
export const BRIAN_PROFILE: WorkerProfile = {
  regions: ["gulf", "europe"],
  sectors: ["security", "hospitality", "driver"],
  minSalaryKes: 90000,
  languages: ["English", "Kiswahili"],
  licences: ["Security guard licence", "Driving (PSV / Class C)"],
  experienceSectors: ["security", "hospitality"],
  localOnly: false,
  county: "Bungoma",
};

export const SAVED_FILTERS: SavedFilterSet[] = [
  { id: "SF-01", name: "Gulf security, 90k+", query: "mode=all&region=gulf&sector=security&min=90000", savedAt: "2026-11-24T09:00:00+03:00" },
  { id: "SF-02", name: "Europe care roles", query: "mode=all&region=europe&sector=healthcare", savedAt: "2026-11-20T14:00:00+03:00" },
  { id: "SF-03", name: "Closing in 2 weeks", query: "mode=closing&sort=closing", savedAt: "2026-11-18T08:00:00+03:00" },
];
