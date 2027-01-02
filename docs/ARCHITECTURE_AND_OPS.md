# Frontend Architecture, AST Gate & Operations Guide (`modular-saas-frontend`)

Detailed reference for the DDD folder layout, TypeScript AST file-role rules (`FE_ARCH001`–`FE_ARCH602`), Playwright multi-subdomain E2E suite, and Kubernetes deployment.

---

## 1. DDD Folder Structure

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
    ├── platform/                 # Platform Operator Console & Support Kanban
    ├── identity/                 # Login + 1-click DemoRoleButtons
    ├── storefront/               # Company Portal (Storefront, Product/Blog JSON-LD Detail, Custom Pages, Paid Lookup, Blog)
    ├── customer_portal/          # Customer OTP Portal (/my-portal — orders & unlocked lookups)
    ├── payments/                 # Unified HMAC Sandbox Checkout
    ├── branches/                 # Self-managed Company Branches (plan quota)
    ├── team/                     # Tenant Team & Role Assignment CRUD (/admin/team)
    ├── billing/                  # Plan Switcher + A-La-Carte Modules + 1st-of-Month 1% Invoices
    ├── catalog/                  # Commerce Categories & Branch Products
    ├── inventory/                # Multi-Branch Stock Adjustments & Transfers (/admin/inventory)
    ├── ordering/                 # Commerce Orders, Refunds & 1% Fee Tracking
    ├── accounting/               # Double-Entry Trial Balance, P&L, Balance Sheet & Period Locks
    ├── hrm/                      # Enterprise HRM & Payroll Runs
    ├── lookup/                   # Paid Lookup Admin Publisher
    ├── blog/                     # Company Blog & SEO CMS Admin
    ├── kanban/                   # Notion-style Tenant Workspace Kanban (/admin/kanban)
    ├── layout_builder/           # Branding, Logo, Dynamic SSR SEO, Custom Pages, Menus & Sidebar Builder
    ├── maintenance/              # JIT Read-Only Maintenance Tracing Console
    ├── messaging/                # Tenant Internal Chat & Platform Support Tickets
    ├── async_jobs/               # Dual-Cloud Floci Import/Export & DLQ Console
    ├── audit/                    # Audit Log, Transactional Outbox & RequestTraceDrawer (/admin/audit)
    └── isolation/                # AdminShell, Executive Dashboard & Live 3-Layer RLS Proof
scripts/check-architecture.mjs    # TypeScript AST file-role & layer-boundary CI gate (`npm run arch:check`)
deploy/k8s/                       # Production Kubernetes Deployment, Service, HPA & Kustomization
e2e/                              # Playwright multi-subdomain E2E smoke suite (`npm run test:e2e`)
```

---

## 2. TypeScript AST Architecture Gate (`npm run arch:check`)

Every `.ts` / `.tsx` file under `app/` is statically verified by [`scripts/check-architecture.mjs`](../scripts/check-architecture.mjs) (and `tests/ops/architectureRules.test.ts`):

- **Strict 13-Role Registry (`FE_ARCH001` / `FE_ARCH002`):** Unclassified files under `app/` are rejected, and each role enforces a strict line budget (`root.tsx`/`routes.ts`/`routes/*.tsx <= 120L`; `constants <= 240L`; `*.schema.ts <= 220L`; `httpClient.ts <= 180L`; `*.api.ts <= 200L`; barrels `<= 60L`; `core_support <= 180L`; `*View.tsx <= 420L`; subcomponents `<= 320L`; domain hooks/validators `<= 200L`).
- **Single `fetch()` Chokepoint (`FE_ARCH101`):** `app/core/api/httpClient.ts` is the ONLY file in `app/` allowed to call or reference `fetch()`.
- **Zod Schema Isolation (`FE_ARCH102`):** Runtime `zod` imports and `z.<builder>()` calls belong strictly in `app/core/schemas/*.schema.ts` (barrel-only `index.ts`, `FE_ARCH302`); `httpClient.ts` may use type-only `import type { z } from "zod"`.
- **Directional Layer Boundaries (`FE_ARCH103`–`FE_ARCH602`):** Core data layers (`constants`, `schemas`, `api`) cannot import React/React Router, `domains/`, or `routes/`; routes, `core_i18n`, `core_support`, and domain modules cannot import `httpClient.ts` directly; domain modules cannot import `app/routes/*`.

---

## 3. Multi-Subdomain Playwright E2E Suite

```bash
npm run test:e2e
# Or target a custom origin:
BASE_URL=http://localhost:5173 npm run test:e2e
```

Covers the Platform Hub, Company Portal dynamic SSR `<title>` & `theme-color`, `/sitemap.xml` & `/robots.txt`, `/products/:sku` & `/blog/:slug` JSON-LD structured data, `/my-portal` OTP flow (`noindex, nofollow`), and `/admin` authentication into `/admin/audit`, `/admin/inventory`, and `/admin/accounting`.

---

## 4. Production Kubernetes Deployment (`deploy/k8s/`)

Hardened non-root manifests (`deploy/k8s/web-deployment.yaml` + `deploy/k8s/kustomization.yaml`) ship with:

- **`Deployment/msb-web`**: 2 replicas, non-root `securityContext` (`runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`), `INTERNAL_API_BASE` & `VITE_API_BASE` env configuration, and HTTP probes on port `3000`.
- **`Service/msb-web`**: ClusterIP port `80` → `3000`.
- **`HorizontalPodAutoscaler/msb-web`**: scales `2–10` replicas at `75%` CPU utilization.

```bash
kubectl apply -k deploy/k8s
```
