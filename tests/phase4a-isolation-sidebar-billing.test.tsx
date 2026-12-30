import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "./testUtils";
import { authApi, billingApi } from "~/core/api/domainApis";
import { API_ENDPOINTS, APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import {
  CompanyBillingSchema,
  ModuleCatalogEntrySchema,
  PlatformMigrationsStatusSchema,
  RetentionNoticeSchema,
  UserInfoSchema,
  type CompanyBilling,
  type DashboardResponse,
  type DirectoryResponse,
  type ModuleCatalogEntry,
  type PlatformMigrationsStatus,
  type PlatformOverview,
  type RetentionNotice,
} from "~/core/schemas";
import { BillingModulesMarketplace } from "~/domains/billing/BillingModulesMarketplace";
import { BillingRetentionAlerts } from "~/domains/billing/BillingRetentionAlerts";
import { BillingSubscriptionView } from "~/domains/billing/BillingSubscriptionView";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";
import { AdminShellView } from "~/domains/isolation/AdminShellView";
import { AdminSidebarContent } from "~/domains/isolation/AdminSidebarContent";
import { RetentionCountdownBanner } from "~/domains/isolation/RetentionCountdownBanner";
import { PlatformCompaniesPanel } from "~/domains/platform/PlatformCompaniesPanel";
import { PlatformOpsPanel } from "~/domains/platform/PlatformOpsPanel";
import { PortalHubView } from "~/domains/portal/PortalHubView";

const mockUseAuth = vi.fn();
const mockDashboard = vi.fn();
const mockBillingOverview = vi.fn();
const mockSubscribeModule = vi.fn();
const mockCancelModule = vi.fn();
const mockRestoreModule = vi.fn();
const mockCancelPlan = vi.fn();
const mockRestorePlan = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("~/core/api/domainApis", async () => {
  const actual =
    await vi.importActual<typeof import("~/core/api/domainApis")>("~/core/api/domainApis");
  return {
    ...actual,
    isolationApi: {
      ...actual.isolationApi,
      dashboard: (...args: unknown[]) => mockDashboard(...args),
    },
    billingApi: {
      ...actual.billingApi,
      overview: (...args: unknown[]) => mockBillingOverview(...args),
      subscribeModule: (...args: unknown[]) => mockSubscribeModule(...args),
      cancelModule: (...args: unknown[]) => mockCancelModule(...args),
      restoreModule: (...args: unknown[]) => mockRestoreModule(...args),
      cancelPlan: (...args: unknown[]) => mockCancelPlan(...args),
      restorePlan: (...args: unknown[]) => mockRestorePlan(...args),
    },
    realtimeApi: {
      ...actual.realtimeApi,
      listTenantNotifications: vi.fn().mockResolvedValue({ unread_count: 0, notifications: [] }),
      markTenantNotificationsRead: vi.fn().mockResolvedValue({ marked_read: 0 }),
    },
  };
});

const SAMPLE_NOTICES: RetentionNotice[] = [
  {
    scope: "module",
    target_code: MODULE_KEYS.HRM,
    target_name: "HRM & Payroll",
    status: "pending_deletion",
    cancelled_at: "2026-12-01T00:00:00Z",
    purge_after: "2026-12-31T00:00:00Z",
    days_remaining: 5,
    warning_email_sent: true,
  },
  {
    scope: "plan",
    target_code: "enterprise",
    target_name: "Enterprise",
    status: "pending_deletion",
    cancelled_at: "2026-12-10T00:00:00Z",
    purge_after: "2027-01-09T00:00:00Z",
    days_remaining: 14,
    warning_email_sent: false,
  },
];

const SAMPLE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    module_discount_pct: 30,
    enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.BLOG, MODULE_KEYS.HRM],
  },
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 1000,
    unpaid_invoices: 0,
  },
  cloud: { provider: "local", secret_metadata: {} },
  ui_config: {
    company_id: "comp-1",
    slug: "kuro-group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    brand_name: "Kuro Group",
    tagline: "Specialty Coffee",
    accent_color: "#0F766E",
    surface_theme: "light",
    seo_title: "Kuro Group",
    seo_description: "Coffee",
    seo_keywords: "coffee",
    header_menu: [],
    homepage_blocks: [],
    sidebar_items: [
      { id: "dashboard", label: "Dashboard", path: APP_ROUTES.ADMIN, enabled: true },
      { id: "branches", label: "Branches", path: APP_ROUTES.ADMIN_BRANCHES, enabled: true },
      { id: "billing", label: "Billing", path: APP_ROUTES.ADMIN_BILLING, enabled: true },
      { id: "catalog", label: "Catalog", path: APP_ROUTES.ADMIN_CATALOG, enabled: true },
      { id: "inventory", label: "Inventory", path: APP_ROUTES.ADMIN_INVENTORY, enabled: true },
      { id: "orders", label: "Orders", path: APP_ROUTES.ADMIN_ORDERS, enabled: true },
      { id: "accounting", label: "Accounting", path: APP_ROUTES.ADMIN_ACCOUNTING, enabled: true },
      { id: "hrm", label: "HRM", path: APP_ROUTES.ADMIN_HRM, enabled: true },
      { id: "blog", label: "Blog", path: APP_ROUTES.ADMIN_BLOG, enabled: true },
      { id: "lookup", label: "Lookup", path: APP_ROUTES.ADMIN_LOOKUP, enabled: true },
      { id: "jobs", label: "Jobs", path: APP_ROUTES.ADMIN_JOBS, enabled: true },
      { id: "isolation", label: "Isolation", path: APP_ROUTES.ADMIN_ISOLATION, enabled: true },
    ],
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [],
    translations: {},
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  retention_notices: SAMPLE_NOTICES,
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: Object.values(PERMISSIONS),
    is_temp_maintenance: false,
    expires_at: null,
  },
};

