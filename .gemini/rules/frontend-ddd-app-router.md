# Frontend DDD & React Router v7 App Router Rules

- **No Direct `fetch()` in Components:** All HTTP calls MUST go through `app/core/api/domainApis.ts` using `httpClient.ts` (`X-Company-Slug` header) and validated via Zod schemas in `app/core/schemas/index.ts`.
- **No Hardcoded Magic Values:** Route paths, API endpoints, module keys, RBAC permissions, order statuses, industry options, storage keys, demo accounts, and default SEO copy MUST be imported from `app/core/constants/index.ts`.
- **Bilingual Parity (`en` & `vi`):** Every new key added to `app/core/i18n/types.ts` MUST exist in both `en.ts` and `vi.ts` (verified by TypeScript and Vitest).
- **Dynamic Per-Company SSR SEO:** Public company portal routes (`<company-slug>.localhost:5173`) MUST fetch company branding & SEO config in the server `loader` and emit `title`, `description`, `keywords`, `og:*`, and `theme-color` via `meta`. Platform (`platform.localhost`) and `/admin/*` routes MUST emit `robots: noindex, nofollow`.
- **Strict Format & Lint Gate:** Prettier (`npm run format:check`) and ESLint with `--max-warnings=0` (`npm run lint`) MUST pass with zero warnings or errors.
