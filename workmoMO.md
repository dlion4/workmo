# WORKMO — Work Now Pay Later · Jobs & Finance Platform Outline
## Work Now · Pay Later · Go Further — One Platform · Four Dashboards · Jobs Abroad & Local · Contracts That Cover You · Finance, Wallet & SOS in One Place
> WORKMO is a complete Work-Now-Pay-Later job agency and job-hunting platform: a worker signs up, fills basic details, picks a dashboard (default Jobs & Services), browses local + abroad jobs (Gulf, Europe, USA, Japan, Canada, …), saves a job, then chooses one of 5+ financing contracts — Total Cover (WORKMO bears everything), Half-Half, Customizable, User-Covers-All, Sponsored (third-party pays), or Workmo Endowment (free, apply + qualify) — and for local jobs, WORKMO covers the first month and the worker repays over 3 months. Once placed and financed, the worker gets a virtual bank account, a Workmo wallet, loans, advances, savings, an SOS/emergency repatriation fund, and a repayment calculator with fixed / pay-as-you-go / lump-sum models. Ground recruiters earn 500 KES per placed head (or monthly recurring) plus 50 KES per active client from referrals; admins run verification, finance, jobs, and teams with absolute power.
>
> **Four synchronized dashboards** — Jobs & Services, Financial, Admin (super-admin + jobs/finance/recruitment teams via RBAC), and Recruiter (ground employees) — share one member graph, one double-entry ledger, one document vault, one SOS bus, and one audit trail.
>
> **Revision 1 — TanStack Start + Bootstrap 5.3.x + page-scoped CSS + motion system.** 10 public pages, 8 auth/onboarding pages (incl. an 8-step onboarding wizard), and FOUR dashboards (Jobs 15p · Finance 16p · Admin 15p · Recruiter 9p = 55 dashboard pages), every dashboard page with 8+ sections. Every route resolves to exactly one CSS file under `src/styles/pages/` — strict 1-to-1 page-to-stylesheet mapping, scoped isolation, zero style leakage.
>
> **Compulsory stack:** Bootstrap + TanStack Start + TanStack Router + TanStack Query + TanStack Table. No exceptions.
>
> Design companions: `learnlyMO.md`, `ostradeMO.md`, `nalyanyaMO.md` share the same document grammar. WORKMO carries its own trust-blue + opportunity-gold design system (light-first, Sora + Inter, navy command sidebar, SOS crimson).

---

## TABLE OF CONTENTS

```
1.  PROJECT OVERVIEW & ARCHITECTURE
2.  GLOBAL STYLING SYSTEM  (trust-blue palette + Bootstrap 5.3.x + page-scoped CSS + motion)
3.  INTEGRATION & API MAP  (M-Pesa, banks, virtual accounts, SMS, WhatsApp, e-sign, SOS, employer feeds)
4.  HOME PAGES (10)  — landing · about · company · services · jobs · contracts · contact · terms · policies · sos
5.  AUTH & ONBOARDING PAGES (8) — incl. 8-step onboarding wizard + choose-dashboard
6.  JOBS & SERVICES DASHBOARD (15) — 8+ SECTIONS EACH
7.  FINANCIAL DASHBOARD (16) — 8+ SECTIONS EACH
8.  ADMIN DASHBOARD (15) — super-admin + jobs/finance/recruitment teams (RBAC)
9.  RECRUITER (GROUND EMPLOYEE) DASHBOARD (9) — 8+ SECTIONS EACH
10. SHARED COMPONENTS
11. STATE MANAGEMENT
12. DATA SCHEMA
13. JOBS & APPLICATIONS ENGINE  (matching, abroad-requirements checklist, synchronized save→contract flow)
14. FINANCE ENGINE  (loans, repayment models + calculator, wallet, virtual accounts, advances, SOS fund, ledger)
15. CONTRACTS ENGINE  (5+ contracts, local first-month-cover, coverage computation)
16. VERIFICATION, DOCUMENTS & COMPLIANCE ENGINE  (KYC, e-sign, legitimacy checks, audit)
17. RBAC & TEAM COMMISSION ENGINE  (super-admin permissions, recruiter commissions, referrals)
18. NOTIFICATIONS, SOS & COMMS  (in-app / SMS / WhatsApp / push / SOS dispatch)
19. COMPLETE PAGE INDEX
20. IMPLEMENTATION PHASES
```

---

## 1. PROJECT OVERVIEW & ARCHITECTURE

### 1.1 Tech Stack

```
FRONTEND (TanStack + Bootstrap — COMPULSORY):
Framework:       TanStack Start  (server functions + file-based routing)
Router:          TanStack Router  (type-safe routes, loaders, search params,
                 code-split route components; deep-linkable overlays via
                 search params — drawers/wizards write to the URL)
Server State:    TanStack Query  (query keys, mutations, invalidation,
                 optimistic updates, background refetch)
Tables:          TanStack Table v8  (jobs, applications, loans, transactions,
                 recruits — sorting, filtering, pagination, row selection,
                 expandable rows, stacked-card collapse < md)
UI Library:      Bootstrap 5.3.x (latest stable) + Bootstrap Icons.
                 (Bootstrap 6 may be tried if stable; else pin 5.3.x — same
                 CSS-variable token API.) Light mode DEFAULT; dark theme
                 available; persists in localStorage.
Custom CSS:      Page-scoped stylesheets — ONE per route, 1-to-1 file mapping
                 (73 pages → 73 stylesheets + 1 app-shell). Every selector
                 scoped under the page root class .page-<route>, page classes
                 prefixed .wm-. Mounted on route enter, removed on leave —
                 zero style leakage.
Forms:           React Hook Form + Zod  (schema reuse client + server)
Charts:          Recharts (KPI sparklines, repayment curves, amortization,
                 recruiter earnings projection) + progress rings.
Realtime:        Socket.IO (status pushes: application state, loan updates,
                 SOS incidents, recruiter commission confirmations)
Animation:       Framer Motion (drawer/modal/wizard transitions) + CSS
                 keyframes + Bootstrap collapse/tab transitions.
Build:           Vite (TanStack Start default)

BACKEND (Node + Express):
Runtime:         Node.js 20 LTS + Express 4  (or TanStack Start server fns)
Database:        PostgreSQL 16 (Prisma ORM)
Cache:           Redis 7 (sessions, OTP codes, rate-limit tokens,
                 idempotency keys, virtual-account balance cache)
Auth:            Auth.js (credentials) + JWT refresh + TOTP 2FA +
                 per-member 4-digit wallet PIN (separate from login)
Queue:           BullMQ (verification jobs, repayment auto-collection,
                 statement generation, SOS dispatch fanout, recruiter
                 payout settlement, broadcast fanout, employer feed sync)
Storage:         S3-compatible (documents, signed contracts, medical
                 reports, passports, offer letters, employer assets)
Mailer:          React Email + Resend (transactional + statements)
SMS:             Africa's Talking (Kenya-first; OTP + transactional + SOS)
WhatsApp:        WhatsApp Cloud API (broadcasts + case 1:1 with workers
                 abroad — critical for Gulf workers)
Money:           M-Pesa Daraja B2C/B2B/STK Push, Airtel Money, Kenyan bank
                 EFT/RTGS, virtual bank accounts (partner bank API) for
                 wallet holdings + salary-style repayments, internal ledger
                 transfers
E-Sign:          document e-sign service (Phase 2; Phase 1 simulated)
Employer Feeds:  partner employer/job-board integrations (RSS/API ingest)
Timezone:        Africa/Nairobi (EAT, UTC+3) default — all application
                 deadlines, repayment schedules, SOS timestamps, recruiter
                 payout cycles honor EAT.
```

### 1.2 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BROWSER                                         │
│   TanStack Router (typed file routes, search-param overlays)                 │
│        │                                                                     │
│        ├─── HOME (10): / · /about · /company · /services · /jobs ·           │
│        │              /contracts · /contact · /terms · /policies · /sos      │
│        ├─── AUTH (8):  /auth/signup · /signin · /onboard(8-step) ·           │
│        │              /choose-dashboard · /forgot · /reset · /verify-otp ·   │
│        │              /2fa                                                    │
│        ├─── JOBS & SERVICES (15): /app · /app/jobs · /app/jobs/:id ·         │
│        │              /app/services · /app/contracts · /app/status ·         │
│        │              /app/documents · /app/employers · /app/local-jobs ·    │
│        │              /app/sos · /app/timeline · /app/communications ·       │
│        │              /app/support · /app/settings · /app/account            │
│        ├─── FINANCIAL (16): /finance · /finance/transactions · /repayment ·  │
│        │              /account · /advances · /wallet · /deposits ·           │
│        │              /withdrawals · /pay · /statements · /sos-fund ·        │
│        │              /linked · /communications · /notifications · /settings │
│        ├─── ADMIN (15): /admin · /admin/clients · /admin/jobs ·              │
│        │              /admin/applications · /admin/contracts · /admin/       │
│        │              finance · /admin/loans · /admin/treasury · /admin/sos ·│
│        │              /admin/recruiters · /admin/teams · /admin/compliance · │
│        │              /admin/comms · /admin/reports · /admin/settings        │
│        └─── RECRUITER (9): /recruiter · /recruiter/onboard · /recruiter/     │
│                   recruits · /recruiter/wallet · /recruiter/referrals ·      │
│                   /recruiter/logs · /recruiter/communications · /support ·   │
│                   /recruiter/settings                                        │
│                                                                              │
│   TanStack Query ──► src/services/*.ts  (API + local mock fallback)          │
│   Local state (Zustand): uiStore · contextStore (active dashboard + role +    │
│   active worker/recruiter scope for admins) · draftStore (in-progress         │
│   application/loan/broadcast drafts survive route changes).                   │
│   Page-scoped CSS: src/styles/pages/<page>.css (mount on enter, remove on     │
│   leave, scoped under .page-<route>).                                         │
└─────────────────────────────────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Node/Express · PostgreSQL/Prisma · Redis · BullMQ · M-Pesa Daraja ·         │
│  Virtual Bank Partner API · Africa's Talking SMS · WhatsApp Cloud API ·      │
│  Resend · S3 · Auth.js + 2FA + wallet PIN vault · E-Sign service              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Key Architecture Principle

```
WORK NOW, PAY LATER — ONE MEMBER, FOUR LENSES, ONE LEDGER.
A worker is one Member entity seen through four dashboards: their job hunt
(Jobs & Services), their money (Financial), the admin's view of them
(Admin → Clients), and the recruiter who brought them (Recruiter → Recruits).
Pages are LENSES: switch active dashboard/context in the top bar and every
page re-scopes. Underneath: one member graph, one document vault, one
double-entry ledger (every shilling in/out posted), one application state
machine (saved → contracted → applied → verified → secured → abroad →
working → repaying → completed), one SOS bus, one audit trail.

THE SYNCHRONIZED SAVE→CONTRACT FLOW (the platform's spine):
1. Worker browses Jobs → SAVES a job (JobBag).
2. Chooses a CONTRACT (Total Cover / Half-Half / Customizable / User-Covers-
   All / Sponsored / Endowment, or Local First-Month-Cover).
3. The contract computes what WORKMO covers vs the worker covers BEFORE the
   job is secured (visa, passport, medical, air ticket, training, accommodation,
   offer-letter processing) — shown as a coverage breakdown.
4. Worker applies → Verification team verifies legitimacy → approves.
5. On placement + financing → loan created → repayment plan generated →
   status page shows amount-to-repay + models → "Go to Finance Dashboard".

NO BLANKS, NO LOOSE ENDS:
Every button navigates to a real route or fires a visible action; every
table row has a working Actions menu + detail drawer; every form validates
inline; every wizard has draft persistence; every destructive/money action
has a confirm (reason where noted); every integration section renders fully
with a SIMULATED badge where the backend is not yet wired. ≥10 realistic
mock records per dataset. Zero placeholders.
```

### 1.4 UI Framework & Styling System (Expanded)

```
BOOTSTRAP 5.3.x RESPONSIVE BASE (COMPULSORY):
Grid:             container / row / col-* with sm-md-lg-xl-xxl breakpoints
Components:       card, table, modal, offcanvas, accordion, toast, dropdown,
                  nav-tabs, progress, badge, navbar, collapse, scrollspy,
                  tab, popover, tooltip, stepper
Utilities:        spacing (m-*, p-*, gap-*), flex (d-flex, gap-*), display
                  (d-none, d-md-block), rounded-4, shadow-*, text-bg-*,
                  opacity-*, ratio
Breakpoints:      sm 576px / md 768px / lg 992px / xl 1200px / xxl 1400px
Theme:            light DEFAULT (`data-bs-theme="light"`); dark available;
                  persists in localStorage; the four dashboards share a deep
                  navy command sidebar (--sidebar-bg #0A2540) for the
                  "command center" feel; content area stays light.
Form controls:    form-control, form-select, input-group, form-check,
                  floating labels, validation states (is-valid/is-invalid);
                  large variant (.form-control-lg) for accessibility
Offcanvas:        right-side detail drawers (job detail, application detail,
                  loan detail, recruit detail, document detail) via
                  offcanvas-end; full-screen modal on sm
No jQuery — Bootstrap JS bundle imported per route (only when needed)

PAGE-SCOPED CUSTOM CSS (1-to-1 FILE MAPPING):
Convention:       one stylesheet per page/route — 73 pages → 73 stylesheets
File location:    src/styles/pages/<route>.css
e.g. /app/jobs              → src/styles/pages/app-jobs.css
e.g. /finance/repayment     → src/styles/pages/fin-repayment.css
e.g. /admin/clients         → src/styles/pages/admin-clients.css
Namespacing:      every selector scoped under .page-<route> root class
                 .page-app-jobs { … }
                 .page-fin-repayment { … }
Layer order:      1) Bootstrap 5.3 (CDN/compiled)
                 2) Global design tokens (src/styles/tokens.css)
                 3) Shared component CSS (src/styles/components/*.css)
                 4) Page-scoped stylesheet (mounted at route enter)
Injection lifecycle:
                 TanStack Router createFileRoute() loader →
                 inject <link> into <head> →
                 on route leave: remove the <link> + clear cached styles
                 Guarantees no style leaks across pages.
Hot-reload:       Vite HMR wires the page stylesheet to its route component.

ANIMATION SYSTEM (professional, calm, trustworthy):
Page entrance:    fade + slide-up stagger (60ms per item, capped at 12)
Micro-interact:   hover-lift + shadow on cards; focus-ring always visible
Data motion:      number count-up on KPI cards (1.2s ease-out, tabular-nums);
                  progress rings draw on repayment/contribution cards (600ms)
ROW FLASH:        .wm-flash-posted (blue 800ms) on ledger/repayment posted ·
                  .wm-flash-received (gold 800ms) on salary/wallet credit ·
                  .wm-flash-overdue (red 800ms) on overdue instalment ·
                  .wm-flash-approved (green 800ms) on application approved
LIVE DOTS:        .wm-pulse on pending verification · in-flight repayment ·
                  SOS incident active · recruiter commission pending
ACCORDION:        Bootstrap collapse with --dur-base; single-open in drawers
TOAST:            slide-in bottom-end, 4s auto-hide; ≤4 distinct per page
A11y:             prefers-reduced-motion → snap count-ups, no flash, no
                  parallax, instant drawer focus; high-contrast preserved

RESPONSIVE CARD & SECTION SYSTEM:
KPI rows:          row-cols-1 row-cols-md-2 row-cols-xl-4  → 1/2/4
Card grids:        row-cols-1 row-cols-sm-2 row-cols-lg-3  → 1/2/3
Job cards:         row-cols-1 row-cols-md-2 row-cols-xl-3
Tables-to-cards:   on < md, tables collapse to stacked cards via data-label
Sidebar:           fixed navy on xl+ (260px); offcanvas on < xl with backdrop
Top bar:           sticky; dashboard switcher + notifications + SOS button
                  (always visible on worker dashboards) + profile
Form layout:       vertical stack on sm; horizontal label on md+
Drawers:           offcanvas-end on lg+ (480px); full-screen modal on < lg
Wizards:           Stepper horizontal on md+, vertical on sm; draft persisted
```

---

## 2. GLOBAL STYLING SYSTEM

> Single source of truth for WORKMO's design tokens, motion tokens, and page-scoped CSS lifecycle. Any sibling file MUST inherit this section verbatim.

### 2.1 Design Tokens

```
COLOR TOKENS (CSS custom properties on :root + [data-bs-theme="dark"]):

/* Brand — Trust Blue + Opportunity Gold (light-first, professional, hopeful) */
--brand-primary:        #1565D8;   /* WORKMO trust blue — CTAs, links, active */
--brand-primary-rgb:   21, 101, 216;
--brand-accent:        #FFB020;   /* opportunity gold — earnings, "pay later" */
--brand-accent-rgb:   255, 176, 32;
--brand-secondary:     #0EA662;   /* growth green — approved, placed, earned */
--brand-success:       #16A34A;
--brand-danger:        #DC2626;   /* overdue, declined, blocked */
--brand-warning:       #F59E0B;   /* pending, grace, approaching deadline */
--brand-info:          #0EA5E9;
--brand-purple:        #7C3AED;   /* advances/customizable contracts */
--brand-navy:          #0A2540;   /* deep navy — dashboard sidebar/headers */
--brand-navy-rgb:      10, 37, 64;
--brand-sos:           #E11D48;   /* SOS crimson — emergency, distinct */
--brand-sos-rgb:       225, 29, 72;

/* Semantic surface tokens (light-first; flip in dark mode) */
--surface-0:           #F6F8FB;   /* page bg (soft slate) → #0B1220 (dark) */
--surface-1:           #FFFFFF;   /* card bg → #141C2B (dark) */
--surface-2:           #EEF2F7;   /* nested bg → #1B2435 (dark) */
--surface-3:           #E2E8F0;   /* hover/active bg → #243049 (dark) */
--sidebar-bg:          #0A2540;   /* navy command sidebar (light + dark) */
--sidebar-bg-2:        #0F2F52;   /* sidebar hover/active */
--border-subtle:       rgba(15, 30, 60, 0.08);
--border-strong:       rgba(15, 30, 60, 0.16);

/* Text */
--text-primary:        #0F172A;   /* → #E6EDF7 (dark) */
--text-secondary:      #475569;
--text-tertiary:       #94A3B8;
--text-on-navy:        #E6EDF7;
--text-on-navy-muted:  #94A3B8;
--text-on-primary:     #FFFFFF;
--text-on-accent:      #1A1200;

/* Job-region palette (chips + map pins — where the work is) */
--region-gulf:     #C2410C;   /* Saudi Arabia, UAE, Qatar — terracotta */
--region-europe:   #1D4ED8;   /* Europe — blue */
--region-usa:      #1E3A8A;   /* USA — navy */
--region-japan:    #BE123C;   /* Japan — red */
--region-canada:   #15803D;   /* Canada — green */
--region-uk:       #4338CA;   /* UK — indigo */
--region-australia:#B45309;   /* Australia — amber */
--region-local:    #0EA662;   /* Kenya/local — growth green */
--region-other:    #64748B;   /* other — slate */

/* Job-sector palette */
--sector-domestic:   #7C3AED;
--sector-construction:#C2410C;
--sector-hospitality: #0EA5E9;
--sector-healthcare:  #DC2626;
--sector-driver:     #15803D;
--sector-security:    #4338CA;
--sector-factory:     #B45309;
--sector-agriculture: #65A30D;
--sector-it:         #1565D8;
--sector-engineering:#0F766E;
--sector-sales:      #DB2777;
--sector-teaching:   #9333EA;

/* Contract-type palette (the 5+ contracts — each a distinct chip) */
--contract-total-cover:    #FFB020;  /* WORKMO bears everything — gold */
--contract-half-half:      #1565D8;  /* blue */
--contract-customizable:   #7C3AED;  /* violet */
--contract-user-covers:    #64748B;  /* slate */
--contract-sponsored:      #0EA662;  /* emerald */
--contract-endowment:      #9333EA;  /* purple */
--contract-local-first:    #0EA5E9;  /* sky — local first-month-cover */

/* Application-status palette (the state machine) */
--app-saved:        #64748B;   /* saved job, not yet contracted */
--app-contracted:   #7C3AED;   /* contract chosen */
--app-applied:      #0EA5E9;   /* application submitted */
--app-verifying:    #F59E0B;   /* under verification */
--app-approved:     #16A34A;   /* verified/approved */
--app-secured:      #1565D8;   /* job secured, docs processing */
--app-abroad:       #1D4ED8;   /* worker deployed abroad */
--app-working:      #0EA662;   /* working + repaying */
--app-repaying:     #FFB020;   /* active repayment */
--app-completed:    #15803D;   /* loan cleared, loan-free */
--app-rejected:     #DC2626;
--app-frozen:       #94A3B8;

/* Recruit-lead status palette (recruiter dashboard) */
--lead-new:         #0EA5E9;
--lead-inactive:    #94A3B8;
--lead-pending:     #F59E0B;
--lead-active:      #1565D8;
--lead-onboarded:   #7C3AED;
--lead-solid:       #16A34A;   /* client officially acquired a job */

SPACING / RADIUS / SHADOW TOKENS:
--space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
--space-5: 24px;  --space-6: 32px;  --space-7: 48px;  --space-8: 64px;
--radius-sm: 8px;   --radius-md: 12px;   --radius-lg: 18px;
--radius-pill: 999px;
--shadow-1: 0 1px 2px rgba(15,30,60,0.06), 0 1px 3px rgba(15,30,60,0.05);
--shadow-2: 0 4px 12px rgba(15,30,60,0.08);
--shadow-3: 0 12px 32px rgba(15,30,60,0.12);
--shadow-lift: 0 18px 48px rgba(21,101,216,0.18);
--glow-gold: 0 0 0 1px rgba(255,176,32,0.5), 0 0 14px rgba(255,176,32,0.20);
--glow-sos:  0 0 0 1px rgba(225,29,72,0.55), 0 0 16px rgba(225,29,72,0.30);
--focus-ring: 0 0 0 3px rgba(21,101,216,0.30);