const SAMPLE_MODULES: ModuleCatalogEntry[] = [
  {
    code: MODULE_KEYS.BLOG,
    name: "Blog & Editorial",
    description: "SEO articles and company announcements.",
    base_monthly_price_cents: 0,
    effective_price_cents: 0,
    is_default_free: true,
    depends_on: [],
    sort_order: 1,
    status: "active",
    subscribed_at: "2026-01-01T00:00:00Z",
    cancelled_at: null,
    purge_after: null,
    days_remaining: null,
    warning_email_sent: false,
    migrated_at: "2026-01-01T00:00:00Z",
  },
  {
    code: MODULE_KEYS.COMMERCE,
    name: "Commerce & Orders",
    description: "Products, checkout, and order lifecycle.",
    base_monthly_price_cents: 4900,
    effective_price_cents: 3430,
    is_default_free: false,
    depends_on: [],
    sort_order: 2,
    status: "not_subscribed",
    subscribed_at: null,
    cancelled_at: null,
    purge_after: null,
    days_remaining: null,
    warning_email_sent: false,
    migrated_at: null,
  },
  {
    code: MODULE_KEYS.INVENTORY,
    name: "Branch Inventory",
    description: "Per-branch stock levels and transfers.",
    base_monthly_price_cents: 2900,
    effective_price_cents: 2030,
    is_default_free: false,
    depends_on: [MODULE_KEYS.COMMERCE],
    sort_order: 3,
    status: "not_subscribed",
    subscribed_at: null,
    cancelled_at: null,
    purge_after: null,
    days_remaining: null,
    warning_email_sent: false,
    migrated_at: null,
  },
  {
    code: MODULE_KEYS.HRM,
    name: "HRM & Payroll",
    description: "Employees and monthly payroll journals.",
    base_monthly_price_cents: 3900,
    effective_price_cents: 2730,
    is_default_free: false,
    depends_on: [],
    sort_order: 4,
    status: "pending_deletion",
    subscribed_at: "2026-01-01T00:00:00Z",
    cancelled_at: "2026-12-01T00:00:00Z",
    purge_after: "2026-12-31T00:00:00Z",
    days_remaining: 5,
    warning_email_sent: true,
    migrated_at: "2026-01-01T00:00:00Z",
  },
  {
    code: MODULE_KEYS.ACCOUNTING,
    name: "Double-Entry Accounting",
    description: "Chart of accounts, P&L, and period locks.",
    base_monthly_price_cents: 5900,
    effective_price_cents: 4130,
    is_default_free: false,
    depends_on: [],
    sort_order: 5,
    status: "active",
    subscribed_at: "2026-01-01T00:00:00Z",
    cancelled_at: null,
    purge_after: null,
    days_remaining: null,
    warning_email_sent: false,
    migrated_at: "2026-01-01T00:00:00Z",
  },
];

