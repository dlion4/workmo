import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/jobs.css";
import { JobsPage } from "@/components/jobs/jobs-page";
import { getFeaturedJobs, getSpotlightEmployers, searchJobs } from "@/services/jobs.service";
import { parseJobFilters } from "@/types";

export const metadata: Metadata = {
  title: "Jobs",
  description:
    "WORKMO's public job board — verified jobs abroad (Gulf, Europe, UK, USA, Japan, Canada) and locally in Kenya, filterable by region, sector, salary and financing contract, with closing dates in EAT.",
};

/* The board is filter-state-driven and the URL is the source of truth
   (deep-linkable: ?region=gulf&sort=salary-high restores the exact view).
   Rendering dynamically lets the server read the real search params, so the
   page ships fully server-rendered instead of a client-side fallback. */
export const dynamic = "force-dynamic";

type RawParams = Record<string, string | string[] | undefined>;

export default async function JobsRoute({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const filters = parseJobFilters(raw);
  const query = {
    q: filters.q,
    scope: filters.scope,
    regions: filters.regions,
    sectors: filters.sectors,
    contracts: filters.contracts,
    minSalaryKes: filters.minSalaryKes,
    maxSalaryKes: filters.maxSalaryKes,
    sort: filters.sort,
    employerId: filters.employerId,
  };

  const queryClient = new QueryClient();
  await Promise.all([
    queryClient.prefetchQuery({ queryKey: ["jobs", "board", filters], queryFn: () => searchJobs(query) }),
    queryClient.prefetchQuery({ queryKey: ["jobs", { featured: true, board: true, limit: 6 }], queryFn: () => getFeaturedJobs(6) }),
    queryClient.prefetchQuery({ queryKey: ["employers", { spotlight: true }], queryFn: getSpotlightEmployers }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <JobsPage />
    </HydrationBoundary>
  );
}
