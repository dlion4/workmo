import { useNavigate, useSearch } from "@/admin-dashboard/router";
import type { TeamsSearch } from "@/admin-dashboard/lib/types";

/** A fresh history entry for every overlay makes browser Back close it. */
export function useTeamNav() {
  const navigate = useNavigate();
  return {
    open(search: TeamsSearch) {
      void navigate({ to: "/admin/teams", search: () => search });
    },
    close() {
      void navigate({ to: "/admin/teams", search: () => ({}) });
    },
    replace(search: TeamsSearch) {
      void navigate({ to: "/admin/teams", search: () => search, replace: true });
    },
    tab(tab: string) {
      void navigate({ to: "/admin/teams", search: (previous) => ({ ...previous, tab }), replace: true });
    },
  };
}

export function useTeamSearch(): TeamsSearch {
  return useSearch({ from: "/admin/teams" });
}