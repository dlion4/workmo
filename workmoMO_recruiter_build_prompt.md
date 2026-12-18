# WORKMO — Recruiter Dashboard Build Prompt (R-1 → R-9)

Paste into Claude **after** `workmoMO_build_prompt.md` (theme scaffolding exists). Builds
the 9 recruiter (ground employee) pages one per turn, starting with R-1. Blueprint:
`workmoMO.md` §9. Brief, precise, complete.

## STACK (compulsory)
- TanStack Start + React 19 + Vite; TanStack Router (typed routes, search-param
  overlays), TanStack Query, TanStack Table. **Bootstrap 5.3.x (latest stable) +
  Bootstrap Icons** — no Bootstrap 6 (alpha breaks styles). No jQuery.
- Page-scoped CSS: tokens in `src/styles/tokens.css` + ONE stylesheet per route under
  `.page-<route>`, classes prefixed `.wm-`. Reuse `RecruiterShell` (navy sidebar, 9
  items), shared components (§10): `Drawer`, `Stepper`, `WalletPinPad`, `OTPInput`,
  `DataTable`, `ActionsMenu`, `ConfirmDialog`, `LeadStatusChip`, `CommissionBreakdown`,
  `ProgressRing`, `MoneyBadge`, `EmptyState` — never rebuild them.

## FRONTEND DISCIPLINE
- Pages render from local mock data via `src/services/*.ts` (no network). Integration
  submits (M-Pesa payout, SMS/WhatsApp) resolve to a designed **SIMULATED** state — never
  a dead button, never a fake "Sent". 300–800ms fake latency for skeletons.

## QUALITY BAR (non-negotiable)
1. **No blanks, no empty buttons, no placeholders.** Every control navigates to a real
   route or fires a visible action (state change + ONE toast). Every modal closes cleanly
   (Esc/backdrop/Cancel) and its trigger always does something visible.
2. **Complete:** implement ALL 8 sections of each page's `workmoMO.md` spec. ≥10
   realistic mock records per dataset (recruits across all statuses, commissions,
   payouts, referrals). Real Kenyan names, KES via `kes()`, EAT dates, +254 phones.
3. **Advanced, modern, responsive, unbroken styles:** correct at 1440/768/360px, Bootstrap
   grid only, tables collapse to cards < md, no overflow/misalignment/broken icons.
4. **Zero errors:** build + typecheck pass, no console errors, every `<Link to>` exists.

## OVERLAY DENSITY (per page)
Every page ships ≥12 overlays: detail drawers (tabs), multi-step wizards, confirm modals
(reason where noted), per-row Actions menus, tabs/mini-tabs. **R-1 onboarding is an 8-step
wizard**; most other wizards are 2–4 steps. Large modal for wizards/detail, small modal
for confirms/quick actions. Deep-linkable: opening a drawer/wizard writes to the URL
(`/recruiter/recruits?lead=WM-LEAD-0007`, `/recruiter/wallet?withdraw=1`) — back closes,
reload restores, shareable.

## DOMAIN SPINE (apply everywhere)
- **Recruit status machine:** new → inactive → pending → active/onboarded → solid
  (solid = client officially acquired a job). Status advances are admin/system events;
  the recruiter sees + follows up, never edits state directly.
- **Commissions:** 500 KES credited when a recruit turns **solid** (flash-received);
  monthly recurring KES for abroad-active clients; **50 KES referral** per active client
  brought by referred members. Payout form: instant-on-solid OR monthly (recruiter
  elected, locked).
- **Payment details are LOCKED** after R-1 submit — changes only via "Request admin →"
  wizard (reason + OTP → admin queue, R-8/R-9).
- Projected vs actual earnings everywhere money appears (projected = pending/active
  recruits; actual = credited).

## THE 9 PAGES (one line each — full spec in `workmoMO.md` §9)
- **R-1** `/recruiter/onboard` — 8-step wizard: identity · contact/region · commission
  model (500/head OR monthly) · payment details (LOCKED on submit) · recruitment kit ·
  compliance · review · finish.
- **R-2** `/recruiter` — command center: KPIs (recruits, solid, projected/actual KES) ·
  recruits-by-status kanban · earnings curve · referrals panel · targets/quota ring ·
  alerts · quick actions.
- **R-3** `/recruiter/recruits` — recruits table (all statuses) · ADD-RECRUIT wizard ·
  recruit detail drawer (profile/status-trail/commission/comms/audit) · follow-ups ·
  status legend · export.
- **R-4** `/recruiter/wallet` — wallet card · LOCKED payment details · commission
  breakdown (per-head + recurring + referral) · projected vs actual curve · payouts
  table · withdraw wizard (wallet-PIN+2FA, SIMULATED) · tax stub.
- **R-5** `/recruiter/referrals` — referral code (copy/WhatsApp/QR) · refer-someone
  wizard · referred-recruiters table · 50-KES earnings ledger · referral chain viz ·
  rules · payouts.
- **R-6** `/recruiter/logs` — vertical timeline · status-change log · commission log ·
  payout log · comms log · follow-up log · export.
- **R-7** `/recruiter/communications` — threads (recruits/support/finance) · compose ·
  broadcasts inbox · templates (pitch/follow-up/invite) · channel prefs · search.
- **R-8** `/recruiter/support` — ticket form · my tickets · FAQ · guides · live chat ·
  **payment-details change request wizard** · escalation.
- **R-9** `/recruiter/settings` — profile · security (2FA/wallet-PIN) · LOCKED payment
  display + change request · commission model change request · comms prefs · appearance ·
  data/privacy · danger zone.

## WORKING PROTOCOL — one page per turn
- I name the page (first: **R-1**). Build ONLY that page.
- BEFORE code: re-read that page's spec in `workmoMO.md` §9 + §2 tokens; re-read
  `tokens.css`, `RecruiterShell`, and one built page for consistency.
- Links to pages not built yet resolve to designed stubs — never 404, never blank.
- When done: build + typecheck + Lighthouse mobile, fix everything, STOP, reply with a
  3-line report (built · files · verification incl. 360px + reduced-motion). Wait for
  "next".

## FIRST PAGE — R-1 Onboarding (`/recruiter/onboard`)
The 8-step Stepper wizard (horizontal md+, vertical sm, draft persisted in draftStore):
identity → contact/region → commission model election → payment details (locked after
submit, with the lock warning) → recruitment kit (materials, pitch, invite-code
generation WM-REF-…) → compliance consents → review & finish → route to R-2. Every step
Zod-validated; back/next never loses data; "Save and continue later" works. Verify,
report, stop.
