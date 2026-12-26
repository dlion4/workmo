"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { EmployerAvatar, EngagementChip, RegionChip, SectorChip, Stars, VerifiedTag } from "@/job-dashboard/components/employers/employer-bits";
import type { Employer, EmployerDoc } from "@/job-dashboard/types/employers";

export type DrawerTab = "profile" | "terms" | "placements" | "reviews" | "documents";

const tabs: { key: DrawerTab; label: string; icon: string }[] = [
  { key: "profile", label: "Profile", icon: "bi-building" },
  { key: "terms", label: "Terms of work", icon: "bi-file-earmark-text" },
  { key: "placements", label: "Placements", icon: "bi-people" },
  { key: "reviews", label: "Reviews", icon: "bi-star" },
  { key: "documents", label: "Documents", icon: "bi-folder2-open" },
];

const docStatusTone: Record<EmployerDoc["status"], string> = {
  verified: "--brand-secondary",
  signed: "--brand-primary",
  expiring: "--brand-warning",
  draft: "--app-saved",
};

export function EmployerDetailDrawer({
  employer,
  open,
  initialTab = "profile",
  saved,
  onClose,
  onToggleSave,
  onCompare,
  onClarify,
  onShare,
  onReview,
  onOpenDoc,
  onContact,
}: {
  employer: Employer | null;
  open: boolean;
  initialTab?: DrawerTab;
  saved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onCompare: () => void;
  onClarify: () => void;
  onShare: () => void;
  onReview: () => void;
  onOpenDoc: (doc: EmployerDoc) => void;
  onContact: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab, employer?.id]);

  if (!employer) return null;
  const terms = employer.terms;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={employer.name}
      subtitle={`${employer.city}, ${employer.country} · ${employer.legalEntity}`}
      eyebrow="Employer detail"
      kind="drawer"
      size="drawer-wide"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onShare}>
            <i className="bi bi-share" aria-hidden="true" />
            Share
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onToggleSave}>
            <i className={`bi ${saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" />
            {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onCompare}>
            <i className="bi bi-columns-gap" aria-hidden="true" />
            Compare
          </button>
          <Link href={`/app/jobs?employer=${employer.slug}`} className="wm-btn wm-btn--primary wm-btn--sm">
            Browse jobs
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
        <EmployerAvatar employer={employer} />
        <div className="flex-grow-1">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <VerifiedTag verified={employer.verified} />
            <RegionChip employer={employer} />
            <SectorChip employer={employer} />
          </div>
          <div className="mt-2">
            <Stars rating={employer.rating} count={employer.reviewCount} />
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <div className="wm-kpi flex-grow-1" style={{ minWidth: 100, padding: "10px 12px" }}>
          <div className="wm-kpi-label">Placements</div>
          <div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>
            {employer.placements}
          </div>
        </div>
        <div className="wm-kpi flex-grow-1" style={{ minWidth: 100, padding: "10px 12px" }}>
          <div className="wm-kpi-label">Active now</div>
          <div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>
            {employer.activePlacements}
          </div>
        </div>
        <div className="wm-kpi flex-grow-1" style={{ minWidth: 100, padding: "10px 12px" }}>
          <div className="wm-kpi-label">Licence</div>
          <div className="wm-num" style={{ fontSize: "0.75rem", marginTop: 6, wordBreak: "break-all" }}>
            {employer.license}
          </div>
        </div>
      </div>

      {employer.engagement ? (
        <div className="wm-card p-3 mb-3" style={{ background: "var(--surface-2)" }}>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="wm-label">Your engagement</span>
            <span className="wm-num" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              {employer.engagement.applicationRef}
            </span>
            <EngagementChip status={employer.engagement.status} />
            <span className="wm-chip" style={chipStyle(`--contract-${employer.engagement.contract}`)}>
              {employer.engagement.contractLabel}
            </span>
          </div>
          <p className="mb-0 mt-2" style={{ fontSize: "0.8125rem" }}>
            {employer.engagement.stageNote} · updated {employer.engagement.updated}
          </p>
          <Link href="/app/status" className="wm-btn wm-btn--ghost wm-btn--sm mt-1 px-0">
            Track application status
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <div className="d-flex gap-1 flex-wrap mb-3" role="tablist" aria-label="Employer detail tabs">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`wm-tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls={`wm-panel-${item.key}`}
            className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`}
            onClick={() => setTab(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`wm-panel-${tab}`} aria-labelledby={`wm-tab-${tab}`}>
        {tab === "profile" ? (
          <div className="d-flex flex-column gap-3">
            <p className="mb-0" style={{ color: "var(--text-secondary)" }}>
              {employer.about}
            </p>
            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <div className="wm-label">Legal entity</div>
                <div style={{ fontSize: "0.875rem" }}>{employer.legalEntity}</div>
              </div>
              <div className="col-12 col-sm-6">
                <div className="wm-label">Operating since</div>
                <div className="wm-num" style={{ fontSize: "0.875rem" }}>
                  {employer.founded}
                </div>
              </div>
              <div className="col-12 col-sm-6">
                <div className="wm-label">Contact person</div>
                <div style={{ fontSize: "0.875rem" }}>{employer.contactName}</div>
              </div>
              <div className="col-12 col-sm-6">
                <div className="wm-label">Phone</div>
                <div className="wm-num" style={{ fontSize: "0.875rem" }}>
                  {employer.contactPhone}
                </div>
              </div>
              <div className="col-12">
                <div className="wm-label">Email</div>
                <div style={{ fontSize: "0.875rem", wordBreak: "break-word" }}>{employer.contactEmail}</div>
              </div>
            </div>
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
                <strong style={{ fontSize: "0.8125rem" }}>What WORKMO verified</strong>
              </div>
              <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                Labour licence, trade registration and two reference calls. Direct employer contact is routed through a WORKMO case
                handler — no side payments are permitted.
              </p>
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={onContact}>
              <i className="bi bi-send" aria-hidden="true" />
              Request an introduction
            </button>
          </div>
        ) : null}

        {tab === "terms" ? (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card p-3" style={{ borderColor: "var(--border-strong)" }}>
              <div className="wm-label">Monthly salary band</div>
              <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {kes(terms.salaryMin)} – {kes(terms.salaryMax)}
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                Paid as {terms.currency} · 30-day month
              </div>
            </div>
            <div className="row g-3">
              {[
                { label: "Hours", value: `${terms.hoursPerWeek} hrs / week`, icon: "bi-clock" },
                { label: "Annual leave", value: `${terms.leaveDays} days`, icon: "bi-calendar3" },
                { label: "Accommodation", value: terms.accommodation, icon: "bi-house-door" },
                { label: "Repatriation", value: terms.repatriation, icon: "bi-airplane" },
                { label: "Contract length", value: terms.contractLength, icon: "bi-file-earmark" },
                { label: "Notice period", value: terms.notice, icon: "bi-hourglass-split" },
                { label: "Overtime", value: terms.overtime, icon: "bi-plus-circle" },
                { label: "Probation", value: terms.probation, icon: "bi-person-check" },
                { label: "Medical", value: terms.medical, icon: "bi-heart-pulse" },
              ].map((item) => (
                <div className="col-12 col-sm-6" key={item.label}>
                  <div className="d-flex align-items-start gap-2">
                    <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", marginTop: 2 }} />
                    <div>
                      <div className="wm-label">{item.label}</div>
                      <div style={{ fontSize: "0.8125rem" }}>{item.value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClarify}>
                <i className="bi bi-chat-left-text" aria-hidden="true" />
                Ask about these terms
              </button>
              <Link href="/app/contracts" className="wm-btn wm-btn--ghost wm-btn--sm">
                Compare contracts
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}

        {tab === "placements" ? (
          <div className="d-flex flex-column gap-2">
            <p className="wm-muted mb-0" style={{ fontSize: "0.8125rem" }}>
              {`${employer.activePlacements} workers active through WORKMO in ${employer.country}.`}
            </p>
            <div className="table-responsive">
              <table className="wm-table">
                <thead>
                  <tr>
                    <th scope="col">Role</th>
                    <th scope="col">Workers</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {employer.placementsList.map((placement) => (
                    <tr key={placement.id}>
                      <td data-label="Role">{placement.role}</td>
                      <td data-label="Workers" className="wm-num">
                        {placement.workers}
                      </td>
                      <td data-label="Status">
                        <span className="wm-chip wm-chip--dot" style={chipStyle(placement.active ? "--app-working" : "--app-completed")}>
                          {placement.active ? "Active" : "Completed"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Countries represented</div>
              <div className="d-flex flex-wrap gap-1 mt-1">
                {["Kenya", "Uganda", "Tanzania"].map((country) => (
                  <span key={country} className="wm-chip wm-chip--neutral">
                    {country}
                  </span>
                ))}
              </div>
            </div>
            <Link href="/app/jobs?region=all" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start px-0">
              See open roles from this employer
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {tab === "reviews" ? (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <div className="wm-num" style={{ fontSize: "1.75rem", fontWeight: 700 }}>
                  {employer.rating.toFixed(1)}
                  <span style={{ fontSize: "0.875rem", color: "var(--text-tertiary)" }}> / 5</span>
                </div>
                <Stars rating={employer.rating} count={employer.reviewCount} />
              </div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onReview}>
                <i className="bi bi-pencil-square" aria-hidden="true" />
                Write a review
              </button>
            </div>
            {employer.reviewsList.map((review) => (
              <div key={review.id} className="wm-card p-3">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span className="wm-avatar wm-avatar--sm" style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
                    {review.initials}
                  </span>
                  <div>
                    <strong style={{ fontSize: "0.8125rem" }}>{review.role}</strong>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {review.county} · {review.date}
                    </div>
                  </div>
                  <span className="ms-auto">
                    <Stars rating={review.rating} />
                  </span>
                </div>
                <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {review.text}
                </p>
              </div>
            ))}
            <p className="wm-muted mb-0" style={{ fontSize: "0.75rem" }}>
              Reviews are anonymised. Worker identity is visible to WORKMO compliance only.
            </p>
          </div>
        ) : null}

        {tab === "documents" ? (
          <div className="d-flex flex-column gap-2">
            <p className="wm-muted mb-0" style={{ fontSize: "0.8125rem" }}>
              Employer-side documents issued to WORKMO workers. Originals remain in the vault.
            </p>
            {employer.documents.map((doc) => (
              <div key={doc.id} className="d-flex flex-wrap align-items-center gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 12 }}>
                <i className="bi bi-file-earmark-text" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
                <div className="flex-grow-1">
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{doc.name}</div>
                  <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    Issued {doc.issued} · {doc.type.replace("-", " ")}
                  </div>
                </div>
                <span className="wm-chip wm-chip--dot" style={chipStyle(docStatusTone[doc.status])}>
                  {doc.status}
                </span>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenDoc(doc)}>
                  Open
                </button>
              </div>
            ))}
            <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start px-0">
              Open full document vault
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}
