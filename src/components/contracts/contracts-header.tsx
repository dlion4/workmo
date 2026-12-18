"use client";

/* H-6 S1 — HEADER: "Pick the contract that fits you. We tell you exactly what we cover." */

import type { ContractInfo } from "@/types";
import { enterDelay } from "@/components/ui/enter";
import { ContractChip } from "@/components/ui/badges";

export function ContractsHeader({ contracts }: { contracts: ContractInfo[] }) {
  return (
    <header className="wm-ct-head">
      <div className="container">
        <div className="wm-enter mb-3" style={enterDelay(0)}>
          <span className="wm-chip wm-chip--info">
            <i className="bi bi-ui-checks-grid" aria-hidden="true" /> {contracts.length} financing contracts
          </span>
        </div>
        <h1 className="wm-ct-head__title wm-enter" style={enterDelay(1)}>
          Pick the contract that fits you. <span className="text-primary">We tell you exactly what we cover.</span>
        </h1>
        <p className="wm-ct-head__sub wm-enter" style={enterDelay(2)}>
          Every contract shows, line by line, who pays for your passport, medical, visa, ticket and training — before the
          job is secured and before you sign anything. Honesty is the product.
        </p>
        <div className="d-flex flex-wrap gap-2 mb-4 wm-enter" style={enterDelay(3)}>
          {contracts.map((c) => (
            <a key={c.type} href={c.type === "local-first" ? "#local" : `#c-${c.type}`} className="wm-ct-head__jump">
              <ContractChip type={c.type} label={c.label} />
            </a>
          ))}
        </div>
        <div className="d-flex flex-wrap gap-2 wm-enter" style={enterDelay(4)}>
          <a href="#matrix" className="wm-btn wm-btn--primary">
            <i className="bi bi-table" aria-hidden="true" /> Compare coverage
          </a>
          <a href="#faq" className="wm-btn wm-btn--outline">
            <i className="bi bi-question-circle" aria-hidden="true" /> Read the FAQ
          </a>
        </div>
      </div>
    </header>
  );
}
