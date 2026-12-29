# Workmo prototype — upgrade plan from 72 → 95–100

Baseline (audit, 18 Dec 2026): **overall 72/100** — breadth 90 · before-job 85 · while-working 58 · after-contract 25 · self-containment 70 · data-sync 50 · UX 88.

Four root causes:
1. Jobs and Finance tell **two contradictory loan stories** (`WM-LON-2026-00412` job-linked vs `WM-LON-2025-00123` with zero job linkage).
2. The **24 months while working** barely exist as pages (while-working 58).
3. **Nothing happens after the contract ends** (after-contract 25) — only employer one-liners "24 months, renewable".
4. Third-party moments (insurance claims, family money, grievances) are missing (self-containment 70).

## Ground rules — sync WITHOUT deleting (your instruction)

- **Additive only.** New shared data files + new components; no existing record, page, section, or data row is removed.
- Loan `WM-LON-2025-00123` **stays** — it becomes a typed `personal-legacy` loan, not deleted data.
- Duplicated hard-coded numbers are retired **at code level only** (both dashboards import one source). The visible story keeps every fact it has today; it just stops contradicting itself.
- The demo story stays coherent with the personas: Oscar Kipkania · WM-MBR-00123 · Riyadh Gulf Star Security · placement `WM-APP-2026-00412` starts **15 Jan 2027** · job loan `WM-LON-2026-00412` principal **246,000** / repayable **275,520** / 12% / repayment trigger **first remittance ~28 Feb 2027**.

---

# Part 1 — New pages to create

## Page 1 — My Placement (Jobs dashboard, e.g. `/dashboard/placement`) — biggest gap
*Purpose: the page a worker "lives in" during the 24 months abroad. One screen answers "where am I in my contract and is everything in order?" Lifts while-working 58 → ~95.*

| # | Section | Contents |
|---|---------|----------|
| 1 | **Placement hero** | Employer, role, city/country, status chip (Approved → Visa issued → Departed → Active), **"Month X of 24"** progress bar with milestone ticks: departure, 90-day probation end, mid-contract review, renewal window (month 22). All dates **derived** from start 15 Jan 2027 — never hard-coded. |
| 2 | **Contract card** | Salary (SAR/mo + KES equivalent), hours, weekly rest day, annual leave, overtime rule, accommodation & food clause, notice period; contract PDF download; "renewable once — same or revised terms" note. |
| 3 | **Documents & compliance** | Work permit / visa / residency card with expiry dates + reminder chips (90/60/30 days), passport validity, medical, insurance card. Each row: status + upload/renew action. |
| 4 | **Employer & contacts** | Employer, agency, supervisor, Workmo officer, Kenya embassy Riyadh, SOS line — tap-to-call / message buttons. |
| 5 | **Money on this job** *(sync bridge)* | This month: salary credited · sent home · loan instalment deducted. Numbers pulled from the shared money sources, **read-only here**, with "Open in Finance →" links. Money is never edited from Jobs. |
| 6 | **Timeline** | Events from the shared lifecycle store (S-3): contract signed, visa issued, flight, arrival, first remittance (triggers loan), leave filed, grievance filed, salary dispute, clearance started… |
| 7 | **Quick actions** | Report a problem (→ grievance desk), request leave, request certificate, end-of-contract preview. |

Data: new `src/data/placement.ts` (contract terms, permits, milestones); extends the existing PLACEMENT data in `src/data/app-status.ts`.

## Page 2 — Salary & Remittances (Finance dashboard, e.g. `/finance/salary`)
*Purpose: the loop that drives the loan: employer pays → you remit home → instalment deducted. The repayment trigger finally has a physical source.*

| # | Section | Contents |
|---|---------|----------|
| 1 | **Salary overview** | Monthly salary, pay day (e.g. 28th), received this year, next-payday countdown, last payslip summary. |
| 2 | **Payslips** | Month-by-month: gross, deductions (incl. a **loan instalment line**), net, status (paid / pending / disputed), download PDF (demo-generated template). |
| 3 | **Remittances home** | Beneficiary, amount, FX rate, fee, arrival status, receipt; "Send money" CTA into the wallet flow. |
| 4 | **Family & beneficiaries tab** | Dependents, who receives what share, edit (PIN-protected `2580`), link to family cover. |
| 5 | **Loan alignment panel** *(sync bridge)* | "Your instalment this month went to `WM-LON-2026-00412` · balance now X" — one line, deep-link to the loan; also shows the personal loan `WM-LON-2025-00123` instalment while active. |
| 6 | **Dispute entry point** | "Employer didn't pay" → opens a grievance case (Support), marks that payslip *disputed*. Nothing is deleted or frozen. |

