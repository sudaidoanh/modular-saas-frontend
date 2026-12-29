---
name: add-frontend-domain
description: Step-by-step workflow to add a new DDD frontend domain with Zod schemas, API module, constants, VI/EN i18n, React Router v7 App Router route, and Vitest tests.
---

# Adding a Frontend DDD Domain

1. **Constants & Contracts:** Add route/API path constants in `app/core/constants/` and Zod schemas in `app/core/schemas/<domain>.schema.ts`.
2. **API Adapter:** Create `app/core/api/<domain>.api.ts` using `httpClient`.
3. **Translations:** Add both English and Vietnamese keys to `app/core/i18n/en.ts` and `app/core/i18n/vi.ts`.
4. **Domain Views & Components:** Implement UI under `app/domains/<domain>/`.
5. **App Router Module:** Register the route in `app/routes.ts` and create a thin `app/routes/<route>.tsx` exporting `loader` (if SSR needed) and `meta` (SEO).
6. **Tests & CI Verification:** Add tests under `tests/domains/<domain>/` and run:
   ```bash
   npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
   ```
