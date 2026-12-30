import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "~/core/api/httpClient";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse } from "~/core/schemas";
import { LayoutBuilderView } from "~/domains/layout_builder/LayoutBuilderView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockUpdateLayout = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useOutletContext: () => mockUseOutletContext(),
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    portalApi: {
      updateLayout: (...args: unknown[]) => mockUpdateLayout(...args),
    },
  };
});

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    enabled_modules: ["commerce", "blog"],
  },
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 0,
    unpaid_invoices: 0,
  },
  cloud: { provider: "local", secret_metadata: {} },
  ui_config: {
    company_id: "comp-1",
    slug: "kuro-group",
    industry: "fashion",
    schema_name: "company_kuro_group",
    brand_name: "Kuro Group",
    tagline: "Tailored Outerwear",
    accent_color: "#0F766E",
    surface_theme: "light",
    seo_title: "Kuro Group",
    seo_description: "Outerwear",
    seo_keywords: "kuro, fashion",
    header_menu: [{ label: "Catalog", href: "#catalog" }],
    homepage_blocks: [
      {
        id: "hero",
        type: "hero",
        title: "Hero",
        subtitle: "Subtitle",
        cta_label: "Explore",
        enabled: true,
      },
    ],
    sidebar_items: [
      { id: "builder", label: "Portal Builder", path: "/admin/builder", enabled: true },
    ],
    show_storefront_sidebar: true,
    storefront_sidebar: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [{ id: "rev", title: "Revenue", enabled: true }],
    translations: {},
    version_lock: 4,
    updated_at: "2026-12-30T00:00:00Z",
  },
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.LAYOUT_WRITE],
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <LayoutBuilderView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("LayoutBuilderView", () => {
  const mockReloadDashboard = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      token: "test-jwt-token",
      user: {
        id: "user-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockUseOutletContext.mockReturnValue({
      dashboard: BASE_DASHBOARD,
      reloadDashboard: mockReloadDashboard,
    });
    mockUpdateLayout.mockResolvedValue({ ...BASE_DASHBOARD.ui_config, version_lock: 5 });
  });

  it("displays version_lock badge and submits version_lock in portalApi.updateLayout", async () => {
    renderView();

    expect(screen.getByTestId("layout-version-lock")).toHaveTextContent("Version lock: v4");

    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));

    await waitFor(() => {
      expect(mockUpdateLayout).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          brand_name: "Kuro Group",
          version_lock: 4,
        })
      );
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("renders StaleVersionBanner on 409 Conflict and reloads dashboard on Reload latest", async () => {
    mockUpdateLayout.mockRejectedValueOnce(new ApiError("Stale layout version", 409));

    renderView();
    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByTestId("stale-version-banner")).not.toBeInTheDocument();
  });
});