Data: new `src/data/salary.ts`, `src/data/remittances.ts`; each remittance posts an event to the lifecycle store and advances repayment (S-4).

## Page 3 — End of Contract Center (Jobs dashboard, e.g. `/dashboard/completion`) — biggest gap
*Purpose: everything from "final 3 months" to "back home and settled" — today the prototype has almost nothing here. Lifts after-contract 25 → ~92.*

| # | Section | Contents |
|---|---------|----------|
| 1 | **Countdown hero** | Days to contract end (≈ 14 Jan 2029), phase chip (Active → Notice period → Clearance → Repatriation → Returned → Settled), "what happens next" stepper. |
| 2 | **Clearance tracker** | Checklist rows with **owner + status**: employer clearance certificate, final dues & gratuity, exit visa, flight ticket, embassy attestation, Workmo closure form. Each row: who owes the action, due date, escalate button. |
| 3 | **Final settlement** | Gratuity estimate per contract rules, unpaid-salary claim link, deductions recap; payout lands in the wallet. |
| 4 | **Renewal decision** | Employer's renewal offer (same / revised terms), Accept / Decline / Counter. Decline switches the page to the repatriation path. |
| 5 | **Back-home checklist** | Certificate of service download, SIM/bank closure abroad, NHIF/NSSF restart pointers, "apply for your next job" CTA, loan continuation notice ("repayment continues on the same schedule"). |
| 6 | **Wind-down** | Wallet balance sweep, insurance cover end date, SOS availability end, notify-family template. |

Data: new `src/data/completion.ts` (phases, checklist, settlement); reads placement + loans.

## Page 4 — Protection Center (Finance dashboard, e.g. `/finance/protection`)
*Purpose: close the "third parties" gap — insurance claims and family money handled inside Workmo. Lifts self-containment 70 → ~95.*

| # | Section | Contents |
|---|---------|----------|
| 1 | **My policies** | Job-injury, medical, life: sum assured, premium, paid-by (employer/you), valid until (tied to contract end + grace period). |
| 2 | **Claims** | File-claim wizard (type, incident date & place, description, photos/documents), claim tracker (Submitted → Under review → Approved → Paid out), payout history to wallet, SLA shown (e.g. 10 working days). |
| 3 | **Family cover** | Covered dependents, benefits per dependent, add/remove (PIN confirm), cover tier. |
| 4 | **Beneficiaries** | Payout recipients and shares, edit with PIN confirmation, confirmation receipt. |
| 5 | **Help** | "Is this covered?" quick checker, claim FAQ, talk to a Workmo officer. |

Data: new `src/data/insurance.ts`.

*(Grievance desk, snapshot cards, financing chips etc. are **sections inside existing pages** — Part 4.)*

---

# Part 2 — Sync fixes (no deletions): Jobs ↔ Finance tell one story

**Rule: one source of truth per fact. Dashboards *render* it; they never own their own copy.** All fixes are additive.

### S-1 · Unified loan registry — **P0**
Single `src/data/loans.ts` holds every loan. Fields: `id, type ("job-linked" | "personal-legacy"), linkedApplicationId?, employerSnapshot?, currency, principal, repayable, rate, instalment, balance, nextDue, trigger ("first-remittance" | "fixed-schedule"), status, schedule[]`.
Steps:
1. Create `loans.ts` seeded with the **existing two loans** — `WM-LON-2026-00412` as job-linked (`linkedApplicationId: WM-APP-2026-00412`, trigger first-remittance ~28 Feb 2027) and `WM-LON-2025-00123` as personal-legacy (15,000 instalments, balance 137,750 kept exactly).
2. Replace each dashboard's hard-coded loan constants with imports from `loans.ts` — a code refactor only; the UI data is identical, nothing removed.
3. Add selectors `getLoanByApplication(appId)` and `getJobForLoan(loanId)`.
4. Verify: `grep` finds exactly one loan definition; both dashboards render identical numbers for the same id.

