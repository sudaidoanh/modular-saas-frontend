import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Branch, DashboardResponse } from "~/core/schemas";
import { BranchDetailView } from "~/domains/branches/BranchDetailView";
import { BranchFormView } from "~/domains/branches/BranchFormView";
import { BranchesAdminView } from "~/domains/branches/BranchesAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockBranchesList = vi.fn();
const mockBranchesListPaginated = vi.fn();
const mockBranchesGetById = vi.fn();
const mockBranchesCreate = vi.fn();
const mockBranchesUpdate = vi.fn();
const mockBranchesArchive = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useOutletContext: () => mockUseOutletContext(),
    useNavigate: () => mockNavigate,
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    branchesApi: {
      list: (...args: unknown[]) => mockBranchesList(...args),
      listPaginated: (...args: unknown[]) => mockBranchesListPaginated(...args),
      getById: (...args: unknown[]) => mockBranchesGetById(...args),
      create: (...args: unknown[]) => mockBranchesCreate(...args),
      update: (...args: unknown[]) => mockBranchesUpdate(...args),
      archive: (...args: unknown[]) => mockBranchesArchive(...args),
    },
  };
});

const SAMPLE_BRANCHES: Branch[] = [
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
  {
    id: "branch-hn",
    code: "HN-02",
    name: "Hanoi Flagship",
    city: "Hanoi",
    address: "45 Trang Tien",
    manager_name: "Linh Pham",
    description: "",
    translations: {},
    is_headquarters: false,
    is_active: true,
    version_lock: 2,
    created_at: "2026-02-01T00:00:00Z",
  },
  {
    id: "branch-dn",
    code: "DN-03",
    name: "Da Nang Hub",
    city: "Da Nang",
    address: "88 Bach Dang",
    manager_name: "An Vo",
    description: "",
    translations: {},
    is_headquarters: false,
    is_active: false,
    version_lock: 1,
    created_at: "2026-03-01T00:00:00Z",
  },
];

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
    enabled_modules: ["commerce"],
  },
  branches: SAMPLE_BRANCHES,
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
    sidebar_items: [],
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
  retention_notices: [],
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.BRANCHES_MANAGE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