TYPOGRAPHY TOKENS:
--font-display:  "Sora", "Inter", system-ui, sans-serif;   /* headings */
--font-sans:     "Inter", "Noto Sans", system-ui, -apple-system, sans-serif;
--font-numeric:  "Inter", tabular-nums;  /* money, loan amounts, counts */
--fs-display:    3rem;
--fs-h1: 2.25rem;  --fs-h2: 1.75rem;  --fs-h3: 1.375rem;
--fs-kpi-xl:     2.5rem;  --fs-kpi:    1.75rem;  --fs-kpi-sm: 1.25rem;
--fs-body:       0.9375rem;  --fs-sm: 0.8125rem;
--fs-label:      0.6875rem; (uppercase, letter-spacing 0.08em, weight 600)
--lh-tight: 1.2;  --lh-normal: 1.5;  --lh-relaxed: 1.6;
/* Rule: EVERY money amount, loan figure, instalment, count, % renders in
   --font-numeric so columns align and count-ups don't jitter. Headings use
   Sora for the modern professional voice. */

MOTION TOKENS:
--ease-out:     cubic-bezier(0.16, 1, 0.3, 1);
--ease-in-out:  cubic-bezier(0.65, 0, 0.35, 1);
--dur-instant:  80ms;   --dur-fast: 160ms;    --dur-base: 240ms;
--dur-slow:    400ms;   --dur-slower: 600ms;
--flash-posted-bg:   rgba(21,101,216,0.16);
--flash-received-bg: rgba(255,176,32,0.18);
--flash-overdue-bg:  rgba(220,38,38,0.16);
--flash-approved-bg: rgba(22,163,74,0.16);
--flash-dur: 800ms;
--stagger-step: 60ms;   /* capped at 12 items */

Z-INDEX LAYERS:
--z-base: 1;  --z-sticky: 1020;  --z-sidebar: 1030;  --z-dropdown: 1040;
--z-drawer: 1050;  --z-modal-bg: 1060;  --z-modal: 1070;
--z-toast: 1080;  --z-tooltip: 1090;  --z-sos: 1100;  /* SOS button always on top */
```

### 2.2 Page-Scoped CSS Injection Lifecycle

```
TanStack Router integration:

// src/routes/app/jobs.tsx
import { createFileRoute } from "@tanstack/router";
import jobsStyles from "@/styles/pages/app-jobs.css";

export const Route = createFileRoute("/app/jobs")({
  loader: async ({ context }) => {
    context.styles.mount("app-jobs", jobsStyles);
    return await context.queryClient.ensureQueryData(...);
  },
  onLeave: ({ context }) => { context.styles.unmount("app-jobs"); },
  component: JobsPage,
});

BEHAVIOR:
✓ Stylesheet mounted exactly once when the route becomes active.
✓ Multiple instances (dev HMR) deduplicate via loader context.
✓ On route transition (leave), the <link> is removed and all .page-* rules
  stop applying. Cross-page style leakage is structurally impossible.
✓ Page components render a <div className="page-<route>"> wrapper.
MIGRATION SAFETY: Bootstrap utility classes apply globally (intended);
shared component CSS loads at app root; page stylesheets only override
layout/visual specifics for that page.
```

### 2.3 Animation Patterns (Reusable Across All 73 Pages)

```
ENTRANCE:   .wm-reveal  → fade + translateY(8px) → 0, stagger .wm-stagger-*
                     capped at 12 children, 60ms step
HOVER:      .wm-hover-lift → translateY(-2px) + shadow-lift, 160ms ease-out
COUNT-UP:   .wm-count-up → 0 to value over 1.2s, tabular-nums, snap reduced
PROGRESS:   .wm-ring → SVG stroke-dashoffset draw 600ms (repayment %,
                     SOS fund target, application progress, recruiter quota)
FLASH:      .wm-flash-posted (blue) · .wm-flash-received (gold) ·
            .wm-flash-overdue (red) · .wm-flash-approved (green) — 800ms,
            coalesced to one flash per 300ms window
PULSE:      .wm-pulse → 1.4s soft pulse on live/pending indicators
ROW REVEAL: .wm-row-in → new table rows fadeSlideUp (new application, new
                     transaction, new recruit, new broadcast delivery)
ACCORDION:  Bootstrap collapse, --dur-base, single-open in drawers
TOAST:      bottom-end slide-in, 4s auto-hide, swipe-to-dismiss; ≤4/page
A11Y GATES: prefers-reduced-motion → snap count-ups, no flash, no parallax,
            instant drawer focus; high contrast preserved
```

### 2.4 Responsive Card & Section Patterns

```
KPI ROWS:       row-cols-1 row-cols-md-2 row-cols-xl-4   → 1/2/4
CARD GRIDS:     row-cols-1 row-cols-sm-2 row-cols-lg-3   → 1/2/3
JOB CARDS:      row-cols-1 row-cols-md-2 row-cols-xl-3   → 1/2/3
TABLES:         sortable/sticky-header on md+; collapse to stacked cards
                < md via data-label attributes
SIDEBAR:        fixed navy on xl+ (260px); offcanvas-end with backdrop < xl
TOP BAR:        sticky; dashboard switcher · notifications bell · SOS button
                (always visible on worker dashboards) · profile
DRAWERS:        offcanvas-end on lg+ (480px); full-screen modal on < lg
WIZARDS:        Stepper horizontal on md+, vertical on sm; draft persisted
FORMS:          vertical stack on sm; horizontal label on md+
```

### 2.5 Page-Scoped Stylesheet Index (1-to-1 Mapping — summarized)

```
HOME (10): landing · about · company · services · jobs · contracts ·
           contact · terms · policies · sos
AUTH (8):  auth-signup · auth-signin · auth-onboard · auth-choose-dashboard ·
           auth-forgot · auth-reset · auth-verify-otp · auth-2fa
JOBS (15): app-command-center · app-jobs · app-job-detail · app-services ·
           app-contracts · app-status · app-documents · app-employers ·
           app-local-jobs · app-sos · app-timeline · app-communications ·
           app-support · app-settings · app-account
FINANCE (16): fin-command-center · fin-transactions · fin-repayment ·
              fin-account · fin-advances · fin-wallet · fin-deposits ·
              fin-withdrawals · fin-pay · fin-statements · fin-sos-fund ·
              fin-linked · fin-communications · fin-notifications ·
              fin-settings · fin-support
ADMIN (15): admin-command-center · admin-clients · admin-jobs ·
            admin-applications · admin-contracts · admin-finance ·
            admin-loans · admin-treasury · admin-sos · admin-recruiters ·
            admin-teams · admin-compliance · admin-comms · admin-reports ·
            admin-settings
RECRUITER (9): recr-onboard · recr-command-center · recr-recruits ·
               recr-wallet · recr-referrals · recr-logs · recr-communications ·
               recr-support · recr-settings
