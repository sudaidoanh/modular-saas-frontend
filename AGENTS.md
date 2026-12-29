# Agent Instructions — `modular-saas-frontend`

Standalone **React Router v7 App Router (SSR)** Frontend for the **Modular Multi-Tenant Enterprise SaaS Platform** (`Platform Operator` → `Companies` → `Self-Managed Branches` + Subscription-Gated Composable Modules: `Commerce`, `Accounting`, `HRM`, `Paid Lookup`, `Blog CMS`, `Floci Async Jobs`).

## Mandatory Architecture & Quality Rules

1. **React Router v7 App Router (SSR) Only:** Declare routes in `app/routes.ts` and implement thin `app/routes/*.tsx` modules exporting `loader` and `meta` for dynamic per-company SSR SEO.
2. **Clustered Core (`app/core/`):**
   - `constants/` — Zero hardcoded strings/magic values (`APP_ROUTES`, `API_ENDPOINTS`, `MODULE_KEYS`, `PERMISSIONS`, `DEMO_ACCOUNTS`, `SEO_DEFAULTS`).
   - `schemas/` — Zod runtime contracts + inferred types.
   - `api/` — `httpClient` + domain API modules (`platformApi`, `billingApi`, `branchesApi`, `portalApi`, `commerceApi`, `accountingApi`, `hrmApi`, `lookupApi`, `blogApi`, `jobsApi`, `isolationApi`).
   - `i18n/` — Bilingual `vi` / `en` parity enforced by TypeScript + Vitest.
3. **Strict CI Gates:**
   ```bash
   npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
   ```
