# Modular Enterprise SaaS Frontend

Standalone **React Router v7 App Router (SSR)** frontend organized with **Domain-Driven Design (DDD)**, a clustered `app/core/` layer (`constants`, `schemas` with Zod, `api`, `i18n` VI/EN, dynamic per-company SSR `seo`, `tenant`, `auth`), Vitest automated tests, strict Prettier + ESLint CI gates, and a multi-stage production Docker SSR image.

Pairs with [`modular-saas-backend`](../modular-saas-backend).

---

## Visual Quick Tour (Understand in 60 Seconds)

> For the full visual walkthrough — including **4-Portal Subdomain Routing**, **DDD & Single-`fetch()` Layer Architecture**, and the **Unified HTTP Error + `X-Request-ID` Trace Flow** — see [`docs/PROJECT_OVERVIEW_VISUAL.md`](./docs/PROJECT_OVERVIEW_VISUAL.md).

### Mind Map — What Does This Frontend Deliver?

```mermaid
mindmap
  root((Modular SaaS Frontend))
    4 Subdomain Portals
      Platform Hub (localhost:5173)
      Platform Ops Console (platform.localhost)
      Company Storefront (<slug>.localhost SSR SEO)
      Customer OTP (/my-portal) & Admin (/admin/*)
    User Experience
      Mantine UI (Light & Dark Mode)
      Bilingual VI / EN across all views & alerts
      Notion-style Kanban & Custom Portal Builder
      Live WebSocket Notifications & Chat
    Observability & Error UX
      Global HttpErrorBridge (401/403/409/422/5xx)
      Copyable Gateway X-Request-ID Badge
      RequestTraceDrawer End-to-End Timeline
    Code Architecture
      React Router v7 App Router (SSR)
      Vertical DDD Domains (app/domains/*)
      Single fetch() Chokepoint + Zod Schemas
      TypeScript AST CI Gate (npm run arch:check)
```

### System Block Diagram — Frontend to Backend Flow

```mermaid
flowchart TB
    Users["Users\nEnd Customers · Company Teams · Platform Operators"]
    GW["Edge Gateway\nTrusted X-Request-ID"]

    subgraph FE["Frontend App — React Router v7 SSR + Mantine UI (modular-saas-frontend)"]
        direction LR
        RT["Thin SSR Routes\napp/routes/* (<= 120L)\nDynamic SEO · Sitemap · JSON-LD"]
        DM["Vertical UI Domains\napp/domains/*\nStorefront · Admin · Commerce · Inventory\nAccounting · HRM · Kanban · Audit"]
        CR["Clustered Core\napp/core/api/httpClient.ts (only fetch)\nZod Schemas · Auth · VI/EN · Error Bridge"]
        RT --> DM --> CR
    end

    BE["Backend API — FastAPI Strict Modular Monolith\n22 Isolated Contexts · PostgreSQL 16 (Primary + Replica + FORCE RLS) · Redis 7"]

    Users --> GW --> RT
    CR -->|"REST + JWT + X-Company-Slug"| BE
    BE -.->|"X-Request-ID + Real-Time WebSockets"| DM
```

---

## Subdomain Architecture (RFC 6761 — Zero `/etc/hosts` Edits)

| URL                                              | Mode                                | Purpose                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `http://localhost:5173`                          | **Platform Hub**                    | Public plan catalog, onboarded companies directory, 1-click RBAC demo login & cross-subdomain JWT handoff                                                                                                                                                                                                                             |
| `http://platform.localhost:5173`                 | **Platform Operator Console**       | Manage companies, Subscription MRR, 1% Commission collected/outstanding, onboard new companies, run 1st-of-month billing close, inspect & apply Tenant Schema Migrations                                                                                                                                                              |
| `http://<company-slug>.localhost:5173`           | **Company Public Portal (SSR SEO)** | Per-company dynamic SSR `<meta>`, `/products/:sku` & `/blog/:slug` JSON-LD detail pages, `/sitemap.xml`, `/robots.txt`, branch filter + embedded Paid Lookup unlock + Company Blog CMS                                                                                                                                                |
| `http://<company-slug>.localhost:5173/my-portal` | **Customer OTP Portal**             | Passwordless email OTP verification (`noindex, nofollow`) for customers to inspect their order history & unlocked Paid Lookup records                                                                                                                                                                                                 |
| `http://<company-slug>.localhost:5173/admin/*`   | **Modular Company Workspace**       | Branches, Team RBAC, Subscription & 1% Billing, Catalog, Multi-Branch Inventory & Transfers (`/admin/inventory`), Orders & Refunds, Double-Entry Accounting (`/admin/accounting`), HRM & Payroll, Paid Lookup, Blog CMS, Branding/SEO Builder, Async Jobs/DLQ, Audit & Transactional Outbox (`/admin/audit`), 3-Layer FORCE RLS Proof |

