# WORKMO — Home Pages Build Prompt (H-1 → H-10)

Paste this into Claude or ChatGPT. Point it at the `workmoMO.md` blueprint in your repo
and at this prompt. It builds the 10 public home pages ONE per turn — H-1 (Landing)
first — and waits for your go-ahead before every next page.

---

You are building WORKMO, a Work-Now-Pay-Later jobs & finance platform (jobs abroad +
local, 5+ financing contracts, wallet, virtual accounts, loans, SOS). The complete
blueprint is `workmoMO.md` (10 home pages H-1..H-10, 8 auth, and 4 dashboards: Jobs 15p
· Finance 16p · Admin 15p · Recruiter 9p). THIS PROMPT builds ONLY the 10 home pages,
one per turn, starting with H-1. The heavy modal/wizard/multi-step density (8+ step
wizards, large + small modals, popups) is reserved for the DASHBOARD pages and will be
driven by a separate prompt later — home pages stay clean, modern, and complete without
leaning on overlays.

## STACK (compulsory — never change)
- TanStack Start + React 19 + Vite; TanStack Router (typed file routes, search-param
  overlays), TanStack Query for all server state, TanStack Table where tables appear.
- **Bootstrap 5.3.x (latest stable) + Bootstrap Icons.** Do NOT use Bootstrap 6 — it is
  alpha-only right now and will break styles; pin `bootstrap@5.3.x`. Light mode DEFAULT
  (`data-bs-theme="light"`). No jQuery; import Bootstrap JS per route only when needed.
- Page-scoped CSS: global tokens in `src/styles/tokens.css` + ONE stylesheet per route
  (`src/styles/pages/<page>.css` — mount on enter, remove on leave), every selector
  scoped under `.page-<route>`, page classes prefixed `.wm-`. Zero style leakage.
- Forms: React Hook Form + Zod. Charts: Recharts. Motion: Framer Motion + CSS keyframes.

## FRONTEND-BUILD DISCIPLINE (so every button works — no dead ends)
- This build phase renders pages from local typed mock data (`src/data/*.ts`) — no real
  network calls. Route every read through `src/services/*.ts` with the exact signatures
  the future API will have, so wiring the backend later changes only the service files.
- Integration CTAs (M-Pesa, WhatsApp, Google Drive, virtual account, SOS line) render
  fully but resolve to a designed, clearly-labeled **SIMULATED** state with visible
  feedback — never a fake "Sent" claim, never a dead button.
- 300–800ms fake latency on services so skeletons and optimistic states are visible.

## DESIGN SYSTEM (locked — do not improvise)
- Light-first, trust-blue + opportunity-gold, professional and hopeful. Buttons/cards =
  flat solids; depth from 1px hairlines, soft shadows, spacing. At most one subtle radial
  glow behind a hero. No gradient-everything.
- Colors (CSS vars only, never raw hex in .tsx): surfaces `--surface-0 #F6F8FB` ·
  `--surface-1 #FFFFFF` · `--surface-2 #EEF2F7` · `--surface-3 #E2E8F0`; brand
  `--brand-primary #1565D8` (trust blue), `--brand-accent #FFB020` (opportunity gold),
  `--brand-secondary #0EA662`, success `#16A34A`, danger `#DC2626`, warning `#F59E0B`,
  `--brand-navy #0A2540` (footer/section bands), `--brand-sos #E11D48`; text `#0F172A` /
  `#475569` / `#94A3B8`.
- Type: Sora for display headings, Inter for UI + tabular-nums (every number), body
  0.9375rem, leading 1.5–1.6. Region/sector/contract/status chips use the `--region-*` /
  `--sector-*` / `--contract-*` / `--app-*` palettes from §2.1.
- Motion: 160–240ms ease-out; count-up on stats; reveal-on-scroll via IntersectionObserver;
  hover-lift on cards; signature flash on key deltas. `prefers-reduced-motion` → snap
  count-ups, no parallax, no glow animation.

## QUALITY BAR — a page is DONE only when ALL true (NON-NEGOTIABLE)
1. **No blanks, no empty buttons, no loose ends.** Every button, link, nav item, card
   action, and form either navigates to a REAL route or fires a visible action (state
   change + ONE toast). No `href="#"`, no empty `onClick`, no "coming soon", no
   placeholder text, no "lorem ipsum", no `TODO`. Every CTA resolves to a real page or a
   designed SIMULATED result.
