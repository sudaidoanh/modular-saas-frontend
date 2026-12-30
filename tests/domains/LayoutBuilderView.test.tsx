import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse } from "~/core/schemas";
import { LayoutBuilderView } from "~/domains/layout_builder/LayoutBuilderView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockUpdateLayout = vi.fn();
const mockUploadLogo = vi.fn();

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
      uploadLogo: (...args: unknown[]) => mockUploadLogo(...args),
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
    module_discount_pct: 30,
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
    custom_pages: [],
    home_featured_limit: 4,
    home_blog_limit: 3,
    home_lookup_limit: 3,
    dashboard_panels: [{ id: "rev", title: "Revenue", enabled: true }],
    translations: {},
    version_lock: 4,
    updated_at: "2026-12-30T00:00:00Z",
  },
  retention_notices: [],
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.LAYOUT_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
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
    mockUploadLogo.mockResolvedValue({
      logo_url: "/api/public/workspace/logo?company=kuro-group",
      version_lock: 5,
    });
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

  it("supports logo upload, logo presets, showcase limits, end-user sidebar builder, and EN/VI SEO fields", async () => {
    renderView();

    // Upload logo updates logo_url + version_lock immediately
    const file = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    fireEvent.change(screen.getByTestId("builder-logo-file-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(mockUploadLogo).toHaveBeenCalledWith("test-jwt-token", file);
      expect(screen.getByTestId("layout-version-lock")).toHaveTextContent("Version lock: v5");
    });
    expect(screen.getByTestId("builder-logo-preview")).toHaveAttribute(
      "src",
      expect.stringContaining("/api/public/workspace/logo?company=kuro-group")
    );

    // Quick preset button switches logo_url cleanly
    fireEvent.click(screen.getByRole("button", { name: "Volt Brand Mark" }));
    expect(screen.getByTestId("builder-logo-preview")).toHaveAttribute(
      "src",
      "/images/logo-volt.svg"
    );

    // Homepage showcase limits
    fireEvent.change(screen.getByLabelText("Featured Products Limit"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("Latest Articles Limit"), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText("Lookup Previews Limit"), { target: { value: "5" } });

    // End-user sidebar toggle + Add sidebar item
    fireEvent.click(screen.getByLabelText("Show storefront sidebar for visitors"));
    fireEvent.click(screen.getByRole("button", { name: /Add Navigation Link/i }));

    // Edit VI localized Brand & SEO
    const localizedPanel = screen.getByTestId("localized-fields-input");
    fireEvent.click(within(localizedPanel).getByTestId("localized-tab-vi"));
    fireEvent.change(within(localizedPanel).getByLabelText(/Company Display Name/i), {
      target: { value: "Tập đoàn Kuro" },
    });
    fireEvent.change(within(localizedPanel).getByLabelText(/SEO Meta Title/i), {
      target: { value: "Tập đoàn Kuro — Cửa hàng chính thức" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));

    await waitFor(() => {
      expect(mockUpdateLayout).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          logo_url: "/images/logo-volt.svg",
          home_featured_limit: 8,
          home_blog_limit: 6,
          home_lookup_limit: 5,
          show_storefront_sidebar: false,
          storefront_sidebar: [
            expect.objectContaining({ label: "Catalog", path: "/catalog", enabled: true }),
          ],
          translations: expect.objectContaining({
            vi: expect.objectContaining({
              brand_name: "Tập đoàn Kuro",
              seo_title: "Tập đoàn Kuro — Cửa hàng chính thức",
            }),
          }),
          version_lock: 5,
        })
      );
    });
  });

  it("preserves unsaved brandName and tagline edits across logo upload and submits updated version_lock", async () => {
    renderView();

    const brandInput = screen.getByLabelText("Company Display Name") as HTMLInputElement;
    const taglineInput = screen.getByLabelText("Tagline") as HTMLInputElement;

    fireEvent.change(brandInput, { target: { value: "Kuro Atelier Draft" } });
    fireEvent.change(taglineInput, { target: { value: "Unsaved Seasonal Tagline" } });

    const file = new File(["<svg/>"], "new-logo.svg", { type: "image/svg+xml" });
    fireEvent.change(screen.getByTestId("builder-logo-file-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(mockUploadLogo).toHaveBeenCalledWith("test-jwt-token", file);
      expect(screen.getByTestId("layout-version-lock")).toHaveTextContent("Version lock: v5");
    });

    // Logo upload must NOT reload dashboard (which would wipe unsaved drafts)
    expect(mockReloadDashboard).not.toHaveBeenCalled();
    expect(brandInput.value).toBe("Kuro Atelier Draft");
    expect(taglineInput.value).toBe("Unsaved Seasonal Tagline");

    fireEvent.click(screen.getByRole("button", { name: "Save Configuration" }));

    await waitFor(() => {
      expect(mockUpdateLayout).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          brand_name: "Kuro Atelier Draft",
          tagline: "Unsaved Seasonal Tagline",
          logo_url: "/api/public/workspace/logo?company=kuro-group",
          version_lock: 5,
        })
      );
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });
});