### S-2 · Cross-dashboard link chips — **P0**
Every loan shows its job; every financed application shows its loan.
Steps: 1) shared `src/components/shared/Badge.tsx` (chip styles half-exist already); 2) Jobs application rows/detail get **"Financing: WM-LON-2026-00412 · KES 246,000 →"** chip linking into the Finance loan view; 3) Finance loan rows get **"Job: WM-APP-2026-00412 · Gulf Star Security →"** chip linking back; 4) an unlinked loan shows "Personal loan — no job attached" instead of a fake link.

### S-3 · One lifecycle event store — **P1**
`src/data/lifecycle.ts` — every meaningful event exactly once: `{id, date, source: "jobs"|"finance"|"system", type, title, refs:{applicationId?, loanId?, placementId?}}`.
Steps: 1) create the store and seed it from the existing AUDIT_TRAIL / statements / notifications (those arrays stay untouched; lifecycle references the same ids — nothing duplicated or deleted); 2) Placement timeline (Jobs) and Finance activity feed both render from it; 3) new events post once and appear in both dashboards.

### S-4 · Repayment trigger that actually triggers — **P1**
The job loan's "first repayment ~28 Feb 2027" becomes data-driven, not a static label.
Steps: 1) helper `repaymentView(loan, placement, remittances)` → returns *pre-start* ("starts after first remittance, expected ~28 Feb 2027"), *active* (schedule advanced per remittances), or *done*; 2) both dashboards call the same helper; 3) a demo remittance event on/after the trigger advances balance + nextDue everywhere at once.

### S-5 · Money figures single source — **P1**
Wallet balance, loan balances, salary constants live in one place (`src/data/money.ts` or inside the loans/wallet modules); `statements.ts` / `repayment.ts` **derive** from them.
Steps: 1) extract the constants; 2) statements and repayment rows computed from them; 3) test: change one number → it updates Jobs overview, Finance overview, statements, and the placement bridge together.

### S-6 · Notification bus with source badges — **P2**
One `notify(event)` used by both shells; a single event can never produce duplicate notifications; each row shows an origin badge (Jobs / Finance / System).
Steps: 1) shared notifier util; 2) tag existing notifications retroactively by source; 3) both shells render one list with filters.

### S-7 · Service requests mirrored — **P2**
The 38 service requests in `app-services.ts` surface in Finance activity too via a shared `ServiceRequestRow` component (status read from one place) instead of parallel lists.

### S-8 · Demo clock & stale dates — **P0 (tiny, kills the contradiction)**
The Finance loan shows next due **14 Dec 2026** while "today" is 18 Dec 2026 → it looks permanently overdue. Make demo dates relative.
Steps: 1) `demoToday` util (or seed dates computed from a fixed anchor each render); 2) nextDue / countdowns / "month X of 24" are computed, not hard-coded; 3) historical rows stay exactly as they are — no data deleted, dates just derive.

---

# Part 3 — Jobs & Finance fixes, in priority order

| Prio | ID | Dashboard | Fix | What it contains | Score it moves | Size |
|------|----|-----------|-----|------------------|----------------|------|
| **P0** | F-01 | Jobs | Loan card inside application detail | Principal 246,000 · repayable 275,520 · 12% · trigger date · status chip synced with Finance | data-sync 50→~68 | S |
| **P0** | F-02 | Finance | "This loan pays for" block on loan detail | Employer, destination, departure 15 Jan 2027, first-remittance date | data-sync | S |
| **P0** | S-1 | both | Unified loan registry | One loans.ts, two typed loans, selectors | data-sync | M |
| **P0** | S-2 | both | Cross-link chips | Financing chip ↔ job chip, deep links | data-sync, self-containment | S |
| **P0** | S-8 | both | Demo clock / derived dates | demoToday, computed next-due & countdowns | data-sync, UX | S |
| **P1** | F-03 | Jobs | **My Placement page** (Part 1 §1) | 7 sections: hero, contract, documents, contacts, money bridge, timeline, actions | while-working 58→~90 | L |
| **P1** | F-04 | Finance | **Salary & Remittances page** (Part 1 §2) | 6 sections: salary, payslips, remittances, family tab, loan alignment, disputes | while-working, data-sync | L |
| **P1** | S-3 | both | Lifecycle event store | One event list feeding both dashboards' timelines | data-sync | M |
| **P1** | S-4 | both | Repayment trigger automation | repaymentView helper; remittance advances schedule | data-sync | M |
| **P1** | S-5 | both | Money single source | Constants extracted; statements/repayment derived | data-sync | M |
| **P2** | F-05 | Jobs | **End of Contract Center** (Part 1 §3) | 6 sections: countdown, clearance, settlement, renewal, back-home, wind-down | after-contract 25→~90 | L |
| **P2** | F-06 | Finance | **Protection Center** (Part 1 §4) | Policies, claims, family cover, beneficiaries, help | self-containment 70→~92 | L |
| **P3** | F-07 | Jobs | Grievance desk section in Support (Part 4 §1) | Case types, form, tracker, SLA, escalation | self-containment, while-working | M |
| **P3** | F-08 | both | Snapshot cards on overviews (Part 4 §§2–3) | Money snapshot (Jobs) · Your-job card (Finance) | data-sync, UX | S |
| **P3** | S-6/S-7 | both | Notification bus · mirrored service requests | Source badges, no duplicates, shared rows | data-sync polish | S/M |
| **P3** | F-09 | both | Polish kit (Part 4 §§5–7) | Chip kit, currency/date helpers, empty states, a11y | UX 88→~94 | M |