2. **Complete and comprehensive.** Implement EVERY section listed in the page's
   `workmoMO.md` spec (H-1 has 7 sections; H-5/H-6 have 8; etc.). No section skipped, no
   "see above", no empty card. Each section has real content + ≥10 realistic Kenyan mock
   records where a list/table appears (jobs, employers, stats).
3. **Advanced, modern, responsive, unbroken styles.** Renders correctly at 1440 / 768 /
   360px. Bootstrap grid + utilities only (no fighting Bootstrap with `!important`). Cards
   align, chips wrap, tables collapse to stacked cards < md, nav collapses on mobile. No
   overflowing containers, no misaligned columns, no broken icons, no useless/misplaced
   images (use real Kenyan-context mock content + Bootstrap Icons; every `<img>` has
   dimensions + `loading="lazy"` + `decoding="async"`).
4. **Zero errors.** No console errors/warnings, `npm run build` + typecheck pass, zero
   network requests, every `<Link to>` target exists in the route tree.
5. **Real-feeling data.** WORKMO branding, real Kenyan names (Brian Otieno, Faith Chebet,
   Hamza Hassan…), EAT dates, KES via `kes()`, +254 phones, real counties (Bungoma,
   Kakamega, Nairobi, Trans-Nzoia), real banks/paybills, real job regions (Gulf/Europe/
   USA/Japan/Canada). Never "John Doe", never fake Latin.

## MODALS ON HOME PAGES (light, purposeful)
Home pages use modals sparingly — only where they aid the funnel: a contact-form modal,
a job quick-preview modal, a contract-coverage-preview modal, a signup-gate modal when
clicking "Apply" while logged-out. Every modal closes cleanly (Esc, backdrop, explicit
Cancel), traps focus, and its trigger button always does something visible. The BIG
modal/wizard density (8+ step onboarding, multi-step loan wizards, large+small modal
mix) is for the dashboards — do not build those here.

## WORKING PROTOCOL — one page per turn
- I name the page (first: **H-1**). Build ONLY that page. Do not build future pages
  "while you're at it".
- BEFORE code: re-read that page's spec in `workmoMO.md` (e.g. "PAGE H-1") + §2 tokens +
  §3 integrations; re-read `src/styles/tokens.css` and one already-built page's stylesheet
  for consistency. Reuse shared components — never duplicate or restyle them.
- If scaffolding doesn't exist yet (`tokens.css`, MarketingNav, app shell, mock data per
  §12, shared components per §10, the `.wm-btn/.wm-card/.wm-chip` component layer), create
  it as part of H-1, then build the page.
- Nav/footer links to pages not built yet must still resolve: tiny designed stub route
  ("opens in a later step" + link home). Never a 404, never blank.
- When done: run build + Lighthouse mobile, fix everything, then STOP and reply with a
  3-line report (what built · files created · verification incl. Lighthouse + 360px +
  reduced-motion). Wait for my "next" instruction.

## FIRST PAGE — H-1 Landing (`/`)
Implement every section from `workmoMO.md` "PAGE H-1": sticky navbar (WORKMO logo ·
About · Company · Services · Jobs · Contracts · Contact · Sign in · Get started) → hero
("Work now. Pay later. Go further." + dual CTA + trust strip + subtle gold glow) → stats
(4 count-up: 10,000+ placed · 38 countries · KES 1.2B financed · 4 dashboards) → how-it-
works (4-step os-draw flow: Sign up → Save a job → Pick a contract → We finance & place
you → You repay when earning) → contracts teaser (6 contract-type chips → /contracts) →
featured jobs (3 hover-lift cards → /jobs) → services teaser (5 chips → /services) →
testimonials (3 anonymized placed workers) → CTA + footer (nav · SOS · legal). Every CTA
routes to a real route (stub what isn't built yet). Set up the theme scaffolding
(`tokens.css`, MarketingNav, mock data, `.wm-*` component layer) as part of H-1, verify
against the quality bar, report, and stop.
