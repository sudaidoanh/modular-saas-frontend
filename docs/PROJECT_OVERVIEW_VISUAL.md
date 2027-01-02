# Visual Project Guide — Understand Modular Enterprise SaaS Frontend in 60 Seconds

> **Why this guide exists:** This frontend serves **4 distinct web experiences** (Platform Hub, Platform Operator Console, Public Tenant Storefront with SSR SEO, and Company Admin Workspace) from a single **React Router v7 SSR + Mantine UI** codebase. These diagrams give any engineer, designer, or recruiter an instant mental model.

---

## 1. Mind Map — What Does This Frontend Deliver?

```mermaid
mindmap
  root((Modular SaaS Frontend))
    4 Subdomain Experiences
      Platform Hub (localhost:5173)
        Plan catalog & company directory
        1-click demo RBAC login
      Platform Console (platform.localhost:5173)
        Companies, MRR & 1% billing close
        Migrations & Support Kanban
      Company Storefront — slug.localhost:5173
        Dynamic SSR SEO, sitemap & JSON-LD
        Custom pages, Catalog, Paid Lookup & Blog
      Customer & Admin Portals
        /my-portal (Passwordless Email OTP)
        /admin/* (Modular Company Workspace)
    Human-First UX & UI
      Mantine UI (Light & Dark Mode)
      Bilingual EN / VI everywhere
      Notion-style Kanban Boards
      Custom Portal & Navigation Builder
      Live WebSocket Notifications & Chat
    Reliability & Observability
      Global HTTP Error Bridge
        401 -> Login · 403 -> Forbidden page
        409 -> Conflict Toast · 422 -> Field Focus
      Gateway X-Request-ID Tracing
        Copyable RequestIdBadge on every error
        RequestTraceDrawer timeline view
    Code Architecture
      React Router v7 App Router (SSR)
      DDD Vertical Domains (app/domains/*)
      Single fetch Chokepoint via httpClient.ts
      Zod Runtime Contracts (app/core/schemas/*)
      Automated TypeScript AST Gate (npm run arch:check)
```

---

## 2. System Block Diagram — How Frontend & Backend Work Together

```mermaid
flowchart TB
    subgraph Users["1. Users & Browsers"]
        direction LR
        U1["End Customers\n({slug}.localhost:5173)"]
        U2["Company Teams\n({slug}.localhost:5173/admin)"]
        U3["Platform Operators\n(platform.localhost:5173)"]
    end

    subgraph Edge["2. Edge & Subdomain Router"]
        GW["Edge Gateway / Reverse Proxy\nIssues authoritative X-Request-ID"]
        HOST["tenantHost.ts\nDetects: hub | platform | company"]
    end

    subgraph FE["3. React Router v7 SSR + Mantine UI (modular-saas-frontend)"]
        direction LR
        SSR["Thin SSR Routes (app/routes/*)\nServer loaders · Dynamic SEO meta & JSON-LD\n/sitemap.xml · /robots.txt"]
        DOM["Vertical UI Domains (app/domains/*)\nStorefront · Admin · Billing · Commerce\nInventory · Accounting · HRM · Kanban · Audit"]
        CORE["Clustered Core (app/core/*)\nhttpClient.ts (only fetch) · Zod Schemas\nAuthContext · LocaleProvider (VI/EN) · SEO"]
        UX["Global UX Shell (app/root.tsx)\nMantineProvider · Notifications\nHttpErrorBridge · WebSocket Alerts"]
        SSR --> DOM --> CORE
        UX --> DOM
    end

    subgraph BE["4. Modular SaaS Backend (FastAPI · PostgreSQL 16 + FORCE RLS · Redis 7)"]
        API["REST API + WebSockets\n22 Isolated Bounded Contexts\nPrimary Write / Replica Read · Redis Cache"]
    end

    U1 & U2 & U3 --> GW --> HOST --> SSR
    CORE -->|"REST + Bearer JWT + X-Company-Slug"| API
    API -.->|"X-Request-ID + Real-Time WS Events"| UX
```

---

## 3. Subdomain & Portal Routing Flow — One App, Four Experiences

