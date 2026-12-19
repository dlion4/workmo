"use client";

// R1..R9 integration host.
//
// Ports the zip's src/App.tsx (RecruiterWorkspace) onto the Next App Router:
// useUrlRouter → router.tsx navigate/search, draft/snapshot/change-request
// state preserved verbatim, zip ToastProvider + QueryClientProvider kept,
// whole tree wrapped in the .rd-orig scoping root (all zip shared CSS is
// scoped to it). Client-gated: draft/appearance state is localStorage-backed,
// so the server renders only a styled skeleton for the hydration tick.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "./hooks/useToast";
import { useLocation, useNavigate, useSearch } from "@/admin-dashboard/router";
import {
  clearDraftAndSnapshots,
  computeCompleteness,
  loadChangeRequests,
  loadDraft,
  loadSnapshots,
  recordSnapshot,
  saveChangeRequest,
  saveDraft,
} from "./services/draftStore";
import type { ChangeRequestRecord, DraftSnapshot, OnboardingDraft, RecruiterRoute } from "./types/workmo";
import { RecruiterShell } from "./components/shell/RecruiterShell";
import { OnboardPage } from "./pages/recruiter/OnboardPage";
import { CommandCenterPage } from "./pages/recruiter/CommandCenterPage";
import { RecruitsPage } from "./pages/recruiter/RecruitsPage";
import { WalletPage } from "./pages/recruiter/WalletPage";
import { ReferralsPage } from "./pages/recruiter/ReferralsPage";
import { LogsPage } from "./pages/recruiter/LogsPage";
import { CommunicationsPage } from "./pages/recruiter/CommunicationsPage";
import { SupportPage } from "./pages/recruiter/SupportPage";
import { SettingsPage } from "./pages/recruiter/SettingsPage";
import { SosInfoModal } from "./pages/recruiter/command/sosModal";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 0,
      refetchOnWindowFocus: false,
    },
  },
});

const VALID_ROUTES = new Set<string>([
  "/recruiter/onboard",
  "/recruiter",
  "/recruiter/recruits",
  "/recruiter/wallet",
  "/recruiter/referrals",
  "/recruiter/logs",
  "/recruiter/communications",
  "/recruiter/support",
  "/recruiter/settings",
]);