**If you only do three things:** S-1 + S-2 (the contradiction disappears), My Placement page, End of Contract Center. That alone is worth roughly +20 points.

---

# Part 4 — Other suggestions to reach 95–100

## New sections inside existing pages
1. **Grievance desk in Support (Jobs).** Case types: salary delay, passport retention, safety, harassment, accommodation. Contents: file-a-case form, case tracker (Filed → Workmo officer assigned → Employer response → Escalated → Resolved), SLA chip, escalation to embassy / labour office, "anonymous to employer" toggle, related service-request history. *Lifts self-containment + while-working; this is where the salary-dispute entry point from Page 2 lands.*
2. **Jobs Overview → "Money snapshot" card.** Loan balance(s), next instalment + date, wallet balance, "month X of 24" mini-bar — every number from the shared sources, linking into Finance.
3. **Finance Overview → "Your job" card.** Employer, placement status, next payday, first-remittance trigger countdown, link to My Placement.
4. **Applications page → financing chip per application.** "Loan WM-LON-2026-00412 · KES 246,000" or "Self-funded" — one glance shows which applications have financing behind them.
5. **Statements page → attachments.** Payslips and remittance receipts attached to their months; export/print button.

## Improvements to the pages that already exist (cheap, high yield)
6. **Shared status-chip kit.** One `wm-status` component/variant set for application, loan, claim, case, payslip states — same look everywhere (today each dashboard improvises).
7. **Currency & date helpers.** KES/SAR formatting and relative dates in one util — the audit found mixed formats; helpers also power S-8.
8. **Empty states with next-step CTAs.** "No claims yet — file a claim", "No grievances — good sign", etc.
9. **Loading skeletons + consistent toasts.** Same patterns across the three dashboards.
10. **A11y pass.** Focus rings, aria-labels on the icon-only buttons (incl. the new logout icons), contrast on muted text.
11. **Print/export.** Statements, contract, certificate of service, clearance certificate — printable templates (demo).

## Projected scorecard

| Dimension | Now | After | Driver |
|-----------|-----|-------|--------|
| Breadth | 90 | 96 | 4 new pages + grievance desk |
| Before-job | 85 | 92 | financing chips, pre-departure protection |
| While-working | 58 | 95 | Placement + Salary & Remittances + sync |
| After-contract | 25 | 92 | End of Contract Center |
| Self-containment | 70 | 96 | Protection Center, grievance desk, beneficiaries |
| Data-sync | 50 | 95 | S-1 … S-8 |
| UX | 88 | 94 | chip kit, derived dates, empty states, a11y |
| **Overall** | **72** | **~95–96** | |

## Suggested execution order
- **Phase 1 (P0, ~half day):** S-1, S-2, S-8, F-01, F-02 → the two-loan contradiction is gone; data-sync ≈ 70.
- **Phase 2:** My Placement + Salary & Remittances + S-3/S-4/S-5 → while-working ≈ 90.
- **Phase 3:** End of Contract Center + Protection Center → after-contract ≈ 90.
- **Phase 4:** grievance desk, snapshot cards, polish kit → 95+.

**Post-Phase-1 checklist (story straight):** on /jobs and /finance the same loan id, balance, and due date appear; the application shows its financing chip; the loan shows its job chip; no date looks incorrectly overdue.
