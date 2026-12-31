import { fireEvent, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse } from "~/core/schemas";
import { AdminShellView } from "~/domains/isolation/AdminShellView";
import { DashboardView } from "~/domains/isolation/DashboardView";

const mockUseAuth = vi.fn();
const mockDashboard = vi.fn();
const mockListTenantNotifications = vi.fn();
const mockMarkTenantNotificationsRead = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("~/core/api/domainApis", () => ({
  isolationApi: {
    dashboard: (...args: unknown[]) => mockDashboard(...args),
  },
  realtimeApi: {
    listTenantNotifications: (...args: unknown[]) => mockListTenantNotifications(...args),
    markTenantNotificationsRead: (...args: unknown[]) => mockMarkTenantNotificationsRead(...args),
  },
}));

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    module_discount_pct: 30,
    enabled_modules: [
      MODULE_KEYS.COMMERCE,
      MODULE_KEYS.INVENTORY,
      MODULE_KEYS.ACCOUNTING,
      MODULE_KEYS.HRM,
      MODULE_KEYS.LOOKUP,
      MODULE_KEYS.BLOG,
      MODULE_KEYS.ASYNC_JOBS,
    ],
  },
  branches: [
    {
      id: "branch-hq",
      code: "HQ-01",
      name: "Saigon HQ",
      city: "Ho Chi Minh City",
      address: "123 Nguyen Hue",
      manager_name: "Minh Tran",
      description: "",
      translations: {},
      is_headquarters: true,
      is_active: true,
      version_lock: 1,
      created_at: "2026-01-01T00:00:00Z",
    },
  ],
  metrics: {
    revenue_cents: 450000,
    paid_order_count: 12,
    journal_entries: 34,
    branch_count: 3,
    employee_count: 9,
    product_count: 25,
    blog_posts: 4,
    lookup_records: 7,
  },
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 4500,
    unpaid_invoices: 1,
  },
  cloud: {
    provider: "local",
    secret_metadata: {},
  },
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
      { id: "orders", label: "Orders", path: APP_ROUTES.ADMIN_ORDERS, enabled: true },
      { id: "accounting", label: "Accounting", path: APP_ROUTES.ADMIN_ACCOUNTING, enabled: true },
      { id: "hrm", label: "HRM", path: APP_ROUTES.ADMIN_HRM, enabled: true },
      { id: "lookup", label: "Paid Lookup", path: APP_ROUTES.ADMIN_LOOKUP, enabled: true },
      { id: "blog", label: "Blog", path: APP_ROUTES.ADMIN_BLOG, enabled: true },
      { id: "builder", label: "Builder", path: APP_ROUTES.ADMIN_BUILDER, enabled: true },
      { id: "jobs", label: "Jobs", path: APP_ROUTES.ADMIN_JOBS, enabled: true },
      { id: "isolation", label: "Isolation", path: APP_ROUTES.ADMIN_ISOLATION, enabled: true },
    ],
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [
      { id: "revenue", title: "Net Revenue", enabled: true },
      { id: "commission", title: "1% Platform Fee", enabled: true },
      { id: "branches", title: "Active Branches", enabled: true },
      { id: "accounting", title: "Journal Entries", enabled: true },
    ],
    translations: {},
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  retention_notices: [],
  actor: {
    email: "seller@kuro.dev",
    full_name: "Kuro Seller",
    role: "seller",
    branch_scope_id: "branch-hq",
    permissions: [
      PERMISSIONS.CATALOG_READ,
      PERMISSIONS.CATALOG_WRITE,
      PERMISSIONS.ORDERS_READ,
      PERMISSIONS.ORDERS_MANAGE,
      PERMISSIONS.JOBS_IMPORT,
    ],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderShell() {
  return render(
    <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
      <LocaleProvider>
        <Routes>
          <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
            <Route index element={<DashboardView />} />
            <Route path="catalog" element={<div>Catalog Page</div>} />
          </Route>
        </Routes>
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("AdminShellView & DashboardView Wave 1 fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      token: "test-jwt",
      user: {
        id: "user-seller",
        email: "seller@kuro.dev",
        full_name: "Kuro Seller",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "seller", branch_id: "branch-hq" } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockDashboard.mockResolvedValue(BASE_DASHBOARD);
    mockListTenantNotifications.mockResolvedValue({ unread_count: 0, notifications: [] });
    mockMarkTenantNotificationsRead.mockResolvedValue({ marked_read: 0 });
  });

  it("filters sidebar links by RBAC permissions, opens/closes mobile drawer, and binds all 4 dashboard KPI panels cleanly", async () => {
    renderShell();

    expect(await screen.findByTestId("dashboard-panel-revenue")).toHaveTextContent("$4,500.00");
    expect(screen.getByTestId("dashboard-panel-commission")).toHaveTextContent("$45.00");
    expect(screen.getByTestId("dashboard-panel-commission")).not.toHaveTextContent("local");
    expect(screen.getByTestId("dashboard-panel-branches")).toHaveTextContent("3 / 20");
    expect(screen.getByTestId("dashboard-panel-accounting")).toHaveTextContent("34");
    expect(screen.getByTestId("dashboard-panel-accounting")).not.toHaveTextContent("local");

    // Seller sees permitted links + dashboard + team (for password change), hides unpermitted links
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Team & Scope" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Catalog" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Inventory" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Async Jobs" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Accounting" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "HRM & Payroll" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Branches" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Billing & 1% Fee" })).not.toBeInTheDocument();

    // Mobile drawer opens via Hamburger button and closes on link navigation
    fireEvent.click(screen.getByRole("button", { name: "Toggle navigation" }));
    const drawer = screen.getByTestId("admin-mobile-drawer");
    expect(drawer).toBeInTheDocument();

    fireEvent.click(within(drawer).getByRole("link", { name: "Catalog" }));
    expect(screen.queryByTestId("admin-mobile-drawer")).not.toBeInTheDocument();
    expect(await screen.findByText("Catalog Page")).toBeInTheDocument();
  });

  it("translates sidebar labels and dashboard KPI panel titles in VI mode", async () => {
    renderShell();

    expect(await screen.findByTestId("dashboard-panel-commission")).toBeInTheDocument();
    const switchers = screen.getAllByRole("button", { name: /switch language/i });
    fireEvent.click(switchers[0]);

    expect(screen.getByTestId("dashboard-panel-revenue")).toHaveTextContent("Doanh thu Thuần");
    expect(screen.getByTestId("dashboard-panel-commission")).toHaveTextContent("Phí Nền tảng 1%");
    expect(screen.getByTestId("dashboard-panel-branches")).toHaveTextContent("Chi nhánh Hoạt động");
    expect(screen.getByTestId("dashboard-panel-accounting")).toHaveTextContent("Bút toán Kế toán");
    expect(screen.getByRole("link", { name: "Tổng quan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tồn kho" })).toBeInTheDocument();
  });

  it("renders uploaded company logo and localized brand name in AdminSidebarContent and mobile sticky header", async () => {
    mockDashboard.mockResolvedValueOnce({
      ...BASE_DASHBOARD,
      ui_config: {
        ...BASE_DASHBOARD.ui_config,
        logo_url: "/api/public/workspace/logo?company=kuro-group",
        translations: {
          vi: { brand_name: "Tập đoàn Kuro" },
        },
      },
    });

    renderShell();

    const logo = await screen.findByTestId("admin-sidebar-logo");
    expect(logo).toHaveAttribute(
      "src",
      "http://localhost:8000/api/public/workspace/logo?company=kuro-group"
    );
    const mobileLogo = screen.getByTestId("admin-mobile-header-logo");
    expect(mobileLogo).toHaveAttribute(
      "src",
      "http://localhost:8000/api/public/workspace/logo?company=kuro-group"
    );
    expect(screen.getByTestId("admin-mobile-header-brand")).toHaveTextContent("Kuro Group");

    const switchers = screen.getAllByRole("button", { name: /switch language/i });
    fireEvent.click(switchers[0]);
    expect(screen.getByTestId("admin-mobile-header-brand")).toHaveTextContent("Tập đoàn Kuro");
  });
});
