# Modular Enterprise SaaS Frontend

Standalone **React Router v7 App Router (SSR)** frontend organized with **Domain-Driven Design (DDD)**, a clustered `app/core/` layer (`constants`, `schemas` with Zod, `api`, `i18n` VI/EN, dynamic per-company SSR `seo`, `tenant`, `auth`), Vitest automated tests, strict Prettier + ESLint CI gates, and a multi-stage production Docker SSR image.

Pairs with [`modular-saas-backend`](../modular-saas-backend).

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
├── routes.ts                     # React Router v7 App Router manifest (no BrowserRouter)
├── routes/                       # Thin SSR loader + meta + view wrappers
├── core/                         # Clustered shared core (zero magic constants in views)
│   ├── constants/index.ts        # Routes, API endpoints, MODULE_KEYS, PERMISSIONS, DEMO_ACCOUNTS, SEO_DEFAULTS
│   ├── schemas/index.ts          # Zod runtime contracts for every backend response
│   ├── api/                      # httpClient (auto X-Company-Slug) + domainApis
│   ├── auth/                     # JWT AuthContext + cross-subdomain #handoff=
│   ├── i18n/                     # Strict EN/VI dictionaries + LanguageSwitcher
│   ├── seo/buildMeta.ts          # Dynamic per-company SSR <meta> & admin noindex
│   └── tenant/tenantHost.ts      # hub | platform | company subdomain detector
└── domains/                      # Modular vertical UI domains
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
deploy/k8s/                       # Production Kubernetes Deployment, Service, HPA & Kustomization
e2e/                              # Playwright multi-subdomain E2E smoke suite (`npm run test:e2e`)
```

---

## Local Development & CI Gates

```bash
npm ci
npm run dev           # http://localhost:5173 (expects modular-saas-backend on :8000)
```

All 6 CI gates enforced in `.github/workflows/ci.yml`:

```bash
npm run format:check  # Prettier strict check (CI fails on unformatted code)
npm run lint          # ESLint --max-warnings=0
npm run typecheck     # react-router typegen && tsc --noEmit
npm test              # Vitest + Testing Library suite (unit, component & K8s manifest tests)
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
