# Modular Enterprise SaaS Frontend

Standalone **React Router v7 App Router (SSR)** frontend organized with **Domain-Driven Design (DDD)**, a clustered `app/core/` layer (`constants`, `schemas` with Zod, `api`, `i18n` VI/EN, dynamic per-company SSR `seo`, `tenant`, `auth`), Vitest automated tests, strict Prettier + ESLint CI gates, and a multi-stage production Docker SSR image.

Pairs with [`modular-saas-backend`](../modular-saas-backend).

---

## Subdomain Architecture (RFC 6761 — Zero `/etc/hosts` Edits)

| URL                                            | Mode                                | Purpose                                                                                                                                                                                                                                |
| ---------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `http://localhost:5173`                        | **Platform Hub**                    | Public plan catalog, onboarded companies directory, 1-click RBAC demo login & cross-subdomain JWT handoff                                                                                                                              |
| `http://platform.localhost:5173`               | **Platform Operator Console**       | Manage companies, Subscription MRR, 1% Commission collected/outstanding, onboard new companies, run 1st-of-month billing close                                                                                                         |
| `http://<company-slug>.localhost:5173`         | **Company Public Portal (SSR SEO)** | Per-company dynamic SSR `<meta>` storefront + branch filter + embedded Paid Lookup unlock + Company Blog CMS                                                                                                                           |
| `http://<company-slug>.localhost:5173/admin/*` | **Modular Company Workspace**       | Branches, Subscription & 1% Monthly Billing (with Owner "Pay 1% Invoice"), Commerce, Double-Entry Accounting, HRM (402-gated until Enterprise), Paid Lookup, Blog CMS, Branding & SEO Builder, Async Jobs/DLQ, 3-Layer FORCE RLS Proof |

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
    ├── storefront/               # Company Portal (Storefront + Paid Lookup + Blog)
    ├── payments/                 # Unified HMAC Sandbox Checkout
    ├── branches/                 # Self-managed Company Branches (plan quota)
    ├── billing/                  # Plan Switcher + 1st-of-Month 1% Invoices + Owner Pay
    ├── catalog/                  # Commerce Categories & Branch Products
    ├── ordering/                 # Commerce Orders & 1% Fee Tracking
    ├── accounting/               # Double-Entry Trial Balance & Manual Journals
    ├── hrm/                      # Enterprise HRM (402 upgrade prompt on lower plans)
    ├── lookup/                   # Paid Lookup Admin Publisher
    ├── blog/                     # Company Blog & SEO CMS Admin
    ├── layout_builder/           # Branding, Dynamic SSR SEO, Menus, Sidebar & Panels
    ├── async_jobs/               # Dual-Cloud Floci Import/Export & DLQ Console
    └── isolation/                # AdminShell, Executive Dashboard & Live 3-Layer RLS Proof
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
npm test              # Vitest + Testing Library suite
npm run build         # React Router v7 SSR production build
docker build -t modular-saas-frontend:local .
```