function RecruiterWorkspace() {
  const navigateTo = useNavigate();
  const { pathname } = useLocation();
  const search = useSearch() as Record<string, string | undefined>;

  const route = (VALID_ROUTES.has(pathname) ? pathname : "/recruiter") as RecruiterRoute;

  // Zip semantics: params are the full search map (the zip also stripped its
  // ?route= shim; with real paths every search key is a param).
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(search)) {
    if (v !== undefined && v !== "") params[k] = v;
  }

  // Zip useUrlRouter.navigate: replace params entirely + scroll to top.
  const navigate = useCallback(
    (r: RecruiterRoute, nextParams: Record<string, string> = {}) => {
      navigateTo({ to: r, search: nextParams });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigateTo],
  );

  // Zip useUrlRouter.setParams: merge patch (null/undefined/"" deletes),
  // keep route, default push (replace optional).
  const setParams = useCallback(
    (patch: Record<string, string | null | undefined>, replace = false) => {
      navigateTo({
        to: pathname,
        replace,
        search: (prev) => {
          const next: Record<string, string> = { ...(prev as Record<string, string>) };
          for (const [k, v] of Object.entries(patch)) {
            if (v === null || v === undefined || v === "") delete next[k];
            else next[k] = v;
          }
          return next;
        },
      });
    },
    [navigateTo, pathname],
  );

  const [draft, setDraft] = useState<OnboardingDraft>(() => loadDraft());
  const [snapshots, setSnapshots] = useState<DraftSnapshot[]>(() => loadSnapshots());
  const [changeRequests, setChangeRequests] = useState<ChangeRequestRecord[]>(() =>
    loadChangeRequests(),
  );

  const completenessPct = useMemo(() => computeCompleteness(draft), [draft]);

  const handleUpdateDraft = useCallback((patch: Partial<OnboardingDraft>) => {
    setDraft((prev) => saveDraft({ ...prev, ...patch }));
  }, []);

  const handleRecordSnapshot = useCallback(
    (label: string, source: "autosave" | "manual", note?: string) => {
      setDraft((latest) => {
        const nextSnaps = recordSnapshot({
          step: latest.currentStep,
          label,
          completenessPct: computeCompleteness(latest),
          source,
          note,
        });
        setSnapshots(nextSnaps);
        return latest;
      });
    },
    [],
  );

  const handleResetDraft = useCallback((reason: string) => {
    const fresh = clearDraftAndSnapshots(reason);
    setDraft(fresh);
    setSnapshots(loadSnapshots());
  }, []);

  const handleAddChangeRequest = useCallback((req: ChangeRequestRecord) => {
    const next = saveChangeRequest(req);
    setChangeRequests(next);
  }, []);

  return (
    <RecruiterShell
      activeRoute={route}
      onNavigate={(r) => navigate(r)}
      onOpenSos={() => {
        setParams({ modal: "sos-info", drawer: null });
      }}
      onOpenDraftHistory={() => {
        if (route !== "/recruiter/onboard") {
          navigate("/recruiter/onboard", { drawer: "draft-history" });
        } else {
          setParams({ drawer: "draft-history", modal: null });
        }
      }}
      draft={draft}
      completenessPct={completenessPct}
    >
      {route === "/recruiter/onboard" ? (
        <OnboardPage
          draft={draft}
          completenessPct={completenessPct}
          snapshots={snapshots}
          changeRequests={changeRequests}
          urlParams={params}
          setUrlParams={setParams}
          onNavigate={navigate}
          onUpdateDraft={handleUpdateDraft}
          onRecordSnapshot={handleRecordSnapshot}
          onResetDraft={handleResetDraft}
          onAddChangeRequest={handleAddChangeRequest}
        />
      ) : route === "/recruiter" ? (
        <CommandCenterPage draft={draft} urlParams={params} setUrlParams={setParams} onNavigate={navigate} />
      ) : route === "/recruiter/recruits" ? (
        <RecruitsPage draft={draft} urlParams={params} setUrlParams={setParams} onNavigate={navigate} />
      ) : route === "/recruiter/wallet" ? (
        <WalletPage
          draft={draft}
          changeRequests={changeRequests}
          urlParams={params}
          setUrlParams={setParams}
          onNavigate={navigate}
          onUpdateDraft={handleUpdateDraft}
          onAddChangeRequest={handleAddChangeRequest}
        />
      ) : route === "/recruiter/referrals" ? (
        <ReferralsPage
          draft={draft}
          urlParams={params}
          setUrlParams={setParams}
          onNavigate={navigate}
          onUpdateDraft={handleUpdateDraft}
        />
      ) : route === "/recruiter/logs" ? (
        <LogsPage draft={draft} urlParams={params} setUrlParams={setParams} onNavigate={navigate} />
      ) : route === "/recruiter/communications" ? (
        <CommunicationsPage draft={draft} urlParams={params} setUrlParams={setParams} onNavigate={navigate} />
      ) : route === "/recruiter/support" ? (
        <SupportPage
          draft={draft}
          changeRequests={changeRequests}
          urlParams={params}
          setUrlParams={setParams}
          onNavigate={navigate}
          onAddChangeRequest={handleAddChangeRequest}
        />
      ) : (
        <SettingsPage
          draft={draft}
          changeRequests={changeRequests}
          urlParams={params}
          setUrlParams={setParams}
          onNavigate={navigate}
          onUpdateDraft={handleUpdateDraft}
          onAddChangeRequest={handleAddChangeRequest}
        />
      )}

      {route !== "/recruiter/onboard" && route !== "/recruiter" && (
        <SosInfoModal open={params.modal === "sos-info"} onClose={() => setParams({ modal: null })} />
      )}
    </RecruiterShell>
  );
}

export default function RdHost() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    setMounted(true);
  }, []);

  return (
    <div className="rd-orig">
      {!mounted ? (
        <div className="rd-skel" aria-busy="true" role="status">
          <span className="visually-hidden">Loading recruiter dashboard…</span>
          <div className="rd-skel-bar rd-skel-head" />
          <div className="rd-skel-grid">
            <div className="rd-skel-bar rd-skel-card" />
            <div className="rd-skel-bar rd-skel-card" />
            <div className="rd-skel-bar rd-skel-card" />
            <div className="rd-skel-bar rd-skel-card" />
          </div>
          <div className="rd-skel-bar rd-skel-block" />
        </div>
      ) : (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <RecruiterWorkspace />
          </ToastProvider>
        </QueryClientProvider>
      )}
    </div>
  );
}
