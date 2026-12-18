import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { employerSavedSearch, employers as employersTable } from "@/job-dashboard/db/schema";
import { employers as mockEmployers, savedSearchesSeed } from "@/job-dashboard/data/employers";
import type { Employer, RegionKey, SavedSearch, SectorKey } from "@/job-dashboard/types/employers";

export type EmployerDirectoryResult = {
  employers: Employer[];
  source: "database" | "mock";
  syncedAt: string;
};

export function formatEat(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Nairobi",
  }).format(date);
  return `${formatted.replace(",", " ·")} EAT`;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(employersTable);
  if ((row?.count ?? 0) > 0) return;

  await db
    .insert(employersTable)
    .values(
      mockEmployers.map((employer) => ({
        id: employer.id,
        slug: employer.slug,
        name: employer.name,
        legalEntity: employer.legalEntity,
        country: employer.country,
        city: employer.city,
        region: employer.region,
        sector: employer.sector,
        sectorLabel: employer.sectorLabel,
        verified: employer.verified,
        license: employer.license,
        rating: Math.round(employer.rating * 10),
        reviewCount: employer.reviewCount,
        placements: employer.placements,
        activePlacements: employer.activePlacements,
        payload: employer,
      })),
    )
    .onConflictDoNothing();
}

/** Read the employer directory. Falls back to the typed mock dataset if the
 *  database is unavailable, so the page never renders blank. */
export async function listEmployers(): Promise<EmployerDirectoryResult> {
  await wait(320);
  try {
    await ensureSeed();
    const rows = await db
      .select({ payload: employersTable.payload, syncedAt: employersTable.syncedAt })
      .from(employersTable)
      .orderBy(sql`${employersTable.placements} desc`);

    if (rows.length === 0) throw new Error("empty directory");

    const syncedAt = rows.reduce<Date>((latest, row) => {
      const value = row.syncedAt instanceof Date ? row.syncedAt : new Date(row.syncedAt);
      return value > latest ? value : latest;
    }, new Date(0));

    return {
      employers: rows.map((row) => row.payload),
      source: "database",
      syncedAt: formatEat(syncedAt.getTime() === 0 ? new Date() : syncedAt),
    };
  } catch {
    return { employers: mockEmployers, source: "mock", syncedAt: formatEat(new Date()) };
  }
}

export async function listSavedSearches(): Promise<SavedSearch[]> {
  try {
    const rows = await db.select().from(employerSavedSearch).orderBy(sql`${employerSavedSearch.createdAt} desc`);
    if (rows.length === 0) {
      await db
        .insert(employerSavedSearch)
        .values(
          savedSearchesSeed.map((search) => ({
            id: search.id,
            name: search.name,
            region: search.region,
            sector: search.sector,
          })),
        )
        .onConflictDoNothing();
      return savedSearchesSeed;
    }
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      region: row.region as RegionKey | "all",
      sector: row.sector as SectorKey | "all",
      createdAt: formatEat(row.createdAt),
    }));
  } catch {
    return savedSearchesSeed;
  }
}

export async function createSavedSearch(input: {
  name: string;
  region: RegionKey | "all";
  sector: SectorKey | "all";
}): Promise<SavedSearch> {
  await wait(300);
  const record: SavedSearch = {
    id: `ss-${Date.now()}`,
    name: input.name,
    region: input.region,
    sector: input.sector,
    createdAt: formatEat(new Date()),
  };
  try {
    await db
      .insert(employerSavedSearch)
      .values({ id: record.id, name: record.name, region: record.region, sector: record.sector })
      .onConflictDoNothing();
  } catch {
    // saved in-session only — the UI still reflects the new search
  }
  return record;
}

export async function createIssueReport(input: {
  employerName: string;
  category: string;
}): Promise<{ ref: string; employerName: string; category: string; filed: string; status: "under-review" }> {
  await wait(360);
  const serial = Math.floor(1000 + Math.random() * 8999);
  return {
    ref: `WM-ISS-${new Date().getFullYear()}-${serial}`,
    employerName: input.employerName,
    category: input.category,
    filed: formatEat(new Date()),
    status: "under-review",
  };
}