---

## DDD Folder Structure

```text
app/
├── routes.ts                     # React Router v7 App Router manifest (<= 120L, no BrowserRouter)
├── routes/                       # Thin SSR loader + meta + view wrappers (<= 120L each)
├── core/                         # Clustered shared core (zero magic constants in views)
│   ├── constants/index.ts        # Routes, API endpoints, MODULE_KEYS, PERMISSIONS, DEMO_ACCOUNTS, SEO_DEFAULTS (<= 240L)
│   ├── schemas/                  # Per-domain Zod runtime contracts (*.schema.ts <= 220L) + barrel-only index.ts (<= 60L)
│   ├── api/                      # httpClient.ts (<= 180L, ONLY fetch() site) + *.api.ts (<= 200L) + barrel domainApis.ts (<= 60L)
│   ├── auth/                     # JWT AuthContext + cross-subdomain #handoff= (<= 180L)
│   ├── i18n/                     # Strict EN/VI dictionaries + LanguageSwitcher
│   ├── seo/buildMeta.ts          # Dynamic per-company SSR <meta> & admin noindex (<= 180L)
│   └── tenant/tenantHost.ts      # hub | platform | company subdomain detector (<= 180L)
└── domains/                      # Modular vertical UI domains (*View.tsx <= 420L, subcomponents <= 320L, helpers/hooks <= 200L)
    ├── portal/                   # Platform Hub
    ├── platform/                 # Platform Operator Console
    ├── identity/                 # Login + 1-click DemoRoleButtons
    ├── storefront/               # Company Portal (Storefront, Product/Blog JSON-LD Detail, Paid Lookup, Blog)
    ├── customer_portal/          # Customer OTP Portal (/my-portal — orders & unlocked lookups)
    ├── payments/                 # Unified HMAC Sandbox Checkout
    ├── branches/                 # Self-managed Company Branches (plan quota)
    ├── team/                     # Tenant Team & Role Assignment CRUD (/admin/team)
    ├── billing/                  # Plan Switcher + 1st-of-Month 1% Invoices + Owner Pay
    ├── catalog/                  # Commerce Categories & Branch Products
    ├── inventory/                # Multi-Branch Stock Adjustments & Transfers (/admin/inventory)
    ├── ordering/                 # Commerce Orders, Refunds & 1% Fee Tracking
    ├── accounting/               # Double-Entry Trial Balance, P&L, Balance Sheet & Period Locks
    ├── hrm/                      # Enterprise HRM & Payroll Runs (402 upgrade prompt on lower plans)
    ├── lookup/                   # Paid Lookup Admin Publisher
    ├── blog/                     # Company Blog & SEO CMS Admin
    ├── layout_builder/           # Branding, Dynamic SSR SEO, Menus, Sidebar & Panels
    ├── async_jobs/               # Dual-Cloud Floci Import/Export & DLQ Console
    ├── audit/                    # Audit Log & Transactional Outbox Console (/admin/audit)
    └── isolation/                # AdminShell, Executive Dashboard & Live 3-Layer RLS Proof
scripts/check-architecture.mjs    # TypeScript AST file-role & layer-boundary CI gate (`npm run arch:check`)
deploy/k8s/                       # Production Kubernetes Deployment, Service, HPA & Kustomization
e2e/                              # Playwright multi-subdomain E2E smoke suite (`npm run test:e2e`)
```

---

## Frontend File-Role Architecture & TypeScript AST CI Gate (`npm run arch:check`)

Every `.ts` / `.tsx` module under `app/` is statically verified by `scripts/check-architecture.mjs` (backed by the TypeScript Compiler AST and Vitest gate in `tests/ops/architectureRules.test.ts`):

