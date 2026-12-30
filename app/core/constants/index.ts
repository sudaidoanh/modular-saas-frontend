import { REALTIME_API_ENDPOINTS } from "./realtime.constants";

export * from "./crudRoutes.constants";
export * from "./phase4c.constants";
export * from "./realtime.constants";

export const APP_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  CHECKOUT: "/checkout",
  MY_PORTAL: "/my-portal",
  PUBLIC_CATALOG: "/catalog",
  PUBLIC_BLOG: "/blog",
  PUBLIC_LOOKUP: "/lookup",
  PRODUCTS_BASE: "/products",
  BLOG_BASE: "/blog",
  ADMIN: "/admin",
  ADMIN_BRANCHES: "/admin/branches",
  ADMIN_TEAM: "/admin/team",
  ADMIN_BILLING: "/admin/billing",
  ADMIN_CATALOG: "/admin/catalog",
  ADMIN_INVENTORY: "/admin/inventory",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_ACCOUNTING: "/admin/accounting",
  ADMIN_HRM: "/admin/hrm",
  ADMIN_LOOKUP: "/admin/lookup",
  ADMIN_BLOG: "/admin/blog",
  ADMIN_BUILDER: "/admin/builder",
  ADMIN_JOBS: "/admin/jobs",
  ADMIN_ISOLATION: "/admin/isolation",
  ADMIN_AUDIT: "/admin/audit",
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
  PLATFORM_MIGRATIONS_STATUS: "/api/platform/migrations/status",
  PLATFORM_MIGRATIONS_RUN: "/api/platform/migrations/run",
  PORTAL: "/api/portal",
  STOREFRONT_ORDERS: "/api/storefront/orders",
  PUBLIC_LOOKUP: "/api/public/lookup",
  PUBLIC_LOOKUP_ORDERS: "/api/public/lookup/orders",
  PUBLIC_CATALOG: "/api/public/catalog",
  PUBLIC_PRODUCTS: "/api/public/products",
  PUBLIC_BLOG: "/api/public/blog",
  PUBLIC_SITEMAP_DATA: "/api/public/sitemap-data",
  PUBLIC_WORKSPACE_LOGO: "/api/public/workspace/logo",
  CUSTOMER_REQUEST_CODE: "/api/public/customer/request-code",
  CUSTOMER_VERIFY: "/api/public/customer/verify",
  CUSTOMER_ORDERS: "/api/public/customer/orders",
  CUSTOMER_LOOKUPS: "/api/public/customer/lookups",
  PAYMENTS_SIMULATE: "/api/payments/sandbox/simulate",
  ADMIN_DASHBOARD: "/api/admin/dashboard",
  ADMIN_BRANCHES: "/api/admin/branches",
  ADMIN_TEAM: "/api/admin/team",
  ADMIN_BILLING: "/api/admin/billing",
  ADMIN_BILLING_MODULES: "/api/admin/billing/modules",
  ADMIN_BILLING_PLAN_CANCEL: "/api/admin/billing/plan/cancel",
  ADMIN_BILLING_PLAN_RESTORE: "/api/admin/billing/plan/restore",
  ADMIN_BILLING_CLOSE: "/api/admin/billing/close-month",
  ADMIN_BILLING_INVOICES: "/api/admin/billing/invoices",
  ADMIN_CATEGORIES: "/api/admin/categories",
  ADMIN_PRODUCTS: "/api/admin/products",
  ADMIN_INVENTORY: "/api/admin/inventory",
  ADMIN_INVENTORY_TRANSFERS: "/api/admin/inventory/transfers",
  ADMIN_ORDERS: "/api/admin/orders",
  ADMIN_ACCOUNTING_TB: "/api/admin/accounting/trial-balance",
  ADMIN_ACCOUNTING_JOURNALS: "/api/admin/accounting/journals",
  ADMIN_ACCOUNTING_STATEMENTS: "/api/admin/accounting/statements",
  ADMIN_ACCOUNTING_PERIOD_LOCKS: "/api/admin/accounting/period-locks",
  ADMIN_HRM_EMPLOYEES: "/api/admin/hrm/employees",
  ADMIN_HRM_PAYROLL: "/api/admin/hrm/payroll",
  ADMIN_HRM_PAYROLL_RUN: "/api/admin/hrm/payroll/run",
  ADMIN_LOOKUP: "/api/admin/lookup",
  ADMIN_LOOKUP_RECORDS: "/api/admin/lookup/records",
  ADMIN_BLOG: "/api/admin/blog",
  ADMIN_LAYOUT: "/api/admin/layout",
  ADMIN_WORKSPACE_LOGO: "/api/admin/workspace/logo",
  ADMIN_JOBS: "/api/admin/jobs",
  ADMIN_JOBS_IMPORT: "/api/admin/jobs/import-products",
  ADMIN_JOBS_EXPORT: "/api/admin/jobs/export-orders",
  ADMIN_JOBS_PROCESS: "/api/admin/jobs/process",
  ADMIN_ISOLATION_PROOF: "/api/admin/isolation-proof",
  ADMIN_AUDIT_LOGS: "/api/admin/audit/logs",
  ADMIN_AUDIT_OUTBOX: "/api/admin/audit/outbox",
  ADMIN_AUDIT_OUTBOX_RELAY: "/api/admin/audit/outbox/relay",
  ...REALTIME_API_ENDPOINTS,
} as const;

export const MODULE_KEYS = {
  COMMERCE: "commerce",
  INVENTORY: "inventory",
  ACCOUNTING: "accounting",
  HRM: "hrm",
  LOOKUP: "lookup",
  BLOG: "blog",
  ASYNC_JOBS: "async_jobs",
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: "msb_auth_token",
  LOCALE: "msb_locale",
  CUSTOMER_TOKEN_PREFIX: "msb_customer_token_",
  PENDING_CART_ITEM: "modular_saas_pending_cart_item",
  PENDING_CART_SKU: "modular_saas_pending_cart_sku",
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
  CATALOG_READ: "catalog:read",
  CATALOG_WRITE: "catalog:write",
  ORDERS_READ: "orders:read",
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

export const AUDIT_ACTIONS = [
  "order.refund",
  "hrm.payroll_run",
  "accounting.period_lock",
  "accounting.period_unlock",
  "inventory.stock_transfer",
  "team.invite",
  "team.update",
  "team.revoke",
  "workspace.layout_updated",
] as const;

export const OUTBOX_STATUSES = ["pending", "sent", "dead_lettered"] as const;

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  INVENTORY_PAGE_SIZE: 15,
  STOREFRONT_PRODUCTS_PAGE_SIZE: 12,
  STOREFRONT_BLOG_PAGE_SIZE: 6,
} as const;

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
    email: "seller@kuro.dev",
    roleKey: "roleSeller",
    scopeKey: "scopeSeller",
  },
  {
    email: "owner@volt.dev",
    roleKey: "roleCompanyOwner",
    scopeKey: "scopeVoltOwner",
  },
] as const;

export const CURATED_IMAGES = {
  PRODUCT_COAT: "/images/product-coat.svg",
  PRODUCT_TOTE: "/images/product-tote.svg",
  PRODUCT_KEYBOARD: "/images/product-keyboard.svg",
  PRODUCT_DAC: "/images/product-dac.svg",
  BLOG_RETAIL: "/images/blog-retail.svg",
  BLOG_HARDWARE: "/images/blog-hardware.svg",
} as const;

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
