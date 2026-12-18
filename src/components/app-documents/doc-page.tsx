"use client";

/* J-7 Documents & Files — 8 sections: header + filters, the vault table
   (TanStack Table), e-sign studio, WORKMO-procured list, expiry & renewals,
   vault security and FAQ. Document detail opens a tabbed drawer. */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { DocKind, VaultDoc } from "@/types/documents";
import { DataTable } from "@/components/ui/data-table";
import { SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useDocumentActions, useDocumentsData } from "@/services/hooks";
import { DOC_KIND_META, DOC_SOURCE_META, DOC_STATUS_META } from "@/data/app-documents";
import { fmtDate, fmtDateTime } from "@/data/format";
import {
  BulkExportModal, DocDetailSheet, DocFaqModal, DocFilterSheet, DownloadUnsignedModal, ESignStudioSheet,
  OcrModal, ProcureModal, RenewWizard, ReplaceModal, RevokeDialog, ShareDocModal, UploadSignedModal,
  UploadWizard, VaultSecurityModal, VersionsModal,
} from "@/components/app-documents/doc-overlays";

type SheetKind = "detail" | "esign" | "filters" | null;
type ModalKind =
  | "upload" | "download" | "upload-signed" | "replace" | "revoke" | "renew" | "share" | "procure"
  | "ocr" | "versions" | "bulk" | "security" | "faq" | "esign-open" | null;

const DAY = 86_400_000;
const daysLeft = (iso?: string, now = Date.now()) => (iso ? Math.ceil((new Date(iso).getTime() - now) / DAY) : null);