describe("BranchesAdminView & Dedicated Detail/Form Views", () => {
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
    mockBranchesList.mockResolvedValue(SAMPLE_BRANCHES);
    mockBranchesListPaginated.mockResolvedValue({
      items: SAMPLE_BRANCHES,
      total: SAMPLE_BRANCHES.length,
    });
    mockBranchesGetById.mockResolvedValue(SAMPLE_BRANCHES[1]);
    mockBranchesCreate.mockResolvedValue({ id: "branch-new" });
    mockBranchesUpdate.mockResolvedValue({ status: "updated" });
    mockBranchesArchive.mockResolvedValue({ status: "archived" });
  });

  it("renders read-only branch cards with zero inline forms, status badges, and dedicated links", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <BranchesAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Saigon HQ")).toBeInTheDocument();
    expect(
      screen.getByTestId("branch-card-branch-hq").querySelectorAll("form, input, select")
    ).toHaveLength(0);
    expect(screen.getByTestId("pagination-bar")).toBeInTheDocument();

    expect(screen.getByTestId("branch-status-branch-hq")).toHaveTextContent("Active");
    expect(screen.getByTestId("branch-status-branch-hn")).toHaveTextContent("Active");
    expect(screen.getByTestId("branch-status-branch-dn")).toHaveTextContent("Archived");

    expect(screen.getByTestId("new-branch-link")).toHaveAttribute("href", "/admin/branches/new");
    expect(screen.getByTestId("view-branch-branch-hn")).toHaveAttribute(
      "href",
      "/admin/branches/branch-hn"
    );
    expect(screen.getByTestId("edit-branch-branch-hn")).toHaveAttribute(
      "href",
      "/admin/branches/branch-hn/edit"
    );

    expect(screen.queryByTestId("archive-branch-branch-hq")).not.toBeInTheDocument();
    expect(screen.getByTestId("archive-branch-branch-hn")).toBeInTheDocument();
    expect(screen.queryByTestId("archive-branch-branch-dn")).not.toBeInTheDocument();
  });

  it("gates branch archiving behind ConfirmDangerModal", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <BranchesAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    await screen.findByText("Hanoi Flagship");
    fireEvent.click(screen.getByTestId("archive-branch-branch-hn"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockBranchesArchive).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockBranchesArchive).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("archive-branch-branch-hn"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Archive" }));

    await waitFor(() => {
      expect(mockBranchesArchive).toHaveBeenCalledWith("test-jwt-token", "branch-hn");
      expect(mockBranchesListPaginated).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("hides Create/Edit/Archive controls without branches:manage while keeping Detail link", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "seller@kuro.dev",
          full_name: "Seller",
          role: "seller",
          branch_scope_id: "branch-hn",
          permissions: [],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    render(
      <MemoryRouter>
        <LocaleProvider>
          <BranchesAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Hanoi Flagship")).toBeInTheDocument();
    expect(screen.getByTestId("view-branch-branch-hn")).toBeInTheDocument();
    expect(screen.queryByTestId("new-branch-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-branch-branch-hn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("archive-branch-branch-hn")).not.toBeInTheDocument();
  });

  it("creates a branch on dedicated create page with Idempotency-Key", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/branches/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/branches/new" element={<BranchFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Branch Code"), { target: { value: "ct-04" } });
    fireEvent.change(screen.getByLabelText("Branch Name"), {
      target: { value: "Can Tho Outlet" },
    });
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "Can Tho" } });
    fireEvent.change(screen.getByLabelText("Street Address"), {
      target: { value: "10 Ninh Kieu" },
    });
    fireEvent.change(screen.getByLabelText("Branch Manager"), {
      target: { value: "Huy Nguyen" },
    });
    fireEvent.change(screen.getByLabelText("Branch Description"), {
      target: { value: "Mekong riverside flagship" },
    });
    fireEvent.click(screen.getByTestId("submit-branch-form"));

    await waitFor(() => {
      expect(mockBranchesCreate).toHaveBeenCalledWith(
        "test-jwt-token",
        {
          code: "CT-04",
          name: "Can Tho Outlet",
          city: "Can Tho",
          address: "10 Ninh Kieu",
          manager_name: "Huy Nguyen",
          description: "Mekong riverside flagship",
          translations: {},
        },
        expect.stringMatching(/^branch-create-/)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/admin/branches");
    });
  });

  it("edits a branch with version_lock and renders StaleVersionBanner on 409 Conflict with reload recovery", async () => {
    mockBranchesUpdate.mockRejectedValueOnce(new ApiError("Stale version", 409));

    render(
      <MemoryRouter initialEntries={["/admin/branches/branch-hn/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/branches/:id/edit" element={<BranchFormView mode="edit" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("Hanoi Flagship")).toBeInTheDocument();
    expect(screen.getByTestId("branch-form-version")).toHaveTextContent("v2");

    fireEvent.change(screen.getByLabelText("Branch Name"), {
      target: { value: "Hanoi Flagship v2" },
    });
    fireEvent.click(screen.getByTestId("submit-branch-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockBranchesUpdate).toHaveBeenCalledWith(
      "test-jwt-token",
      "branch-hn",
      expect.objectContaining({ name: "Hanoi Flagship v2", version_lock: 2 })
    );

    mockBranchesGetById.mockResolvedValueOnce({ ...SAMPLE_BRANCHES[1], version_lock: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("branch-form-version")).toHaveTextContent("v3");
    });
  });

  it("renders BranchDetailView and archives via ConfirmDangerModal redirecting to /admin/branches", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/branches/branch-hn"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/branches/:id" element={<BranchDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Hanoi Flagship")).toBeInTheDocument();
    expect(screen.getByTestId("branch-detail-version")).toHaveTextContent("v2");
    expect(screen.getByTestId("detail-edit-branch")).toHaveAttribute(
      "href",
      "/admin/branches/branch-hn/edit"
    );

    fireEvent.click(screen.getByTestId("detail-archive-branch"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Archive" }));

    await waitFor(() => {
      expect(mockBranchesArchive).toHaveBeenCalledWith("test-jwt-token", "branch-hn");
      expect(mockNavigate).toHaveBeenCalledWith("/admin/branches");
    });
  });
});
