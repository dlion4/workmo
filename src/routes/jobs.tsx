import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/jobs.css";
import { JobsPage } from "@/components/jobs/jobs-page";
import { getFeaturedJobs, getSpotlightEmployers, searchJobs } from "@/services/jobs.service";
import { parseJobFilters } from "@/types";
import type { JobFilters } from "@/types";

/* The board is filter-state-driven and the URL is the source of truth
   (deep-linkable: ?region=gulf&sort=salary-high restores the exact view). */

export const Route = createFileRoute("/jobs")({
  validateSearch: (search): Record<string, string | string[] | undefined> =>
    search as Record<string, string | string[] | undefined>,
  loaderDeps: ({ search }) => ({ filters: parseJobFilters(search) }),
  loader: async ({ context, deps }) => {
    const filters: JobFilters = deps.filters;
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
    const qc = context.queryClient;
    await Promise.all([
      qc.ensureQueryData({ queryKey: ["jobs", "board", filters], queryFn: () => searchJobs(query) }),
      qc.ensureQueryData({
        queryKey: ["jobs", { featured: true, board: true, limit: 6 }],
        queryFn: () => getFeaturedJobs(6),
      }),
      qc.ensureQueryData({ queryKey: ["employers", { spotlight: true }], queryFn: getSpotlightEmployers }),
    ]);
    return null;
  },
  head: () => ({
    meta: [
      { title: "Jobs" },
      {
        name: "description",
        content:
          "WORKMO's public job board — verified jobs abroad (Gulf, Europe, UK, USA, Japan, Canada) and locally in Kenya, filterable by region, sector, salary and financing contract, with closing dates in EAT.",
      },
    ],
  }),
  component: () => <JobsPage />,
});