TOTAL STYLESHEETS: 73 page-scoped + 1 app-shell = 74
```

### 2.6 Page Style Block Template

```
/* src/styles/pages/fin-repayment.css */
.page-fin-repayment { /* layout only; tokens from tokens.css */ }
.page-fin-repayment .repayment-grid { display:grid; gap: var(--space-4); }
.page-fin-repayment .loan-card--overdue {
  border-left: 4px solid var(--brand-danger);
}
.page-fin-repayment .wm-ring-repaid { color: var(--brand-primary); }
/* no hex, no !important, no new fonts — tokens only */
```
---

## 3. INTEGRATION & API MAP

> The adapters below render fully in the UI. Real money/SMS/WhatsApp/e-sign flows activate in Phase 2; in Phase-1/frontend builds they resolve to a designed SIMULATED state with visible feedback — never a fake "Sent to M-Pesa" claim. Each adapter lives in `src/services/adapters/*.ts` with the exact signature the real API will have.

### 3.1 Unified Integration Adapter Interface

```
interface IntegrationAdapter {
  id: "mpesa" | "airtel" | "bank-eft" | "virtual-account" | "sms-at" |
      "whatsapp" | "email-resend" | "esign" | "employer-feed" | "sos-dispatch";
  label: string; category: "money-in"|"money-out"|"transfer"|"messaging"|
         "documents"|"identity"|"emergency";
  capabilities: ("read"|"write"|"stream"|"webhook-in"|"webhook-out")[];
  status: "ready-ui" | "configured" | "connected" | "error";
  healthCheck(): Promise<AdapterHealth>;
  configure?(creds): Promise<ConfigResult>;
}
Phase-1 rule: status === "ready-ui"; healthCheck() returns healthy + latency
after ~200ms; configure() validates the form, stores nothing real, resolves
{ ok:true, mode:"simulated", note:"Ready — connects when the backend is wired" }.
```

### 3.2 Per-Integration Details

```
M-PESA DARAJA (Safaricom) — money-in/out/transfer
  STK Push (salary-style repayment collection, wallet top-up) · B2C (loan
  disbursement, advance payout, recruiter commission, SOS support to family)
  · B2B (to employer/partner paybills). Phase-1: full forms, SIMULATED refs.

AIRTEL MONEY — secondary rail. SIMULATED.

BANK EFT / RTGS (Kenyan banks) — KCB · Equity · Cooperative · NCBA · ABSA ·
  Stanbic · Standard Chartered · I&M · DTB · Family Bank (real paybills where
  known: KCB 522522, Equity 247247, Coop 400200, NCBA 885100). SIMULATED.

VIRTUAL BANK ACCOUNT (partner bank API) — the wallet holding account issued
  per worker; receives salary/repayments/deposits; holds cash; supports
  transfers out to M-Pesa/bank/mobile. Phase-1: account details render fully
  (account number, bank, account name, sort/routing), "deposit here" copy,
  balance simulates; Phase-2 wires the partner-bank API for real holdings.

AFRICA'S TALKING SMS — OTP delivery + transactional + broadcasts + SOS alerts.
  SIMULATED delivery receipts per recipient.

WHATSAPP CLOUD API — critical for workers abroad (Gulf especially): broadcast
  templates (payment due, SOS, doc deadline), 1:1 case chat with WORKMO
  support, inbound reply routing. SIMULATED.

RESEND (EMAIL) — statements, contracts, offer letters, digests. SIMULATED.

E-SIGN SERVICE — electronic signing of contracts (employment contract,
  repayment contract, endowment agreement, recruiter terms). Phase-1:
  rendered signing pad + audit hash; SIMULATED. Phase-2: real e-sign provider.

EMPLOYER FEEDS — partner employer/job-board ingest (RSS/API) for job
  postings; employer verification. Phase-1: mock job feed; Phase-2: live.

SOS DISPATCH — the emergency response bus: triggers an SOS incident →
  notifies WORKMO SOS ops + assigned agent + the worker's emergency contact
  + (abroad) consulate/embassy reference; coordinates repatriation transport.
  Phase-1: full incident lifecycle simulated locally; Phase-2: real dispatch
  + agent coordination + comms fanout.
```

### 3.3 Integration Capability Matrix

```
┌──────────────────┬────────┬────────┬──────────┬───────────┬───────────┐
│ INTEGRATION      │MONEY-IN│MONEY-OUT│TRANSFER  │MESSAGING  │DOCS/IDENT │
├──────────────────┼────────┼────────┼──────────┼───────────┼───────────┤
│ M-Pesa Daraja    │  ✓ STK │  ✓ B2C │  ✓ B2B   │     —     │     —     │
│ Airtel Money     │  ✓     │  ✓     │    —     │     —     │     —     │
│ Bank EFT/RTGS    │  —     │  ✓     │  ✓ wire  │     —     │     —     │
│ Virtual Account  │  ✓ dep │  ✓ out │  ✓ xfer  │     —     │     —     │
│ Africa's Talking │   —    │   —    │    —     │ ✓ SMS+OTP │     —     │
│ WhatsApp API     │   —    │   —    │    —     │  ✓ tmpl   │     —     │
│ Resend           │   —    │   —    │    —     │  ✓ email  │     —     │
│ E-Sign           │   —    │   —    │    —     │     —     │  ✓ sign   │
│ Employer Feed    │   —    │   —    │    —     │     —     │  ✓ ingest │
│ SOS Dispatch     │   —    │   —    │    —     │  ✓ fanout │     —     │
└──────────────────┴────────┴────────┴──────────┴───────────┴───────────┘
All "ready-ui" in Phase 1; surfaced publicly on /services + /company and in
Admin → Settings → Integrations.
```

### 3.4 Member Identifier Normalization

```
Phone:      +2547XXXXXXXX / 07XXXXXXXX / 011XXXXXXXX (Safaricom) · 075X/076X
            Airtel · 077X Telkom — normalized to E.164. M-Pesa paybill/till.
National ID: 8-digit (12345678) — KYC for adults. Passport number for
            abroad-bound workers. Birth cert 6-digit for minors/wards.
WORKMO IDs: WM-MBR-00001 (member) · WM-JOB-0001 (job posting) · WM-APP-2025-
            00123 (application) · WM-CTR-A..F (contract type) · WM-LON-2025-
            00123 (loan) · WM-ADV-2025-00123 (advance) · WM-WAL-0001 (wallet)
            · WM-VAC-000123 (virtual account) · WM-TXN-2025-00123 (transaction)
            · WM-LED-000123 (ledger entry) · WM-DOC-2025-00123 (document) ·
            WM-SOS-2025-00123 (SOS incident) · WM-RCT-0001 (recruiter) ·
            WM-LEAD-0001 (recruit lead) · WM-COM-2025-00123 (commission) ·
            WM-REF-0001 (referral) · WM-BRD-2025-00123 (broadcast).
Money:      KES, formatted kes() (KES 12,500). Display-currency toggle (USD/
            SAR/AED/EUR/JPY/CAD) at daily rate for abroad workers.
Dates:      EAT (Africa/Nairobi). Application deadlines, repayment schedules,
            SOS timestamps, recruiter payout cycles all EAT-native.
```

### 3.5 Webhooks & Callback URLs (Phase 2)

```
M-Pesa STK confirm:    POST /api/webhooks/mpesa/stk    → marks repayment
                        received, updates loan progress, flashes the row.
Virtual account credit:POST /api/webhooks/virtual/:acct → credits wallet,
                        matches to loan instalment if due.
E-Sign completed:      POST /api/webhooks/esign/:doc    → marks contract
                        signed, advances application state.
Employer feed:         POST /api/webhooks/employer/:feed → ingests new jobs.
SOS acknowledge:       POST /api/webhooks/sos/:incident → agent ack + status.
All documented in Admin → Settings → Integrations; none active in Phase 1.
```

---

## 4. HOME PAGES (10 PAGES)

> Public, unauthenticated. Marketing voice: hopeful, trustworthy, plain language (workers' families read these). Every CTA routes to a real route (auth or a public detail). Nav: logo · About · Company · Services · Jobs · Contracts · Contact · [Sign in] [Get started]. SOS link in nav + footer (always reachable). All pages 5–7 sections.

---

### PAGE H-1: Landing (`/`)

```
PURPOSE: First impression. "Work now. Pay later. Go further." Convince a
worker (and their family) that WORKMO is the safe bridge to a job abroad or
locally — with financing that covers the upfront costs.

STYLE RULES: landing.css · .page-landing · fadeSlideUp stagger(4,80ms) ·
hover-lift on cards · count-up on stats · os-draw on the save→contract→apply
flow strip · hero subtle radial glow (gold) behind the headline only.

LAYOUT:
┌─────────────────────────────────────────────────────────────────┐
│ NAVBAR  [WORKMO] About Company Services Jobs Contracts Contact [Sign in][Get started] │
├─────────────────────────────────────────────────────────────────┤
│ HERO  "Work now. Pay later. Go further."                       │
│       "WORKMO covers your upfront job costs — visa, passport,   │
│        medical, air ticket, training — so you can take the job  │
│        today and repay affordably once you're earning."         │
│       [Find a job →]  [How contracts work →]                   │
│       trust strip: M-Pesa · Virtual Account · WhatsApp Support · SOS │
├─────────────────────────────────────────────────────────────────┤
│ STATS  10,000+ placed · 38 countries · KES 1.2B financed · 4 dashboards │
├─────────────────────────────────────────────────────────────────┤
│ HOW IT WORKS (4-step os-draw): Sign up → Save a job → Pick a contract → │
│   We finance & place you → You repay when earning                │
├─────────────────────────────────────────────────────────────────┤
│ CONTRACTS TEASER (6 chips): Total Cover · Half-Half · Customizable · │
│   User-Covers-All · Sponsored · Endowment  → /contracts           │
├─────────────────────────────────────────────────────────────────┤
│ FEATURED JOBS (3 cards, hover-lift) → /jobs                       │
├─────────────────────────────────────────────────────────────────┤
│ SERVICES TEASER (transport · training · accommodation · docs · SOS) → /services │
├─────────────────────────────────────────────────────────────────┤
│ TESTIMONIALS (3 placed workers, anonymized)                       │
├─────────────────────────────────────────────────────────────────┤
│ CTA + FOOTER  "Start your journey →"  footer: nav · SOS · legal   │
└─────────────────────────────────────────────────────────────────┘

SECTIONS (7):
S1 — HERO (display headline, dual CTA, trust strip, subtle gold glow)
S2 — STATS (4 count-up cards)
S3 — HOW IT WORKS (4-step os-draw flow strip)
S4 — CONTRACTS TEASER (6 contract-type chips → /contracts)
S5 — FEATURED JOBS (3 cards → /jobs detail)
S6 — SERVICES TEASER (5 service chips → /services)
S7 — TESTIMONIALS + CTA + FOOTER
```

---

### PAGE H-2: About Us (`/about`)

```
PURPOSE: The WORKMO story, mission, the Work-Now-Pay-Later model explained,
leadership, impact numbers.

STYLE: about.css · .page-about · fadeSlideUp · os-draw on origin timeline ·
count-up on impact.

SECTIONS (7):
S1 — HEADER ("We exist so upfront cost never blocks a job.")
S2 — ORIGIN STORY (timeline: founded Nairobi → first Gulf placements →
     contracts product → virtual accounts → SOS fund → 38 countries)
S3 — MISSION & MODEL ("Work now, pay later" explained for families:
     what WORKMO covers, what the worker repays, when repayment starts)
S4 — IMPACT NUMBERS (count-up: placed · countries · financed · repaying ·
     SOS interventions)
S5 — LEADERSHIP (CEO, Finance Head, Verification Head, SOS Lead, Tech Head)
S6 — VALUES (3 cards: Dignity · Safety · Affordability)
S7 — CTA ("Meet the company →" /company · "See services →" /services)
```

---

### PAGE H-3: Company (`/company`)

```
PURPOSE: Company profile, legal entity, offices, partner employers abroad,
regulatory & compliance stance, press.

STYLE: company.css · .page-company · fadeSlideUp · hover-lift on partner cards.

SECTIONS (7):
S1 — HEADER ("WORKMO — a registered Kenyan work & finance company.")
S2 — LEGAL ENTITY (registration no, licenses, regulators, data residency)
S3 — OFFICES (Nairobi HQ + recruitment hubs: Mombasa, Kisumu, Eldoret,
     Kakamega; map embed stub; hours EAT)
S4 — PARTNER EMPLOYERS (cards by region: Gulf agencies, Europe, USA, Japan,
     Canada — vetted badge, sector, country, placement count)
S5 — COMPLIANCE (KYC/AML, DPA 2019 Kenya, foreign-worker rights, recruiter
     commission disclosure)
S6 — PRESS & MILESTONES (news cards, awards)
S7 — CAREERS + CTA ("Work with us →" recruiter signup)
```

---

### PAGE H-4: Services (`/services`)

```
PURPOSE: The facilitation services WORKMO provides — transport to airport,
skills training, accommodation during training, document processing, visa
support, medical bookings, SOS coverage, repatriation.

STYLE: services.css · .page-services · fadeSlideup · hover-lift ·
os-draw on the service-flow strip.

SECTIONS (7):
S1 — HEADER ("We don't just find you a job — we get you there safely.")
S2 — SERVICE GRID (8 cards: Airport Transport · Skills Training · Training
     Accommodation · Document Processing · Visa & Permit Support · Medical
     Bookings · SOS Coverage · Repatriation — each: what, covered by which
     contracts, CTA → signup)
S3 — TRAINING TRACK (modules: domestic-work readiness, construction safety,
     hospitality English, Gulf cultural orientation, drivers' conversion —
     schedule + duration)
S4 — DOCUMENT PIPELINE (the abroad requirements checklist visualized:
     passport → medical → visa → offer letter → air ticket → clearance)
S5 — PRICING & COVERAGE (which contracts cover which services — matrix)
S6 — SERVICE LEVELS (standard / priority / express — ETAs)
S7 — CTA ("Get a service →" signup prefilled)
```

---

### PAGE H-5: Jobs (`/jobs`)

```
PURPOSE: Public job board — local + abroad — filterable; the funnel into
signup + apply.

STYLE: jobs.css · .page-jobs · fadeSlideUp · tick-flash on "new today" badges
· hover-lift on cards.

SECTIONS (8):
S1 — HEADER + SEARCH ("Find your next job — local or abroad.")
S2 — FILTER BAR (region chips · sector chips · contract-eligible chips ·
     "abroad" vs "local" toggle · salary range · search)
S3 — FEATURED JOBS (carousel of 6 high-priority postings)
S4 — JOB LISTINGS GRID (12+ cards: title · sector chip · region chip ·
     country · salary · contract-eligible chips · "View →" to /jobs/:id
     public detail or signup-gate)
S5 — LOCAL JOBS STRIP (first-month-cover eligible → /contracts#local)
S6 — ABROAD REQUIREMENTS INFO ("What abroad jobs need" accordion: passport,
     medical, visa, offer letter, air ticket — by region)
S7 — EMPLOYER SPOTLIGHT (3 partner employers)
S8 — CTA ("Apply →" routes to signup prefilled with the chosen job)
```
---

### PAGE H-6: Contracts (`/contracts`)

```
PURPOSE: Public explainer of the 5+ Work-Now-Pay-Later contracts + the local
first-month-cover, with exactly what WORKMO covers under each BEFORE the job
is secured. Honesty as a feature.

STYLE: contracts.css · .page-contracts · fadeSlideUp · hover-lift ·
contract-type color chips · coverage matrix sticky header.

SECTIONS (8):
S1 — HEADER ("Pick the contract that fits you. We tell you exactly what we cover.")
S2 — CONTRACT CARDS (6):
     a) TOTAL COVER (gold) — WORKMO bears ALL: visa, passport, medical, air
        ticket, training, accommodation, offer-letter processing. Worker
        repays from salary once placed.
     b) HALF-HALF (blue) — WORKMO pays half the secured-job cost; worker
        covers the other half upfront.
     c) CUSTOMIZABLE (violet) — worker selects line-items to cover (e.g.
        "I'll cover passport + medical; WORKMO covers visa + ticket"); the
        rest covered by WORKMO.
     d) USER-COVERS-ALL (slate) — worker pays all charges; WORKMO secures
        the job. Convenient for those who can self-fund.
     e) SPONSORED (emerald) — a third party (individual/NGO/employer) covers
        the worker's expenses; worker applies with sponsor details.
     f) ENDOWMENT (purple) — fully free placement for qualified, vetted
        individuals; must apply and meet endowment criteria.
S3 — LOCAL FIRST-MONTH-COVER (sky) — for local jobs: WORKMO covers your
     first month's expenses once placed; you repay over 3 months. Apply →
     submit comprehensive details → WORKMO verifies legitimacy → approves.
S4 — COVERAGE MATRIX (sticky header table: contract × {passport, medical,
     visa, offer letter, air ticket, training, accommodation, transport} = ✓/✗/partial)
S5 — REPAYMENT MODELS PREVIEW (fixed duration 1y/2y · pay-as-you-go ·
     lump-sum) → /finance after signup
S6 — ELIGIBILITY & VERIFICATION (what we check: ID, references, health,
     prior placements, sponsor legitimacy for Sponsored)
S7 — FAQ (accordion: when does repayment start, what if I'm not placed,
     what if I lose the job abroad, can I switch contracts)
S8 — CTA ("Choose your contract when you apply →" signup)
```

---

### PAGE H-7: Contact (`/contact`)

```
PURPOSE: Reach WORKMO — offices, channels, emergency line, support intake.

STYLE: contact.css · .page-contact · fadeSlideUp · os-spin on submit ·
focus-ring emphasis.

SECTIONS (7):
S1 — HEADER ("Reach WORKMO.")
S2 — CONTACT FORM (name · phone/email · subject · message · "Send" → ticket
     WM-CTC-2025-… + ONE toast, SIMULATED)
S3 — CHANNEL CARDS (Call · WhatsApp · SMS · Email · Visit — real placeholders
     + WhatsApp deep link)
S4 — OFFICES (Nairobi HQ + hubs, map embed stub, hours EAT)
S5 — SUPPORT INTAKE GRID (links: "I need a job" → signup · "I'm abroad and
     need help" → /sos · "I'm a recruiter" → recruiter signup · "Partner
     with us" → contact form modal)
S6 — FAQ (how contracts work, when repayment starts, is my data safe)
S7 — EMERGENCY LINE (24/7 SOS line — SIMULATED, clearly labeled)
```

---

### PAGE H-8: Terms (`/terms`)

```
PURPOSE: Terms of service — worker, recruiter, employer, sponsor.

STYLE: terms.css · .page-terms · fadeSlideUp · sticky in-page TOC nav.

SECTIONS (8):
S1 — HEADER + last-updated date
S2 — DEFINITIONS (WORKMO, Member, Worker, Recruiter, Sponsor, Contract, Loan)
S3 — ELIGIBILITY & ACCOUNT (age, KYC, one account, responsibilities)
S4 — WORK-NOW-PAY-LATER TERMS (financing, what we cover, repayment obligation,
     when repayment starts, consequences of default, repatriation cost
     recovery)
S5 — RECRUITER TERMS (commission 500 KES/head or monthly recurring, 50 KES
     referral, payment details locked, conduct)
S6 — EMPLOYER & SPONSOR TERMS (vetting, placement guarantees, payment)
S7 — SUSPENSION/TERMINATION (lock/freeze/mark-complete/mark-loan-free grounds)
S8 — ACCEPT + FOOTER (checkbox → signup; legal links)
```

---

### PAGE H-9: Policies (`/policies`)

```
PURPOSE: Privacy, data protection, refund, repayment, SOS policies.

STYLE: policies.css · .page-policies · fadeSlideUp · sticky TOC · accordion.

SECTIONS (8):
S1 — HEADER + policy index
S2 — PRIVACY & DATA PROTECTION (DPA 2019 Kenya, data residency, what we
     collect, sharing with employers/sponsors/consulates for placement)
S3 — REPAYMENT POLICY (schedule, auto-collection, grace, overdue, write-off)
S4 — REFUND POLICY (what's refundable if not placed, non-refundable services)
S5 — SOS & REPATRIATION POLICY (fund contributions, when SOS triggers, what
     it covers, limits)
S6 — DOCUMENT & E-SIGN POLICY (document retention, e-sign legality, audit)
S7 — RECRUITER COMMISSION POLICY (payout cycles, clawback on fraud)
S8 — CONSENT LOG VIEWER (sample entries) + accept
```

---

### PAGE H-10: SOS / Safety (`/sos`)

```
PURPOSE: Public SOS explainer — the emergency fund, when to trigger SOS,
safety protocols for workers abroad (wars, violence, court orders, illegal
stays, death), repatriation, the 24/7 line.

STYLE: sos.css · .page-sos · fadeSlideUp · --brand-sos crimson accents ·
wm-pulse on the SOS button mockup · calm, serious tone.

SECTIONS (7):
S1 — HEADER ("Your safety is the whole point." — SOS crimson accent)
S2 — WHEN TO TRIGGER SOS (scenarios: war/conflict, violence, death, court
     order/detention, illegal stay/visa lapse, employer abuse, medical
     emergency abroad)
S3 — HOW SOS WORKS (trigger → incident created → WORKMO SOS ops + assigned
     agent + emergency contact + consulate notified → repatriation transport
     coordinated → worker extracted safely)
S4 — SOS FUND (the contributory emergency fund: self-enroll, monthly/2-weekly
     contributions, used for repatriation/agents/lawyer/legal support — like
     danger insurance)
S5 — SAFETY PROTOCOLS (check-in cadence abroad, document copies with
     WORKMO, embassy registration, emergency contact on file)
S6 — 24/7 LINE + WHATSAPP (SIMULATED numbers, clearly labeled; in-app SOS
     button available once logged in)
S7 — CTA ("Set up your SOS fund →" signup → finance dashboard)
```

---

## 5. AUTH & ONBOARDING PAGES (8 PAGES)

> Shared `AuthShell` (split layout: hero illustration left, form right; single-column on sm). The defining moments: (1) basic details → (2) choose which dashboard (worker default, recruiter if invited, admin if role) → (3) the 8-step onboarding wizard that captures everything needed to match jobs + finance + verification. Wallet PIN set in A-8 powers wallet/finance actions.

---

### PAGE A-1: Sign Up (`/auth/signup`)

```
PURPOSE: Register a new member with the basic details the user specified —
name, region, phone — then route to onboarding.

STYLE: auth-signup.css · .page-auth-signup · fadeSlideUp · focus-ring ·
os-spin on submit.

SECTIONS (7):
S1 — STEP INDICATOR (You · Verify · Onboard · Dashboard)
S2 — BASIC DETAILS (full names · preferred name · phone +254 · email ·
     password · confirm). Zod: phone E.164, password ≥8 mixed.
S3 — REGION (county picker — all 47 Kenyan counties; sub-county for the
     major recruitment hubs; home town).
S4 — DASHBOARD INTENT (default = Job Seeker; "I was invited to recruit" →
     carries a recruiter invite code; "I'm staff" → admin invite code).
S5 — HOW YOU HEARD ABOUT US (recruiter referral code → seeds a referral;
     radio/friend/social — marketing attribution).
S6 — CONSENT (terms · privacy · DPA 2019 · recruiter-code-of-conduct if
     recruiter) → checkboxes.
S7 — SUBMIT → os-spin → A-7 verify-otp (code 123456 prefilled in Phase 1) →
     A-3 onboarding. ONE toast. Footer: "Have an account? → Sign in" A-2.
```

---

### PAGE A-2: Sign In (`/auth/signin`)

```
PURPOSE: Log in. Routes to the right dashboard by role.

STYLE: auth-signin.css · .page-auth-signin.

SECTIONS (6):
S1 — HEADER ("Welcome back to WORKMO.")
S2 — CREDENTIALS (phone/email + password · show toggle · "Forgot? →" A-5)
S3 — REMEMBER DEVICE toggle
S4 — DASHBOARD REMINDER ("You'll land on your dashboard: Jobs / Finance /
     Recruiter / Admin — based on your role.")
S5 — SUBMIT → if 2FA on, A-7 then A-8 verify; else → role dashboard.
S6 — FOOTER (privacy · terms · SOS · contact)
```

---

### PAGE A-3: Onboarding Wizard (`/auth/onboard`) — 8+ STEPS

```
PURPOSE: The comprehensive 8-step onboarding that captures everything needed
to match jobs, finance, and verification. Draft persisted (draftStore +
localStorage); resumes on refresh.

STYLE: auth-onboard.css · .page-auth-onboard · Stepper horizontal md+ /
vertical sm · os-draw on mini profile-completeness ring · per-step Zod
validation · "Save and continue later" exit-safe.

SECTIONS (9 — one per step + summary):
S1 — STEP 1 IDENTITY & KYC (full legal names · national ID 8-digit or
     passport no · DOB · gender · marital status · next-of-kin name+phone ·
     profile photo upload SIMULATED)
S2 — STEP 2 CONTACT & REGION (primary phone +254 · alt phone · email ·
     WhatsApp-capable · home county+sub-county+ward · current address)
S3 — STEP 3 JOB PREFERENCES (target regions multi: Gulf/Europe/USA/Japan/
     Canada/UK/Australia/Local · sectors multi · min salary KES · willing to
     relocate · earliest available date · local-only toggle)
S4 — STEP 4 SKILLS & EXPERIENCE (sectors experienced in · years · licenses
     — driving, security, nursing, etc. · languages · training certificates
     upload SIMULATED · literacy/numeracy self-assessment)
S5 — STEP 5 DOCUMENTS SEED (upload slots: national ID/passport scan ·
     passport-size photo · KCPE/KCSE certificate · medical fitness (if any) ·
     certificate of good conduct · CV — all SIMULATED upload + OCR-extract
     preview; missing docs flagged for the application flow later)
S6 — STEP 6 CONTRACT PREFERENCE (which of the 6 contracts interests you most
     · for Sponsored: sponsor details · for Endowment: motivation statement;
     this seeds the J-5 contract chooser)
S7 — STEP 7 REPAYMENT & FINANCE PROFILE (preferred repayment model: fixed/
     pay-as-you-go/lump-sum · expected salary band · existing obligations ·
     default disbursement channel M-Pesa/bank · opt into SOS fund + monthly
     contribution amount · opt into virtual account)
S8 — STEP 8 REFERENCES & EMERGENCY (2 references — name, phone, relation;
     emergency contact abroad — name, phone, relation, country; consulate
     awareness checkbox)
S9 — REVIEW & FINISH (summary card · profile-completeness % · mini "your
     dashboard preview" → "Finish" → /auth/choose-dashboard)
```

---

### PAGE A-4: Choose Dashboard (`/auth/choose-dashboard`)

```
PURPOSE: After onboarding, the user picks which dashboard to enter first
(default Jobs & Services). Available dashboards depend on role.

STYLE: auth-choose-dashboard.css · .page-auth-choose-dashboard · fadeSlideUp ·
hover-lift on dashboard cards.

SECTIONS (7):
S1 — HEADER ("Where do you want to start?")
S2 — DASHBOARD CARDS (4):
     • Jobs & Services (default for workers) — find jobs, contracts, docs, SOS
     • Financial (workers with financing) — wallet, loans, repayment, SOS fund
     • Recruiter (if invited/code) — recruit, earnings, referrals
     • Admin (if staff role) — full operations
     Each card: icon, role eligibility, "what you can do here", Enter →.
S3 — SWITCH ANYTIME note ("Use the top-bar dashboard switcher later.")
S4 — COMPLETE PROFILE reminder (if < 100% — "finish onboarding" link back A-3)
S5 — QUICK TOUR toggle (opt into a 60s product tour on first entry)
S6 — ENTER (chosen dashboard route) + set contextStore default dashboard
S7 — FOOTER (support · contact · SOS)
```
---

### PAGE A-5: Forgot Password (`/auth/forgot-password`)

```
PURPOSE: Start password recovery. SIMULATED OTP in Phase 1.
SECTIONS (5):
S1 — HEADER ("Reset your password")
S2 — IDENTIFIER (phone/email)
S3 — CHANNEL PICK (SMS / WhatsApp / email — SIMULATED)
S4 — SUBMIT → A-7 verify-otp (code 123456 prefilled)
S5 — FOOTER ("Remember it? → Sign in" A-2)
```

---

### PAGE A-6: Reset Password (`/auth/reset-password`)

```
PURPOSE: Set a new password after OTP success.
SECTIONS (5):
S1 — HEADER ("Choose a new password")
S2 — NEW PASSWORD + CONFIRM (Zod strength meter)
S3 — LOG OUT OTHER SESSIONS toggle
S4 — SUBMIT → /auth/signin + success toast
S5 — FOOTER
```

---

### PAGE A-7: Verify OTP (`/auth/verify-otp`)

```
PURPOSE: 6-digit OTP entry — reused by signup, signin-2FA, forgot-password,
and money/wallet confirmations. Reusable OTPInput component too.
SECTIONS (5):
S1 — HEADER ("Enter the code we sent") + masked channel ("•••• 7890 via SMS")
S2 — OTPInput (6-digit split, auto-advance, paste)
S3 — RESEND (countdown 30s then enabled — SIMULATED)
S4 — VERIFY → routes onward by context (signup→onboard, signin→dashboard,
     forgot→A-6, wallet action→release)
S5 — TROUBLE ("Didn't get it? → try WhatsApp / contact admin" → /contact)
```

---

### PAGE A-8: 2FA & Wallet PIN Setup (`/auth/2fa`)

```
PURPOSE: Two enrollments: (a) TOTP 2FA for login & sensitive actions;
(b) a 4-digit WALLET PIN — separate from login — that authorizes wallet/
finance actions (withdraw, pay, advance request, SOS contribution changes).
STYLE: auth-2fa.css · .page-auth-2fa.
SECTIONS (7):
S1 — HEADER ("Protect your account and your money.")
S2 — TOTP 2FA ENROLL (QR stub + secret + authenticator steps + 6-digit
     verify; recovery codes generated, download/copy stub)
S3 — WALLET PIN SETUP (4-digit PIN masked+confirm; no sequential/all-same;
     "remember this — you'll enter it for every wallet/finance action")
S4 — PIN RECOVERY ("Forgot PIN? → admin can reset; requires OTP + audit")
S5 — OTP CHANNEL for wallet actions (SMS / WhatsApp default per preference)
S6 — TEST WALLET PIN ("Try it now" → mini confirm flow SIMULATED)
S7 — FINISH → chosen dashboard (/app default)
```

---

## 6. JOBS & SERVICES DASHBOARD (15 PAGES — 8+ SECTIONS EACH)

> Mount inside `JobsShell`: sticky top bar (logo · dashboard switcher Jobs/Finance/Recruiter/Admin · notifications bell · SOS button always visible · profile) + navy sidebar (15 items, active highlighted) + light content. Every drawer/wizard is deep-linkable (URL search params; back closes; reload restores; shareable). Every table row has a working Actions menu → detail drawer. Every money/destructive action has a confirm (reason where noted). ≥10 realistic mock records per dataset. Frontend-only: integration sections render fully with SIMULATED badges; local flows (application state machine, contract coverage computation, document vault, timeline, SOS) fully simulate.

---

### PAGE J-1: Command Center (`/app`)

```
PURPOSE: The worker's cockpit — saved jobs, application state, next steps,
pending documents with due dates, finance snapshot, alerts, SOS shortcut.

STYLE: app-command-center.css · .page-app-command-center · fadeSlideUp(12) ·
count-up KPIs · wm-flash on application/approval deltas · wm-pulse on
pending/active · os-draw on application-progress ring.

LAYOUT:
┌─────────────────────────────────────────────────────────────────┐
│ TOP BAR [☰] WORKMO · [Jobs▾Finance▾Recruiter▾] · [🔔] [SOS] [Profile] │
├───────────────┬─────────────────────────────────────────────────┤
│ SIDEBAR (15)  │ S1 WELCOME + APPLICATION STATE RIBBON            │
│ 1 Command     │ S2 KPI ROW (6)                                   │
│ 2 Jobs        │ S3 ACTIVE APPLICATION TRACKER (state machine)    │
│ 3 Job Detail  │ S4 SAVED JOBS + CONTRACT PICKUP                  │
│ 4 Services    │ S5 PENDING DOCUMENTS (due dates)                 │
│ 5 Contracts   │ S6 FINANCE SNAPSHOT + Go-to-Finance CTA          │
│ 6 Status      │ S7 ALERTS & NEXT ACTIONS                         │
│ 7 Documents   │ S8 TIMELINE PREVIEW + CALENDAR STRIP             │
│ 8 Employers   │                                                 │
│ 9 Local Jobs  │                                                 │
│ 10 SOS        │                                                 │
│ 11 Timeline   │                                                 │
│ 12 Comms      │                                                 │
│ 13 Support    │                                                 │
│ 14 Settings   │                                                 │
│ 15 Account    │                                                 │
└───────────────┴─────────────────────────────────────────────────┘

SECTIONS (8):
S1 — WELCOME + APPLICATION STATE RIBBON: greeting + current state chip
    (saved→contracted→applied→verifying→approved→secured→abroad→working→
    repaying→completed) + recruiter-who-brought-you + SOS-fund status.
S2 — KPI ROW (6, count-up): active applications · saved jobs · pending docs
    (due ≤7d flagged) · wallet balance (KES) · outstanding loan (KES) ·
    next instalment (date+KES).
S3 — ACTIVE APPLICATION TRACKER: horizontal state-machine stepper for the
    top application — current node highlighted, next action CTA inline
    ("Submit medical report → due 12 Nov", "Choose contract →" if saved
    but not contracted). Click node → J-3/J-5/J-6/J-7 deep-link.
S4 — SAVED JOBS + CONTRACT PICKUP: the synchronized flow — jobs the worker
    saved (JobBag) with a "Pick contract →" CTA on each → J-5 prefilled
    (?job=WM-JOB-…). Shows which are contracted vs not.
S5 — PENDING DOCUMENTS (due dates): table/cards — document · type ·
    required-for (which application/region) · status (missing/uploaded/
    verifying/signed) · due date EAT · "Upload" / "E-sign" CTA → J-7.
S6 — FINANCE SNAPSHOT + CTA: wallet balance · active loan balance · next
    instalment · SOS fund balance + a prominent "Go to Finance Dashboard →"
    button → /finance. Repayment-model hint ("You're on fixed 24-month —
    change in Finance → Repayment").
S7 — ALERTS & NEXT ACTIONS: stacked alert cards (wm-pulse on critical) —
    "Medical report expires in 5 days" · "Application WM-APP-… approved" ·
    "Repayment due 28 Nov KES 8,500" · "SOS fund contribution due" ·
    "New job matches your preferences → J-2". Dismissible; critical sticky.
S8 — TIMELINE PREVIEW + CALENDAR STRIP: recent 5 activities + next 5
    due-dated items on an EAT week strip. Click → J-11.
```

---

### PAGE J-2: Job Listings (`/app/jobs`)

```
PURPOSE: Browse local + abroad jobs, filter, save to JobBag, apply.
STYLE: app-jobs.css · .page-app-jobs · fadeSlideUp · hover-lift ·
wm-row-in on new jobs · tick-flash on "new today".

SECTIONS (8):
S1 — HEADER + SEARCH ("Find your next job.")
S2 — FILTER BAR (region chips · sector chips · contract-eligible chips ·
    abroad/local toggle · salary range · "matches my profile" toggle ·
    search box fuzzy on title/employer/country). Saved filters.
S3 — SAVED/FILTER TABS (All · Saved · Applied · Recommended · Closing soon).
S4 — JOB LISTINGS GRID (TanStack Table or card grid): title · sector chip ·
    region chip · country flag · employer · salary (native + KES display) ·
    contract-eligible chips · requirements count (passport/medical/visa/…
    badges) · closing date EAT · actions (Save · View → J-3 · Apply → J-3).
    Bulk select → save-all. ≥12 mock jobs across regions/sectors.
S5 — JOB BAG (saved jobs drawer/sidebar): the jobs the worker saved, each
    with "Pick contract →" (→ J-5 prefilled) and "Apply →". The
    synchronized save→contract flow starts here.
S6 — ABROAD REQUIREMENTS HINT (collapsible: by region, what docs you'll need)
S7 — MATCH SCORE (per job, computed from onboarding profile — % fit + gaps)
S8 — RECOMMENDED FOR YOU (3 cards from the matching engine) + CTA refine profile
```

---

### PAGE J-3: Job Detail & Apply (`/app/jobs/:id`)

```
PURPOSE: Full job detail + the apply flow with the abroad requirements
checklist (visa, passport, medical, air ticket, offer letter — heavy for
Gulf/Europe/USA/Japan/Canada).
STYLE: app-job-detail.css · .page-app-job-detail · fadeSlideUp · os-draw on
requirements-checklist progress ring.

SECTIONS (8):
S1 — JOB HEADER (title · sector · region · country · employer · salary
    native+KES · closing date · match score · Save · Apply CTA)
S2 — JOB DESCRIPTION (duties, hours, contract length, benefits, accommodation,
    leave, repatriation terms)
S3 — REQUIREMENTS CHECKLIST (the abroad heavy list — passport · medical
    fitness · visa/permit · air ticket · offer letter · police clearance ·
    academic certs · skills license · biometrics · embassy interview — each
    with worker's status: have/uploading/missing/N/A; region-aware: Gulf
    adds IQAMA/medical-gulf, USA adds DS-160, Japan adds COE, etc.)
S4 — EMPLOYER PANEL (employer profile, terms of work, verified badge,
    past placements, worker reviews) → J-8
S5 — CONTRACT ELIGIBILITY (which of the 6 contracts apply to this job +
    estimated coverage breakdown under each) → J-5 prefilled
S6 — APPLY WIZARD (multi-step modal/Stepper: confirm profile → choose
    contract → upload missing docs → review coverage → submit →
    WM-APP-2025-… ref + state saved→contracted→applied + ONE toast)
S7 — SIMILAR JOBS (3 cards)
S8 — ASK A QUESTION (→ J-12 comms thread with WORKMO support on this job)
```

---

### PAGE J-4: Services (`/app/services`)

```
PURPOSE: The facilitation services WORKMO provides for the worker — airport
transport, skills training, accommodation during training, document
processing, visa support, medical bookings, SOS coverage, repatriation —
with request + status.
STYLE: app-services.css · .page-app-services · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — HEADER ("Services WORKMO can run for you.")
S2 — SERVICE GRID (8 cards, each: what · covered-by-which-contract · status
    for you (eligible/in-progress/done) · "Request" CTA → service-request
    wizard): Airport Transport · Skills Training · Training Accommodation ·
    Document Processing · Visa & Permit Support · Medical Bookings · SOS
    Coverage · Repatriation.
S3 — TRAINING TRACK (modules assigned to you: domestic-work readiness,
    construction safety, hospitality English, Gulf cultural orientation,
    drivers' conversion — schedule, progress, attendance)
S4 — ACTIVE SERVICE REQUESTS (table: service · status · ETA · assigned agent
    · cost · covered-by · actions View/Cancel)
S5 — DOCUMENT PIPELINE (the abroad requirements visualized as a pipeline:
    passport → medical → visa → offer letter → air ticket → clearance — your
    progress; ties to J-7)
S6 — ACCOMMODATION (training accommodation status: location, check-in/out,
    amenities, rules — if under training)
S7 — SERVICE HISTORY (past services rendered + receipts)
S8 — FAQ + CTA ("Request a service →")
```
---

### PAGE J-5: Contracts (`/app/contracts`)

```
PURPOSE: The synchronized save→contract flow's core. The worker has saved a
job; here they choose one of the 5+ contracts and SEE EXACTLY WHAT WORKMO
COVERS before the job is secured. Coverage computed live per contract.

STYLE: app-contracts.css · .page-app-contracts · fadeSlideUp · contract-type
color chips · coverage matrix sticky · count-up on covered-amount · os-draw
on coverage breakdown bar.

SECTIONS (8):
S1 — HEADER ("Choose your Work-Now-Pay-Later contract.") + the currently
    selected saved job (JobBag item — prefilled via ?job=WM-JOB-…).
S2 — CONTRACT PICKER (6 cards, each colored by --contract-*):
    a) TOTAL COVER (gold) — WORKMO bears ALL: visa, passport, medical, air
       ticket, training, accommodation, offer-letter processing.
    b) HALF-HALF (blue) — WORKMO pays half the secured-job cost; worker
       covers the other half upfront.
    c) CUSTOMIZABLE (violet) — worker selects line-items to cover; WORKMO
       covers the rest.
    d) USER-COVERS-ALL (slate) — worker pays all; WORKMO secures the job.
    e) SPONSORED (emerald) — third party covers; worker applies w/ sponsor.
    f) ENDOWMENT (purple) — free for qualified, vetted individuals; apply.
    Selecting a card expands its coverage panel below.
S3 — COVERAGE BREAKDOWN (live for the selected contract + job): line-item
    table — passport · medical · visa · offer letter · air ticket · training
    · accommodation · transport · processing fee — each with: cost KES,
    covered-by (WORKMO / Worker / Sponsor), worker-owes-now KES. Totals:
    WORKMO covers KES X · Worker pays now KES Y. (For Half-Half: 50/50 split
    of total; Customizable: per-item toggle; User-Covers-All: worker=X,
    WORKMO=0; Sponsored: sponsor=X; Endowment: WORKMO=X, worker=0.)
S4 — REPAYMENT PREVIEW (if WORKMO finances > 0): loan amount KES, repayment
    models preview (fixed 12/24mo · pay-as-you-go · lump-sum) — monthly
    estimate each → "configure fully in Status/Finance".
S5 — CUSTOMIZE PANEL (only for Customizable contract): toggle which
    line-items the worker covers; live recalc of WORKMO covers vs worker
    pays now.
S6 — SPONSOR / ENDOWMENT APPLY (only for those contracts): sponsor details
    form (Sponsored) or motivation+eligibility form (Endowment) → submit
    enters verification queue.
S7 — CONFIRM & PROCEED: review the full coverage + worker-owes-now + (if
    sponsored/endowment) application submitted → "Proceed to Apply →" → J-3
    apply wizard prefilled, OR "Save & decide later". State becomes
    contracted; ref WM-CTR-… issued; ONE toast; audit.
S8 — CONTRACT HISTORY: contracts chosen before (per saved job) + the
    terms/conditions link (H-8) per contract type.
```

---

### PAGE J-6: Application & Repayment Status (`/app/status`)

```
PURPOSE: If the worker applied, got the job, and was financed through one
of the contracts — show the amount they will repay when working, and let
them choose/adjust the repayment MODEL that's convenient. Big "Go to
Finance Dashboard" CTA.
STYLE: app-status.css · .page-app-status · fadeSlideUp · count-up · wm-ring
repayment progress · wm-flash-approved on placement.

SECTIONS (8):
S1 — STATUS HEADER: current application state (applied→…→working→repaying→
    completed) + placement summary (job · employer · country · start date).
S2 — FINANCING SUMMARY: contract type chosen · total WORKMO covered KES ·
    worker-paid-upfront KES · LOAN PRINCIPAL KES (the financed amount) ·
    interest/fee · TOTAL REPAYABLE KES · repayment-start trigger (first
    salary). Ref WM-LON-2025-….
S3 — REPAYMENT MODEL CHOOSER (the user's key decision): three cards —
    • FIXED DURATION: pick 12 / 18 / 24 / 36 months → monthly instalment KES
      computed live (reducing balance). Good for steady earners.
    • PAY-AS-YOU-GO: % of monthly salary (e.g. 10%) → varies month to month;
      slider to pick %. Good for variable income.
    • LUMP-SUM / EARLY-CLEAR: pay large amounts to clear fast — e.g. earn
      200,000/mo, loan 500,000 → pay ~170,000/mo × 3 and done. Shows
      "clear in N months" projection + early-clear bonus.
    Selecting a model previews the schedule + total interest.
S4 — SCHEDULE PREVIEW (amortization mini-table + curve, os-draw): period ·
    date EAT · principal · interest · instalment · balance — for the chosen
    model. "Confirm model →" locks it (2FA for change after lock).
S5 — CURRENT PROGRESS: repaid KES / total · % ring · next instalment date+
    amount · months remaining · payoff projected date.
S6 — EARLY-REPAYMENT / RESTRUCTURE: "I want to clear early" / "restructure"
    wizards (reason; 2FA for restructure; audit).
S7 — GO TO FINANCE DASHBOARD (prominent CTA → /finance) — "Manage your
    wallet, advances, SOS fund, statements and full repayment plan there."
S8 — DOCUMENTS LINK (the signed repayment contract lives in J-7 — deep-link
    ?doc=WM-DOC-…-repayment) + audit trail summary.
```

---

### PAGE J-7: Documents & Files (`/app/documents`)

```
PURPOSE: All documents — those the worker submitted AND those WORKMO got for
them (if WORKMO applied everything on their behalf: visa, offer letter,
contract). Includes the employment contract + repayment contract (signed by
worker, or an empty one to download/print/sign/upload) + e-sign capability.
STYLE: app-documents.css · .page-app-documents · fadeSlideUp · os-spin on
upload/esign · wm-flash-posted on signed.

SECTIONS (8):
S1 — HEADER + FILTER (type · source worker/WORKMO · application · status).
S2 — DOCUMENT TABLE: name · type chip (passport/medical/visa/offer-letter/
    employment-contract/repayment-contract/certificate/ID/other) · source
    (Worker-uploaded / WORKMO-procured) · application ref · status
    (missing/draft/uploaded/verifying/verified/signed/expired) · expiry ·
    actions (View · Download · E-sign · Replace · Revoke-confirm). ≥10 mocks.
S3 — DOCUMENT DETAIL DRAWER (tabs: Preview · Versions · E-sign · Audit):
    Preview (image/PDF viewer), Versions (history), E-sign (signature pad +
    hash + timestamp + signer; SIMULATED), Audit (who/when).
S4 — UPLOAD WIZARD (multi-step: type · file drag/drop · OCR-extract preview
    · expiry · linked application · submit → SIMULATED + ONE toast).
S5 — E-SIGN STUDIO: the contracts needing signature (employment contract,
    repayment contract, endowment agreement) — rendered signing pad +
    "Sign" → SIMULATED e-sign hash + audit + wm-flash-posted + status signed.
    Empty-contract flow: "Download unsigned PDF" → print → sign → "Upload
    signed" → re-verify.
S6 — WORKMO-PROCURED DOCS (the docs WORKMO got for you when we applied on
    your behalf: visa stamp, offer letter, IQAMA/permit, air ticket e-
    receipt — listed with source=WORKMO and a "verified" badge).
S7 — EXPIRY & RENEWALS (docs expiring ≤90d flagged; "renew" CTA → service
    request J-4).
S8 — VAULT SECURITY note (AES-256 at rest Phase 2; access audit; DPA 2019).
```

---

### PAGE J-8: Employers & Terms of Work (`/app/employers`)

```
PURPOSE: Other employers' details and terms of work — the worker's saved/
applied employers + the broader employer directory with terms.
STYLE: app-employers.css · .page-app-employers · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — HEADER ("Employers you're engaging + the terms they offer.")
S2 — MY EMPLOYERS (cards: employer · country · sector · verified badge ·
    your application/contract with them · status · "View terms →").
S3 — EMPLOYER DIRECTORY (table: name · region · sector · country · verified
    · active placements · rating · actions View/Save). ≥10 mocks across Gulf/
    Europe/USA/Japan/Canada.
S4 — EMPLOYER DETAIL DRAWER (tabs: Profile · Terms of Work · Placements ·
    Reviews · Documents): Profile (legal entity, license, contact), Terms
    (salary band, hours, leave, accommodation, repatriation, contract
    length, notice), Placements (count, countries), Reviews (anonymized
    worker reviews), Documents (employer-side docs).
S5 — TERMS OF WORK COMPARISON (select 2–3 employers → side-by-side terms
    table: salary, hours, leave, accommodation, repatriation, contract length).
S6 — EMPLOYER-SIDE DOCUMENTS (offer letters, contracts they issued → J-7).
S7 — REPORT AN ISSUE (employer dispute/abuse → opens SOS-adjacent case J-10
    + comms to WORKMO J-12).
S8 — CTA ("Browse jobs from this employer →" J-2 filtered).
```

---

### PAGE J-9: Local Jobs — First-Month-Cover (`/app/local-jobs`)

```
PURPOSE: Local jobs (within Kenya) where, once placed, WORKMO covers the
first month's expenses and the worker repays over 3 months. Apply → submit
comprehensive details → WORKMO verifies legitimacy → approves based on
stated factors.
STYLE: app-local-jobs.css · .page-app-local-jobs · fadeSlideUp ·
--contract-local-first sky accents · os-draw on the 3-month repayment strip.

SECTIONS (8):
S1 — HEADER ("Local jobs. First month covered. Repay over 3 months.")
S2 — LOCAL JOB LISTINGS (cards: title · sector · county/town · employer ·
    salary · first-month-cover eligible badge · "Apply →"). ≥10 mocks.
S3 — FIRST-MONTH-COVER EXPLAINER (what WORKMO covers in month 1: transport
    to work, accommodation if relocating within Kenya, work tools/Uniform,
    food stipend — up to a cap; repay over 3 equal monthly instalments from
    month 2). os-draw strip.
S4 — APPLY WIZARD (multi-step: pick job · confirm profile · comprehensive
    details form (current employment status, monthly expenses estimate,
    reason for needing first-month cover, references, bank/M-Pesa details
    for disbursement) · consent · submit → enters verification queue;
    ref WM-APP-2025-…-LOCAL).
S5 — VERIFICATION STATUS (per application: submitted → verifying (factors
    being checked: identity, references, expense legitimacy, prior defaults,
    employer confirmation) → approved/rejected · admin notes · timeline).
S6 — ACTIVE LOCAL LOANS (if approved: first-month amount disbursed · 3-month
    schedule · next instalment · progress ring · "manage in Finance →").
S7 — REPAYMENT CALCULATOR (mini: amount covered × term 3mo → monthly KES).
S8 — FAQ (what if I leave the job in month 1, what if expenses < cap, can I
    extend) + CTA.
```
---

### PAGE J-10: SOS / Emergency (`/app/sos`)

```
PURPOSE: The worker's SOS console — trigger an SOS, view active/past
incidents, emergency contacts, repatriation status, the 24/7 line. (The
contributory SOS FUND lives in Finance → F-11; this page is the trigger +
incident console.)
STYLE: app-sos.css · .page-app-sos · --brand-sos crimson accents · wm-pulse
on active incidents · calm, serious tone · SOS button always reachable.

SECTIONS (8):
S1 — HEADER ("If you're in danger, we move fast." SOS crimson.)
S2 — TRIGGER SOS (big button → multi-step confirm: category [war/violence/
    death/court-order/illegal-stay/employer-abuse/medical] · current
    location · safe-to-call? · details · "Trigger" → creates incident
    WM-SOS-2025-…, notifies WORKMO SOS ops + assigned agent + emergency
    contact + (abroad) consulate ref; SIMULATED fanout; wm-pulse).
S3 — ACTIVE INCIDENT (if any): severity · status (triggered→acknowledged→
    agent-dispatched→in-extraction→repatriated→resolved) · assigned agent ·
    live comms thread (→ J-12) · ETA · consulate notified? · family notified?
S4 — INCIDENT HISTORY (table: ref · date · category · country · outcome ·
    agent · resolution · actions View).
S5 — EMERGENCY CONTACTS (the worker's on file + WORKMO 24/7 line + consulate
    for their abroad country — SIMULATED numbers labeled).
S6 — SAFETY CHECK-IN (scheduled check-in cadence while abroad — confirm
    safety button; missed check-in → auto-alerts WORKMO).
S7 — REPATRIATION STATUS (if extraction in progress: transport arranged,
    pickup point, destination, estimated arrival, agent name).
S8 — SOS FUND LINK ("Your SOS fund balance: KES X — manage contributions →"
    F-11) + safety tips accordion.
```

---

### PAGE J-11: Timeline & Logs (`/app/timeline`)

```
PURPOSE: Every activity + pending activities with due dates — the worker's
full chronological story across jobs, documents, finance, comms.
STYLE: app-timeline.css · .page-app-timeline · fadeSlideUp · os-draw on
vertical timeline · wm-row-in on new entries.

SECTIONS (8):
S1 — HEADER + FILTER (type · application · date range · pending-only toggle).
S2 — VERTICAL TIMELINE (os-draw): every event — application state changes,
    document uploads/signs, contract chosen, loan disbursed, repayment
    received, service requests, SOS, comms — each: timestamp EAT, type chip,
    title, deep-link to source entity.
S3 — PENDING & DUE (table/cards: activity · type · due date EAT · status ·
    "Complete now →" CTA to the relevant page). Sorted by due date.
S4 — UPCOMING (future-dated: medical expiry, visa renewal, repayment due,
    training module, contract end) on a calendar strip.
S5 — APPLICATION STATE HISTORY (per application: the state-machine trail
    saved→…→completed with timestamps + actor).
S6 — FINANCE EVENTS (mini feed: disbursement, repayments, advances — → F-2).
S7 — DOCUMENT EVENTS (uploads, signs, expiries — → J-7).
S8 — EXPORT (timeline CSV/PDF stub) + audit note.
```

---

### PAGE J-12: Communications (`/app/communications`)

```
PURPOSE: Messages between the worker and WORKMO (support/agent/SOS ops) +
employer case threads + broadcasts received.
STYLE: app-communications.css · .page-app-communications · fadeSlideUp ·
wm-pulse on unread · typing indicator.

SECTIONS (8):
S1 — HEADER + COMPOSE ("Message WORKMO" → new thread).
S2 — THREADS LIST (support · assigned agent · SOS ops · employer case ·
    finance officer · broadcast inbox) with unread badges.
S3 — THREAD VIEW (messages bubbles, attachments, channel sent via
    in-app/SMS/WhatsApp, quick replies).
S4 — BROADCASTS INBOX (mass comms from WORKMO: payment due, doc deadline,
    SOS advisory, new jobs — with delivery badges).
S5 — QUICK ACTIONS ("Ask about my application" · "Report employer issue" ·
    "Request a service" · "Trigger SOS" → J-10) prefilled threads.
S6 — ATTACHMENTS (docs/images shared in threads → J-7 vault).
S7 — CHANNEL PREFERENCE (per thread class: in-app/SMS/WhatsApp/email).
S8 — ARCHIVED + search.
```

---

### PAGE J-13: Support (`/app/support`)

```
PURPOSE: Help center, ticket intake, FAQs, guides.
STYLE: app-support.css · .page-app-support · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — HEADER ("How can we help?")
S2 — QUICK TOPICS (cards: Applications · Contracts & Repayment · Documents
    & E-sign · Wallet & Virtual Account · SOS · Recruiter — each → FAQ filter)
S3 — TICKET FORM (subject · category · priority · message · attach →
    WM-TKT-2025-… + ONE toast, SIMULATED)
S4 — MY TICKETS (table: ref · subject · status · last reply · SLA · actions)
S5 — FAQ (accordion by category, search)
S6 — GUIDES (step-by-step: how to apply, how to choose a contract, how to
    e-sign, how to repay early, how to trigger SOS)
S7 — LIVE CHAT WIDGET (→ J-12 thread with support, SIMULATED)
S8 — ESCALATION ("Not resolved? → escalate to a supervisor" + emergency → SOS)
```

---

### PAGE J-14: Settings (`/app/settings`)

```
PURPOSE: Worker preferences, security, comms channels, appearance.
STYLE: app-settings.css · .page-app-settings · fadeSlideUp · accordion.

SECTIONS (8):
S1 — PROFILE PREFERENCES (preferred name · language EN/SW mock · timezone
    EAT · dashboard default).
S2 — SECURITY (password change · TOTP 2FA re-enroll · recovery codes ·
    active sessions · wallet PIN change (4-eyes/admin co-sign) · login alerts).
S3 — COMMUNICATION CHANNELS (per class: application updates, repayment
    reminders, SOS, broadcasts — SMS/WhatsApp/email/in-app toggles + cost note).
S4 — NOTIFICATIONS (in-app bell preferences, quiet hours EAT, digest daily/
    weekly).
S5 — APPEARANCE (light/dark/system · density · reduce-motion override).
S6 — PRIVACY & DATA (export my data ZIP stub · consent log · DPA 2019 ·
    delete-account multi-step OTP+typed+admin).
S7 — LINKED INTEGRATIONS (M-Pesa default · virtual account status ·
    WhatsApp pairing — SIMULATED badges).
S8 — DANGER ZONE (freeze my account request · close account) + audit.
```

---

### PAGE J-15: Account (`/app/account`)

```
PURPOSE: The worker's identity & money-routing profile. CRITICAL: the
mobile number / bank account / M-Pesa where repayments are collected and
disbursements land is ADMIN-GATED — change requires requesting admin support
(staged, admin approves, audit-logged). Other profile fields self-editable.
STYLE: app-account.css · .page-account · fadeSlideUp · lock-glyph on
admin-gated fields · os-spin on submit.

SECTIONS (8):
S1 — IDENTITY (names · preferred name · DOB · gender · national ID/passport
    · next-of-kin · photo) — self-edit + audit.
S2 — CONTACT & MONEY-ROUTING (admin-gated):
    • Mobile number (M-Pesa repayment + disbursement) — LOCKED: shows masked
      current; "Request change →" wizard (new number · reason · OTP on
      current · admin queue). OLD stays active until approved. Audit-logged.
    • Bank account (EFT) — same LOCKED + request flow.
    • Virtual account (issued by WORKMO) — read-only display.
    • Wallet PIN — change requires OTP + admin co-sign (4-eyes).
    WHY: prevents silent redirect of repayments/disbursements.
S3 — KYC & VERIFICATION (ID status, document verification status, clearance
    certificate status).
S4 — EMPLOYMENT PROFILE (current placement · employer · country · contract
    type · start date · salary band — synced from application state).
S5 — FINANCE PROFILE (loan summary · repayment model · wallet balance · SOS
    fund — read-only summary → Finance dashboard).
S6 — MY CHANGE REQUESTS (pending mobile/bank/PIN change requests: submitted
    → under-review → approved/rejected + admin note).
S7 — RECRUITER ATTRIBUTION (who recruited you — name, code, commission
    status — read-only).
S8 — DATA & PRIVACY (export · consent log · DPA · delete-account).
```

---

## 7. FINANCIAL DASHBOARD (16 PAGES — 8+ SECTIONS EACH)

> Mount inside `FinanceShell`: same sticky top bar (dashboard switcher · notifications · SOS · profile) + navy sidebar (16 items). Same deep-linkable overlays, working Actions menus, confirms, SIMULATED integration badges, ≥10 mock records per dataset. Money is KES via kes(); dates EAT. The virtual account, wallet, loans, advances, SOS fund, and ledger are the spine. Double-entry ledger behind every transaction.

---

### PAGE F-1: Command Center (`/finance`)

```
PURPOSE: The worker's financial cockpit — overview of how much they repay if
financed, wallet snapshot, next instalment, SOS fund balance, advances
eligibility, alerts.
STYLE: fin-command-center.css · .page-fin-command-center · fadeSlideUp ·
count-up · wm-flash-received on credits · wm-flash-overdue on overdue ·
os-draw on repayment curve.

SECTIONS (8):
S1 — FINANCIAL STATE RIBBON: wallet balance · active loan balance · next
    instalment (date+KES) · SOS fund balance · advances-eligible KES.
S2 — KPI ROW (6, count-up): total financed (all-time) · total repaid ·
    outstanding · wallet balance · SOS fund · advances-eligible.
S3 — REPAYMENT OVERVIEW: active loan(s) summary · progress ring (% repaid) ·
    next instalment countdown · repayment model (fixed/PAYG/lump) · "manage
    →" F-3.
S4 — WALLET SNAPSHOT: balance · virtual account (masked) · recent 5 credits/
    debits · "open wallet →" F-6.
S5 — ADVANCES & QUICK LOANS: eligibility (based on salary + repayment
    history) · "Borrow up to KES X in 1–3 months →" F-5.
S6 — SOS FUND SNAPSHOT: balance · monthly contribution · next contribution
    date · "manage →" F-11.
S7 — ALERTS & NEXT ACTIONS: repayment due · contribution due · advance
    eligible · statement ready · virtual account credited (wm-flash-received).
S8 — RECENT TRANSACTIONS + Go-to-Jobs CTA ("Back to Jobs & Services →" /app
    for applications/documents).
```

---

### PAGE F-2: Transactions & Records (`/finance/transactions`)

```
PURPOSE: The system of record — every transaction across wallet, loans,
advances, SOS fund, deposits, withdrawals, repayments — unified, attributed,
exportable.
STYLE: fin-transactions.css · .page-fin-transactions · fadeSlideUp · count-up
· os-draw on charts · wm-row-in on new tx.

SECTIONS (8):
S1 — KPI ROW (6): total in (all-time) · total out · net · this month count ·
    pending reconciliation · your wallet balance.
S2 — UNIFIED TRANSACTIONS TABLE (TanStack): date EAT · type chip (repayment/
    disbursement/advance/deposit/withdrawal/pay/sos-contribution/transfer/
    commission/refund) · ref · counterparty · amount (native+display) ·
    channel (M-Pesa/bank/virtual/internal) · status (initiated→pending→
    confirmed/failed) · balance-after · source deep-link. Filters
    (type/date/channel/status) + CSV/XLSX export stub. ≥10 mocks.
S3 — ANALYTICS CHARTS (2×2 os-draw): cashflow curve · monthly net bars ·
    by-type donut · by-channel heat.
S4 — TRANSACTION DETAIL DRAWER: full lifecycle, channel refs, ledger entries
    (debit→credit), attached documents, audit.
S5 — ATTRIBUTION (per source: which loan/advance/application/sos caused it).
S6 — RECONCILIATION (internal ledger vs M-Pesa/bank/virtual statements —
    SIMULATED importer; exceptions table with resolve actions; SYNCED/DRIFT/
    STALE chips per channel).
S7 — EXPORT CENTER (CSV/XLSX/PDF statement; KRA-ready tax export stub).
S8 — JOURNAL NOTES (per-tx notes + tags).
```

---

### PAGE F-3: Loan Repayment Plan & Calculator (`/finance/repayment`)

```
PURPOSE: The advanced repayment calculator — how much to pay each month
under different models (fixed / pay-as-you-go / lump-sum), based on the
contract type chosen. Adjust, preview amortization, lock (2FA), restructure.
STYLE: fin-repayment.css · .page-fin-repayment · fadeSlideUp · count-up ·
os-draw on amortization curve · wm-ring progress.

SECTIONS (8):
S1 — LOAN SUMMARY (active loan(s)): principal · interest/fee · total
    repayable · disbursement date · repayment-start trigger · contract type
    (drives defaults) · outstanding · model currently locked.
S2 — REPAYMENT MODEL COMPARISON (3 cards, live-computed):
    • FIXED DURATION: term selector 12/18/24/36mo → monthly instalment KES
      (reducing balance) + total interest.
    • PAY-AS-YOU-GO: % of salary slider (5–20%) → projected monthly range +
      variable-term projection.
    • LUMP-SUM / EARLY-CLEAR: enter intended monthly amount (e.g. 170,000
      against 500,000 loan) → "clear in N months" + early-clear bonus +
      total interest saved.
    Side-by-side total-cost comparison.
S3 — AMORTIZATION SCHEDULE (full table + curve, os-draw): period · date EAT
    · principal · interest · instalment · balance — for the selected model.
    Editable term/amount live-recalculates.
S4 — CONFIRM / CHANGE MODEL: lock the chosen model → 2FA (changing after lock
    requires 2FA + audit). Ref WM-LON-….
S5 — EARLY REPAYMENT: "Clear early now" wizard (amount · channel · confirm →
    reduces balance, recalculates, wm-flash-posted).
S6 — RESTRUCTURE: extend term / reduce instalment (reason + 2FA + audit +
    admin approval if above threshold).
S7 — AUTO-COLLECTION: toggle STK-push on due date (SIMULATED) · which
    channel/M-Pesa line · grace period.
S8 — HISTORY (past model changes + restructures + early repays, audit) +
    link to signed repayment contract (J-7 ?doc=…).
```

---

### PAGE F-4: Virtual Bank Account (`/finance/account`)

```
PURPOSE: The virtual bank account WORKMO issues the worker — holds cash,
receives payments (salary, repayments, deposits), supports transfers out.
STYLE: fin-account.css · .page-fin-account · fadeSlideUp · count-up ·
wm-flash-received on credits · QR for account details.

SECTIONS (8):
S1 — ACCOUNT CARD: bank name · account holder name · virtual account number
    (masked + reveal-gated) · sort/routing · currency KES · current balance ·
    "Copy account no" · "Show QR" (for deposits).
S2 — DEPOSIT INSTRUCTIONS ("Send money here": M-Pesa to account, bank EFT,
    salary redirect — with copyable details + QR; SIMULATED confirmation).
S3 — ACCOUNT ACTIVITY (recent credits/debits scoped to this account — → F-2).
S4 — TRANSFER OUT WIZARD (amount · destination: M-Pesa/bank/wallet/linked
    account · reason · 2FA/wallet-PIN · confirm → SIMULATED + ledger).
S5 — SALARY REDIRECT (set up employer salary to land here — form + employer
    confirmation; enables auto-repayment from salary).
S6 — LINKED DESTINATIONS (saved payout destinations: M-Pesa line, bank
    account, wallet — managed in F-12).
S7 — STATEMENTS (per-month virtual-account statement PDF stub → F-10).
S8 — SECURITY (account locked to worker; admin-gated changes; access audit).
```
---

### PAGE F-5: Advances & Quick Loans (`/finance/advances`)

```
PURPOSE: Quick loans and salary advances — e.g. earn 150,000/mo, normally
repay 20,000, want a quick 50,000 paid back in 1 month; loans up to 3
months. Eligibility based on salary + repayment history + outstanding.
STYLE: fin-advances.css · .page-fin-advances · fadeSlideUp · count-up ·
wm-flash-posted on disbursement · wm-ring eligibility meter.

SECTIONS (8):
S1 — HEADER + ELIGIBILITY METER ("You can borrow up to KES X" — computed
    from salary band, repayment history, existing obligations, wallet
    activity; --brand-purple accent).
S2 — ADVANCE PRODUCTS (cards):
    • Salary Advance (≤ net monthly salary, ≤ 30 days, repay on payday)
    • 1-Month Quick Loan (1mo, KES 5k–100k)
    • 3-Month Short Loan (3mo, KES 10k–200k)
    • Emergency Advance (fast-track, against wallet/SOS, 24h)
    Each: rate · fee · eligibility · "Apply →".
S3 — APPLY WIZARD (multi-step: product · amount (vs eligibility ceiling) ·
    term · purpose · destination channel (virtual account/M-Pesa/bank) ·
    review (instalment, total repayable, first due date) · wallet-PIN+2FA ·
    submit → SIMULATED ref WM-ADV-2025-… + "under review" + ONE toast).
S4 — ACTIVE ADVANCES TABLE (ref · product · amount · term · instalment ·
    next due · balance · status (applied→approved→disbursed→repaying→settled/
    overdue) · actions View/Repay/Restructure). ≥10 mocks.
S5 — ADVANCE DETAIL DRAWER (tabs: Summary · Schedule · Repayments · Audit).
S6 — REPAY FLOW (repay advance: amount · channel · wallet-PIN · confirm →
    ledger + wm-flash-posted + progress ring).
S7 — AUTO-DEDUCT toggle (repay from salary/virtual account on due date).
S8 — HISTORY + GUARDRAILS (max active advances, cooling period after default,
    audit).
```

---

### PAGE F-6: Wallet (`/finance/wallet`)

```
PURPOSE: The Workmo wallet — receive payments (salary, disbursements,
refunds), loans deposited here, save with WORKMO. The money home.
STYLE: fin-wallet.css · .page-fin-wallet · fadeSlideUp · count-up ·
wm-flash-received on credits · wm-pulse on pending-in.

SECTIONS (8):
S1 — WALLET CARD: balance KES (big, count-up) · wallet ID WM-WAL-… ·
    linked virtual account (→ F-4) · "Top up →" F-7 · "Withdraw →" F-8 ·
    "Pay →" F-9.
S2 — SAVINGS (save with WORKMO): savings balance · interest rate (mock) ·
    savings goals (name, target, progress ring, "add funds") · "create goal".
S3 — RECENT ACTIVITY (credits/debits scoped to wallet — → F-2 filtered).
S4 — QUICK ACTIONS (Top up · Withdraw · Pay · Send to linked account ·
    Move to savings · Move to virtual account).
S5 — WALLET-TO-WALLET (send to another WORKMO member — search member ·
    amount · wallet-PIN · confirm; SIMULATED).
S6 — SCHEDULED TRANSFERS (recurring: monthly savings, salary split to
    savings, etc.).
S7 — WALLET LIMITS (daily transfer cap · max balance · admin-configurable).
S8 — SECURITY (wallet-PIN manage · 2FA · access audit).
```

---

### PAGE F-7: Deposits (`/finance/deposits`)

```
PURPOSE: Fund the wallet / virtual account — via M-Pesa, bank, cash agent,
salary redirect. Rails shown by capability (SIMULATED badges).
STYLE: fin-deposits.css · .page-fin-deposits · fadeSlideUp · os-spin on
submit · wm-flash-received on confirmed.

SECTIONS (8):
S1 — HEADER + KPI (deposited this month · pending · confirmed today).
S2 — DEPOSIT WIZARD (multi-step: destination wallet/virtual · rail (M-Pesa
    STK / bank EFT / cash-agent / salary / wallet-to-wallet) · amount ·
    rail-specific fields (phone, bank, agent code) · review (fees, ETA) ·
    confirm → SIMULATED ref WM-TXN-… + status pending→confirmed + ONE toast).
S3 — RAIL MATRIX (per destination, available rails + status chips + fees +
    ETA + caps — capability-gated; SIMULATED badges).
S4 — DEPOSITS TABLE (date · destination · rail · amount · fee · ref · status
    timeline (initiated→pending→confirmed/failed) · ledger ref). ≥10 mocks.
S5 — DEPOSIT DETAIL DRAWER (lifecycle, channel refs, proof, ledger entries).
S6 — SALARY REDIRECT setup (→ F-4 S5) — recurring deposit.
S7 — SCHEDULED DEPOSITS (recurring top-ups).
S8 — FAILED RECOVERY (stuck/failed deposits: reason + suggested action +
    retry; broker-support deep-link SIMULATED).
```

---

### PAGE F-8: Withdrawals (`/finance/withdrawals`)

```
PURPOSE: Take money out — to M-Pesa, bank, linked account. Whitelists,
wallet-PIN + 2FA, cooling, fee preview.
STYLE: fin-withdrawals.css · .page-fin-withdrawals · fadeSlideUp · os-spin ·
wm-flash-posted on settled.

SECTIONS (8):
S1 — HEADER + KPI (withdrawn this month · pending · settled today · failed 7d).
S2 — WITHDRAWAL WIZARD (multi-step: source wallet/virtual/savings · rail ·
    amount (vs available-withdrawable; blocks if it would breach loan guard)
    · destination (whitelisted M-Pesa/bank/account) · fee+ETA preview ·
    wallet-PIN → OTP/2FA → confirm → SIMULATED ref WM-TXN-… + status timeline).
S3 — RAIL MATRIX (per source, rails + fees + ETA + caps; unavailable rails
    render the manual flow, never hidden).
S4 — WITHDRAWALS TABLE (initiated · source · rail · amount · fee ·
    destination masked · status (requested→otp-verified→submitted→processing
    →settled/rejected/reversed) · broker ref · receipt PDF). ≥10 mocks.
S5 — WITHDRAWAL DETAIL DRAWER (timeline, channel refs, receipt, ledger).
S6 — WHITELIST MANAGER (add destination → 24h hold + OTP + admin co-sign for
    first use; manage/remove). Money-touching config.
S7 — SAFETY CONTROLS (per-24h cap · per-tx cap · cooling period · "disable
    withdrawals while SOS active" toggle — 2FA-gated).
S8 — HISTORY + exports + audit.
```

---

### PAGE F-9: Pay — Wallet Transactions (`/finance/pay`)

```
PURPOSE: Use the Workmo wallet to make payments — pay bills, pay employer
fees, pay for WORKMO services, send to merchants/members, buy airtime/data.
STYLE: fin-pay.css · .page-fin-pay · fadeSlideUp · os-spin · wm-flash-posted.

SECTIONS (8):
S1 — HEADER + KPI (paid this month · pending · merchants available).
S2 — PAY WIZARD (multi-step: category (bill/merchant/WORKMO-service/member/
    airtime-data) · recipient (search merchant / member / paybill / till) ·
    amount · source wallet/virtual · wallet-PIN · review · confirm →
    SIMULATED ref WM-TXN-… + ONE toast).
S3 — PAYEE DIRECTORY (saved payees: paybills, tills, members, merchants —
    manage add/remove).
S4 — TRANSACTIONS TABLE (date · payee · category · amount · source · ref ·
    status · receipt). ≥10 mocks.
S5 — SCHEDULED PAYMENTS (recurring bills).
S6 — WORKMO SERVICE PAYMENTS (pay for a service from J-4 — prefilled).
S7 — SPLIT PAYMENT (pay multiple payees in one batch).
S8 — HISTORY + receipts + audit.
```

---

### PAGE F-10: Statements & Records (`/finance/statements`)

```
PURPOSE: Per-account/per-period statements (wallet, virtual account, loan,
SOS fund) — opening balance, all tx, closing balance, broker-verified where
possible, exportable PDF/XLSX.
STYLE: fin-statements.css · .page-fin-statements · fadeSlideUp · os-spin on
generation.

SECTIONS (8):
S1 — HEADER + GENERATOR (account picker · period · "Generate statement →"
    queued job; SIMULATED).
S2 — STATEMENTS TABLE (period · account · opening · closing · tx count ·
    status (generating/ready) · download PDF/XLSX). ≥10 mocks.
S3 — STATEMENT PREVIEW (rendered: opening balance → deposits → withdrawals →
    repayments → fees → closing balance, per period, broker-verified badge
    where channel history exists).
S4 — LOAN STATEMENTS (per loan: disbursement → repayments → interest →
    balance → settlement).
S5 — VIRTUAL ACCOUNT STATEMENTS (→ F-4 activity, full monthly).
S6 — SOS FUND STATEMENTS (contributions + claims + balance).
S7 — TAX/KRA EXPORT (realized P&L / interest / fees per year for the worker;
    stub).
S8 — AUDIT (statement access log + HMAC export).
```
---

### PAGE F-11: SOS / Emergency Fund (`/finance/sos-fund`)

```
PURPOSE: The contributory emergency fund — the worker deposits small amounts
monthly/2-weekly as a risk guarantee; in crisis (wars, violence, death,
court orders, illegal stays) WORKMO uses the fund to organize safe transport
out of the country or send agents to extract the worker. Self-enroll, choose
contribution. Like danger/life insurance.
STYLE: fin-sos-fund.css · .page-fin-sos-fund · --brand-sos crimson accents ·
fadeSlideUp · count-up · wm-ring target · wm-pulse on active coverage.

SECTIONS (8):
S1 — HEADER ("Your SOS Emergency Fund." crimson) + coverage status chip
    (active/inactive/grace).
S2 — FUND BALANCE + COVERAGE (balance KES · contributions-to-date ·
    coverage level (tiered: e.g. <2,000 = basic, 2,000–10,000 = standard,
    >10,000 = full repatriation) · what each tier covers: agent dispatch,
    repatriation transport, emergency legal, temporary safe house, family
    notification).
S3 — SELF-ENROLL / CONTRIBUTION (choose amount KES · cadence monthly /
    2-weekly / weekly · source wallet/virtual/M-Pesa · start date ·
    confirm → SIMULATED mandate + ledger). Pause/resume (reason).
S4 — CONTRIBUTION HISTORY (table: date · amount · source · status · ref).
S5 — CLAIMS (if an SOS incident triggered a claim: incident ref → J-10,
    amount disbursed from fund, what it covered, balance after).
S6 — TIER EXPLAINER (what each coverage tier pays for — repatriation flight,
    ground agent, legal, safe house, medical first-response, family repatriation).
S7 — POLICY LINK (H-9 SOS policy: when claims trigger, limits, exclusions).
S8 — CTA ("Trigger an SOS →" J-10) + audit.
```

---

### PAGE F-12: Linked Accounts (`/finance/linked`)

```
PURPOSE: Manage linked external accounts — bank, M-Pesa/mobile, other
wallets — used as payout/disbursement/repayment destinations.
STYLE: fin-linked.css · .page-fin-linked · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — HEADER + KPI (linked accounts count · verified · default-payout ·
    default-repayment).
S2 — LINKED ACCOUNTS LIST (cards: type chip bank/M-Pesa/Airtel/wallet ·
    label · masked number · verified badge · default payout/repayment flags
    · status · actions Set-default/Verify/Remove-confirm). ≥10 mocks.
S3 — ADD LINKED ACCOUNT WIZARD (type · bank picker/phone · account ·
    account-name · verify (OTP micro-deposit SIMULATED) · set default ·
    confirm). Some require admin co-sign (4-eyes).
S4 — VERIFICATION QUEUE (accounts pending verification).
S5 — DEFAULTS (default payout channel · default repayment channel · default
    deposit source) — admin-gated for the repayment-bearing number (per F-4/
    J-15 rule).
S6 — M-PESA DARAJA LINKAGE (paybill/till registration; STK-push consent).
S7 — PER-ACCOUNT LIMITS & caps.
S8 — AUDIT (add/remove/verify/default-change log).
```

---

### PAGE F-13: Communications (`/finance/communications`)

```
PURPOSE: Finance-specific threads — with WORKMO finance officer, treasury,
support, repayment reminders. (Mirrors J-12 but finance-scoped.)
STYLE: fin-communications.css · .page-fin-communications · fadeSlideUp ·
wm-pulse on unread.

SECTIONS (8):
S1 — HEADER + COMPOSE ("Message Finance").
S2 — THREADS (finance officer · treasury · support · repayment-reminders ·
    advance-officer) with unread badges.
S3 — THREAD VIEW (bubbles, channel badges, attachments).
S4 — BROADCASTS (payment due, statement ready, advance eligible, rate
    changes).
S5 — QUICK ACTIONS ("Ask about my loan" · "Request advance" · "Dispute a
    transaction" · "Restructure repayment") prefilled.
S6 — ATTACHMENTS (statements/receipts shared).
S7 — CHANNEL PREFERENCE per class.
S8 — ARCHIVED + search.
```

---

### PAGE F-14: Notifications (`/finance/notifications`)

```
PURPOSE: Finance notifications stream + preferences.
STYLE: fin-notifications.css · .page-fin-notifications · fadeSlideUp ·
wm-pulse on unread.

SECTIONS (8):
S1 — KPI (unread · today · this week · muted).
S2 — EVENT × CHANNEL MATRIX (events: repayment.due · repayment.received ·
    advance.approved · advance.disbursed · loan.disbursed · wallet.credit ·
    wallet.debit · statement.ready · sos.contribution.due · sos.claim ·
    virtual.credit · restructure.approved × channels in-app/SMS/WhatsApp/
    email/push — per-cell toggle; defaults sensible).
S3 — NOTIFICATION STREAM (icon · title · body · deep-link → source ·
    channel delivery badges · read state · actions mark-read/mute/delete).
S4 — ALERT RULES (balance-below-X alert · large-debit alert · repayment-
    missed alert — builder).
S5 — DIGEST (daily/weekly finance digest preview + settings).
S6 — QUIET HOURS + rate limits (SMS/day cap).
S7 — TEST-SEND per channel (SIMULATED proof).
S8 — BULK mark-read/clear + archive.
```

---

### PAGE F-15: Settings (`/finance/settings`)

```
PURPOSE: Finance-specific settings — PIN, 2FA, security, channel prefs,
defaults. (Some overlap with J-14; this is finance-scoped + wallet-PIN.)
STYLE: fin-settings.css · .page-fin-settings · fadeSlideUp · accordion.

SECTIONS (8):
S1 — WALLET & MONEY SECURITY (wallet-PIN change (4-eyes/admin) · 2FA ·
    transaction limits · withdrawal whitelist enforcement).
S2 — REPAYMENT DEFAULTS (default model · default auto-collect channel ·
    grace period · early-clear preference).
S3 — COMMUNICATION CHANNELS (per finance class).
S4 — NOTIFICATIONS (link to F-14 matrix).
S5 — APPEARANCE (light/dark/density — shared across dashboards).
S6 — LINKED INTEGRATIONS (M-Pesa · virtual account · bank · WhatsApp —
    SIMULATED status).
S7 — DATA & PRIVACY (finance-data export · consent log · DPA).
S8 — DANGER ZONE (freeze wallet request · close finance account — admin).
```

---

### PAGE F-16: Support (`/finance/support`)

```
PURPOSE: Finance help center + tickets. (Mirrors J-13 finance-scoped.)
STYLE: fin-support.css · .page-fin-support · fadeSlideUp.

SECTIONS (8):
S1 — HEADER + quick topics (Repayment · Wallet & Virtual Account · Advances
    · Statements · SOS Fund · Linked Accounts).
S2 — TICKET FORM (category finance · priority · message · attach statement).
S3 — MY TICKETS table.
S4 — FAQ (finance-scoped accordion).
S5 — GUIDES (how repayment works, how to repay early, how to read a
    statement, how to set up salary redirect).
S6 — LIVE CHAT (→ F-13 thread).
S7 — DISPUTE A TRANSACTION (form → finance officer thread).
S8 — ESCALATION + emergency → SOS.
```

---

## 8. ADMIN DASHBOARD (15 PAGES — 8+ SECTIONS EACH)

> Mount inside `AdminShell`: sticky top bar (logo · dashboard switcher · role+team chip · notifications · SOS ops · profile) + navy sidebar (15 items). Super Admin has ALL power (edit/delete/add/remove/onboard/change-figure/correct/rectify/lock/freeze/mark-complete/mark-loan-free). Team members see only their scope per RBAC (§17) — jobs team, finance team, verification/onboarding team, recruitment team — hidden-not-disabled where unauthorized. Every action audit-logged; money-touching config requires 2FA + (some) 4-eyes. ≥10 mock records per dataset.

---

### PAGE AD-1: Super Admin Command Center (`/admin`)

```
PURPOSE: Org-wide cockpit — all teams, all clients, money flow, applications,
SOS, recruiter performance, alerts. The one screen the super admin watches.
STYLE: admin-command-center.css · .page-admin-command-center · fadeSlideUp(12)
· count-up · wm-flash on state changes · wm-pulse on active SOS/verification
· os-draw on org money curve.

SECTIONS (8):
S1 — ORG STATE RIBBON: active clients · applications in verification ·
    active loans KES · wallet pool KES · active SOS incidents · recruiters
    on-ground · team online.
S2 — KPI ROW (8, count-up): total members · placed (abroad+local) · total
    financed (all-time KES) · total repaid · outstanding loans · advances
    outstanding · SOS fund pool · recruiter commissions payable.
S3 — APPLICATIONS VERIFICATION BOARD (kanban: submitted → verifying →
    approved/rejected → contracted → secured; counts per column; click →
    AD-4).
S4 — FINANCE FLOW (org money curve os-draw: disbursements vs repayments vs
    advances vs commissions over time; per-team toggle).
S5 — SOS OPS BOARD (active incidents: severity · country · agent · status ·
    ETA; click → AD-9).
S6 — RECRUITER PERFORMANCE (top recruiters by placements this month ·
    commissions payable · pending payouts; click → AD-10).
S7 — ALERTS & ACTION CENTER (verification backlog · overdue loans · failed
    disbursements · SOS unacknowledged · compliance gaps).
S8 — TEAM ONLINE + QUICK ACTIONS (onboard client · post job · approve loan ·
    dispatch SOS · pay recruiter commissions) → respective pages prefilled.
```

---

### PAGE AD-2: Clients (`/admin/clients`)

```
PURPOSE: All members/clients — the admin's absolute-power console: edit,
delete, add, remove, onboard, change figure, correct, rectify, lock, freeze,
mark-as-complete-client, mark-as-loan-free-client.
STYLE: admin-clients.css · .page-admin-clients · fadeSlideUp · count-up ·
wm-flash on status changes · sticky bulk bar.

SECTIONS (8):
S1 — KPI ROW (total clients · active · abroad · repaying · loan-free ·
    frozen/locked).
S2 — FILTER BAR (status · region · contract type · recruiter · application
    state · verification state · search) + view toggle table/cards.
S3 — CLIENTS TABLE (TanStack): name · WM-MBR id · phone(masked) · region ·
    application state chip · contract type · loan status · recruiter ·
    wallet balance · last-active · actions (View · Edit · Onboard ·
    Change-figure · Correct · Rectify · Lock · Freeze · Mark-complete ·
    Mark-loan-free · Remove-confirm). Bulk select → bulk actions bar. ≥10 mocks.
S4 — CLIENT DETAIL DRAWER (tabs: Profile · Application · Finance · Documents
    · Comms · Audit) — 360° view; every action available contextually.
S5 — ONBOARD / EDIT WIZARD (admin-assisted: identity · KYC · region · job
    pref · contract · finance — mirrors A-3; admin can fill on behalf).
S6 — STATUS ACTIONS PANEL (the absolute-power actions): Lock (freeze login)
    · Freeze (freeze wallet + applications) · Mark-complete (client
    completed journey) · Mark-loan-free (loan cleared) · Rectify/Correct
    (fix a figure/record with reason + audit) · Change-figure (adjust a loan
    amount/term — 2FA + reason + audit).
S7 — CHANGE-REQUEST APPROVALS (the admin-gated mobile/bank/PIN changes from
    J-15/F-4 — approve/reject queue with notes).
S8 — AUDIT (every admin action on clients logged: actor · action · before/
    after · reason · timestamp; export).
```

---

### PAGE AD-3: Jobs Management (`/admin/jobs`)

```
PURPOSE: Post, edit, remove jobs; manage employer relations; the jobs-team
workspace.
STYLE: admin-jobs.css · .page-admin-jobs · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — KPI (active jobs · by region · by sector · closing soon ·
    applications-per-job avg).
S2 — JOBS TABLE (title · sector · region · country · employer · salary ·
    contract-eligible · closing date · status (draft/published/closed) ·
    applications count · actions View/Edit/Duplicate/Close/Remove-confirm).
S3 — JOB BUILDER WIZARD (multi-step: details · requirements (region-aware
    checklist) · contract-eligible · salary · employer · closing date ·
    publish scope · review · publish → WM-JOB-…).
S4 — EMPLOYER RELATIONS (per employer: profile, verified badge, terms of
    work, placement count, contract templates; → AD compliance).
S5 — APPLICATIONS PER JOB (drilldown: applicants · state · recruiter
    attribution).
S6 — JOB FEED IMPORTER (employer feeds/RSS ingest → review queue → publish).
S7 — FEATURED/PRIORITY queue (boost jobs).
S8 — AUDIT + exports.
```

---

### PAGE AD-4: Applications & Verification (`/admin/applications`)

```
PURPOSE: The verification/onboarding team workspace — verify legitimacy of
applications + local-jobs-first-month-cover requests, approve/reject based
on stated factors, run the application state machine.
STYLE: admin-applications.css · .page-admin-applications · fadeSlideUp ·
wm-pulse on verifying · wm-flash-approved/overdue.

SECTIONS (8):
S1 — KPI (submitted · verifying · approved · rejected · contracted · secured
    · avg verify time).
S2 — VERIFICATION KANBAN (submitted → verifying → approved/rejected →
    contracted → secured; drag to advance).
S3 — APPLICATIONS TABLE (ref · client · job · contract type · state ·
    submitted-at · verifier · factors-status · actions View/Verify/Approve/
    Reject/Request-info). ≥10 mocks.
S4 — VERIFICATION DETAIL DRAWER (tabs: Application · Documents · Factors ·
    Comms · Audit). Factors checked: identity, references, expense legitimacy
    (local-cover), prior defaults, employer confirmation, sponsor legitimacy
    (Sponsored), endowment eligibility (Endowment). Each factor ✓/✗/pending.
S5 — VERIFY WIZARD (per application: run factor checks → upload evidence →
    decision Approve / Reject(reason) / Request-info → state advances →
    audit + notify client).
S6 — LOCAL-FIRST-MONTH-COVER QUEUE (the comprehensive-details submissions →
    verify legitimacy → approve based on factors → disburses first month).
S7 — SPONSOR / ENDOWMENT REVIEW (sponsor legitimacy / endowment eligibility).
S8 — SLA + backlog alerts + audit.
```

---

### PAGE AD-5: Contracts Management (`/admin/contracts`)

```
PURPOSE: Configure the 5+ contracts + local first-month-cover — terms,
coverage line-items, rates, eligibility. The contract product engine config.
STYLE: admin-contracts.css · .page-admin-contracts · fadeSlideUp ·
contract-type chips · coverage matrix editor.

SECTIONS (8):
S1 — KPI (contract types active · per-type clients · per-type financed KES).
S2 — CONTRACT PRODUCTS (cards: Total Cover · Half-Half · Customizable ·
    User-Covers-All · Sponsored · Endowment · Local-First-Month — each:
    active toggle · clients · financed · "Edit →").
S3 — CONTRACT EDITOR (per type: covered line-items matrix · rates/fees ·
    repayment defaults · eligibility rules · sponsor/endowment criteria ·
    terms text). Changes 2FA + audit.
S4 — COVERAGE MATRIX EDITOR (line-items × contract types: passport/medical/
    visa/offer-letter/air-ticket/training/accommodation/transport/processing
    — ✓/✗/partial per contract).
S5 — REPAYMENT DEFAULTS per contract (default model, term range, rate).
S6 — ELIGIBILITY RULES (per contract: KYC level, references, prior history,
    sponsor verification, endowment criteria).
S7 — TEMPLATES (employment contract, repayment contract, endowment agreement,
    sponsor agreement — e-sign templates; → AD-12 compliance).
S8 — AUDIT (contract config changes) + publish to /contracts public.
```
---

### PAGE AD-6: Finance Overview (`/admin/finance`)

```
PURPOSE: Org-wide financial view — all loans, repayments, advances, wallet
pool, virtual accounts, commissions payable. The finance team's cockpit.
STYLE: admin-finance.css · .page-admin-finance · fadeSlideUp · count-up ·
os-draw on org money curve · wm-flash on settlements.

SECTIONS (8):
S1 — FINANCE STATE RIBBON: total financed · outstanding · repaid-today ·
    advances outstanding · wallet pool · virtual accounts active ·
    commissions payable · SOS fund pool.
S2 — KPI ROW (8, count-up): disbursed this month · collected this month ·
    overdue · advances active · wallet pool · commissions due · SOS pool ·
    npl % (non-performing).
S3 — ORG MONEY CURVE (disbursements vs repayments vs advances vs commissions
    over time; per-team/per-region toggle).
S4 — LOAN PORTFOLIO SUMMARY (by contract type · by region · by status; →
    AD-7).
S5 — WALLET & TREASURY SNAPSHOT (pool balance · virtual accounts · pending
    settlements → AD-8).
S6 — COMMISSIONS PAYABLE (by recruiter → AD-10).
S7 — ALERTS (overdue clusters · failed collections · reconciliation drift ·
    treasury shortfalls).
S8 — QUICK ACTIONS (approve loan · disburse advance · pay commissions ·
    reconcile) → respective pages.
```

---

### PAGE AD-7: Loans & Repayments (`/admin/loans`)

```
PURPOSE: Administer every loan — approve, disburse, restructure, write-off,
mark-loan-free; collection monitoring.
STYLE: admin-loans.css · .page-admin-loans · fadeSlideUp · count-up ·
wm-flash-posted/overdue · wm-ring portfolio.

SECTIONS (8):
S1 — KPI (active loans · outstanding KES · repaying · overdue · NPL % ·
    settled this month).
S2 — LOANS TABLE (ref WM-LON- · client · contract type · principal ·
    balance · model · next due · status · recruiter · actions View/Approve/
    Disburse/Restructure/Write-off/Mark-loan-free). ≥10 mocks.
S3 — LOAN DETAIL DRAWER (tabs: Summary · Amortization · Repayments ·
    Guarantors/Sponsor · Comms · Audit).
S4 — APPROVAL QUEUE (loans pending approval → Approve/Decline(2FA+reason) →
    Disburse(channel SIMULATED) → ledger).
S5 — COLLECTION MONITORING (auto-collection status per loan · STK outcomes ·
    missed payments · grace).
S6 — RESTRUCTURE / WRITE-OFF (wizard: reason · 2FA · audit · admin co-sign
    above threshold).
S7 — MARK-LOAN-FREE (the absolute-power action — clears loan, certifies
    client loan-free; audit + cert).
S8 — PORTFOLIO ANALYTICS (by contract/region/status, NPL trend, recovery
    rate) + exports.
```

---

### PAGE AD-8: Wallet & Treasury (`/admin/treasury`)

```
PURPOSE: The org wallet pool, virtual accounts, deposits/withdrawals
settlement, reconciliation, partner-bank balances.
STYLE: admin-treasury.css · .page-admin-treasury · fadeSlideUp · count-up ·
os-spin on settlement jobs.

SECTIONS (8):
S1 — TREASURY STATE (org wallet pool · partner-bank balance · virtual
    accounts count + total held · pending settlements · float).
S2 — KPI (deposits today · withdrawals today · transfers · reconciliation
    status · float utilization).
S3 — SETTLEMENT QUEUE (pending deposits/withdrawals/transfers → settle/
    reject; SIMULATED channel outcomes).
S4 — VIRTUAL ACCOUNTS LEDGER (per-account balance + activity; partner-bank
    sync status).
S5 — RECONCILIATION (internal ledger vs partner-bank vs M-Pesa statements;
    exceptions + resolve; SYNCED/DRIFT/STALE).
S6 — FLOAT & LIQUIDITY (available vs committed; disbursement capacity;
    low-float alerts).
S7 — COMMISSION PAYOUT RUN (batch settle recruiter commissions → AD-10).
S8 — AUDIT + treasury reports + exports.
```

---

### PAGE AD-9: SOS Operations (`/admin/sos`)

```
PURPOSE: SOS incident command — active incidents, agent dispatch,
repatriation coordination, comms fanout, fund claims.
STYLE: admin-sos.css · .page-admin-sos · --brand-sos crimson · wm-pulse on
active · fadeSlideUp.

SECTIONS (8):
S1 — SOS STATE (active incidents · by severity · by country · agents
    available · avg response time).
S2 — ACTIVE INCIDENTS BOARD (cards: ref · client · country · category ·
    severity · agent · status timeline (triggered→ack→dispatched→extracting
    →repatriated→resolved) · ETA · "Command →").
S3 — INCIDENT COMMAND DRAWER (tabs: Overview · Agent · Comms · Logistics ·
    Fund · Audit): agent assignment, live comms thread, transport logistics,
    SOS fund claim, audit.
S4 — AGENT ROSTER (field agents by region/country · status · active case
    count · dispatch).
S5 — REPATRIATION LOGISTICS (transport bookings · pickup points ·
    destinations · safe-house · embassy/consulate contacts).
S6 — SOS FUND CLAIMS (per incident: amount disbursed from fund · covered
    items · fund balance after → AD finance/F-11).
S7 — POST-INCIDENT REPORT (resolution report · client follow-up · lessons).
S8 — AUDIT + 24/7 line dashboard.
```

---

### PAGE AD-10: Recruiters / Ground Teams (`/admin/recruiters`)

```
PURPOSE: Manage recruiters — performance, commissions (500 KES/head OR
monthly recurring), payouts, referrals (50 KES per active client). The
recruitment-team workspace.
STYLE: admin-recruiters.css · .page-admin-recruiters · fadeSlideUp · count-up
· hover-lift.

SECTIONS (8):
S1 — KPI (recruiters active · recruits this month · solid clients ·
    commissions payable · commissions paid · referrals active).
S2 — RECRUITERS TABLE (name · WM-RCT · region · recruits · solid count ·
    commission model (per-head 500 / monthly-recurring) · payable · paid ·
    status · actions View/Edit/Pay/Freeze/Remove). ≥10 mocks.
S3 — RECRUITER DETAIL DRAWER (tabs: Profile · Recruits · Earnings ·
    Referrals · Payouts · Audit).
S4 — COMMISSION ENGINE (per recruiter: model · rate · recruits placed ·
    recurring active clients · projected vs actual earnings · payout
    schedule instant/monthly).
S5 — PAYOUT RUN (batch settle commissions → wallet (R-4) / M-Pesa / bank;
    SIMULATED + ledger).
S6 — REFERRALS LEDGER (50 KES per active client brought by referred
    members; attribution chain).
S7 — PERFORMANCE LEADERBOARD (by region · by placements · by solid-rate).
S8 — AUDIT + clawback on fraud.
```

---

### PAGE AD-11: Teams & RBAC (`/admin/teams`)

```
PURPOSE: Team management + RBAC — super admin grants permissions per
individual. Jobs team, finance team, verification/onboarding team,
recruitment team, SOS ops, compliance.
STYLE: admin-teams.css · .page-admin-teams · fadeSlideUp · accordion.

SECTIONS (8):
S1 — KPI (teams · members · online · roles · pending access requests).
S2 — TEAMS (cards: Jobs · Finance · Verification/Onboarding · Recruitment ·
    SOS Ops · Compliance — each: members · scope · lead).
S3 — TEAM MEMBERS TABLE (name · role · team · scope · permissions summary ·
    status · actions View/Edit-permissions/Suspend/Remove).
S4 — RBAC MATRIX EDITOR (roles × permissions: view clients · edit clients ·
    approve loans · disburse · post jobs · verify applications · dispatch
    SOS · pay commissions · manage contracts · manage team · view audit ·
    export). Hidden-not-disabled enforcement. Changes 2FA.
S5 — PERMISSION GRANT WIZARD (per individual: pick role + scope + fine-grained
    permissions + 2FA + audit).
S6 — 4-EYES RULES (money-touching config: adding payout channel, changing
    caps, write-off, large disbursement — require co-sign).
S7 — ACCESS REQUESTS queue (team members requesting elevated scope).
S8 — AUDIT (every permission change logged).
```

---

### PAGE AD-12: Documents & Compliance (`/admin/compliance`)

```
PURPOSE: Document templates, e-sign, KYC/AML, verification standards,
employer vetting, regulatory compliance.
STYLE: admin-compliance.css · .page-admin-compliance · fadeSlideUp ·
os-spin on e-sign.

SECTIONS (8):
S1 — KPI (templates · e-signs this month · KYC verified · employer vetted ·
    compliance gaps).
S2 — DOCUMENT TEMPLATES (employment contract · repayment contract ·
    endowment agreement · sponsor agreement · recruiter terms · local-cover
    agreement — editor + e-sign template builder).
S3 — E-SIGN CONSOLE (pending signatures queue; bulk send; status; audit hash).
S4 — KYC / AML (verification standards · watchlist screening SIMULATED ·
    clearance-certificate workflow).
S5 — EMPLOYER VETTING (partner employer verification — license, references,
    past placements, terms review).
S6 — REGULATORY (DPA 2019 Kenya · foreign-worker rights · recruiter
    commission disclosure · data residency · consent log).
S7 — RETENTION & AUDIT (document retention policy, access audit, HMAC export).
S8 — COMPLIANCE REPORTS (regulator-ready exports).
```

---

### PAGE AD-13: Communications & Broadcasts (`/admin/comms`)

```
PURPOSE: Mass comms to clients/recruiters/employers + 1:1 + templates.
(Mirrors worker comms but admin-scoped, multi-audience.)
STYLE: admin-comms.css · .page-admin-comms · fadeSlideUp · wm-pulse on
in-flight · wm-row-in on delivery.

SECTIONS (8):
S1 — KPI (sent this month · recipients · delivery rate · pending).
S2 — BROADCAST COMPOSER (audience: all/clients-by-region/recruiters/
    employers/team · channels in-app/SMS/WhatsApp/email · template ·
    merge fields · schedule · cost preview · send → SIMULATED fanout +
    per-recipient receipts).
S3 — BROADCASTS TABLE + DETAIL (recipients/delivery/replies).
S4 — 1:1 with any client/recruiter/employer (thread).
S5 — TEMPLATES library (payment due, doc deadline, SOS advisory, new jobs,
    commission credit).
S6 — CAMPAIGNS (multi-message sequences).
S7 — QUIET HOURS + rate limits + fallback chains.
S8 — DELIVERY PROOFS + audit.
```

---

### PAGE AD-14: Reports & Audit (`/admin/reports`)

```
PURPOSE: Org-wide audit trail + financial/operational reports + exports.
STYLE: admin-reports.css · .page-admin-reports · fadeSlideUp · os-spin on
report jobs.

SECTIONS (8):
S1 — KPI (audit entries · reports generated · exports · compliance reports).
S2 — AUDIT TRAIL (every action across the org: actor · action · entity ·
    before/after · reason · timestamp · IP/UA stub; filters; immutable;
    HMAC export). ≥10 mocks.
S3 — FINANCIAL REPORTS (portfolio · disbursements · repayments · NPL ·
    treasury · commissions · SOS fund) — generate + export.
S4 — OPERATIONAL REPORTS (placements by region/sector · verification SLA ·
    recruiter performance · SOS response time).
S5 — COMPLIANCE/REGULATOR REPORTS (KYC, AML screening, data access, consent).
S6 — RECRUITER PAYOUT REPORTS (per cycle).
S7 — CUSTOM REPORT BUILDER (pick dimensions/metrics/filters → export).
S8 — SCHEDULED REPORTS (daily/weekly/monthly to email).
```

---

### PAGE AD-15: Settings (`/admin/settings`)

```
PURPOSE: Org config — integrations, feature flags, automation/scheduling,
webhooks, retention, appearance.
STYLE: admin-settings.css · .page-admin-settings · fadeSlideUp · accordion.

SECTIONS (8):
S1 — ORG PROFILE (legal entity · license · offices · branding · default
    timezone EAT · default currency).
S2 — INTEGRATIONS & CREDENTIALS (M-Pesa Daraja · Airtel · bank EFT · virtual
    account partner · Africa's Talking · WhatsApp Cloud API · Resend ·
    e-sign · employer feeds — each: status · test(SIMULATED) · credential
    editor (vault) · rotate · revoke. SIMULATED badges.)
S3 — AUTOMATION & SCHEDULING (auto-collection STK on due dates · auto
    verification reminders · statement generation · recruiter payout runs ·
    broadcast digests · scheduler queue viewer + pause-all).
S4 — FEATURE FLAGS (enable_jobs · enable_local_first_cover · enable_advances
    · enable_endowment · enable_sponsored · enable_sos_fund · enable_esign ·
    MAX_LOANS_PER_CLIENT · MAX_ADVANCE_AMOUNT · RECRUITER_PER_HEAD_KES (500)
    · RECRUITER_MONTHLY_RECURRING · REFERRAL_BONUS_KES (50) · SOS_FUND_TIERS).
S5 — RBAC & APPROVAL POLICY (link to AD-11 matrix; 4-eyes rules).
S6 — APPEARANCE & LOCALE (org theme · language EN/SW).
S7 — DATA & PRIVACY (retention policy · export · consent log · DPA).
S8 — WEBHOOKS (inbound docs + outbound + test-fire SIMULATED) + audit.
```

---

## 9. RECRUITER (GROUND EMPLOYEE) DASHBOARD (9 PAGES — 8+ SECTIONS EACH)

> Mount inside `RecruiterShell`: sticky top bar (logo · dashboard switcher · notifications · profile) + navy sidebar (9 items). The recruiter earns 500 KES per placed head (or monthly recurring for all successful users taken abroad) + 50 KES per active client brought by referred members. Payment details submitted once and locked unless admin-change requested. Same deep-linkable overlays, working Actions menus, ≥10 mocks.

---

### PAGE R-1: Onboarding (`/recruiter/onboard`)

```
PURPOSE: Recruiter enrollment — identity, region, payment details (locked
after submit), commission model election.
STYLE: recr-onboard.css · .page-recr-onboard · Stepper md+/sm · draftStore.

SECTIONS (8):
S1 — STEP 1 IDENTITY (names · national ID · DOB · photo · next-of-kin).
S2 — STEP 2 CONTACT & REGION (phone +254 · email · WhatsApp · home county ·
    operating region/counties).
S3 — STEP 3 COMMISSION MODEL ELECTION (per-head 500 KES OR monthly recurring
    for successful abroad placements — explained; pick one; terms link H-8).
S4 — STEP 4 PAYMENT DETAILS (M-Pesa line · bank account · account-name ·
    payment form: instant-on-client-solid OR monthly cycle — SUBMITTED ONCE
    AND LOCKED; "request admin to change" note). Wallet-PIN set.
S5 — STEP 5 RECRUITMENT KIT (how to recruit, materials, pitch, eligibility
    cheatsheet, invite/referral code generation).
S6 — STEP 6 COMPLIANCE (code of conduct · AML awareness · data handling ·
    consent).
S7 — STEP 7 REVIEW & FINISH (summary · commission model · payment locked ·
    referral code WM-REF-… issued).
S8 — POST-ONBOARD → R-2 command center.
```

---

### PAGE R-2: Command Center (`/recruiter`)

```
PURPOSE: Recruiter cockpit — projected + actual earnings, recruits by
status, this-month targets, referrals, alerts.
STYLE: recr-command-center.css · .page-recr-command-center · fadeSlideUp ·
count-up · wm-flash-received on commission credit · os-draw earnings curve.

SECTIONS (8):
S1 — RECRUITER STATE (name · region · commission model · referral code ·
    rank).
S2 — KPI ROW (6): total recruits · solid clients (officially acquired a job)
    · this-month recruits · projected earnings KES · actual earnings KES ·
    referrals active.
S3 — RECRUITS BY STATUS (kanban: new → inactive → pending → active/onboarded
    → solid; counts; click → R-3).
S4 — EARNINGS PANEL (projected vs actual curve os-draw; by recruit status;
    pending payouts; next payout date).
S5 — REFERRALS PANEL (referred members who brought active clients → 50 KES
    each; → R-5).
S6 — TARGETS & QUOTA (monthly target · progress ring · bonus tiers).
S7 — ALERTS (recruit needs follow-up · client turned solid → commission
    credit wm-flash-received · payment details rejected).
S8 — QUICK ACTIONS (Add recruit → R-3 wizard · Refer someone → R-5 · View
    wallet → R-4).
```

---

### PAGE R-3: Recruits (`/recruiter/recruits`)

```
PURPOSE: The recruiter's recruited users — fill details briefly per recruit;
status stays pending until the client signs up, becomes active, officially
acquires a job (solid). Statuses: new · inactive · pending · active/
onboarded · solid.
STYLE: recr-recruits.css · .page-recr-recruits · fadeSlideUp · wm-row-in on
new recruit · wm-flash on status advance.

SECTIONS (8):
S1 — KPI (total recruits · new · inactive · pending · active · solid ·
    conversion rate).
S2 — FILTER BAR (status · region · sector-interest · date · search).
S3 — RECRUITS TABLE (name · WM-LEAD · phone(masked) · region · status chip
    (new/inactive/pending/active/onboarded/solid) · recruited-at ·
    commissioned? · commission KES · actions View/Edit/Follow-up/Refer-to-
    signup). ≥10 mocks across statuses.
S4 — ADD RECRUIT WIZARD (brief details: name · phone · region · sector
    interest · target region · consent · submit → status new + invite link/
    code sent → "pending" until client signs up).
S5 — RECRUIT DETAIL DRAWER (tabs: Profile · Status Trail · Commission ·
    Comms · Audit): status trail (new→…→solid with timestamps), commission
    tied to status (solid = commission credit), comms with the recruit.
S6 — FOLLOW-UPS (scheduled calls/messages to inactive/pending recruits;
    reminders).
S7 — STATUS LEGEND (what each status means + how it advances — new=just
    added, inactive=no signup, pending=signup started, active=signed up &
    using services, onboarded=contracted, solid=officially acquired a job).
S8 — EXPORT + audit.
```

---

### PAGE R-4: Payment Wallet (`/recruiter/wallet`)

```
PURPOSE: The recruiter's earnings wallet — projected + actual earnings
(projected for inactive clients), payment details (locked), payment form,
payouts, transactions.
STYLE: recr-wallet.css · .page-recr-wallet · fadeSlideUp · count-up ·
wm-flash-received on payout · os-draw earnings curve.

SECTIONS (8):
S1 — WALLET CARD (balance KES · pending payouts · projected earnings KES
    for inactive clients · wallet ID).
S2 — PAYMENT DETAILS (locked: M-Pesa line · bank · account-name · payment
    form (instant-on-solid OR monthly) · "Request admin to change →" R-9).
S3 — EARNINGS BREAKDOWN (per-head 500 KES × solid clients + monthly recurring
    × abroad-active + referral 50 KES × referred-active-clients; per-line).
S4 — PROJECTED vs ACTUAL (projected = expected from pending/active recruits;
    actual = credited; curve os-draw).
S5 — PAYOUTS TABLE (date · amount · model · channel · ref · status ·
    receipt). ≥10 mocks.
S6 — COMMISSION CREDITS (each time a recruit turns solid → 500 KES credit
    wm-flash-received; recurring monthly credits for abroad clients).
S7 — WITHDRAW (to M-Pesa/bank — wallet-PIN + 2FA; SIMULATED).
S8 — TAX / statements (recruiter tax export stub; → support).
```

---

### PAGE R-5: Referrals (`/recruiter/referrals`)

```
PURPOSE: Refer someone else to work for WORKMO (as a recruiter); earn 50 KES
for every active client the referred member brings.
STYLE: recr-referrals.css · .page-recr-referrals · fadeSlideUp · hover-lift.

SECTIONS (8):
S1 — HEADER + REFERRAL CODE (WM-REF-… · copy · share WhatsApp/SMS deep link
    · QR).
S2 — KPI (referred recruiters · active · clients they brought · referral
    earnings).
S3 — REFER SOMEONE WIZARD (name · phone · region · send invite → SIMULATED).
S4 — REFERRED RECRUITERS TABLE (name · status · recruits they brought ·
    active clients · 50 KES credits · total earned · actions View).
S5 — REFERRAL EARNINGS LEDGER (per active client brought by a referred
    member → 50 KES credit; date · client · referred-by · amount · ref).
S6 — REFERRAL CHAIN visualization (you → referred recruiters → their
    clients).
S7 — RULES (50 KES per active client the referred member brings; recurring
    while client active; clawback on fraud).
S8 — PAYOUTS (referral earnings → wallet R-4) + audit.
```

---

### PAGE R-6: Records & Logs (`/recruiter/logs`)

```
PURPOSE: The recruiter's full activity trail — recruits added, status
changes, follow-ups, commissions, payouts, comms.
STYLE: recr-logs.css · .page-recr-logs · fadeSlideUp · os-draw timeline.

SECTIONS (8):
S1 — HEADER + FILTER (type · recruit · date · status-change).
S2 — VERTICAL TIMELINE (recruit added → status changes → commission credits
    → payouts → comms).
S3 — STATUS-CHANGE LOG (each recruit's status trail with timestamps).
S4 — COMMISSION LOG (every credit: recruit · trigger (solid/recurring/
    referral) · amount · date).
S5 — PAYOUT LOG (every payout).
S6 — COMMS LOG (messages sent to recruits).
S7 — FOLLOW-UP LOG (scheduled + completed follow-ups).
S8 — EXPORT + audit.
```

---

### PAGE R-7: Communications (`/recruiter/communications`)

```
PURPOSE: Recruiter comms — with recruits (follow-up), with WORKMO
support/finance, broadcasts received.
STYLE: recr-communications.css · .page-recr-communications · fadeSlideUp ·
wm-pulse on unread.

SECTIONS (8):
S1 — HEADER + COMPOSE.
S2 — THREADS (recruits · WORKMO support · finance · broadcast inbox).
S3 — THREAD VIEW (bubbles · channel · attachments · quick replies).
S4 — BROADCASTS (commission credit notices · policy updates · new jobs to
    pitch).
S5 — QUICK ACTIONS ("Follow up with a recruit" · "Ask finance about payout"
    · "Get recruitment materials").
S6 — TEMPLATES (recruit pitch SMS/WhatsApp, follow-up, invite).
S7 — CHANNEL PREFERENCE.
S8 — ARCHIVED + search.
```

---

### PAGE R-8: Support (`/recruiter/support`)

```
PURPOSE: Recruiter help center + tickets + guides.
STYLE: recr-support.css · .page-recr-support · fadeSlideUp.

SECTIONS (8):
S1 — HEADER + quick topics (Recruits & Status · Earnings & Payouts ·
    Referrals · Payment-details change · Materials).
S2 — TICKET FORM.
S3 — MY TICKETS table.
S4 — FAQ (recruiter-scoped accordion).
S5 — GUIDES (how to recruit, how status advances to solid, how commissions
    credit, how to change locked payment details).
S6 — LIVE CHAT (→ R-7 thread).
S7 — REQUEST PAYMENT-DETAILS CHANGE (form → admin queue; reason; OTP).
S8 — ESCALATION.
```

---

### PAGE R-9: Account & Settings (`/recruiter/settings`)

```
PURPOSE: Recruiter profile, security, comms prefs, payment-details change
request, data.
STYLE: recr-settings.css · .page-recr-settings · fadeSlideUp · accordion.

SECTIONS (8):
S1 — PROFILE (names · preferred name · photo · region · operating counties).
S2 — SECURITY (password · 2FA · wallet-PIN · sessions · login alerts).
S3 — PAYMENT DETAILS (LOCKED display + "Request change →" wizard to admin
    — R-8 S7; reason; OTP; admin approves).
S4 — COMMISSION MODEL (current; request change → admin).
S5 — COMMUNICATION CHANNELS + NOTIFICATIONS prefs.
S6 — APPEARANCE (light/dark/density).
S7 — DATA & PRIVACY (export · consent · DPA · delete-account multi-step).
S8 — DANGER ZONE (freeze account request · close) + audit.
```
---

## 10. SHARED COMPONENTS

```
Located at src/styles/components/*.css — loaded once at app root, identical
on every page. All built on Bootstrap 5.3.x + Bootstrap Icons + Framer Motion.

COMPONENT INVENTORY:
├── StatCard              — KPI card (label, value, delta, icon; flash variants)
├── DashboardSwitcher     — top-bar switcher (Jobs/Finance/Recruiter/Admin)
├── RegionBadge           — job-region chip (--region-* palette)
├── SectorBadge           — job-sector chip (--sector-* palette)
├── ContractBadge         — contract-type chip (--contract-* palette)
├── AppStatusChip         — application state chip (--app-* palette)
├── LeadStatusChip        — recruit-lead status chip (--lead-* palette)
├── StatusChip            — generic tx/loan/doc status
├── MemberAvatar          — initials/photo avatar + role ring
├── MoneyBadge            — KES amount cell (mono, tabular, colored)
├── ProgressRing          — SVG ring (repayment %, SOS fund, recruiter quota)
├── OTPInput              — 6-digit split (auto-advance, paste)
├── WalletPinPad          — 4-digit wallet PIN pad (big buttons)
├── AmountInput           — KES amount (ceiling hints + live validation)
├── PhoneInput            — Kenyan +254 aware, E.164
├── BankPicker            — Kenyan bank select with known paybills
├── ChannelSelector       — in-app/SMS/WhatsApp/email multi + cost preview
├── Stepper               — wizard steps (onboarding 8-step, loan 6-step, …)
├── Drawer                — offcanvas-end (lg+) / full-screen modal (sm)
├── DataTable             — TanStack Table + Bootstrap styling + responsive
│                          collapse + sticky header + row actions
├── FilterBar             — reusable filter chips + search
├── ActionsMenu           — per-row dropdown (only working items; guidance
│                          note where capability-gated; never dead/disabled)
├── ConfirmDialog         — confirm with optional reason + 2FA gate
├── ApprovalGate          — admin/4-eyes inline approve (2FA optional)
├── ChangeRequestWizard   — admin-gated mobile/bank/PIN change request flow
├── ESignPad               — signature pad + hash + timestamp (SIMULATED)
├── CoverageMatrix        — contract × line-item ✓/✗/partial grid
├── AmortizationTable     — loan/advance schedule (period/principal/interest/
│                          instalment/balance) + curve
├── RepaymentModelPicker  — fixed/PAYG/lump-sum cards with live compute
├── VirtualAccountCard    — masked account + reveal + copy + QR
├── JobBagBar             — saved-jobs sidebar/drawer with "pick contract →"
├── ApplicationTracker    — horizontal state-machine stepper
├── RequirementsChecklist — abroad docs checklist (region-aware)
├── SosButton             — top-bar + page SOS trigger (always on top --z-sos)
├── SosIncidentCard       — active incident with status timeline + agent
├── RecruitKanban         — recruiter leads by status columns
├── CommissionBreakdown   — per-head 500 + recurring + referral 50 ledger
├── EmptyState            — illustration + headline + working CTA
├── Reveal                — scroll-reveal wrapper (.wm-reveal)
├── SimulatedBadge        — "SIMULATED · backend Phase 2" pill on inert
│                          integration surfaces
└── NavySidebar           — the command sidebar for all 4 dashboards
```

---

## 11. STATE MANAGEMENT

```
SERVER STATE (TanStack Query) — query-key conventions (served by
src/services/*.ts; Phase-1 frontend builds may run local mock fallback):
  ["me"]                                  — current member + role + dashboard
  ["members", {filters,page}]             — admin clients / directory
  ["member", id]                          — single member 360°
  ["jobs", {filters}]                     — job listings
  ["job", id]                             — job detail + requirements
  ["jobbag", memberId]                    — saved jobs
  ["applications", {filters}]             — applications
  ["application", id]                     — single application + state trail
  ["contracts"]                           — contract products config
  ["services", {filters}]                 — facilitation services + requests
  ["documents", {filters}]                — document vault
  ["document", id]                        — doc + versions + e-sign + audit
  ["employers", {filters}]                — employer directory
  ["employer", id]
  ["local-jobs", {filters}]
  ["loans", {filters}] · ["loan", id]     — loans + amortization
  ["advances", {filters}] · ["advance", id]
  ["wallet", memberId]                    — wallet + savings + goals
  ["virtual-account", memberId]
  ["transactions", {filters,page}]        — unified records
  ["ledger", {filters,page}]              — double-entry postings
  ["deposits"] · ["withdrawals"] · ["pays"]
  ["statements", {filters}]
  ["sos-fund", memberId] · ["sos-incidents", {filters}]
  ["linked-accounts", memberId]
  ["recruiters", {filters}] · ["recruiter", id]
  ["recruits", {filters}] · ["recruit", id]
  ["commissions", {recruiterId}] · ["referrals", {recruiterId}]
  ["teams"] · ["team-members"] · ["rbac-matrix"]
  ["audit", {filters}]
  ["broadcasts"] · ["broadcast", id]
  ["notifications", {filters}]
  ["settings", section]

INVALIDATION STRATEGY:
  application mutation → invalidate ["applications"], ["application",id],
    ["member",clientId], ["timeline"]
  loan/advance mutation → invalidate respective + ["transactions"],
    ["ledger"], ["wallet"], ["virtual-account"], ["me"]
  repayment received → invalidate ["loan",id], ["transactions"], ["ledger"],
    ["wallet"], flash row
  document e-sign → invalidate ["documents"], ["document",id],
    ["application",id]
  recruit status → solid → invalidate ["recruits"], ["commissions"],
    ["wallet",recruiterId] + flash-received
  admin status action (lock/freeze/mark-complete/mark-loan-free) →
    invalidate ["members"], ["member",id], ["audit"]

LIVE STATE (Socket.IO in Phase 2; Phase-1 local simulators):
  application:state        — state-machine pushes (flash row)
  transaction:posted       — new ledger entry (flash-posted/received)
  wallet:credit            — balance update (flash-received)
  sos:incident             — incident status push (pulse)
  recruit:status           — lead status change (flash + commission credit)
  commission:credit        — recruiter earnings credit (flash-received)
  broadcast:delivery       — per-recipient receipts stream (row-in)
  alert:new                — notifications + toasts

CLIENT STATE (Zustand, minimal):
  uiStore        — sidebar, theme, density, drawer stack, active modal
  contextStore   — ACTIVE DASHBOARD (Jobs/Finance/Recruiter/Admin) + role +
                   active worker/recruiter scope (for admins) — persisted
                   per user, consumed by the dashboard switcher + every page
  draftStore     — in-progress application/loan/broadcast/recruit drafts
                   survive route changes (localStorage)
  sosStore       — active SOS incident state (broadcast across tabs via
                   BroadcastChannel in Phase 1)

IDEMPOTENCY: every mutating call → UUID idempotency key → Redis SETNX
(10min TTL) → duplicate submissions return the original result (no double
disbursements).
```

---

## 12. DATA SCHEMA

> TypeScript types in `src/data/*.ts` + `src/types/*.ts`. Phase 2 → Prisma models 1:1; mock files become seed data. Every page reads/writes through `src/services/*.ts`.

```
Member {
  id: string;                 // WM-MBR-00001
  fullName; preferredName; gender; dob; nationalId?: string; passportNo?: string;
  phone (E.164); email?; whatsappCapable?;
  homeCounty; homeSubCounty?; currentAddress?;
  role: "worker"|"recruiter"|"admin"|"super-admin"|"team-jobs"|"team-finance"|
        "team-verification"|"team-recruitment"|"team-sos"|"team-compliance";
  dashboardDefault: "jobs"|"finance"|"recruiter"|"admin";
  applicationIds?: string[]; walletId?: string; virtualAccountId?: string;
  recruiterId?: string;        // who recruited this member
  referredByRecruiterId?: string;
  walletPinHash?; twoFactorEnabled; status: "active"|"locked"|"frozen"|
        "completed"|"loan-free";
  createdAt;
}

Job {
  id: string;                 // WM-JOB-0001
  title; sector: Sector; region: Region; country; employerId;
  salaryNative; salaryKes; contractEligible: ContractType[];
  requirements: Requirement[];  // region-aware abroad checklist
  closingDate (EAT); status: "draft"|"published"|"closed";
  matchScoreFor?: (member) => number;
}

JobBag { memberId; jobIds: string[]; }   // saved jobs

Contract {
  id: "total-cover"|"half-half"|"customizable"|"user-covers-all"|"sponsored"|
      "endowment"|"local-first";
  type: ContractType; label; colorVar;
  coverage: Record<LineItem, "workmo"|"worker"|"sponsor"|"split"|"none">;
  ratesPct?; feesKes?; repaymentDefaults; eligibility;
}
LineItem = "passport"|"medical"|"visa"|"offer-letter"|"air-ticket"|"training"|
           "accommodation"|"transport"|"processing-fee";

Application {
  id: string;                 // WM-APP-2025-00123
  memberId; jobId; contractType: ContractType;
  coverageBreakdown: { lineItem; costKes; coveredBy; workerOwesNow }[];
  workerPaidUpfrontKes; workmoFinancedKes;
  state: "saved"|"contracted"|"applied"|"verifying"|"approved"|"secured"|
         "abroad"|"working"|"repaying"|"completed"|"rejected"|"frozen";
  stateTrail: { state; at (EAT); actor }[];
  requirementsStatus: Record<Requirement, "have"|"uploading"|"missing"|"na">;
  verificationFactors?: { factor; status; evidence }[]; // local-cover/sponsored
  recruiterId?; loanId?; createdAt;
}

Loan {
  id: string;                 // WM-LON-2025-00123
  memberId; applicationId?; contractType;
  principalKes; interestPct; totalRepayableKes; disbursedAt;
  repaymentModel: "fixed"|"payg"|"lump"; termMonths?; paygPct?;
  instalmentKes; nextInstalmentAt (EAT); balanceKes; repaidKes;
  amortization: AmortRow[]; status: "applied"|"approved"|"disbursed"|
                "repaying"|"settled"|"overdue"|"written-off";
  disbursementChannel; disbursementRef?; ledgerRef;
}
AmortRow { period; date; principalKes; interestKes; instalmentKes; balanceKes;
           status:"due"|"paid"|"overdue"; }

Advance { id; memberId; product; amountKes; termMonths; instalmentKes;
          nextDue; balanceKes; status; channel; ref WM-ADV-…; ledgerRef; }

Wallet { id; memberId; balanceKes; savingsBalanceKes; savingsGoals: {name;
         targetKes; currentKes}[]; limits; }
VirtualAccount { id; memberId; bankName; accountName; accountNo (masked);
                 sortCode; currencyKes; balanceKes; }
LinkedAccount { id; memberId; type:"bank"|"mpesa"|"airtel"|"wallet"; label;
                maskedNumber; verified; defaultPayout; defaultRepayment; }

Transaction {
  id; date (EAT); type: FinanceType; ref; counterparty;
  amountKes; channel; status; balanceAfterKes; sourceRef; ledgerRef; note?;
}
LedgerEntry { id; date; entryType: FinanceType; debitAccount; creditAccount;
              amountKes; sourceRef; balanceAfterPerAccount; }

SosFund { memberId; balanceKes; contributionKes; cadence; nextContributionAt;
          coverageTier; }
SosIncident { id; memberId; category; country; severity; status; agentId?;
              timeline: { state; at }[]; commsThreadId; fundClaimKes?; }

Recruiter { id; memberId; region; commissionModel:"per-head"|"recurring";
            perHeadKes (500); recurringKes; paymentDetails (locked);
            paymentForm:"instant"|"monthly"; referralCode WM-REF-…; status; }
RecruitLead { id; recruiterId; name; phone; region; status:"new"|"inactive"|
              "pending"|"active"|"onboarded"|"solid"; recruitedAt;
              commissioned; commissionKes; memberId?; }
Commission { id; recruiterId; recruitId; trigger:"solid"|"recurring"|"referral";
             amountKes; date; ref WM-COM-…; status; }
Referral { id; recruiterId; referredRecruiterId; activeClientsBrought;
           earningsKes; }

Document { id; memberId; name; type:DocType; source:"worker"|"workmo";
           applicationId?; status:"missing"|"draft"|"uploaded"|"verifying"|
           "verified"|"signed"|"expired"; expiry?; versions; eSignHash?;
           audit; }
DocType = "passport"|"medical"|"visa"|"offer-letter"|"employment-contract"|
          "repayment-contract"|"certificate"|"id"|"endowment-agreement"|
          "sponsor-agreement"|"clearance"|"other";

Event/Service/Broadcast/Notification/AuditEntry/ChangeRequest shapes mirror
Nalyanya/OStrade patterns (broadcast audience+channels+receipts; change-
request field+reason+OTP+admin approval; audit actor+before/after+reason).

ENUMS:
Region = "gulf"|"europe"|"usa"|"japan"|"canada"|"uk"|"australia"|"local"|"other";
Sector = "domestic"|"construction"|"hospitality"|"healthcare"|"driver"|
         "security"|"factory"|"agriculture"|"it"|"engineering"|"sales"|"teaching";
ContractType = "total-cover"|"half-half"|"customizable"|"user-covers-all"|
               "sponsored"|"endowment"|"local-first";
FinanceType = "repayment"|"disbursement"|"advance"|"deposit"|"withdrawal"|
              "pay"|"sos-contribution"|"sos-claim"|"transfer"|"commission"|
              "refund"|"salary";
Channel = "mpesa"|"airtel"|"bank"|"virtual"|"internal"|"sms"|"whatsapp"|
          "email"|"inapp";

// helpers (src/data/format.ts)
kes(n):string · fmtDate(iso):string (EAT) · relativeTime(iso) ·
maskPhone · maskAccount · memberInitials · regionColorVar · contractColorVar ·
appStateColorVar · leadStateColorVar
```

MOCK DATA FLOOR (≥10 realistic Kenyan records per dataset): root member set
with recruiters + recruits across statuses; 12+ jobs across Gulf/Europe/USA/
Japan/Canada/local + sectors; 10+ applications across the full state machine;
10+ loans (mix models/statuses incl. overdue+settled); 10+ advances; 10+
transactions + ledger entries; 10+ documents (mix types/sources/e-sign); 10+
SOS incidents/fund contributions; 10+ recruits across new→solid; 10+
commissions (per-head/recurring/referral); 10+ broadcasts; 10+ change-
requests; 10+ audit entries. Real Kenyan names (Brian Otieno, Faith Chebet,
Hamza Hassan, Zawadi Mutua, Amani Wanjiku…), real counties (Bungoma/Kakamega/
Nairobi/Trans-Nzoia/Mombasa/Kisumu/Eldoret), real banks+paybills, real M-Pesa
refs, +254 phones, KES via kes(), EAT dates. No lorem ipsum, ever.
```

---

## 13. JOBS & APPLICATIONS ENGINE

```
JOBS SERVICE: list/filter/match (match score = onboarding profile × job reqs),
  save-to-JobBag, view detail, apply.
REQUIREMENTS CHECKLIST: region-aware — Gulf adds IQAMA + Gulf medical +
  Arabic bio-data; USA adds DS-160 + visa interview; Japan adds COE; Europe
  adds Schengen visa + insurance; Canada adds LMES/work permit; all add
  passport, police clearance, medical fitness, offer letter, air ticket.
  Worker's status per requirement (have/uploading/missing/na) drives the
  apply wizard and the documents pipeline.
APPLICATION STATE MACHINE: saved → contracted → applied → verifying →
  approved → secured → abroad → working → repaying → completed (with
  rejected/frozen branches). Every transition audit-logged + notified.
  The synchronized save→contract flow: JobBag save → J-5 contract choose →
  coverage computed → apply → verification queue (AD-4) → approve → finance.
```

---

## 14. FINANCE ENGINE

```
THE ONE LEDGER: double-entry posting for every money movement (loan
  disbursement, repayment, advance, deposit, withdrawal, pay, commission,
  SOS contribution/claim, transfer, refund). Imbalance alarm if debits≠credits.
LOANS: createApplication→approve(2FA)→disburse(channel, ledger credit to
  wallet/virtual/M-Pesa, debit capital)→repaying→repay(earliest overdue then
  current, ledger, progress ring)→settled/mark-loan-free.
  Repayment models: FIXED (reducing balance, term 12/18/24/36) · PAYG (% of
  salary) · LUMP-SUM (early-clear with bonus). Calculator computes
  amortization live; lock model (2FA); restructure (reason+2FA+audit).
ADVANCES: eligibility (salary + history + obligations) → apply → approve →
  disburse → repay in 1–3 months.
WALLET & VIRTUAL ACCOUNT: balance, savings goals (interest mock), transfers
  in/out, wallet-to-wallet, scheduled transfers, whitelists, wallet-PIN.
  Virtual account holds cash, receives salary, supports transfer-out.
SOS FUND: self-enroll, monthly/2-weekly contributions, tiered coverage,
  claims on SOS incident (debit fund, credit repatriation cost).
COMMISSIONS: per-head 500 KES on recruit→solid; recurring monthly for abroad
  active clients; referral 50 KES per active client brought by referred
  members; payout runs batch to recruiter wallet/M-Pesa/bank.
RECONCILIATION: internal ledger vs M-Pesa/bank/virtual statements; exceptions
  + resolve; SYNCED/DRIFT/STALE.
Every finance mutation → audit_trail + ledger entry. Money-touching config
(payout channels, caps, PIN change) requires 2FA + (some) 4-eyes.
```

---

## 15. CONTRACTS ENGINE

```
COVERAGE COMPUTATION (the heart of "what WORKMO covers before the job is
secured"): given (contractType, job, line-item costs) → for each line item
  resolve coveredBy:
   total-cover     → all WORKMO
   half-half       → 50% WORKMO / 50% worker
   customizable    → per worker toggle (worker-selected items = worker, rest WORKMO)
   user-covers-all → all worker
   sponsored       → all sponsor
   endowment       → all WORKMO (free, if qualified)
   local-first     → first-month expenses WORKMO, repay over 3 months
  Outputs: workmoFinancedKes, workerPaidUpfrontKes, sponsorCoveredKes,
  per-line coveredBy + worker-owes-now. Drives J-5 coverage panel + J-6
  financing summary + loan principal.
ELIGIBILITY: total-cover/half-half/customizable/user-covers-all = standard
  KYC; sponsored = sponsor legitimacy verification; endowment = motivation +
  criteria review; local-first = comprehensive-details + legitimacy factors.
TERMS: each contract type has rate/fee, repayment defaults, terms text,
  e-sign templates (employment, repayment, endowment, sponsor, local-cover).
ADMIN CONFIG: AD-5 edits coverage matrix, rates, eligibility, templates
  (2FA + audit); publishes to public /contracts.
```

---

## 16. VERIFICATION, DOCUMENTS & COMPLIANCE ENGINE

```
KYC/AML: national ID / passport verification, watchlist screening (Phase-2
  SIMULATED), clearance-certificate workflow, employer vetting (license,
  references, placements, terms).
DOCUMENTS: upload (OCR-extract preview), version history, expiry tracking,
  e-sign (signature pad + hash + timestamp + signer; SIMULATED Phase 1),
  vault (AES-256 Phase 2), access audit. WORKMO-procured docs (visa stamp,
  offer letter, IQAMA, air ticket) sourced=WORKMO + verified badge.
VERIFICATION FACTORS (per application): identity, references, expense
  legitimacy (local-cover), prior defaults, employer confirmation, sponsor
  legitimacy (sponsored), endowment eligibility (endowment). Each ✓/✗/
  pending; AD-4 verify wizard runs checks → decision.
COMPLIANCE: DPA 2019 Kenya, data residency, consent log, foreign-worker
  rights, recruiter commission disclosure, retention policy (documents 7y,
  audit 7y), HMAC export, regulator-ready reports.
ADMIN-GATED FIELDS: mobile/bank/PIN changes → ChangeRequest (reason + OTP +
  admin approval) → OLD stays active until approved. Prevents silent
  redirect of repayments/disbursements.
```

---

## 17. RBAC & TEAM COMMISSION ENGINE

```
RBAC ROLES (org-scoped):
  Super Admin      — ALL permissions + ALL scope (absolute power: edit/delete/
                     add/remove/onboard/change-figure/correct/rectify/lock/
                     freeze/mark-complete/mark-loan-free).
  Jobs Team        — post/edit/close jobs, employer relations, job feeds.
  Finance Team     — approve/disburse loans/advances, treasury, commissions,
                     reconciliation, write-off (co-sign above threshold).
  Verification/    — verify applications + local-cover + sponsor/endowment,
  Onboarding Team    run state machine, request info.
  Recruitment Team — manage recruiters, commissions, payouts, referrals.
  SOS Ops          — incident command, agent dispatch, repatriation, fund claims.
  Compliance       — KYC/AML, employer vetting, templates, audit, regulator.
  Recruiter        — recruit, referrals, wallet, comms (scoped to own).
  Worker           — own profile (non-money-routing), jobs, applications,
                     wallet, documents, comms.
PERMISSIONS surface only the action buttons allowed — HIDDEN not disabled
  (disabled implies "you might get access"; hidden implies "not your job").
4-EYES / 2FA: payout channel add/change, cap changes, write-off, large
  disbursement, contract config, RBAC matrix, PIN change, mark-loan-free —
  require 2FA; some require co-sign.
COMMISSION ENGINE:
  per-head: 500 KES credited when a recruit's status → solid (officially
    acquired a job).
  recurring: monthly KES for each abroad-active client the recruiter placed.
  referral: 50 KES per active client brought by a referred recruiter
    (recurring while client active).
  payout: instant-on-solid OR monthly cycle (recruiter-elected, locked).
  clawback on fraud. Every credit audit-logged + notified + flash-received.
```

---

## 18. NOTIFICATIONS, SOS & COMMS

```
EVENT × CHANNEL MATRIX (per role): application.state · loan.disbursed ·
  repayment.due/received · advance.approved/disbursed · wallet.credit/debit ·
  document.deadline/signed/expired · sos.contribution.due · sos.incident ·
  commission.credit · broadcast.received · change-request.decided ·
  verification.decision × in-app/SMS/WhatsApp/email/push. Defaults sensible
  (money-in + SOS → in-app + WhatsApp if capable else SMS; SOS → ALL channels).
BROADCASTS: audience picker (all/clients-by-region/recruiters/employers/
  team), channel multi, templates, merge fields, cost preview, schedule,
  quiet hours, SMS/day cap, fallback chain push→SMS, test-send (SIMULATED).
SOS DISPATCH: trigger → incident WM-SOS-… → notifies WORKMO SOS ops +
  assigned agent + emergency contact + (abroad) consulate ref → comms thread
  → repatriation logistics → fund claim → resolved + post-incident report.
  BroadcastChannel syncs active-incident state across tabs in Phase 1.
INBOUND (Phase 2): WhatsApp/SMS replies → threads; outbound now.
```

---

## 19. COMPLETE PAGE INDEX

```
HOME (10):
H-1   /                Landing
H-2   /about           About us
H-3   /company         Company
H-4   /services        Services
H-5   /jobs            Jobs (public board)
H-6   /contracts       Contracts (5+ work-now-pay-later)
H-7   /contact         Contact
H-8   /terms           Terms of service
H-9   /policies        Privacy/refund/repayment/SOS policies
H-10  /sos             SOS / safety explainer

AUTH & ONBOARDING (8):
A-1   /auth/signup              Sign up (basic details + dashboard intent)
A-2   /auth/signin              Sign in
A-3   /auth/onboard             Onboarding wizard (8 STEPS)
A-4   /auth/choose-dashboard    Choose dashboard
A-5   /auth/forgot-password     Forgot password
A-6   /auth/reset-password      Reset password
A-7   /auth/verify-otp          Verify OTP
A-8   /auth/2fa                 2FA + wallet-PIN setup

JOBS & SERVICES DASHBOARD (15) — 8+ SECTIONS EACH:
J-1   /app                Command center
J-2   /app/jobs           Job listings (local + abroad)
J-3   /app/jobs/:id       Job detail & apply (abroad requirements)
J-4   /app/services       Facilitation services
J-5   /app/contracts      Contracts (synchronized save→contract flow)
J-6   /app/status         Application & repayment status (+ models)
J-7   /app/documents      Documents & files (+ e-sign)
J-8   /app/employers      Employers & terms of work
J-9   /app/local-jobs     Local jobs (first-month-cover, 3-mo repay)
J-10  /app/sos            SOS / emergency
J-11  /app/timeline       Timeline & logs (due dates)
J-12  /app/communications Communications
J-13  /app/support        Support
J-14  /app/settings       Settings
J-15  /app/account        Account (admin-gated money-routing)

FINANCIAL DASHBOARD (16) — 8+ SECTIONS EACH:
F-1   /finance                Command center
F-2   /finance/transactions   Transactions & records
F-3   /finance/repayment      Loan repayment plan & calculator
F-4   /finance/account        Virtual bank account
F-5   /finance/advances       Advances & quick loans
F-6   /finance/wallet         Wallet (+ savings)
F-7   /finance/deposits       Deposits
F-8   /finance/withdrawals    Withdrawals
F-9   /finance/pay            Pay (wallet transactions)
F-10  /finance/statements     Statements & records
F-11  /finance/sos-fund       SOS / emergency fund
F-12  /finance/linked         Linked accounts
F-13  /finance/communications Communications
F-14  /finance/notifications  Notifications
F-15  /finance/settings       Settings
F-16  /finance/support        Support

ADMIN DASHBOARD (15) — 8+ SECTIONS EACH:
AD-1  /admin                 Super admin command center
AD-2  /admin/clients         Clients (absolute-power actions)
AD-3  /admin/jobs            Jobs management
AD-4  /admin/applications    Applications & verification
AD-5  /admin/contracts       Contracts management
AD-6  /admin/finance         Finance overview
AD-7  /admin/loans           Loans & repayments
AD-8  /admin/treasury        Wallet & treasury
AD-9  /admin/sos             SOS operations
AD-10 /admin/recruiters      Recruiters / ground teams
AD-11 /admin/teams           Teams & RBAC
AD-12 /admin/compliance      Documents & compliance
AD-13 /admin/comms           Communications & broadcasts
AD-14 /admin/reports         Reports & audit
AD-15 /admin/settings        Settings

RECRUITER DASHBOARD (9) — 8+ SECTIONS EACH:
R-1   /recruiter/onboard        Onboarding
R-2   /recruiter                Command center
R-3   /recruiter/recruits       Users recruited (status machine)
R-4   /recruiter/wallet         Payment wallet (projected + actual)
R-5   /recruiter/referrals      Referrals (50 KES/active client)
R-6   /recruiter/logs           Records & logs
R-7   /recruiter/communications Communications
R-8   /recruiter/support        Support
R-9   /recruiter/settings       Account & settings

TOTAL PAGES: 10 + 8 + 15 + 16 + 15 + 9 = 73
TOTAL STYLESHEETS: 73 page-scoped + 1 app-shell = 74
```

---

## 20. IMPLEMENTATION PHASES

```
PHASE 0 — SCAFFOLD
  • Repo: TanStack Start + Vite + React 19 + Bootstrap 5.3.x + Bootstrap Icons
    (COMPULSORY). tokens.css (trust-blue + opportunity-gold + navy + SOS
    crimson, Sora/Inter, motion tokens), app-shell.css, 4 shells (JobsShell,
    FinanceShell, AdminShell, RecruiterShell), shared MarketingNav + AuthShell.
  • src/services/*.ts service layer + src/data/*.ts mock files + src/types/*.
  • Shared components (§10), Zod schemas, format helpers (kes, fmtDate EAT,
    maskPhone, regionColorVar, contractColorVar, appStateColorVar).
  • Local simulators + BroadcastChannel (SOS active-incident sync).

PHASE 1 — HOME + AUTH (page-by-page per the build prompt)
  • H-1 → H-10 public pages (deep-link to auth/jobs/contracts/sos).
  • A-1..A-8 incl. the 8-step onboarding wizard + choose-dashboard.

PHASE 2 — DASHBOARDS (page-by-page per the dashboard build prompt)
  • Jobs & Services J-1..J-15 (set JobsShell + dashboard switcher in J-1).
  • Financial F-1..F-16.
  • Admin AD-1..AD-15 (RBAC hidden-not-disabled; absolute-power actions).
  • Recruiter R-1..R-9.
  • Each page: 8+ sections, ≥15 overlays (drawers/wizards/multi-step modals/
    confirms/Actions menus/tabs), deep-linkable URLs, ≥10 mock records,
    zero dead ends, SIMULATED integration badges, Elder-Mode-agnostic
    accessibility (large text, high contrast, reduced-motion).

PHASE 3 — BACKEND WIRE-UP (later)
  • Node/Express + PostgreSQL/Prisma + Redis + BullMQ.
  • Swap src/services/*.ts for real REST/socket — signatures unchanged.
  • Wire M-Pesa Daraja, virtual-account partner bank, Africa's Talking SMS,
    WhatsApp Cloud API, Resend, e-sign, employer feeds, SOS dispatch.
  • Real KYC/AML, reconciliation, audit HMAC, DPA 2019 compliance.
  • Auth.js + 2FA + wallet-PIN vault (AES-256-GCM).

PHASE 4 — GROW
  • AI job-matching, in-app video training, recruiter leaderboard gamification,
    multilingual (SW/AR for Gulf workers), PWA offline for abroad check-in,
    deeper employer APIs, SOS agent mobile app.

VERIFICATION PER PAGE (every build):
  1. npm run build + typecheck clean; zero console errors; zero network
     requests in Phase-1/frontend builds.
  2. Route curls 200 at 1440 / 768 / 360px; reduced-motion path verified.
  3. Every <Link to> target exists in routeTree.gen.ts; every drawer/wizard
     deep-links via search params (back closes, reload restores).
  4. 8+ sections per dashboard page; ≥15 overlays all wired; ≥10 realistic
     Kenyan records per dataset; no lorem ipsum; money in kes(); dates EAT.
  5. RBAC: hidden-not-disabled for unauthorized; 2FA/4-eyes on money-touching
     config; admin-gated mobile/bank/PIN change enforced (J-15/F-4).
  6. Every button leads somewhere — no blanks, no placeholders, no dead
     buttons, no loose ends.

## END OF OUTLINE
```
