export const APP_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  CHECKOUT: "/checkout",
  ADMIN: "/admin",
  ADMIN_BRANCHES: "/admin/branches",
  ADMIN_TEAM: "/admin/team",
  ADMIN_BILLING: "/admin/billing",
  ADMIN_CATALOG: "/admin/catalog",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_ACCOUNTING: "/admin/accounting",
  ADMIN_HRM: "/admin/hrm",
  ADMIN_LOOKUP: "/admin/lookup",
  ADMIN_BLOG: "/admin/blog",
  ADMIN_BUILDER: "/admin/builder",
  ADMIN_JOBS: "/admin/jobs",
  ADMIN_ISOLATION: "/admin/isolation",
} as const;

export const API_ENDPOINTS = {
  HEALTH: "/api/health",
  DIRECTORY: "/api/directory",
  AUTH_LOGIN: "/api/auth/login",
  AUTH_ME: "/api/auth/me",
  AUTH_CHANGE_PASSWORD: "/api/auth/change-password",
  PLATFORM_OVERVIEW: "/api/platform/overview",
  PLATFORM_COMPANIES: "/api/platform/companies",
  PLATFORM_PLANS: "/api/platform/plans",
  PLATFORM_CLOSE_MONTH: "/api/platform/billing/close-month",
  PLATFORM_MARK_OVERDUE: "/api/platform/billing/mark-overdue",
  PORTAL: "/api/portal",
  STOREFRONT_ORDERS: "/api/storefront/orders",
  PUBLIC_LOOKUP_ORDERS: "/api/public/lookup/orders",
  PAYMENTS_SIMULATE: "/api/payments/sandbox/simulate",
  ADMIN_DASHBOARD: "/api/admin/dashboard",
  ADMIN_BRANCHES: "/api/admin/branches",
  ADMIN_TEAM: "/api/admin/team",
  ADMIN_BILLING: "/api/admin/billing",
  ADMIN_BILLING_CLOSE: "/api/admin/billing/close-month",
  ADMIN_BILLING_INVOICES: "/api/admin/billing/invoices",
  ADMIN_CATEGORIES: "/api/admin/categories",
  ADMIN_PRODUCTS: "/api/admin/products",
  ADMIN_ORDERS: "/api/admin/orders",
  ADMIN_ACCOUNTING_TB: "/api/admin/accounting/trial-balance",
  ADMIN_ACCOUNTING_JOURNALS: "/api/admin/accounting/journals",
  ADMIN_ACCOUNTING_STATEMENTS: "/api/admin/accounting/statements",
  ADMIN_ACCOUNTING_PERIOD_LOCKS: "/api/admin/accounting/period-locks",
  ADMIN_HRM_EMPLOYEES: "/api/admin/hrm/employees",
  ADMIN_HRM_PAYROLL: "/api/admin/hrm/payroll",
  ADMIN_HRM_PAYROLL_RUN: "/api/admin/hrm/payroll/run",
  ADMIN_LOOKUP_RECORDS: "/api/admin/lookup/records",
  ADMIN_BLOG: "/api/admin/blog",
  ADMIN_LAYOUT: "/api/admin/layout",
  ADMIN_JOBS: "/api/admin/jobs",
  ADMIN_JOBS_IMPORT: "/api/admin/jobs/import-products",
  ADMIN_JOBS_EXPORT: "/api/admin/jobs/export-orders",
  ADMIN_JOBS_PROCESS: "/api/admin/jobs/process",
  ADMIN_ISOLATION_PROOF: "/api/admin/isolation-proof",
} as const;

export const MODULE_KEYS = {
  COMMERCE: "commerce",
  ACCOUNTING: "accounting",
  HRM: "hrm",
  LOOKUP: "lookup",
  BLOG: "blog",
  ASYNC_JOBS: "async_jobs",
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: "msb_auth_token",
  LOCALE: "msb_locale",
} as const;

export const SUBDOMAINS = {
  PLATFORM: "platform",
  LOCALHOST_SUFFIX: ".localhost",
  DEFAULT_PORT: ":5173",
  HANDOFF_PREFIX: "#handoff=",
} as const;

export const PERMISSIONS = {
  PLATFORM_MANAGE: "platform:manage",
  COMPANY_BILLING: "company:billing",
  BRANCHES_MANAGE: "branches:manage",
  TEAM_MANAGE: "team:manage",
  CATALOG_WRITE: "catalog:write",
  ORDERS_MANAGE: "orders:manage",
  ACCOUNTING_READ: "accounting:read",
  ACCOUNTING_WRITE: "accounting:write",
  HRM_READ: "hrm:read",
  HRM_WRITE: "hrm:write",
  LOOKUP_MANAGE: "lookup:manage",
  BLOG_WRITE: "blog:write",
  LAYOUT_WRITE: "layout:write",
  JOBS_IMPORT: "jobs:import",
  JOBS_EXPORT: "jobs:export",
  ISOLATION_INSPECT: "isolation:inspect",
} as const;

export const ASSIGNABLE_ROLES = [
  "company_owner",
  "branch_manager",
  "accountant",
  "seller",
  "customer_service",
] as const;

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export const INDUSTRY_OPTIONS = [
  { value: "fashion", labelKey: "industryFashion" },
  { value: "electronics", labelKey: "industryElectronics" },
  { value: "coffee", labelKey: "industryCoffee" },
  { value: "healthcare", labelKey: "industryHealthcare" },
  { value: "logistics", labelKey: "industryLogistics" },
] as const;

export const DEMO_PASSWORD = "DemoPass123!" as const;

export const DEMO_ACCOUNTS = [
  {
    email: "platform@nexus.dev",
    roleKey: "rolePlatformAdmin",
    scopeKey: "scopePlatformAdmin",
  },
  {
    email: "owner@kuro.dev",
    roleKey: "roleCompanyOwner",
    scopeKey: "scopeKuroOwner",
  },
  {
    email: "accountant@kuro.dev",
    roleKey: "roleAccountant",
    scopeKey: "scopeKuroAccountant",
  },
  {
    email: "owner@volt.dev",
    roleKey: "roleCompanyOwner",
    scopeKey: "scopeVoltOwner",
  },
] as const;

export const SEO_DEFAULTS = {
  SITE_NAME: "Modular Enterprise SaaS",
  HUB_TITLE: "Modular Enterprise SaaS — Platform, Companies, Branches & 1% Billing",
  HUB_DESCRIPTION:
    "Multi-tenant enterprise SaaS platform with schema-per-company FORCE RLS, self-managed branches, subscription modules (Commerce, Accounting, HRM, Paid Lookup, Blog), and automated 1% monthly commission billing.",
  PLATFORM_TITLE: "Platform Operator Console — Modular Enterprise SaaS",
  PLATFORM_DESCRIPTION:
    "Manage onboarded companies, subscription packages, and automated 1st-of-month 1% GMV commission invoicing.",
  DEFAULT_ACCENT: "#0F766E",
  DEFAULT_MAILPIT_URL: "http://localhost:8025",
} as const;
