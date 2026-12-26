"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { EmployerDetailDrawer, type DrawerTab } from "@/job-dashboard/components/employers/employer-detail-drawer";
import {
  BrowseJobsModal,
  DocumentViewer,
  EsignModal,
  ReportIssueWizard,
  ReviewModal,
} from "@/job-dashboard/components/employers/employer-overlays";
import { EngagementChip, EmployerAvatar, RegionChip, SectorChip, Stars, VerifiedTag } from "@/job-dashboard/components/employers/employer-bits";
import { employerSideDocuments, regionFilterOptions, recentIssues, sectorFilterOptions, TERMS_COMPARE_LIMIT } from "@/job-dashboard/data/employers";
import { chipStyle, kes, serializeQuery } from "@/job-dashboard/lib/format";
import type { Employer, EmployerDoc, IssueReport, RegionKey, SavedSearch, SectorKey } from "@/job-dashboard/types/employers";

type SortKey = "placements" | "rating" | "name" | "salary";

export function EmployersPage({
  initialEmployers,
  source,
  syncedAt,
  initialSavedSearches,
}: {
  initialEmployers: Employer[];
  source: "database" | "mock";
  syncedAt: string;
  initialSavedSearches: SavedSearch[];
}) {
  const toast = useToast();
  const [directory, setDirectory] = useState<Employer[]>(initialEmployers);
  const [savedIds, setSavedIds] = useState<string[]>(initialEmployers.filter((employer) => employer.saved).map((employer) => employer.id));
  const [compareIds, setCompareIds] = useState<string[]>(
    initialEmployers.filter((employer) => employer.saved).slice(0, 3).map((employer) => employer.id),
  );
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(initialSavedSearches);
  const [reports, setReports] = useState<IssueReport[]>(recentIssues);
  const [notes, setNotes] = useState<{ id: string; employer: string; text: string; at: string }[]>([]);
  const [syncLabel, setSyncLabel] = useState(syncedAt);
  const [syncing, setSyncing] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<RegionKey | "all">("all");
  const [sector, setSector] = useState<SectorKey | "all">("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("placements");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(6);

  const [drawer, setDrawer] = useState<{ open: boolean; id: string | null; tab: DrawerTab }>({ open: false, id: null, tab: "profile" });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [saveSearchOpen, setSaveSearchOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<string | undefined>(undefined);
  const [clarifyOpen, setClarifyOpen] = useState(false);
  const [clarifyTarget, setClarifyTarget] = useState<Employer | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<Employer | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTarget, setContactTarget] = useState<Employer | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteTarget, setNoteTarget] = useState<Employer | null>(null);
  const [noteText, setNoteText] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState("PDF comparison sheet");
  const [exportSections, setExportSections] = useState<string[]>(["Salary & hours", "Accommodation & repatriation"]);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browseTarget, setBrowseTarget] = useState<Employer | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<Employer | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const [docTarget, setDocTarget] = useState<{ doc: EmployerDoc; employer: Employer } | null>(null);
  const [esignOpen, setEsignOpen] = useState(false);
  const [esignTitle, setEsignTitle] = useState("");
  const [compareLimitOpen, setCompareLimitOpen] = useState(false);
  const [searchName, setSearchName] = useState("Verified employers — my terms");
  const [searchRegion, setSearchRegion] = useState<RegionKey | "all">("all");
  const [searchSector, setSearchSector] = useState<SectorKey | "all">("all");
  const [clarifyText, setClarifyText] = useState("");
  const [clarifyChannel, setClarifyChannel] = useState("WhatsApp");
  const [shareChannel, setShareChannel] = useState("WhatsApp");
  const [contactMessage, setContactMessage] = useState("I would like an introduction before I apply. Please confirm start month and housing.");
  const [glossary, setGlossary] = useState<string | null>("salary");

  const directoryRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);

  const engaged = useMemo(() => {
    const ids = new Set([...savedIds, ...directory.filter((employer) => employer.engagement).map((employer) => employer.id)]);
    return directory.filter((employer) => ids.has(employer.id));
  }, [directory, savedIds]);

  const compared = compareIds
    .map((id) => directory.find((employer) => employer.id === id))
    .filter((employer): employer is Employer => Boolean(employer));

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    const rows = directory.filter((employer) => {
      const matchesQuery =
        !value ||
        employer.name.toLowerCase().includes(value) ||
        employer.country.toLowerCase().includes(value) ||
        employer.city.toLowerCase().includes(value) ||
        employer.sectorLabel.toLowerCase().includes(value);
      const matchesRegion = region === "all" || employer.region === region;
      const matchesSector = sector === "all" || employer.sector === sector;
      const matchesVerified = !verifiedOnly || employer.verified;
      return matchesQuery && matchesRegion && matchesSector && matchesVerified;
    });

    return rows.sort((a, b) => {
      const direction = sortDir === "asc" ? 1 : -1;
      if (sortKey === "name") return a.name.localeCompare(b.name) * direction;
      if (sortKey === "rating") return (a.rating - b.rating) * direction;
      if (sortKey === "salary") return (a.terms.salaryMax - b.terms.salaryMax) * direction;
      return (a.placements - b.placements) * direction;
    });
  }, [directory, query, region, sector, verifiedOnly, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  useEffect(() => {
    setPage(1);
  }, [query, region, sector, verifiedOnly, perPage]);

  const avgSalary = Math.round(directory.reduce((total, employer) => total + employer.terms.salaryMax, 0) / Math.max(1, directory.length));
  const verifiedCount = directory.filter((employer) => employer.verified).length;
  const activeContracts = directory.filter((employer) => employer.engagement && employer.engagement.status !== "saved").length;

  const openDrawer = (id: string, tab: DrawerTab = "profile") => setDrawer({ open: true, id, tab });
  const drawerEmployer = directory.find((employer) => employer.id === drawer.id) ?? null;

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleSave = (employer: Employer) => {
    const isSaved = savedIds.includes(employer.id);
    setSavedIds((current) => (isSaved ? current.filter((id) => id !== employer.id) : [...current, employer.id]));
    setFlashId(employer.id);
    window.setTimeout(() => setFlashId(null), 850);
    toast.push(isSaved ? `${employer.name} removed from your employers.` : `${employer.name} saved to your employers.`, isSaved ? "info" : "success");
  };

  const toggleCompare = (employer: Employer) => {
    if (compareIds.includes(employer.id)) {
      setCompareIds((current) => current.filter((id) => id !== employer.id));
      toast.push(`${employer.name} removed from comparison.`, "info");
      return;
    }
    if (compareIds.length >= TERMS_COMPARE_LIMIT) {
      setCompareLimitOpen(true);
      return;
    }
    setCompareIds((current) => [...current, employer.id]);
    toast.push(`${employer.name} added — comparing ${compareIds.length + 1} of ${TERMS_COMPARE_LIMIT} employers.`, "success");
  };

  const changeSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const syncDirectory = async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/employers", { cache: "no-store" });
      const payload = (await response.json()) as { employers?: Employer[]; syncedAt?: string };
      if (payload.employers?.length) {
        setDirectory(payload.employers);
        setSyncLabel(payload.syncedAt ?? syncLabel);
        toast.push(`Directory synced — ${payload.employers.length} employers from the WORKMO register.`, "success");
      } else {
        toast.push("Directory unchanged — showing the last synced register.", "warn");
      }
    } catch {
      toast.push("Sync unavailable. Showing cached register.", "warn");
    } finally {
      setSyncing(false);
    }
  };

  const submitSavedSearch = async () => {
    if (searchName.trim().length < 3) {
      toast.push("Give the saved search a name of at least 3 characters.", "warn");
      return;
    }
    try {
      const response = await fetch("/api/employers/saved-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: searchName.trim(), region: searchRegion, sector: searchSector }),
      });
      const payload = (await response.json()) as { ok: boolean; search?: SavedSearch };
      if (payload.ok && payload.search) {
        setSavedSearches((current) => [payload.search as SavedSearch, ...current]);
        toast.push("Search saved. Alerts are SIMULATED in this build.", "success");
        setSaveSearchOpen(false);
      } else {
        toast.push("Could not save this search. Try again.", "warn");
      }
    } catch {
      toast.push("Could not reach the saved-search service.", "warn");
    }
  };

  const openClarify = (employer: Employer | null) => {
    setClarifyTarget(employer ?? (engaged[0] ?? directory[0] ?? null));
    setClarifyText("");
    setClarifyChannel("WhatsApp");
    setClarifyOpen(true);
  };

  const shareEmployer = (employer: Employer | null) => {
    setShareTarget(employer ?? directory[0]);
    setShareOpen(true);
  };

  const activeDocEmployer = docTarget?.employer ?? null;

  const bestSalary = Math.max(...compared.map((employer) => employer.terms.salaryMax), 0);
  const bestLeave = Math.max(...compared.map((employer) => employer.terms.leaveDays), 0);
  const bestHours = Math.min(...compared.map((employer) => employer.terms.hoursPerWeek), Number.POSITIVE_INFINITY);

  return (
    <div className="page-app-employers">
      {/* S1 — HEADER */}
      <section className="wm-section wm-reveal wm-hero-panel" aria-labelledby="employers-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 640 }}>
            <div className="wm-label mb-1">J-8 · Employers &amp; terms of work</div>
            <h1 id="employers-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              Employers you&apos;re engaging + the terms they offer.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              Verified entities, written terms, zero guesswork.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>
                <i className="bi bi-database-check" aria-hidden="true" />
                {source === "database" ? "Live register" : "Cached register"} · synced {syncLabel}
              </span>
              <span className="wm-chip wm-chip--neutral">{directory.length} employers</span>
              <span className="wm-chip wm-chip--neutral">{verifiedCount} verified</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => scrollTo(compareRef)}>
              <i className="bi bi-columns-gap" aria-hidden="true" />
              Compare terms
              <span className="wm-chip wm-chip--solid" style={{ ...chipStyle("--brand-accent"), padding: "0 6px" }}>
                {compareIds.length}
              </span>
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--outline"
              onClick={() => {
                setReportTarget(undefined);
                setReportOpen(true);
              }}
            >
              <i className="bi bi-flag" aria-hidden="true" />
              Report an issue
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setSaveSearchOpen(true)}>
              <i className="bi bi-bookmark-plus" aria-hidden="true" />
              Save search
            </button>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={syncDirectory} disabled={syncing}>
              <i className={`bi ${syncing ? "bi-arrow-repeat" : "bi-arrow-clockwise"}`} aria-hidden="true" />
              {syncing ? "Syncing…" : "Sync"}
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Employers engaged</div>
            <div className="wm-kpi-value">
              <CountUp value={engaged.length} />
            </div>
            <div className="wm-kpi-note">Saved + applied + contracted</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Active contracts</div>
            <div className="wm-kpi-value">
              <CountUp value={activeContracts} />
            </div>
            <div className="wm-kpi-note">Signed terms in force</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Top salary band</div>
            <div className="wm-kpi-value">
              <CountUp value={avgSalary} prefix="KES " />
            </div>
            <div className="wm-kpi-note">Average monthly ceiling</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Placements via WORKMO</div>
            <div className="wm-kpi-value">
              <CountUp value={directory.reduce((total, employer) => total + employer.placements, 0)} />
            </div>
            <div className="wm-kpi-note">Across {regionFilterOptions.length - 1} regions</div>
          </div>
        </div>
      </section>

      {/* S2 — MY EMPLOYERS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="my-employers-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="my-employers-heading">
              <i className="bi bi-buildings" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              My employers
            </h2>
            <p className="wm-section-sub">The employers you saved, applied to or signed with. Terms stay visible after placement.</p>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              scrollTo(directoryRef);
              const input = document.getElementById("employer-search");
              input?.focus();
              toast.push("Directory ready — search or filter to add an employer.", "info");
            }}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" />
            Add employer
          </button>
        </div>

        {engaged.length === 0 ? (
          <p className="wm-muted mb-0">No saved employers yet. Use the directory below and save your first one.</p>
        ) : (
          <div className="row g-3 wm-stagger">
            {engaged.slice(0, 6).map((employer) => (
              <div className="col-12 col-md-6 col-xl-4" key={employer.id}>
                <article className={`wm-card h-100 p-3 wm-hover-lift wm-employer-card${flashId === employer.id ? " wm-flash-approved" : ""}`}>
                  <div className="d-flex align-items-start gap-2">
                    <EmployerAvatar employer={employer} size="sm" />
                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: "0.9375rem", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{employer.name}</h3>
                      <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                        {employer.city}, {employer.country}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="wm-icon-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() => toggleSave(employer)}
                      aria-label={`${savedIds.includes(employer.id) ? "Remove" : "Save"} ${employer.name}`}
                    >
                      <i className={`bi ${savedIds.includes(employer.id) ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <VerifiedTag verified={employer.verified} />
                    <RegionChip employer={employer} />
                    <SectorChip employer={employer} />
                  </div>
                  {employer.engagement ? (
                    <div className="mt-3 p-2" style={{ background: "var(--surface-2)", borderRadius: 10 }}>
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <EngagementChip status={employer.engagement.status} />
                        <span className="wm-chip" style={chipStyle(`--contract-${employer.engagement.contract}`)}>
                          {employer.engagement.contractLabel}
                        </span>
                        <span className="wm-num ms-auto" style={{ fontSize: "0.6875rem", color: "var(--text-secondary)" }}>
                          {employer.engagement.applicationRef}
                        </span>
                      </div>
                      <p className="mb-0 mt-1" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                        {employer.engagement.stageNote}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 mb-0 p-2" style={{ background: "var(--surface-2)", borderRadius: 10, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      Saved only — no application yet. Browse this employer&apos;s open roles.
                    </p>
                  )}
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                    <span className="wm-num" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      {kes(employer.terms.salaryMin)} – {kes(employer.terms.salaryMax)}
                    </span>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={() => openDrawer(employer.id, "terms")}>
                      View terms
                      <i className="bi bi-arrow-right" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openDrawer(employer.id, "documents")}>
                      <i className="bi bi-folder2-open" aria-hidden="true" />
                      Documents
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn--ghost wm-btn--sm"
                      onClick={() => {
                        setReportTarget(employer.name);
                        setReportOpen(true);
                      }}
                    >
                      <i className="bi bi-flag" aria-hidden="true" />
                      Report
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn--ghost wm-btn--sm"
                      onClick={() => {
                        setBrowseTarget(employer);
                        setBrowseOpen(true);
                      }}
                    >
                      <i className="bi bi-briefcase" aria-hidden="true" />
                      Roles
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* S3 — EMPLOYER DIRECTORY */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="directory-heading" ref={directoryRef}>
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="directory-heading">
              <i className="bi bi-list-ul" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Employer directory
            </h2>
            <p className="wm-section-sub">Gulf, Europe, USA, Japan, Canada and Kenya. Terms are employer-confirmed and versioned.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFiltersOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" />
              Filters
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSortOpen(true)}>
              <i className="bi bi-sliders2" aria-hidden="true" />
              Columns &amp; sort
            </button>
          </div>
        </div>

        <div className="wm-filter-bar d-flex flex-wrap gap-2 mb-3">
          <div className="flex-grow-1" style={{ minWidth: 220 }}>
            <label className="visually-hidden" htmlFor="employer-search">
              Search employers
            </label>
            <div className="position-relative">
              <i
                className="bi bi-search position-absolute"
                aria-hidden="true"
                style={{ left: 12, top: 11, color: "var(--text-tertiary)", fontSize: "0.8125rem" }}
              />
              <input
                id="employer-search"
                className="form-control"
                style={{ paddingLeft: 34 }}
                placeholder="Search employer, country or sector"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="visually-hidden" htmlFor="employer-region">
              Region
            </label>
            <select id="employer-region" className="form-select" value={region} onChange={(event) => setRegion(event.target.value as RegionKey | "all")}>
              {regionFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="visually-hidden" htmlFor="employer-sector">
              Sector
            </label>
            <select id="employer-sector" className="form-select" value={sector} onChange={(event) => setSector(event.target.value as SectorKey | "all")}>
              {sectorFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              className="me-1"
              checked={verifiedOnly}
              onChange={(event) => setVerifiedOnly(event.target.checked)}
            />
            Verified only
          </label>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          <span className="wm-muted" style={{ fontSize: "0.8125rem" }}>
            <strong className="wm-num">{filtered.length}</strong> employers
          </span>
          {region !== "all" ? (
            <button type="button" className="wm-chip" style={chipStyle(`--region-${region}`)} onClick={() => setRegion("all")}>
              {regionFilterOptions.find((option) => option.value === region)?.label}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {sector !== "all" ? (
            <button type="button" className="wm-chip" style={chipStyle(`--sector-${sector}`)} onClick={() => setSector("all")}>
              {sectorFilterOptions.find((option) => option.value === sector)?.label}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {query ? (
            <button type="button" className="wm-chip wm-chip--neutral" onClick={() => setQuery("")}>
              &ldquo;{query}&rdquo;
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {verifiedOnly ? (
            <button type="button" className="wm-chip" style={chipStyle("--brand-secondary")} onClick={() => setVerifiedOnly(false)}>
              Verified only
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Employer directory with region, sector, verification and terms actions</caption>
            <thead>
              <tr>
                <th scope="col" aria-sort={sortKey === "name" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" className="wm-sort-btn" onClick={() => changeSort("name")}>
                    Employer
                    <i className={`bi ${sortKey === "name" ? (sortDir === "asc" ? "bi-sort-down" : "bi-sort-up") : "bi-arrow-down-up"}`} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col">Region</th>
                <th scope="col">Sector</th>
                <th scope="col">Country</th>
                <th scope="col">Verified</th>
                <th scope="col" aria-sort={sortKey === "placements" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" className="wm-sort-btn" onClick={() => changeSort("placements")}>
                    Placements
                    <i className={`bi ${sortKey === "placements" ? (sortDir === "asc" ? "bi-sort-down" : "bi-sort-up") : "bi-arrow-down-up"}`} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" aria-sort={sortKey === "rating" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" className="wm-sort-btn" onClick={() => changeSort("rating")}>
                    Rating
                    <i className={`bi ${sortKey === "rating" ? (sortDir === "asc" ? "bi-sort-down" : "bi-sort-up") : "bi-arrow-down-up"}`} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((employer) => (
                <tr key={employer.id} className={flashId === employer.id ? "wm-flash-approved" : undefined}>
                  <td data-label="Employer">
                    <button type="button" className="d-flex align-items-center gap-2 border-0 bg-transparent p-0 text-start" onClick={() => openDrawer(employer.id)}>
                      <EmployerAvatar employer={employer} size="sm" />
                      <span>
                        <span style={{ display: "block", fontWeight: 600, fontSize: "0.875rem" }}>{employer.name}</span>
                        <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                          {employer.legalEntity}
                        </span>
                      </span>
                    </button>
                  </td>
                  <td data-label="Region">
                    <RegionChip employer={employer} />
                  </td>
                  <td data-label="Sector">
                    <SectorChip employer={employer} />
                  </td>
                  <td data-label="Country">
                    <span style={{ fontSize: "0.8125rem" }}>{employer.country}</span>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {employer.city}
                    </div>
                  </td>
                  <td data-label="Verified">
                    <VerifiedTag verified={employer.verified} />
                  </td>
                  <td data-label="Placements" className="wm-num" style={{ fontWeight: 600 }}>
                    {employer.placements}
                    <div className="wm-muted" style={{ fontSize: "0.6875rem", fontWeight: 400 }}>
                      {employer.activePlacements} active
                    </div>
                  </td>
                  <td data-label="Rating">
                    <Stars rating={employer.rating} count={employer.reviewCount} />
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openDrawer(employer.id, "terms")}>
                        View
                      </button>
                      <button
                        type="button"
                        className={`wm-btn wm-btn--sm ${savedIds.includes(employer.id) ? "wm-btn--navy" : "wm-btn--ghost"}`}
                        onClick={() => toggleSave(employer)}
                        aria-pressed={savedIds.includes(employer.id)}
                      >
                        <i className={`bi ${savedIds.includes(employer.id) ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" />
                        {savedIds.includes(employer.id) ? "Saved" : "Save"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} data-label="">
                    <div className="text-center py-4">
                      <p className="mb-2">No employer matches these filters.</p>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        onClick={() => {
                          setQuery("");
                          setRegion("all");
                          setSector("all");
                          setVerifiedOnly(false);
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
          <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
            Showing {(currentPage - 1) * perPage + (visibleRows.length ? 1 : 0)}–{(currentPage - 1) * perPage + visibleRows.length} of{" "}
            {filtered.length}
          </span>
          <div className="d-flex align-items-center gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              <i className="bi bi-chevron-left" aria-hidden="true" />
              Prev
            </button>
            <span className="wm-num" style={{ fontSize: "0.8125rem" }}>
              {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* S5 — TERMS OF WORK COMPARISON */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="compare-heading" ref={compareRef}>
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="compare-heading">
              <i className="bi bi-columns-gap" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Terms of work comparison
            </h2>
            <p className="wm-section-sub">Pick 2–3 employers. Best value in each row is flagged — salary ceiling, leave, hours and cover.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)} disabled={compared.length < 2}>
              <i className="bi bi-file-earmark-arrow-down" aria-hidden="true" />
              Export
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--ghost wm-btn--sm"
              onClick={() => {
                setCompareIds([]);
                toast.push("Comparison cleared.", "info");
              }}
              disabled={compared.length === 0}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
          <label className="wm-label mb-0" htmlFor="compare-add">
            Add employer
          </label>
          <select
            id="compare-add"
            className="form-select"
            style={{ maxWidth: 320 }}
            value=""
            onChange={(event) => {
              const employer = directory.find((item) => item.id === event.target.value);
              if (employer) toggleCompare(employer);
            }}
          >
            <option value="">Select from directory…</option>
            {directory
              .filter((employer) => !compareIds.includes(employer.id))
              .map((employer) => (
                <option key={employer.id} value={employer.id}>
                  {employer.name} — {employer.country}
                </option>
              ))}
          </select>
          <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
            {compareIds.length} of {TERMS_COMPARE_LIMIT} selected
          </span>
        </div>

        {compared.length === 0 ? (
          <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
            <p className="mb-2">No employers selected for comparison.</p>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setCompareIds(directory.slice(0, 3).map((employer) => employer.id))}>
              Compare the top 3 employers
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="wm-table wm-compare-table">
              <caption className="visually-hidden">Side-by-side terms of work comparison</caption>
              <thead>
                <tr>
                  <th scope="col">Term</th>
                  {compared.map((employer) => (
                    <th scope="col" key={employer.id}>
                      <div className="d-flex align-items-center gap-2">
                        <EmployerAvatar employer={employer} size="sm" />
                        <span>
                          <span style={{ display: "block" }}>{employer.name}</span>
                          <span className="wm-muted" style={{ fontSize: "0.6875rem", textTransform: "none", letterSpacing: 0 }}>
                            {employer.country}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="wm-icon-btn ms-auto"
                          style={{ width: 24, height: 24 }}
                          aria-label={`Remove ${employer.name} from comparison`}
                          onClick={() => toggleCompare(employer)}
                        >
                          <i className="bi bi-x-lg" style={{ fontSize: "0.625rem" }} aria-hidden="true" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label="Term">Salary band</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      <span className="wm-num" style={{ fontWeight: 600 }}>
                        {kes(employer.terms.salaryMin)} – {kes(employer.terms.salaryMax)}
                      </span>
                      {employer.terms.salaryMax === bestSalary ? <span className="wm-best">Best</span> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Hours / week</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      <span className="wm-num">{employer.terms.hoursPerWeek} hrs</span>
                      {employer.terms.hoursPerWeek === bestHours ? <span className="wm-best">Fewest</span> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Annual leave</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      <span className="wm-num">{employer.terms.leaveDays} days</span>
                      {employer.terms.leaveDays === bestLeave ? <span className="wm-best">Most</span> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Accommodation</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      {employer.terms.accommodation}
                      {employer.terms.accommodationProvided ? <span className="wm-best">Provided</span> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Repatriation</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      {employer.terms.repatriation}
                      {employer.terms.repatriationCovered ? (
                        <span className="wm-best">Covered</span>
                      ) : (
                        <span className="wm-best wm-best--warn">Not covered</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Contract length</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      {employer.terms.contractLength}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Notice period</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      {employer.terms.notice}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td data-label="Term">Actions</td>
                  {compared.map((employer) => (
                    <td key={employer.id} data-label={employer.name}>
                      <div className="d-flex flex-wrap gap-1">
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openDrawer(employer.id, "terms")}>
                          Full terms
                        </button>
                        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openClarify(employer)}>
                          Ask
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="wm-muted mt-2 mb-0" style={{ fontSize: "0.75rem" }}>
          <i className="bi bi-info-circle me-1" aria-hidden="true" />
          Terms reflect the latest employer-confirmed version. Any variance found on arrival is a WORKMO case.
        </p>
      </section>

      {/* S6 — EMPLOYER-SIDE DOCUMENTS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="docs-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="docs-heading">
              <i className="bi bi-file-earmark-text" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Employer-side documents
            </h2>
            <p className="wm-section-sub">Offer letters and contracts issued to you. Signed copies sync to the document vault (J-7).</p>
          </div>
          <Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">
            Open document vault
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="table-responsive">
          <table className="wm-table">
            <caption className="visually-hidden">Employer-issued documents and their signature state</caption>
            <thead>
              <tr>
                <th scope="col">Document</th>
                <th scope="col">Employer</th>
                <th scope="col">Issued (EAT)</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employerSideDocuments.map((doc) => {
                const employer = directory.find((item) => item.id === doc.employerId);
                const statusTone =
                  doc.status === "signed"
                    ? "--brand-secondary"
                    : doc.status === "awaiting-signature"
                      ? "--brand-warning"
                      : doc.status === "expiring"
                        ? "--brand-sos"
                        : "--brand-primary";
                return (
                  <tr key={doc.id}>
                    <td data-label="Document">
                      <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{doc.title}</div>
                      <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                        {doc.type} · {doc.ref}
                      </div>
                    </td>
                    <td data-label="Employer">{doc.employerName}</td>
                    <td data-label="Issued (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                      {doc.issued}
                    </td>
                    <td data-label="Status">
                      <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone)}>
                        {doc.status}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="d-flex flex-wrap gap-1 justify-content-end">
                        <button
                          type="button"
                          className="wm-btn wm-btn--outline wm-btn--sm"
                          onClick={() => {
                            if (!employer) return;
                            setDocTarget({
                              employer,
                              doc: {
                                id: doc.id,
                                name: doc.title,
                                type: "offer-letter",
                                issued: doc.issued,
                                status: doc.status === "signed" ? "signed" : "verified",
                              },
                            });
                            setDocOpen(true);
                          }}
                        >
                          View
                        </button>
                        {doc.status === "awaiting-signature" ? (
                          <button
                            type="button"
                            className="wm-btn wm-btn--primary wm-btn--sm"
                            onClick={() => {
                              setEsignTitle(doc.title);
                              setEsignOpen(true);
                            }}
                          >
                            E-sign
                          </button>
                        ) : (
                          <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">
                            Vault
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — REPORT AN ISSUE */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="report-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="report-heading">
              <i className="bi bi-shield-exclamation" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              Report an issue
            </h2>
            <p className="wm-section-sub">A case goes to WORKMO compliance and your timeline. For danger, use SOS — it is never treated as a complaint.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--sos wm-btn--sm"
              onClick={() => {
                setReportTarget(undefined);
                setReportOpen(true);
              }}
            >
              <i className="bi bi-flag" aria-hidden="true" />
              Report an issue
            </button>
            <Link href="/app/sos" className="wm-btn wm-btn--outline wm-btn--sm">
              SOS console
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Recent cases</div>
              <div className="d-flex flex-column gap-2 mt-2">
                {reports.slice(0, 3).map((report) => (
                  <div key={report.id} className="pb-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="wm-num" style={{ fontWeight: 600, fontSize: "0.75rem" }}>
                        {report.ref}
                      </span>
                      <span
                        className="wm-chip wm-chip--dot"
                        style={chipStyle(report.status === "resolved" ? "--brand-success" : report.status === "under-review" ? "--app-verifying" : "--brand-warning")}
                      >
                        {report.status.replace("-", " ")}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.8125rem" }}>{report.employerName}</div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {report.category} · filed {report.filed}
                    </div>
                  </div>
                ))}
              </div>
              {notes.length > 0 ? (
                <>
                  <div className="wm-label mt-2">Your private notes</div>
                  <ul className="mb-0 ps-3 mt-1" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    {notes.map((note) => (
                      <li key={note.id}>
                        {note.text} <span className="wm-muted">· {note.employer}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <button
                type="button"
                className="wm-btn wm-btn--ghost wm-btn--sm px-0 mt-2"
                onClick={() => {
                  setNoteTarget(engaged[0] ?? directory[0]);
                  setNoteText("");
                  setNoteOpen(true);
                }}
              >
                <i className="bi bi-journal-plus" aria-hidden="true" />
                Add a private note
              </button>
            </div>
          </div>
          <div className="col-12 col-lg-8">
            <div className="row g-3 wm-stagger">
              {[
                { icon: "bi-clock-history", title: "Response within 24h", text: "Compliance reviews every case and posts updates in communications (J-12)." },
                { icon: "bi-file-earmark-lock", title: "Evidence stays protected", text: "Vault documents are attached by reference — never duplicated in an employer email." },
                { icon: "bi-shield-check", title: "No retaliation", text: "Reported employers are contacted by WORKMO, never by you directly, unless you choose." },
                { icon: "bi-airplane", title: "Escalation available", text: "Unresolved cases can escalate to SOS / repatriation support (J-10) with fund access." },
              ].map((item) => (
                <div className="col-12 col-sm-6" key={item.title}>
                  <div className="wm-card p-3 h-100 wm-hover-lift">
                    <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", marginTop: 4 }}>{item.title}</div>
                    <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* S8 — CTA */}
      <section className="wm-reveal mt-3 wm-cta-band" aria-labelledby="employer-cta-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1" style={{ color: "var(--brand-accent)" }}>
              Next step
            </div>
            <h2 id="employer-cta-heading" style={{ color: "var(--text-on-primary)", fontSize: "clamp(1.25rem, 2.4vw, 1.75rem)", margin: 0 }}>
              Browse jobs from these employers.
            </h2>
            <p className="mb-0 mt-1" style={{ color: "var(--text-on-navy-soft)", fontSize: "0.875rem" }}>
              Every listing shows its contract options and coverage before you apply.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link href="/app/jobs" className="wm-btn wm-btn--gold">
              <i className="bi bi-briefcase" aria-hidden="true" />
              Open job listings
            </Link>
            <Link href="/app/local-jobs" className="wm-btn wm-btn--outline">
              Local first-month cover
            </Link>
            <Link href="/app/contracts" className="wm-btn wm-btn--ghost" style={{ color: "var(--text-on-navy)" }}>
              Compare contracts
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2 mt-3">
          {regionFilterOptions
            .filter((option) => option.value !== "all")
            .map((option) => (
              <Link
                key={option.value}
                href={`/app/jobs${serializeQuery({ region: option.value })}`}
                className="wm-chip"
                style={{ ...chipStyle(`--region-${option.value}`), background: "rgba(255,255,255,0.08)", color: "var(--text-on-primary)", borderColor: "rgba(255,255,255,0.25)" }}
              >
                {option.label}
                <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </Link>
            ))}
        </div>

        <div className="mt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: 12 }}>
          <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>
            Terms glossary
          </div>
          {[
            { key: "salary", title: "What “salary band” means", body: "The employer-confirmed range for the role. Your offer letter must state a figure inside this band." },
            { key: "repat", title: "Repatriation covered", body: "The employer pays your return flight at the end of the stated contract. If it says not covered, budget for it." },
            { key: "accom", title: "Accommodation provided", body: "Housing is employer-arranged. Check whether rent or utilities are deducted from salary." },
          ].map((item) => (
            <div key={item.key} style={{ borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
              <button
                type="button"
                className="d-flex w-100 align-items-center gap-2 py-2 border-0 bg-transparent text-start"
                style={{ color: "var(--text-on-navy)", fontSize: "0.8125rem" }}
                aria-expanded={glossary === item.key}
                onClick={() => setGlossary(glossary === item.key ? null : item.key)}
              >
                <i className={`bi ${glossary === item.key ? "bi-dash-circle" : "bi-plus-circle"}`} aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
                {item.title}
              </button>
              {glossary === item.key ? (
                <p className="mb-2 ps-4" style={{ fontSize: "0.8125rem", color: "var(--text-on-navy-soft)" }}>
                  {item.body}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {/* ————— overlays ————— */}
      <EmployerDetailDrawer
        employer={drawerEmployer}
        open={drawer.open}
        initialTab={drawer.tab}
        saved={drawerEmployer ? savedIds.includes(drawerEmployer.id) : false}
        onClose={() => setDrawer((current) => ({ ...current, open: false }))}
        onToggleSave={() => {
          if (drawerEmployer) toggleSave(drawerEmployer);
        }}
        onCompare={() => {
          if (drawerEmployer) {
            toggleCompare(drawerEmployer);
            setDrawer((current) => ({ ...current, open: false }));
            scrollTo(compareRef);
          }
        }}
        onClarify={() => openClarify(drawerEmployer)}
        onShare={() => shareEmployer(drawerEmployer)}
        onReview={() => {
          setReviewTarget(drawerEmployer);
          setReviewOpen(true);
        }}
        onOpenDoc={(doc) => {
          if (!drawerEmployer) return;
          setDocTarget({ employer: drawerEmployer, doc });
          setDocOpen(true);
        }}
        onContact={() => {
          setContactTarget(drawerEmployer);
          setContactOpen(true);
        }}
      />

      <ReportIssueWizard
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        employers={directory}
        preselected={reportTarget}
        onCreated={(report) => setReports((current) => [report, ...current])}
      />

      <DocumentViewer
        open={docOpen}
        onClose={() => setDocOpen(false)}
        doc={docTarget?.doc ?? null}
        employer={activeDocEmployer}
        onSign={() => {
          setEsignTitle(docTarget?.doc.name ?? "Employer document");
          setDocOpen(false);
          setEsignOpen(true);
        }}
      />

      <EsignModal
        open={esignOpen}
        onClose={() => setEsignOpen(false)}
        title={esignTitle}
        onSigned={(hash) => {
          if (docTarget) {
            setDirectory((current) =>
              current.map((employer) =>
                employer.id === docTarget.employer.id
                  ? {
                      ...employer,
                      documents: employer.documents.map((doc) => (doc.id === docTarget.doc.id ? { ...doc, status: "signed" } : doc)),
                    }
                  : employer,
              ),
            );
          }
          toast.push(`Signature recorded (${hash}) — audit trail updated on your timeline.`, "success");
        }}
      />

      <ReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        employer={reviewTarget}
        onSubmitted={(rating, text) => {
          if (!reviewTarget) return;
          setDirectory((current) =>
            current.map((employer) =>
              employer.id === reviewTarget.id
                ? {
                    ...employer,
                    reviewCount: employer.reviewCount + 1,
                    reviewsList: [
                      {
                        id: `rv-${Date.now()}`,
                        initials: "B. O.",
                        county: "Bungoma",
                        role: "Worker review",
                        rating,
                        date: "just now · EAT",
                        text,
                      },
                      ...employer.reviewsList,
                    ],
                  }
                : employer,
            ),
          );
        }}
      />

      <BrowseJobsModal open={browseOpen} onClose={() => setBrowseOpen(false)} employer={browseTarget} />

      <Overlay
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter the directory"
        subtitle="Filters apply instantly to S3 and reset the page counter."
        eyebrow="Directory filters"
        kind="drawer"
        footer={
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setFiltersOpen(false)}>
            Show {filtered.length} employers
          </button>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="drawer-region">
              Region
            </label>
            <select id="drawer-region" className="form-select mt-1" value={region} onChange={(event) => setRegion(event.target.value as RegionKey | "all")}>
              {regionFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="wm-label" htmlFor="drawer-sector">
              Sector
            </label>
            <select id="drawer-sector" className="form-select mt-1" value={sector} onChange={(event) => setSector(event.target.value as SectorKey | "all")}>
              {sectorFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
            <input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} />
            Verified employers only
          </label>
          <div>
            <label className="wm-label" htmlFor="drawer-search">
              Keyword
            </label>
            <input id="drawer-search" className="form-control mt-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Employer, country, sector" />
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              setRegion("all");
              setSector("all");
              setVerifiedOnly(false);
              setQuery("");
              toast.push("Directory filters cleared.", "info");
            }}
          >
            Reset all filters
          </button>
        </div>
      </Overlay>

      <Overlay
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        title="Sort &amp; display"
        subtitle="Table density and page size for the directory."
        eyebrow="Display"
        size="sm"
        footer={
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setSortOpen(false)}>
            Done
          </button>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sort-key">
              Sort by
            </label>
            <select id="sort-key" className="form-select mt-1" value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)}>
              <option value="placements">Active placements</option>
              <option value="rating">Worker rating</option>
              <option value="salary">Salary ceiling</option>
              <option value="name">Employer name</option>
            </select>
          </div>
          <div>
            <span className="wm-label">Direction</span>
            <div className="d-flex gap-2 mt-1">
              <button type="button" className={`wm-btn wm-btn--sm ${sortDir === "asc" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setSortDir("asc")}>
                Ascending
              </button>
              <button type="button" className={`wm-btn wm-btn--sm ${sortDir === "desc" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setSortDir("desc")}>
                Descending
              </button>
            </div>
          </div>
          <div>
            <span className="wm-label">Rows per page</span>
            <div className="d-flex gap-2 mt-1">
              {[6, 8, 12].map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`wm-btn wm-btn--sm ${perPage === size ? "wm-btn--primary" : "wm-btn--outline"}`}
                  onClick={() => setPerPage(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
          <p className="wm-muted mb-0" style={{ fontSize: "0.75rem" }}>
            Tables collapse to stacked cards below 768px automatically.
          </p>
        </div>
      </Overlay>

      <Overlay
        open={saveSearchOpen}
        onClose={() => setSaveSearchOpen(false)}
        title="Save this employer search"
        subtitle="We alert you when a matching employer or term is added."
        eyebrow="Saved searches"
        size="md"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSaveSearchOpen(false)}>
              Cancel
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={submitSavedSearch}>
              Save search
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="search-name">
              Name
            </label>
            <input id="search-name" className="form-control mt-1" value={searchName} onChange={(event) => setSearchName(event.target.value)} />
          </div>
          <div className="row g-2">
            <div className="col-12 col-sm-6">
              <label className="wm-label" htmlFor="search-region">
                Region
              </label>
              <select id="search-region" className="form-select mt-1" value={searchRegion} onChange={(event) => setSearchRegion(event.target.value as RegionKey | "all")}>
                {regionFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6">
              <label className="wm-label" htmlFor="search-sector">
                Sector
              </label>
              <select id="search-sector" className="form-select mt-1" value={searchSector} onChange={(event) => setSearchSector(event.target.value as SectorKey | "all")}>
                {sectorFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <span className="wm-label">Alert channels</span>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {["In-app", "SMS", "WhatsApp", "Email"].map((channel) => (
                <span key={channel} className="wm-chip wm-chip--neutral">
                  {channel}
                </span>
              ))}
            </div>
            <p className="wm-muted mt-2 mb-0" style={{ fontSize: "0.75rem" }}>
              <span className="wm-sim-badge me-1">SIMULATED</span> Alerts are not sent in this build.
            </p>
          </div>
          {savedSearches.length > 0 ? (
            <div>
              <div className="wm-label">Saved searches</div>
              <div className="d-flex flex-column gap-1 mt-1">
                {savedSearches.map((search) => (
                  <div key={search.id} className="d-flex flex-wrap align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                    <i className="bi bi-bookmark-fill" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
                    {search.name}
                    <span className="wm-muted ms-auto" style={{ fontSize: "0.6875rem" }}>
                      {search.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </Overlay>

      <Overlay
        open={clarifyOpen}
        onClose={() => setClarifyOpen(false)}
        title="Ask about these terms"
        subtitle={clarifyTarget ? `${clarifyTarget.name} · WORKMO forwards your question` : undefined}
        eyebrow="Terms clarification"
        size="md"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setClarifyOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={clarifyText.trim().length < 10}
              onClick={() => {
                const ref = `WM-QRY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
                toast.push(`Question ${ref} queued via ${clarifyChannel} (SIMULATED — nothing was sent).`, "success");
                setClarifyOpen(false);
              }}
            >
              Send question
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-2 px-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Terms in question</div>
            <div style={{ fontSize: "0.8125rem" }}>
              {clarifyTarget?.terms.salaryBand} · {clarifyTarget?.terms.hoursPerWeek} hrs/week · {clarifyTarget?.terms.contractLength}
            </div>
          </div>
          <div>
            <label className="wm-label" htmlFor="clarify-text">
              Your question (min 10 characters)
            </label>
            <textarea
              id="clarify-text"
              className="form-control mt-1"
              rows={4}
              value={clarifyText}
              onChange={(event) => setClarifyText(event.target.value)}
              placeholder="e.g. Is the accommodation rent deducted from the salary?"
            />
          </div>
          <div>
            <span className="wm-label">Reply via</span>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {["WhatsApp", "SMS", "Email"].map((channel) => (
                <button
                  key={channel}
                  type="button"
                  className={`wm-btn wm-btn--sm ${clarifyChannel === channel ? "wm-btn--primary" : "wm-btn--outline"}`}
                  onClick={() => setClarifyChannel(channel)}
                  aria-pressed={clarifyChannel === channel}
                >
                  {channel}
                </button>
              ))}
            </div>
          </div>
          <p className="mb-0">
            <span className="wm-sim-badge">SIMULATED DELIVERY</span>
          </p>
        </div>
      </Overlay>

      <Overlay
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share employer terms"
        subtitle={shareTarget ? `${shareTarget.name} · ${shareTarget.country}` : undefined}
        eyebrow="Share"
        size="sm"
        footer={
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setShareOpen(false)}>
            Close
          </button>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <span className="wm-label">Channel</span>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {["WhatsApp", "SMS", "Email", "Copy link"].map((channel) => (
                <button
                  key={channel}
                  type="button"
                  className={`wm-btn wm-btn--sm ${shareChannel === channel ? "wm-btn--primary" : "wm-btn--outline"}`}
                  onClick={() => setShareChannel(channel)}
                >
                  {channel}
                </button>
              ))}
            </div>
          </div>
          <div className="wm-num p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 8, fontSize: "0.75rem", wordBreak: "break-all" }}>
            https://workmo.co.ke/app/employers?employer={shareTarget?.slug ?? "al-noor-facilities"}
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={async () => {
              const link = `https://workmo.co.ke/app/employers?employer=${shareTarget?.slug ?? "al-noor-facilities"}`;
              if (shareChannel === "Copy link" && typeof navigator !== "undefined" && navigator.clipboard) {
                try {
                  await navigator.clipboard.writeText(link);
                  toast.push("Link copied to clipboard.", "success");
                } catch {
                  toast.push("Copy blocked by the browser — select the link above.", "warn");
                }
                return;
              }
              toast.push(`SIMULATED share via ${shareChannel}. Nothing was sent.`, "warn");
            }}
          >
            <i className="bi bi-send" aria-hidden="true" />
            {shareChannel === "Copy link" ? "Copy link" : `Share via ${shareChannel}`}
          </button>
          <span className="wm-sim-badge">SIMULATED OUTBOUND</span>
        </div>
      </Overlay>

      <Overlay
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Request an introduction"
        subtitle={contactTarget ? `${contactTarget.name} · contact routed through WORKMO` : undefined}
        eyebrow="Employer contact"
        size="md"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setContactOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                const ref = `WM-INT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
                toast.push(`Intro request ${ref} logged (SIMULATED). A case handler replies in communications.`, "success");
                setContactOpen(false);
              }}
            >
              Send request
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap gap-2">
            <span className="wm-chip wm-chip--neutral">
              <i className="bi bi-person" aria-hidden="true" />
              {contactTarget?.contactName}
            </span>
            <span className="wm-chip wm-chip--neutral">{contactTarget?.country}</span>
            <VerifiedTag verified={contactTarget?.verified ?? false} />
          </div>
          <div>
            <label className="wm-label" htmlFor="contact-message">
              Message
            </label>
            <textarea
              id="contact-message"
              className="form-control mt-1"
              rows={4}
              value={contactMessage}
              onChange={(event) => setContactMessage(event.target.value)}
            />
          </div>
          <p className="wm-muted mb-0" style={{ fontSize: "0.75rem" }}>
            Direct employer contact details are not shared until a contract is signed. WORKMO relays the conversation.
          </p>
        </div>
      </Overlay>

      <Overlay
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Add a private note"
        subtitle={noteTarget ? `${noteTarget.name}` : undefined}
        eyebrow="Your notes"
        size="sm"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setNoteOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={noteText.trim().length < 3}
              onClick={() => {
                setNotes((current) => [
                  { id: `note-${Date.now()}`, employer: noteTarget?.name ?? "Employer", text: noteText.trim(), at: "just now · EAT" },
                  ...current,
                ]);
                toast.push("Private note saved. Only you and WORKMO compliance can see it.", "success");
                setNoteOpen(false);
              }}
            >
              Save note
            </button>
          </>
        }
      >
        <label className="wm-label" htmlFor="note-text">
          Note
        </label>
        <textarea
          id="note-text"
          className="form-control mt-1"
          rows={4}
          value={noteText}
          onChange={(event) => setNoteText(event.target.value)}
          placeholder="e.g. Ask whether the housing is mixed or single-occupancy."
        />
      </Overlay>

      <Overlay
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export terms comparison"
        subtitle={`${compared.length} employers selected`}
        eyebrow="Export"
        size="sm"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setExportOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                toast.push(`SIMULATED export: ${exportFormat} with ${exportSections.length} sections. No file was created.`, "warn");
                setExportOpen(false);
              }}
            >
              Generate export
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="export-format">
              Format
            </label>
            <select id="export-format" className="form-select mt-1" value={exportFormat} onChange={(event) => setExportFormat(event.target.value)}>
              <option>PDF comparison sheet</option>
              <option>Spreadsheet (XLSX)</option>
              <option>Plain text for WhatsApp</option>
            </select>
          </div>
          <div>
            <span className="wm-label">Include</span>
            <div className="d-flex flex-column gap-1 mt-1">
              {["Salary & hours", "Accommodation & repatriation", "Leave & notice", "Worker review summary"].map((section) => (
                <label key={section} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                  <input
                    type="checkbox"
                    checked={exportSections.includes(section)}
                    onChange={(event) =>
                      setExportSections((current) =>
                        event.target.checked ? [...current, section] : current.filter((item) => item !== section),
                      )
                    }
                  />
                  {section}
                </label>
              ))}
            </div>
          </div>
          <span className="wm-sim-badge">SIMULATED EXPORT</span>
        </div>
      </Overlay>

      <Overlay
        open={compareLimitOpen}
        onClose={() => setCompareLimitOpen(false)}
        title="Comparison limit reached"
        subtitle={`You can compare up to ${TERMS_COMPARE_LIMIT} employers side by side.`}
        eyebrow="Terms comparison"
        size="sm"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setCompareLimitOpen(false)}>
              Keep current three
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                setCompareIds(compareIds.slice(0, 2));
                setCompareLimitOpen(false);
                toast.push("Oldest employer removed — add the new one now.", "info");
              }}
            >
              Make room
            </button>
          </>
        }
      >
        <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
          Remove one employer from the comparison strip first. Your saved employers are not affected.
        </p>
      </Overlay>
    </div>
  );
}
