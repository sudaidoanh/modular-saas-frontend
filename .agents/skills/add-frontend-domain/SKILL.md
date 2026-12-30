---
name: add-frontend-domain
description: Step-by-step workflow to add a new DDD frontend domain with Zod schemas, API module, constants, VI/EN i18n, React Router v7 App Router route, file-role architecture verification, and Vitest tests.
---

# Adding a Frontend DDD Domain

Follow the strict file-role matrix in `.gemini/rules/frontend-ddd-app-router.md` (enforced by `scripts/check-architecture.mjs`):

1. **Constants (`<= 240L`):** Add route paths, API endpoints, permissions, and magic constants to `app/core/constants/index.ts` (or `app/core/constants/<domain>.constants.ts`). Never import React, `domains/`, `core/api/`, or `routes/`.
2. **Zod Schemas (`<= 220L`) + Barrel (`<= 60L`):** Define Zod schemas and inferred TypeScript types in `app/core/schemas/<domain>.schema.ts` and re-export them from the barrel-only `app/core/schemas/index.ts` (`export * from "./<domain>.schema";`). Keep runtime `zod` imports strictly in `app/core/schemas/*.schema.ts` (never re-export `zod`; only `app/core/api/httpClient.ts` is permitted type-only `import type { z } from "zod"` for generic `z.ZodType` typing).
3. **API Adapter (`<= 200L`) + Barrel (`<= 60L`):** Create `app/core/api/<domain>.api.ts` using `httpRequest` from `./httpClient` (the **ONLY** file in `app/` allowed to call `fetch()`) and schemas from `../schemas`. Re-export the domain API from the barrel-only `app/core/api/domainApis.ts` (`export * from "./<domain>.api";`).
4. **Bilingual Translations:** Add every new translation key to `app/core/i18n/types.ts` and provide matching English & Vietnamese strings in both `app/core/i18n/en.ts` and `app/core/i18n/vi.ts`.
5. **Domain Views, Subcomponents & Helpers (`app/domains/<domain>/`):**
   - Top-level container view: `app/domains/<domain>/<Domain>View.tsx` (`<= 420L`).
   - Focused PascalCase subcomponents (tables, modals, forms, panels): `app/domains/<domain>/<Component>.tsx` or `app/domains/<domain>/components/<Component>.tsx` (`<= 320L`).
   - Optional helpers/hooks: `validators.ts`, `types.ts`, or `hooks/use<Name>.ts` (`<= 200L`).
   - Never call `fetch()`, never import `httpClient`, `zod`, or `app/routes/*` from domain files, and never create unclassified files under `app/`.
6. **Thin App Router Module (`<= 120L`):** Register the route in `app/routes.ts` (`<= 120L`) and create a thin `app/routes/<route>.tsx` (`<= 120L`) exporting `loader` (if SSR data is needed), `meta` (per-company SSR SEO or admin `noindex, nofollow`), and rendering the domain view.
7. **Tests & Mandatory CI Verification:** Add unit/component tests under `tests/domains/<domain>/` and run all gates (including mandatory `npm run arch:check`):
   ```bash
   npm run arch:check && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
   ```
