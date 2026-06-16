# CogGuard — Cognitive Cyber Defense System

A university research prototype that improves password manager security by coupling Argon2id/AES-256-GCM encryption with real-time cognitive load estimation. The system detects user fatigue via behavioral biometrics and adaptively gates autofill decisions — blocking high-risk credential fills when the user is most susceptible to phishing.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied to `/api`)
- `pnpm --filter @workspace/cogguard run dev` — run the frontend (port 23290, proxied to `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5, Pino logging
- DB: PostgreSQL + Drizzle ORM
- Crypto: `argon2` (native), Node.js `crypto` (AES-256-GCM)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → TanStack Query hooks)
- Frontend: React 18 + Vite 7, Wouter, Tailwind CSS v4, shadcn/ui
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/lib/crypto.ts` — Argon2id + AES-256-GCM implementation
- `artifacts/api-server/src/lib/siteClassifier.ts` — 7-feature risk classifier with SHAP attribution
- `artifacts/api-server/src/lib/cognitiveEstimator.ts` — z-score behavioral baseline estimator
- `artifacts/api-server/src/lib/decisionMatrix.ts` — 3×4 decision matrix (Allow/Warn/Block/Queue)
- `artifacts/api-server/src/routes/` — vault, analysis, cognitive, decision, stats route handlers
- `lib/api-spec/openapi.yaml` — OpenAPI 3.1 contract (source of truth for all endpoints)
- `lib/db/src/schema.ts` — Drizzle ORM schema (credentials, site_analyses, behavior_samples, etc.)
- `artifacts/cogguard/src/pages/` — dashboard, vault, analyze, cognitive, decision, unlock pages
- `report/cogguard_report.tex` — LaTeX research report with full bibliography
- `README.md` — project documentation with crypto design, algorithm details, and demo script

## Architecture decisions

- Cognitive state (Fresh/Routine/Fatigued) is estimated via z-score deviation from a rolling 20-sample behavioral baseline — no ML model required, fully local
- Decision matrix is a static 3×4 lookup (state × risk tier) producing Allow/Warn/Block/Queue — simple enough to reason about formally
- Master password never stored: Argon2id (64 MiB, 3 iterations) derives the AES-256-GCM key per-request, key held only in process memory
- `Queue` action (Fatigued + Critical risk) defers autofill to a later session — novel contribution vs. blocking
- Wouter router: use `useLocation()` with a conditional rather than nested `<Route path="/">` since wouter v3 matches exactly (not prefix)

## Product

- **Dashboard** — live stats: vault size, cognitive state badge, risk distribution chart, activity feed
- **Vault** — encrypted credential list with search/filter by risk tier, reveal-with-master-password, copy-to-clipboard
- **Site Analyzer** — URL risk classification with SHAP-style feature attribution and recent checks history
- **Cognitive Monitor** — live behavioral state indicator, 4 metric gauges, demo sample submission form
- **Decision Engine** — decision matrix reference table + live autofill evaluation form, queued reviews list
- **Unlock** — Argon2id lock screen with crypto parameter badges

## User preferences

- Dark monospace theme: background `224 71% 4%`, primary teal `173 80% 40%`
- Research prototype framing: all explanatory text references the academic motivation

## Gotchas

- `argon2` package requires native bindings — must use `pnpm approve-builds` if it prompts; server starts fine after approval
- Route imports in `routes/index.ts` must use `.js` extensions for ESM Node.js build
- Frontend dev server: `allowedHosts: true` required for Replit proxy (already configured in vite.config.ts)
- Seeding via API: `notes: null` is valid but empty string `notes: ""` may fail Zod validation depending on schema — use `null` for absent notes
- Wouter v3: nested `<Route path="/">` only matches exactly `/` — use `useLocation()` conditional for catch-all layout wrapper

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `README.md` for crypto design rationale, classifier feature table, cognitive algorithm, and 4-minute demo video script
- See `report/cogguard_report.tex` for the LaTeX research paper with full bibliography (17 references)
