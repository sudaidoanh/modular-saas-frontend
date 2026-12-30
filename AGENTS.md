# Agent Instructions — `modular-saas-frontend`

Standalone **React Router v7 App Router (SSR)** Frontend for the **Modular Multi-Tenant Enterprise SaaS Platform** (`Platform Operator` → `Companies` → `Self-Managed Branches` + Subscription-Gated Composable Modules: `Commerce`, `Accounting`, `HRM`, `Paid Lookup`, `Blog CMS`, `Floci Async Jobs`).

## Mandatory Architecture & Quality Rules

1. **React Router v7 App Router (SSR) Only:** Declare routes in `app/routes.ts` (`<= 120L`) and implement thin `app/routes/*.tsx` (`<= 120L`) modules exporting `loader` and `meta` for dynamic per-company SSR SEO.
2. **Clustered Core (`app/core/`):**
   - `constants/` — Zero hardcoded strings/magic values (`APP_ROUTES`, `API_ENDPOINTS`, `MODULE_KEYS`, `PERMISSIONS`, `DEMO_ACCOUNTS`, `SEO_DEFAULTS`).
   - `schemas/` — Per-domain Zod runtime contracts (`*.schema.ts <= 220L`) re-exported through barrel-only `index.ts` (`<= 60L`).
   - `api/` — `httpClient.ts` (`<= 180L`, the ONLY file allowed to call `fetch()`) + per-domain API modules (`*.api.ts <= 200L`) re-exported through barrel-only `domainApis.ts` (`<= 60L`).
   - `i18n/` — Bilingual `vi` / `en` parity enforced by TypeScript + Vitest.
3. **Strict File-Role Architecture:**
   - Every `.ts` / `.tsx` file under `app/` MUST conform to the 13-role matrix and directional dependency boundaries defined in `.gemini/rules/frontend-ddd-app-router.md` and enforced automatically via TypeScript AST by `scripts/check-architecture.mjs` (`npm run arch:check`).
   - Never create unclassified files under `app/`, never call `fetch()` outside `app/core/api/httpClient.ts`, keep runtime `zod` imports strictly in `app/core/schemas/*.schema.ts` (only type-only `import type { z } from "zod"` is permitted in `app/core/api/httpClient.ts` for generic `z.ZodType` typing), and decompose oversized views into focused subcomponents (`*View.tsx <= 420L`, `<Component>.tsx <= 320L`, helpers/hooks `<= 200L`).
4. **Strict CI Gates:**
   ```bash
   npm run arch:check && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
   ```