export function DocumentsPage() {
  const toast = useToast();
  const actions = useDocumentActions();
  const q = useDocumentsData();
  const data = q.data;

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [focus, setFocus] = useState<VaultDoc | null>(null);
  const [filters, setFilters] = useState<{ kinds: DocKind[]; sources: string[]; statuses: string[] }>({ kinds: [], sources: [], statuses: [] });

  const all = data?.docs ?? [];
  const visible = useMemo(() => all.filter((d) =>
    (!filters.kinds.length || filters.kinds.includes(d.kind)) &&
    (!filters.sources.length || filters.sources.includes(d.source)) &&
    (!filters.statuses.length || filters.statuses.includes(d.status))), [all, filters]);

  const needsSign = all.filter((d) => d.needsSignature && d.status !== "signed");
  const procured = all.filter((d) => d.source === "workmo");
  const expiring = all.filter((d) => { const n = daysLeft(d.expiry); return n !== null && n <= 90; });
  const activeFilters = filters.kinds.length + filters.sources.length + filters.statuses.length;

  const openSheet = (kind: SheetKind, doc?: VaultDoc) => { if (doc) setFocus(doc); setSheet(kind); };
  const openModal = (kind: ModalKind, doc?: VaultDoc) => { if (doc) setFocus(doc); setModal(kind); };

  const col = createColumnHelper<VaultDoc>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<VaultDoc, any>[]>(() => [
    col.accessor("name", { header: "Document", cell: (c) => (
      <button type="button" className="wm-linkbtn text-start" onClick={() => openSheet("detail", c.row.original)}>
        <span className="fw-semibold d-block">{c.getValue()}</span>
        <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{c.row.original.id}</span>
      </button>
    ) }),
    col.accessor("kind", { header: "Type", cell: (c) => { const m = DOC_KIND_META[c.row.original.kind]; return <span className={`wm-chip ${m.chip}`}><i className={`bi ${m.icon}`} aria-hidden="true" /> {m.label}</span>; } }),
    col.accessor("source", { header: "Source", enableSorting: false, cell: (c) => { const src = c.row.original.source; const m = DOC_SOURCE_META[src]; return <span className="wm-chip"><i className={`bi ${m.icon}`} aria-hidden="true" /> {src === "workmo" ? "WORKMO" : "Worker"}</span>; } }),
    col.accessor((r) => r.applicationId ?? "—", { id: "app", header: "Application", enableSorting: false, cell: (c) => <span className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span> }),
    col.accessor("status", { header: "Status", cell: (c) => { const m = DOC_STATUS_META[c.row.original.status]; return <span className={`wm-chip ${m.chip}`}>{m.label}</span>; } }),
    col.accessor("expiry", {
      header: "Expiry", meta: { label: "Expiry (EAT)" },
      cell: (c) => { const v = c.getValue(); if (!v) return <span className="text-secondary">—</span>; const n = daysLeft(v); return <span className="wm-num">{fmtDate(v)}{n !== null && n <= 90 ? <span className={`wm-chip ms-2 ${n <= 0 ? "wm-chip--bad" : "wm-chip--warn"}`}>{n <= 0 ? "expired" : `${n}d`}</span> : null}</span>; },
    }),
    col.display({
      id: "actions", header: "", enableSorting: false, meta: { align: "end", label: "Actions" },
      cell: (c) => {
        const d = c.row.original;
        return (
          <div className="d-flex gap-1 justify-content-end flex-wrap">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openSheet("detail", d)}>View</button>
            {d.needsSignature ? <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => openSheet("esign", d)}>E-sign</button> : null}
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("replace", d)} aria-label={`Replace ${d.name}`}><i className="bi bi-arrow-repeat" aria-hidden="true" /></button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm text-danger" onClick={() => openModal("revoke", d)} aria-label={`Revoke ${d.name}`}><i className="bi bi-slash-circle" aria-hidden="true" /></button>
          </div>
        );
      },
    }),
  ], []);

  if (q.isFetched && !data) return <p className="text-secondary">The vault could not load. Refresh the page.</p>;
  if (!data) {
    return (
      <div className="wm-j7" aria-busy="true" aria-label="Loading documents">
        <div className="wm-skeleton mb-3" style={{ height: 120 }} />
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">{Array.from({ length: 4 }).map((_, i) => <div className="col" key={i}><div className="wm-skeleton" style={{ height: 110 }} /></div>)}</div>
        <div className="wm-skeleton mt-3" style={{ height: 340 }} />
      </div>
    );
  }

  return (
    <div className="wm-j7">
      {/* S1 — header + counts + filters */}
      <section className="wm-j7-head" aria-labelledby="j7-title">
        <div>
          <span className="wm-label">Jobs &amp; Services · Documents</span>
          <h1 id="j7-title" className="wm-j7-head__title">Your document vault.</h1>
          <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
            Everything your applications need — files you uploaded, documents WORKMO collected for you, and the contracts waiting for your signature.
          </p>
        </div>
        <div className="wm-j7-head__acts">
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => openModal("bulk")}><i className="bi bi-download" aria-hidden="true" /> Export index</button>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => openModal("procure")}><i className="bi bi-building-check" aria-hidden="true" /> Ask WORKMO to get one</button>
          <button type="button" className="wm-btn wm-btn--primary" onClick={() => openModal("upload")}><i className="bi bi-cloud-arrow-up" aria-hidden="true" /> Upload document</button>
        </div>
      </section>

      <section className="wm-j7-kpis" aria-label="Vault summary">
        <div className="row row-cols-2 row-cols-md-5 g-2">
          {([
            ["all", "Total documents", "bi-folder2-open"],
            ["needsSignature", "Need your signature", "bi-pen"],
            ["expiring", "Expiring ≤ 90 days", "bi-calendar-x"],
            ["missing", "Still missing", "bi-exclamation-circle"],
            ["procured", "WORKMO-procured", "bi-patch-check"],
          ] as const).map(([k, label, icon]) => (
            <div className="col" key={k}>
              <div className="wm-card wm-j7-kpi">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="wm-label">{label}</span>
                  <i className={`bi ${icon} text-primary`} aria-hidden="true" />
                </div>
                <div className="wm-j7-kpi__value wm-num">{data.counts[k]}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S2 — document table */}
      <section aria-labelledby="j7-table-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
          <div>
            <span className="wm-label">S2 · Vault</span>
            <h2 id="j7-table-h" className="h5 mb-0 mt-1">{visible.length} of {all.length} documents</h2>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {activeFilters ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setFilters({ kinds: [], sources: [], statuses: [] })}><i className="bi bi-x-circle" aria-hidden="true" /> Clear {activeFilters} filter{activeFilters === 1 ? "" : "s"}</button> : null}
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openSheet("filters")}><i className="bi bi-funnel" aria-hidden="true" /> Filters {activeFilters ? <span className="wm-num ms-1">({activeFilters})</span> : null}</button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("security")}><i className="bi bi-shield-lock" aria-hidden="true" /> Vault security</button>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-1 mb-2">
          <span className="wm-chip wm-chip--info">{DOC_SOURCE_META.worker.label}</span>
          <span className="wm-chip wm-chip--ok">{DOC_SOURCE_META.workmo.label}</span>
          <span className="wm-chip wm-chip--warn">Verifying · expiring soon</span>
        </div>
        <DataTable data={visible} columns={columns} caption="Documents in your vault" getRowId={(d) => d.id} initialSorting={[{ id: "expiry", desc: false }]} />
      </section>

      {/* S5 — e-sign studio */}
      <section className="wm-j7-panel" aria-labelledby="j7-sign-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">S5 · E-sign studio</span>
            <h2 id="j7-sign-h" className="h5 mb-0 mt-1">{needsSign.length ? `${needsSign.length} contract${needsSign.length === 1 ? "" : "s"} waiting for you` : "Nothing waiting for your signature"}</h2>
          </div>
          <SimulatedChip>E-sign SIMULATED in Phase 1</SimulatedChip>
        </div>
        {needsSign.length ? (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {needsSign.map((d) => (
              <div className="col" key={d.id}>
                <article className="wm-card wm-signcard h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between gap-2 mb-1">
                    <span className={`wm-chip ${DOC_KIND_META[d.kind].chip}`}>{DOC_KIND_META[d.kind].label}</span>
                    <span className="wm-chip wm-chip--warn">Needs signature</span>
                  </div>
                  <h3 className="h6 mb-1">{d.name}</h3>
                  <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{d.previewNote}</p>
                  {d.procuredBy ? <div className="text-secondary wm-num mb-2" style={{ fontSize: "var(--fs-label)" }}>Prepared by {d.procuredBy}</div> : null}
                  <div className="d-flex flex-wrap gap-2 mt-auto">
                    <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => openSheet("esign", d)}><i className="bi bi-pen" aria-hidden="true" /> Sign now</button>
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("download", d)}>Download unsigned</button>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("upload-signed", d)}>Upload signed</button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-secondary mb-0">All contracts are signed. Signed copies are in the vault with their hashes in the audit tab.</p>
        )}
      </section>

      {/* S6 — WORKMO-procured */}
      <section className="wm-j7-panel" aria-labelledby="j7-proc-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">S6 · WORKMO-procured</span>
            <h2 id="j7-proc-h" className="h5 mb-0 mt-1">{procured.length} documents collected for you</h2>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("procure")}><i className="bi bi-plus-lg" aria-hidden="true" /> Request another</button>
        </div>
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-2">
          {procured.map((d) => {
            const meta = data.procured.find((p) => p.docId === d.id);
            return (
              <div className="col" key={d.id}>
                <div className="wm-proc">
                  <div className="d-flex justify-content-between gap-2 mb-1">
                    <span className="fw-semibold">{d.name}</span>
                    <span className={`wm-chip ${DOC_STATUS_META[d.status].chip}`}>{DOC_STATUS_META[d.status].label}</span>
                  </div>
                  <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{meta ? `${meta.desk} · ref ${meta.reference}` : d.procuredBy}</div>
                  <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{meta ? `Collected ${fmtDate(meta.collectedAt)}` : ""}</div>
                  <div className="d-flex gap-2 mt-2">
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openSheet("detail", d)}>Open</button>
                    {d.ocrFields?.length ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("ocr", d)}>OCR</button> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S7 — expiry & renewals */}
      <section className="wm-j7-panel" aria-labelledby="j7-exp-h">
        <div className="mb-3">
          <span className="wm-label">S7 · Expiry &amp; renewals</span>
          <h2 id="j7-exp-h" className="h5 mb-0 mt-1">{expiring.length} document{expiring.length === 1 ? "" : "s"} expiring within 90 days</h2>
        </div>
        {expiring.length ? (
          <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
            {expiring.map((d) => {
              const n = daysLeft(d.expiry)!;
              return (
                <li key={d.id} className="wm-exprow">
                  <span className="flex-grow-1 min-w-0">
                    <span className="fw-semibold d-block">{d.name}</span>
                    <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{d.expiry ? fmtDate(d.expiry) : ""} · {n <= 0 ? "expired" : `${n} days left`}</span>
                  </span>
                  <span className={`wm-chip ${n <= 0 ? "wm-chip--bad" : "wm-chip--warn"}`}>{n <= 0 ? "Expired" : "Renew soon"}</span>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("renew", d)}>Renew</button>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-secondary mb-0">Nothing expires in the next 90 days.</p>}
      </section>

      {/* S8 — vault security + FAQ */}
      <section className="wm-j7-panel" aria-labelledby="j7-sec-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">S8 · Vault security</span>
            <h2 id="j7-sec-h" className="h5 mb-0 mt-1">Encrypted, access-logged, kept in Kenya</h2>
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("security")}>How it works</button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("faq")}>Documents FAQ</button>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-md-4"><div className="wm-sec"><i className="bi bi-shield-lock" aria-hidden="true" /><span><strong>AES-256 at rest</strong><br />TLS 1.3 in transit when Phase 2 storage is live</span></div></div>
          <div className="col-12 col-md-4"><div className="wm-sec"><i className="bi bi-clock-history" aria-hidden="true" /><span><strong>Every access logged</strong><br />Views, uploads, signatures and shares are audited</span></div></div>
          <div className="col-12 col-md-4"><div className="wm-sec"><i className="bi bi-geo-alt" aria-hidden="true" /><span><strong>Held in Kenya</strong><br />DPA 2019 safeguards, 7-year retention</span></div></div>
        </div>
        <div className="mt-3"><SimulatedChip>Files stay on your device in Phase 1</SimulatedChip></div>
      </section>

      {/* ------------------------------ overlays ------------------------------ */}
      <DocDetailSheet doc={sheet === "detail" ? focus : null} open={sheet === "detail"} onClose={() => setSheet(null)} actions={actions}
        onSign={() => { setSheet(null); setModal("esign-open"); }} onReplace={() => { setSheet(null); setModal("replace"); }}
        onRevoke={() => { setSheet(null); setModal("revoke"); }} onRenew={() => { setSheet(null); setModal("renew"); }} onShare={() => { setSheet(null); setModal("share"); }} />
      <ESignStudioSheet doc={focus} open={sheet === "esign" || modal === "esign-open"} onClose={() => { setSheet(null); setModal(null); }} actions={actions} />
      <UploadWizard open={modal === "upload"} onClose={() => setModal(null)} actions={actions} />
      <DownloadUnsignedModal doc={focus} open={modal === "download"} onClose={() => setModal(null)} />
      <UploadSignedModal doc={focus} open={modal === "upload-signed"} onClose={() => setModal(null)} actions={actions} />
      <ReplaceModal doc={focus} open={modal === "replace"} onClose={() => setModal(null)} actions={actions} />
      <RevokeDialog doc={focus} open={modal === "revoke"} onClose={() => setModal(null)} actions={actions} />
      <RenewWizard doc={focus} open={modal === "renew"} onClose={() => setModal(null)} actions={actions} />
      <ShareDocModal doc={focus} open={modal === "share"} onClose={() => setModal(null)} actions={actions} />
      <ProcureModal open={modal === "procure"} onClose={() => setModal(null)} actions={actions} />
      <OcrModal doc={focus} open={modal === "ocr"} onClose={() => setModal(null)} />
      <VersionsModal doc={focus} open={modal === "versions"} onClose={() => setModal(null)} />
      <BulkExportModal docs={all} open={modal === "bulk"} onClose={() => setModal(null)} />
      <VaultSecurityModal open={modal === "security"} onClose={() => setModal(null)} />
      <DocFaqModal faq={data.faq} open={modal === "faq"} onClose={() => setModal(null)} />
      <DocFilterSheet open={sheet === "filters"} onClose={() => setSheet(null)} kinds={Object.keys(DOC_KIND_META) as DocKind[]}
        sources={["worker", "workmo"]} statuses={Object.keys(DOC_STATUS_META)} value={filters} onChange={setFilters} />
    </div>
  );
}

export { fmtDateTime };
