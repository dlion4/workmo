# WORKMO — TanStack Start app

## Commands

- `npm run dev` — Vite dev server (TanStack Start, SSR)
- `npm run build` — production build → `dist/` (client + server)
- `npm run preview` / `npm start` — serve production build
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint flat config
- `npm run api:registry` — regenerate `src/server/api-registry.ts` after adding/removing `src/server/api/**/route.ts` files

## Architecture

- File-based routes in `src/routes/` (TanStack Router + Start). `src/routeTree.gen.ts` is auto-generated — never edit.
- `src/router.tsx` — router factory; holds the per-request `QueryClient` in router context. `setupRouterSsrQueryIntegration` dehydrates loader-prefetched queries into SSR HTML.
- Route `loader`s call `context.queryClient.ensureQueryData(...)` with the same query keys the client hooks in `src/services/hooks.ts` use — data + code arrive in parallel.
- `src/services/*.ts` — isomorphic service layer (Phase-1 local mocks). Shared by route loaders, client hooks, and API handlers.
- `src/server/api/**/route.ts` — API handlers (standard `Request`/`Response`, no Next imports). Dispatched via `src/routes/api/$.ts` splat server route + `src/server/api-registry.ts` (auto-generated).
- `src/compat/` — shims keeping old `next/link`, `next/navigation`, `next/dynamic` import sites working (`link.tsx`, `navigation.ts`, `dynamic.tsx`, `pg-stub.ts`). Replace with native TanStack APIs incrementally.
- `src/*-dashboard/router.tsx` — per-app navigation adapters still used by the admin/finance/recruiter sub-apps.

## Perf notes

- Router: `defaultPreload: "intent"`, `defaultPreloadStaleTime: 30s`, `defaultPendingMs: 200`, `defaultViewTransition: true`.
- Query cache persists to localStorage (`workmo-rq-cache`) — whitelisted public keys only (landing/jobs/employers/contracts/services/testimonials/about/company/contact/terms/sos). Never persist auth/wallet/SOS/member data.
- `pg` is aliased to `src/compat/pg-stub.ts` in the client build only (`vite.config.ts` → `pgClientStub` plugin); server builds use real `pg`.
- Entry chunk (~860KB) is mostly react-dom + Start serializer + isomorphic services/mock data — the floor without moving services behind server functions.
- Global CSS (~1.4MB, Bootstrap + bootstrap-icons + app styles) is intentionally kept for design fidelity.
