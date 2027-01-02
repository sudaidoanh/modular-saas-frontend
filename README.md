# Modular Enterprise SaaS Frontend

[![CI](https://img.shields.io/badge/CI-AST_Gate_%C2%B7_Prettier_%C2%B7_ESLint_%C2%B7_Vitest_%C2%B7_Docker-053758?style=flat-square)](./.github/workflows/ci.yml)
[![React Router v7](https://img.shields.io/badge/React_Router_v7-SSR_App_Router-CA4245?style=flat-square&logo=reactrouter&logoColor=white)](https://reactrouter.com)
[![Mantine v8](https://img.shields.io/badge/Mantine_v8-Light%2FDark_%C2%B7_VI%2FEN-339AF0?style=flat-square&logo=mantine&logoColor=white)](https://mantine.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_AST_Gate-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

Multi-subdomain **React Router v7 SSR + Mantine UI** frontend organized with **Vertical DDD** and enforced by a **TypeScript Compiler AST CI Gate** — pairing with [`modular-saas-backend`](https://github.com/sudaidoanh/modular-saas-backend).

> **4 Subdomain Portals** · **240 Files / 0 AST Violations** · **296 Passing Vitest Tests** · **Bilingual VI/EN & Light/Dark** · **Dynamic Per-Tenant SSR SEO**

---

## System Architecture at a Glance

> Want the **Mind Map**, **4-Portal Subdomain Router**, **DDD & Single-`fetch()` Layer Diagram**, and **Unified HTTP Error + `X-Request-ID` Trace Flow**? See [**`docs/PROJECT_OVERVIEW_VISUAL.md`**](./docs/PROJECT_OVERVIEW_VISUAL.md).

```mermaid
flowchart TB
    Users["Users · End Customers · Company Teams · Platform Operators"]
    GW["Edge Gateway (Trusted X-Request-ID)"]

    subgraph FE["Frontend — React Router v7 SSR + Mantine v8 (modular-saas-frontend)"]
        direction LR
        RT["Thin SSR Routes\napp/routes/* (<= 120L)\nDynamic SEO · Sitemap · JSON-LD"]
        DM["Vertical UI Domains\napp/domains/*\nStorefront · Admin · Commerce · Inventory\nAccounting · HRM · Kanban · Audit"]
        CR["Clustered Core\nhttpClient.ts (ONLY fetch)\nZod Schemas · Auth · VI/EN · Error Bridge"]
        RT --> DM --> CR
    end

    BE["Backend API — FastAPI Strict Modular Monolith\n22 Isolated Contexts · PostgreSQL 16 (Primary + Replica + FORCE RLS) · Redis 7"]

    Users --> GW --> RT
    CR -->|"REST + JWT + X-Company-Slug"| BE
    BE -.->|"X-Request-ID + Real-Time WebSockets"| DM
```

---

## Live Product Screenshots

|               Public Tenant Storefront (SSR · Light Mode)                |                 Notion-Style Workspace Kanban (Mantine v8 · Dark Mode)                 |
| :----------------------------------------------------------------------: | :------------------------------------------------------------------------------------: |
|  ![Public Tenant Storefront SSR](./docs/screenshots/storefront-ssr.png)  |  ![Notion-Style Workspace Kanban Dark Mode](./docs/screenshots/admin-kanban-dark.png)  |
|             **Gateway `X-Request-ID` Trace Timeline Drawer**             |                **Live 3-Layer PostgreSQL `FORCE RLS` Isolation Proof**                 |
| ![Audit Request Trace Drawer](./docs/screenshots/audit-trace-drawer.png) | ![Live 3-Layer PostgreSQL FORCE RLS Proof](./docs/screenshots/isolation-rls-proof.png) |

---

## Four Experiences from One Codebase (RFC 6761 Subdomains)

| Local URL (Zero `/etc/hosts` Edits)    | Experience                           | Highlights                                                                                              |
| :------------------------------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------ |
| `http://localhost:5173`                | **Platform Hub**                     | Plan catalog, company directory & 1-click RBAC demo login                                               |
| `http://platform.localhost:5173`       | **Platform Ops Console**             | Company onboarding, MRR & 1% billing close, migrations & Support Kanban                                 |
| `http://<slug>.localhost:5173`         | **Public Storefront (SSR SEO)**      | Per-tenant `<meta>`, JSON-LD, `/sitemap.xml`, custom pages, Catalog, Paid Lookup & Blog                 |
| `http://<slug>.localhost:5173/admin/*` | **Company Workspace & `/my-portal`** | Module-grouped admin sidebar, Notion-style Kanban, Portal Builder, Chat, JIT Maintenance & Customer OTP |

---

## Engineering Highlights

| Area                         | What's Built & Enforced                                                                                                                                                                                                              | Deep Dive                                                              |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| **Strict Frontend AST Gate** | Custom TypeScript Compiler AST scanner (`scripts/check-architecture.mjs`) enforces 13 file roles, strict line budgets, single `fetch()` chokepoint (`httpClient.ts`), and isolated Zod runtime schemas (`app/core/schemas/*`).       | [`docs/ARCHITECTURE_AND_OPS.md`](./docs/ARCHITECTURE_AND_OPS.md)       |
| **Dynamic Tenant SSR & SEO** | Server-side loaders render per-company `<title>`, OpenGraph tags, custom logos, JSON-LD for products/articles, `/sitemap.xml`, `/robots.txt`, and `noindex` on admin/OTP routes.                                                     | [`docs/PROJECT_OVERVIEW_VISUAL.md`](./docs/PROJECT_OVERVIEW_VISUAL.md) |
| **Human-First UX & i18n**    | Mantine v8 Light/Dark theme, full **EN/VI** localization (including notifications & error states), Notion-style Kanban boards, drag-free Custom Portal/Navigation Builder, and live WebSocket alerts.                                | [`docs/PROJECT_OVERVIEW_VISUAL.md`](./docs/PROJECT_OVERVIEW_VISUAL.md) |
| **Unified Error & Trace UX** | Global `HttpErrorBridge` handles `401` (login), `403` (forbidden page), `409` (`version_lock` conflict toast), `422` (field highlight & scroll), and `5xx` with copyable gateway `X-Request-ID` badges opening `RequestTraceDrawer`. | [`docs/PROJECT_OVERVIEW_VISUAL.md`](./docs/PROJECT_OVERVIEW_VISUAL.md) |
| **Production SSR & Testing** | 296 Vitest + Testing Library tests, Playwright multi-subdomain E2E smoke suite, multi-stage Docker SSR build, and hardened non-root Kubernetes manifests with HPA (`2–10` replicas).                                                 | [`docs/ARCHITECTURE_AND_OPS.md`](./docs/ARCHITECTURE_AND_OPS.md)       |

---

## Quick Start & CI Verification

```bash
npm ci
npm run dev           # http://localhost:5173 (pairs with modular-saas-backend on :8000)

# Run all local CI gates (AST Gate + Prettier + ESLint + Typecheck + 296 Vitest + SSR Build)
npm run arch:check && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```

<details>
<summary><strong>Playwright E2E & Kubernetes Deployment</strong></summary>

```bash
# Multi-subdomain Playwright E2E smoke suite
npm run test:e2e

# Production Docker SSR image & Kubernetes Kustomize deploy
docker build -t modular-saas-frontend:local .
kubectl apply -k deploy/k8s
```

Full architecture rules & runbooks live in [`docs/ARCHITECTURE_AND_OPS.md`](./docs/ARCHITECTURE_AND_OPS.md).

</details>

---

## Documentation Map

- [**Visual Project Guide (Mind Map & Block Diagrams)**](./docs/PROJECT_OVERVIEW_VISUAL.md) — 60-second human-friendly tour of portals, DDD layers, and error/trace UX.
- [**Frontend Architecture, AST Gate & Ops Guide**](./docs/ARCHITECTURE_AND_OPS.md) — Full DDD folder tree, 13-role `FE_ARCH` rules, Playwright E2E, and K8s HPA manifests.
- [**Backend Repository (`modular-saas-backend`)**](https://github.com/sudaidoanh/modular-saas-backend) — FastAPI Strict Clean Architecture & 27-table `FORCE RLS` backend.