describe("Phase 4A: Realm Isolation, Module-Grouped Sidebar, Retention Banner & Marketplace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks is_platform_admin in AdminShellView with platform-tenant-isolation-block and never fetches tenant dashboard", () => {
    const logout = vi.fn();
    mockUseAuth.mockReturnValue({
      token: "platform-jwt",
      user: {
        id: "u-platform",
        email: "platform@nexus.dev",
        full_name: "Platform Operator",
        is_platform_admin: true,
        realm: "platform",
        memberships: {},
      },
      loading: false,
      login: vi.fn(),
      logout,
    });

    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route index element={<div>Tenant Dashboard</div>} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    const block = screen.getByTestId("platform-tenant-isolation-block");
    expect(block).toBeInTheDocument();
    expect(block).toHaveTextContent("platform@nexus.dev");
    expect(mockDashboard).not.toHaveBeenCalled();
    expect(screen.queryByText("Tenant Dashboard")).not.toBeInTheDocument();

    fireEvent.click(within(block).getByRole("button", { name: "Sign out" }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("renders RetentionCountdownBanner on AdminShellView when retention_notices is non-empty", async () => {
    mockUseAuth.mockReturnValue({
      token: "tenant-jwt",
      user: {
        id: "u-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        realm: "tenant",
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockDashboard.mockResolvedValue(SAMPLE_DASHBOARD);

    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route index element={<div>Inner Admin Page</div>} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    const banner = await screen.findByTestId("retention-countdown-banner");
    expect(banner).toHaveTextContent("HRM & Payroll");
    expect(banner).toHaveTextContent("5 days remaining before permanent deletion");
    expect(screen.getByTestId("retention-email-sent-hrm")).toHaveTextContent(
      "7-day warning email sent"
    );
    expect(within(banner).getByRole("link", { name: "Manage / Restore" })).toHaveAttribute(
      "href",
      APP_ROUTES.ADMIN_BILLING
    );
  });

  it("groups AdminSidebarContent by module, omits Platform link completely, and displays retention & locked badges", () => {
    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <AdminSidebarContent
            dashboard={SAMPLE_DASHBOARD}
            accent="#0F766E"
            sidebarItems={SAMPLE_DASHBOARD.ui_config.sidebar_items}
            enabledModules={new Set(SAMPLE_DASHBOARD.company.enabled_modules)}
            scopedBranchName={null}
            onLogout={vi.fn()}
          />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("admin-sidebar-group-core")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-billing")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-commerce")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-accounting")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-hrm")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-content")).toBeInTheDocument();
    expect(screen.getByTestId("admin-sidebar-group-ops")).toBeInTheDocument();

    // Platform jump link is strictly removed
    expect(screen.queryByRole("link", { name: /^Platform$/i })).not.toBeInTheDocument();

    // Retention badges shown on pending_deletion modules and plan
    expect(screen.getByTestId("sidebar-retention-badge-hrm")).toHaveTextContent("5d");
    expect(screen.getByTestId("sidebar-retention-badge-billing")).toHaveTextContent("14d");

    // Inventory is gated on MODULE_KEYS.INVENTORY (not COMMERCE), so it displays Locked
    const commerceGroup = screen.getByTestId("admin-sidebar-group-commerce");
    expect(within(commerceGroup).getByText("Locked")).toBeInTheDocument();
  });

  it("renders RetentionCountdownBanner standalone with exact days remaining and warning email status", () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <RetentionCountdownBanner notices={SAMPLE_NOTICES} />
        </LocaleProvider>
      </MemoryRouter>
    );

    const banner = screen.getByTestId("retention-countdown-banner");
    expect(banner).toHaveTextContent("5 days remaining before permanent deletion");
    expect(banner).toHaveTextContent("14 days remaining before permanent deletion");
    expect(screen.getByTestId("retention-email-sent-hrm")).toBeInTheDocument();
    expect(screen.queryByTestId("retention-email-sent-enterprise")).not.toBeInTheDocument();
  });

  it("ignores non-pending_deletion notices in RetentionCountdownBanner and blocks realm=platform in AdminShellView", () => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <RetentionCountdownBanner notices={[{ ...SAMPLE_NOTICES[0], status: "active" }]} />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(container).toBeEmptyDOMElement();

    mockUseAuth.mockReturnValue({
      token: "platform-realm-jwt",
      user: {
        id: "u-realm",
        email: "ops@nexus.dev",
        full_name: "Platform Ops",
        is_platform_admin: false,
        realm: "platform",
        memberships: {},
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route index element={<div>Tenant Dashboard</div>} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(screen.getByTestId("platform-tenant-isolation-block")).toBeInTheDocument();
    expect(mockDashboard).not.toHaveBeenCalled();
  });

  it("renders BillingModulesMarketplace with 30% discount strikethrough, dependency gating, and subscribe/cancel/restore callbacks", () => {
    const onSubscribe = vi.fn();
    const onRequestCancel = vi.fn();
    const onRestore = vi.fn();

    render(
      <LocaleProvider>
        <BillingModulesMarketplace
          modules={SAMPLE_MODULES}
          discountPct={30}
          enabledModules={new Set([MODULE_KEYS.BLOG, MODULE_KEYS.ACCOUNTING])}
          busy={false}
          onSubscribe={onSubscribe}
          onRequestCancel={onRequestCancel}
          onRestore={onRestore}
        />
      </LocaleProvider>
    );

    // Discounted strikethrough price for Commerce ($49.00 -> $34.30)
    expect(screen.getByTestId("module-base-price-commerce")).toHaveTextContent("$49.00");
    expect(screen.getByTestId("module-effective-price-commerce")).toHaveTextContent("$34.30");
    expect(screen.getByTestId("module-card-commerce")).toHaveTextContent("-30%");

    // Inventory depends on Commerce (which is not enabled yet) -> subscribe button is disabled
    expect(screen.getByTestId("module-depends-inventory")).toHaveTextContent("Requires: commerce");
    expect(screen.getByTestId("subscribe-module-inventory")).toBeDisabled();

    // Subscribe on Commerce fires callback
    fireEvent.click(screen.getByTestId("subscribe-module-commerce"));
    expect(onSubscribe).toHaveBeenCalledWith(MODULE_KEYS.COMMERCE);

    // Cancel on active Accounting fires callback with module entry
    fireEvent.click(screen.getByTestId("cancel-module-accounting"));
    expect(onRequestCancel).toHaveBeenCalledWith(
      expect.objectContaining({ code: MODULE_KEYS.ACCOUNTING })
    );

    // Restore on pending_deletion HRM fires callback
    expect(screen.getByTestId("module-status-hrm")).toHaveTextContent("Pending Deletion · 5d left");
    fireEvent.click(screen.getByTestId("restore-module-hrm"));
    expect(onRestore).toHaveBeenCalledWith(MODULE_KEYS.HRM);

    // Pending-deletion dependent module (inventory without commerce) disables Restore with hint
    render(
      <LocaleProvider>
        <BillingModulesMarketplace
          modules={[{ ...SAMPLE_MODULES[2], status: "pending_deletion", days_remaining: 10 }]}
          discountPct={30}
          enabledModules={new Set([MODULE_KEYS.BLOG])}
          busy={false}
          onSubscribe={onSubscribe}
          onRequestCancel={onRequestCancel}
          onRestore={onRestore}
        />
      </LocaleProvider>
    );
    const restoreInvBtn = screen.getByTestId("restore-module-inventory");
    expect(restoreInvBtn).toBeDisabled();
    expect(restoreInvBtn).toHaveAttribute("title", "Requires: commerce");
  });

  it("renders BillingRetentionAlerts and triggers plan/module restore callbacks", () => {
    const onRestorePlan = vi.fn();
    const onRestoreModule = vi.fn();

    render(
      <LocaleProvider>
        <BillingRetentionAlerts
          notices={SAMPLE_NOTICES}
          busy={false}
          onRestorePlan={onRestorePlan}
          onRestoreModule={onRestoreModule}
        />
      </LocaleProvider>
    );

    fireEvent.click(screen.getByTestId("retention-restore-module-hrm"));
    expect(onRestoreModule).toHaveBeenCalledWith(MODULE_KEYS.HRM);

    fireEvent.click(screen.getByTestId("retention-restore-plan-enterprise"));
    expect(onRestorePlan).toHaveBeenCalledTimes(1);
  });

  it("removes Admin jump button and #handoff= token from PlatformCompaniesPanel storefront link", () => {
    const overview: PlatformOverview = {
      cloud_provider: "local",
      plans: [
        {
          code: "enterprise",
          name: "Enterprise",
          monthly_price_cents: 29900,
          commission_rate_bps: 100,
          max_branches: 20,
          module_discount_pct: 30,
          default_modules: ["blog"],
          included_modules: ["blog"],
          description: "Enterprise plan",
          version_lock: 1,
        },
      ],
      companies: [
        {
          id: "comp-1",
          slug: "kuro-group",
          name: "Kuro Group",
          industry: "coffee",
          schema_name: "company_kuro_group",
          owner_email: "owner@kuro.dev",
          status: "active",
          plan_code: "enterprise",
          enabled_modules: ["blog", "commerce"],
          monthly_price_cents: 29900,
          max_branches: 20,
          version_lock: 2,
        },
      ],
      revenue: {
        subscription_mrr_cents: 29900,
        commission_collected_cents: 0,
        commission_outstanding_cents: 0,
        invoices: [],
      },
    };

    render(
      <LocaleProvider>
        <PlatformCompaniesPanel
          overview={overview}
          busy={false}
          slug=""
          name=""
          ownerEmail=""
          industry="coffee"
          planCode="enterprise"
          onSlugChange={vi.fn()}
          onNameChange={vi.fn()}
          onOwnerEmailChange={vi.fn()}
          onIndustryChange={vi.fn()}
          onPlanCodeChange={vi.fn()}
          onToggleCompanyStatus={vi.fn().mockResolvedValue(undefined)}
          onOnboardCompany={vi.fn()}
        />
      </LocaleProvider>
    );

    expect(screen.queryByRole("link", { name: /^Admin$/i })).not.toBeInTheDocument();
    const portalLink = screen.getByRole("link", { name: "Portal" });
    expect(portalLink.getAttribute("href")).toContain("kuro-group.localhost");
    expect(portalLink.getAttribute("href")).not.toContain("#handoff=");
  });

  it("shows executed_by_role badges and db_owner control-plane notice in PlatformOpsPanel", () => {
    const overview: PlatformOverview = {
      cloud_provider: "local",
      plans: [],
      companies: [],
      revenue: {
        subscription_mrr_cents: 0,
        commission_collected_cents: 0,
        commission_outstanding_cents: 0,
        invoices: [],
      },
    };
    const migrations: PlatformMigrationsStatus = {
      latest_control_version: "0005_phase4a_modular_billing_retention",
      latest_company_version: "0005_company_audit_outbox",
      total_control_migrations: 5,
      total_company_migrations: 5,
      tenant_migrations_managed_by: "msb_owner",
      schemas: [
        {
          target_schema: "public",
          company_slug: null,
          status: "active",
          applied_count: 5,
          expected_count: 5,
          latest_version: "0005_phase4a_modular_billing_retention",
          up_to_date: true,
          last_applied_at: "2026-12-30T00:00:00Z",
          executed_by_role: "msb_admin",
        },
        {
          target_schema: "company_kuro_group",
          company_slug: "kuro-group",
          status: "active",
          applied_count: 5,
          expected_count: 5,
          latest_version: "0005_company_audit_outbox",
          up_to_date: true,
          last_applied_at: "2026-12-30T00:00:00Z",
          executed_by_role: "msb_owner",
        },
      ],
    };

    render(
      <LocaleProvider>
        <PlatformOpsPanel
          overview={overview}
          migrations={migrations}
          busy={false}
          onRunPendingMigrations={vi.fn().mockResolvedValue(undefined)}
        />
      </LocaleProvider>
    );

    expect(screen.getByTestId("migration-role-public")).toHaveTextContent("msb_admin");
    expect(screen.getByTestId("migration-role-company_kuro_group")).toHaveTextContent("msb_owner");
    expect(screen.getByText(/control-plane \(public\) migrations only/i)).toBeInTheDocument();
  });

  it("filters DemoRoleButtons strictly by hostMode realm and prevents cross-realm token handoff in PortalHubView", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <LocaleProvider>
        <DemoRoleButtons onSelect={onSelect} hostMode={{ kind: "platform" }} />
      </LocaleProvider>
    );
    expect(screen.getByText("platform@nexus.dev")).toBeInTheDocument();
    expect(screen.queryByText("owner@kuro.dev")).not.toBeInTheDocument();

    rerender(
      <LocaleProvider>
        <DemoRoleButtons onSelect={onSelect} hostMode={{ kind: "company", slug: "volt-labs" }} />
      </LocaleProvider>
    );
    expect(screen.queryByText("platform@nexus.dev")).not.toBeInTheDocument();
    expect(screen.getByText("owner@volt.dev")).toBeInTheDocument();

    // PortalHubView: platform admin gets token on Platform Console ONLY, never on company links
    mockUseAuth.mockReturnValue({
      token: "platform-secret-jwt",
      user: {
        id: "u-platform",
        email: "platform@nexus.dev",
        full_name: "Platform Admin",
        is_platform_admin: true,
        realm: "platform",
        memberships: {},
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    const directory: DirectoryResponse = {
      cloud_provider: "local",
      mailpit_ui_url: "http://localhost:8025",
      plans: [
        {
          code: "enterprise",
          name: "Enterprise",
          monthly_price_cents: 29900,
          commission_rate_bps: 100,
          max_branches: 20,
          module_discount_pct: 30,
          default_modules: ["blog"],
          included_modules: ["blog"],
          description: "Enterprise plan",
          version_lock: 1,
        },
      ],
      companies: [
        {
          id: "comp-1",
          slug: "kuro-group",
          name: "Kuro Group",
          industry: "coffee",
          schema_name: "company_kuro_group",
          owner_email: "owner@kuro.dev",
          status: "active",
          plan_code: "enterprise",
          enabled_modules: ["blog"],
          monthly_price_cents: 29900,
          max_branches: 20,
          version_lock: 1,
        },
      ],
    };

    render(
      <LocaleProvider>
        <PortalHubView initialDirectory={directory} />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("link", { name: /Platform Operator Console/i }).getAttribute("href")
    ).toContain("#handoff=platform-secret-jwt");
    expect(
      screen.getByRole("link", { name: "Open Company Portal" }).getAttribute("href")
    ).not.toContain("#handoff=");
    expect(
      screen.getByRole("link", { name: "Modular Workspace" }).getAttribute("href")
    ).not.toContain("#handoff=");
    expect(screen.getByText("30% off modules")).toBeInTheDocument();
  });

  it("wires BillingSubscriptionView module subscribe/cancel/restore & plan cancel/restore flows", async () => {
    const billingFixture: CompanyBilling = {
      current_billing_month: "2026-12",
      next_settlement_date: "2027-01-01",
      commission_rate_bps: 100,
      current_month_net_sales_cents: 100000,
      current_month_estimated_fee_cents: 1000,
      plan_code: "enterprise",
      max_branches: 20,
      module_discount_pct: 30,
      registered_at: "2026-01-15T00:00:00Z",
      billing_anchor_day: 15,
      next_billing_at: "2027-01-15T00:00:00Z",
      plan_status: "active",
      plan_cancelled_at: null,
      plan_purge_after: null,
      plan_days_remaining: null,
      enabled_modules: [MODULE_KEYS.BLOG, MODULE_KEYS.ACCOUNTING],
      module_catalog: SAMPLE_MODULES,
      retention_notices: [SAMPLE_NOTICES[0]],
      available_plans: [
        {
          code: "enterprise",
          name: "Enterprise",
          monthly_price_cents: 29900,
          commission_rate_bps: 100,
          max_branches: 20,
          module_discount_pct: 30,
          default_modules: [MODULE_KEYS.BLOG],
          included_modules: [MODULE_KEYS.BLOG],
          description: "Enterprise tier",
          version_lock: 1,
        },
      ],
      invoices: [
        {
          id: "inv-anniv",
          invoice_number: "INV-ANNIV-KURO-202612",
          company_id: "comp-1",
          billing_month: "2026-12",
          due_date: "2027-01-15",
          gross_sales_cents: 100000,
          refunds_cents: 0,
          net_sales_cents: 100000,
          commission_rate_bps: 100,
          commission_due_cents: 1000,
          plan_fee_cents: 29900,
          modules_fee_cents: 4130,
          total_due_cents: 35030,
          period_start: "2026-11-15",
          period_end: "2026-12-15",
          module_breakdown: [
            {
              module_code: MODULE_KEYS.ACCOUNTING,
              module_name: "Double-Entry Accounting",
              effective_price_cents: 4130,
            },
          ],
          calculated_by_role: "msb_owner",
          status: "issued",
          branch_breakdown: [],
          paid_at: null,
        },
      ],
      recent_accruals: [],
    };

    mockUseAuth.mockReturnValue({
      token: "tenant-jwt",
      user: {
        id: "u-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        realm: "tenant",
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockDashboard.mockResolvedValue(SAMPLE_DASHBOARD);
    mockBillingOverview.mockResolvedValue(billingFixture);
    mockSubscribeModule.mockResolvedValue({ status: "active" });
    mockCancelModule.mockResolvedValue({ status: "pending_deletion" });
    mockRestoreModule.mockResolvedValue({ status: "active" });
    mockCancelPlan.mockResolvedValue({ status: "pending_deletion" });

    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN_BILLING]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route path="billing" element={<BillingSubscriptionView />} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByTestId("billing-modules-marketplace")).toBeInTheDocument();
    expect(screen.getByTestId("invoice-role-inv-anniv")).toHaveTextContent("msb_owner");
    expect(screen.getByTestId("invoice-module-inv-anniv-accounting")).toHaveTextContent(
      "Double-Entry Accounting: $41.30"
    );

    // Subscribe to commerce module
    fireEvent.click(screen.getByTestId("subscribe-module-commerce"));
    await waitFor(() => {
      expect(mockSubscribeModule).toHaveBeenCalledWith(
        "tenant-jwt",
        MODULE_KEYS.COMMERCE,
        expect.stringMatching(/^mod-commerce-/)
      );
    });

    // Cancel accounting module via ConfirmDangerModal
    fireEvent.click(screen.getByTestId("cancel-module-accounting"));
    const modal = screen.getByRole("dialog");
    fireEvent.click(within(modal).getByRole("button", { name: "Cancel Module" }));
    await waitFor(() => {
      expect(mockCancelModule).toHaveBeenCalledWith("tenant-jwt", MODULE_KEYS.ACCOUNTING);
    });

    // Restore HRM module
    fireEvent.click(screen.getByTestId("restore-module-hrm"));
    await waitFor(() => {
      expect(mockRestoreModule).toHaveBeenCalledWith("tenant-jwt", MODULE_KEYS.HRM);
    });

    // Cancel Plan via ConfirmDangerModal
    fireEvent.click(screen.getByTestId("cancel-plan-btn"));
    const planModal = screen.getByRole("dialog");
    fireEvent.click(within(planModal).getByRole("button", { name: "Cancel Plan" }));
    await waitFor(() => {
      expect(mockCancelPlan).toHaveBeenCalledWith("tenant-jwt");
    });
  });

  it("sends X-Auth-Realm on authApi.login and validates Phase 4A Zod schemas & billingApi endpoints", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: "tok",
            token_type: "bearer",
            user: {
              id: "u1",
              email: "platform@nexus.dev",
              full_name: "Platform Admin",
              is_platform_admin: true,
              realm: "platform",
              memberships: {},
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      )
      .mockResolvedValue(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

    await authApi.login("platform@nexus.dev", "DemoPass123!", "platform");
    const loginHeaders = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(loginHeaders.get("X-Auth-Realm")).toBe("platform");

    // Verify real unmocked schemas parse cleanly with defaults
    expect(
      UserInfoSchema.parse({
        id: "u2",
        email: "owner@kuro.dev",
        full_name: "Owner",
        is_platform_admin: false,
        realm: "tenant",
        memberships: {},
      }).realm
    ).toBe("tenant");
    expect(RetentionNoticeSchema.parse(SAMPLE_NOTICES[0]).days_remaining).toBe(5);
    expect(ModuleCatalogEntrySchema.parse(SAMPLE_MODULES[1]).effective_price_cents).toBe(3430);
    expect(
      PlatformMigrationsStatusSchema.parse({
        latest_control_version: "0005",
        latest_company_version: "0005",
        total_control_migrations: 5,
        total_company_migrations: 5,
        schemas: [],
      }).tenant_migrations_managed_by
    ).toBe("msb_owner");
    expect(
      CompanyBillingSchema.parse({
        current_billing_month: "2026-12",
        next_settlement_date: "2027-01-01",
        commission_rate_bps: 100,
        current_month_net_sales_cents: 0,
        current_month_estimated_fee_cents: 0,
        plan_code: "starter",
        max_branches: 1,
        enabled_modules: ["blog"],
        available_plans: [],
        invoices: [],
        recent_accruals: [],
      }).billing_anchor_day
    ).toBe(1);

    // Ensure endpoint constants exist
    expect(API_ENDPOINTS.ADMIN_BILLING_MODULES).toBe("/api/admin/billing/modules");
    expect(API_ENDPOINTS.ADMIN_BILLING_PLAN_CANCEL).toBe("/api/admin/billing/plan/cancel");
    expect(API_ENDPOINTS.ADMIN_BILLING_PLAN_RESTORE).toBe("/api/admin/billing/plan/restore");
    expect(billingApi.subscribeModule).toBeTypeOf("function");
  });
});