```mermaid
flowchart TD
    IN["Browser Opens URL"] --> DETECT{"tenantHost.ts\nInspects Hostname"}

    DETECT -->|"localhost:5173"| HUB["Platform Hub\nPublic plans · Companies list · Demo login"]
    DETECT -->|"platform.localhost:5173"| PLAT["Platform Operator Console\nCompanies · MRR · 1% Billing · Migrations · Support Kanban"]
    DETECT -->|"{slug}.localhost:5173"| PATH{"Route Path"}

    PATH -->|"/ · /products/:sku · /blog/:slug · /pages/:slug"| STORE["Public Storefront (SSR SEO)\nDynamic meta, logo, sidebar, catalog, lookup, blog"]
    PATH -->|"/my-portal"| CUST["Customer OTP Portal\nPasswordless Email OTP · Orders · Unlocked Lookups"]
    PATH -->|"/admin/*"| ADMIN["Company Admin Workspace\nSidebar grouped by subscribed modules\nBranches · Commerce · Inventory · Accounting\nHRM · Kanban · Chat · Audit · JIT Maintenance"]
```

---

## 4. Inside the Frontend Codebase — DDD & Strict AST Boundaries

Every `.ts`/`.tsx` file under `app/` is statically checked by [`scripts/check-architecture.mjs`](../scripts/check-architecture.mjs) (`npm run arch:check`) so UI code never turns into spaghetti:

```mermaid
flowchart LR
    subgraph Routes["1. Routing Layer"]
        RT["app/routes.ts & app/routes/*.tsx\n(<= 120 lines each)\nThin SSR loaders + dynamic SEO meta"]
    end

    subgraph Domains["2. Feature Domains"]
        DM["app/domains/{feature}/\n*View.tsx (<= 420L)\nSubcomponents (<= 320L)\nHooks & Validators (<= 200L)"]
    end

    subgraph Core["3. Clustered Core Layer (Zero React in API/Schemas)"]
        API["app/core/api/*.api.ts\nTyped domain API wrappers\n(barrel: domainApis.ts)"]
        HTTP["app/core/api/httpClient.ts\nONLY file allowed to call fetch()\nCaptures X-Request-ID & emits HTTP errors"]
        ZOD["app/core/schemas/*.schema.ts\nONLY place allowed to use Zod\nRuntime API contract validation"]
        SUP["app/core/{auth,i18n,seo,tenant,constants}/\nShared context, VI/EN dictionaries & tokens"]
    end

    RT --> DM
    DM --> API & SUP
    API --> HTTP & ZOD
    HTTP -->|"Single fetch() chokepoint"| BE[("modular-saas-backend API")]
```

---

## 5. Unified HTTP Error & `X-Request-ID` Trace Flow

Every API error is handled consistently in the user's selected locale (`VI` / `EN`), and carries the exact gateway `X-Request-ID` so operators can trace the failure end-to-end in one click:

```mermaid
flowchart LR
    CALL["API Call via httpClient.ts"] --> ERR{"HTTP Status"}

    ERR -->|"401 Unauthorized"| S401["Clear stale token\nRedirect to /login"]
    ERR -->|"403 Forbidden"| S403["Navigate to /403\nShow localized message + RequestIdBadge"]
    ERR -->|"409 Conflict (version_lock)"| S409["Show localized Conflict Toast\n+ RequestIdBadge"]
    ERR -->|"422 Validation Error"| S422["Highlight invalid form fields\nScroll & focus first error input"]
    ERR -->|"400 / 413 / 429 / 5xx"| S500["Show localized Error Toast\n+ Copyable RequestIdBadge"]

    S403 & S409 & S500 -.->|"Click Request ID"| TRACE["RequestTraceDrawer\nGET /api/admin/audit/trace/:request_id\nFull timeline: Audit · Outbox · Jobs · Ledger"]
```

---

## 6. Quick Reference Map — Where to Look Next

| I want to learn about...                                    | Go to                                                                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Local setup, CI gates, Playwright E2E & Kubernetes deploy   | [`README.md`](../README.md)                                                                                                                            |
| TypeScript AST file-role & layer-boundary enforcement rules | [`scripts/check-architecture.mjs`](../scripts/check-architecture.mjs)                                                                                  |
| Backend visual architecture, 3-layer RLS & 100% Clean Arch  | [`modular-saas-backend/docs/PROJECT_OVERVIEW_VISUAL.md`](https://github.com/sudaidoanh/modular-saas-backend/blob/main/docs/PROJECT_OVERVIEW_VISUAL.md) |