- **Strict 13-Role Registry (`FE_ARCH001` / `FE_ARCH002`):** Unclassified files under `app/` are rejected, and each role has an enforced line cap (`app/root.tsx`, `app/routes.ts`, and `app/routes/*.tsx <= 120L`; `app/core/constants/index.ts` or `app/core/constants/*.constants.ts` `<= 240L`; `app/core/schemas/*.schema.ts <= 220L`; `app/core/api/httpClient.ts <= 180L`; `app/core/api/*.api.ts <= 200L`; barrels `<= 60L`; `core_support <= 180L`; `*View.tsx <= 420L`; focused subcomponents `<= 320L`; domain `validators.ts`/`types.ts`/`hooks/use*.ts <= 200L`).
- **Single `fetch()` Chokepoint (`FE_ARCH101`):** `app/core/api/httpClient.ts` is the ONLY file in `app/` allowed to invoke or reference `fetch()` (including `window.fetch`, `globalThis.fetch`, casts, aliases, or destructuring).
- **Zod Schema Isolation (`FE_ARCH102`):** Runtime `zod` imports and inline `z.<builder>()` calls belong strictly in `app/core/schemas/*.schema.ts` (re-exporting `zod` is forbidden; domain schemas are re-exported through barrel-only `app/core/schemas/index.ts`, `FE_ARCH302`), while `app/core/api/httpClient.ts` is permitted only type-only `import type { z } from "zod"` for generic `z.ZodType` typing.
- **Directional Layer Boundaries (`FE_ARCH103`–`FE_ARCH602`):** Pure core layers (`constants`, `schemas`, `api`) cannot import React/React Router, `domains/`, or `routes/`; `app/core/api/domainApis.ts` is barrel-only (`./*.api`); routes, `core_i18n`, `core_support`, and domain modules cannot import `httpClient.ts` directly; domain modules cannot import `app/routes/*`.

Run the gate locally (also runs as the dedicated `Architecture & File-Role Gate` job in `.github/workflows/ci.yml`):

```bash
npm run arch:check
```

---

## Local Development & CI Gates

```bash
npm ci
npm run dev           # http://localhost:5173 (expects modular-saas-backend on :8000)
```

All 7 CI gates enforced in `.github/workflows/ci.yml`:

```bash
npm run arch:check    # TypeScript AST file-role & layer-boundary gate (0 violations)
npm run format:check  # Prettier strict check (CI fails on unformatted code)
npm run lint          # ESLint --max-warnings=0
npm run typecheck     # react-router typegen && tsc --noEmit
npm test              # Vitest + Testing Library suite (unit, component, arch & K8s manifest tests)
npm run build         # React Router v7 SSR production build
docker build -t modular-saas-frontend:local .
```

---

## End-to-End Smoke Suite (Playwright)

Run the multi-subdomain E2E smoke suite (`e2e/smoke.spec.mjs`) against a running stack (`BASE_URL`, defaults to `http://localhost:5173`):

```bash
npm run test:e2e
# Or target a custom origin:
BASE_URL=http://localhost:5173 npm run test:e2e
```

Covers the Platform Hub directory & plan catalog, Company Portal dynamic SSR `<title>` & `theme-color`, `/sitemap.xml` & `/robots.txt`, `/products/:sku` & `/blog/:slug` JSON-LD structured data, `/my-portal` OTP flow (`noindex, nofollow`), and `/admin` authentication into `/admin/audit`, `/admin/inventory`, and `/admin/accounting`.

---

## Production Kubernetes Deployment (`deploy/k8s/`)

Hardened non-root manifests (`deploy/k8s/web-deployment.yaml` + `deploy/k8s/kustomization.yaml`) ship with:

- **`apps/v1 Deployment` (`msb-web`)**: 2 replicas, non-root `securityContext` (`runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`), `INTERNAL_API_BASE` & `VITE_API_BASE` env configuration, HTTP `livenessProbe` & `readinessProbe` on `/` port `3000`, and CPU/memory requests & limits.
- **`v1 Service` (`msb-web`)**: ClusterIP exposing port `80` → targetPort `3000`.
- **`autoscaling/v2 HorizontalPodAutoscaler` (`msb-web`)**: scales 2–10 replicas at 75% CPU utilization.

```bash
kubectl apply -k deploy/k8s/
```
