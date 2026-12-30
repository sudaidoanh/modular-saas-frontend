import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Branch, DashboardResponse } from "~/core/schemas";
import { BranchesAdminView } from "~/domains/branches/BranchesAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockBranchesList = vi.fn();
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
  };
});

vi.mock("~/core/api/domainApis", () => ({
  branchesApi: {
    list: (...args: unknown[]) => mockBranchesList(...args),
    create: (...args: unknown[]) => mockBranchesCreate(...args),
    update: (...args: unknown[]) => mockBranchesUpdate(...args),
    archive: (...args: unknown[]) => mockBranchesArchive(...args),
  },
}));

const SAMPLE_BRANCHES: Branch[] = [
  {
    id: "branch-hq",
    code: "HQ-01",
    name: "Saigon HQ",
    city: "Ho Chi Minh City",
    address: "123 Nguyen Hue",
    manager_name: "Minh Tran",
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
    is_headquarters: false,
    is_active: true,
    version_lock: 1,
    created_at: "2026-02-01T00:00:00Z",
  },
  {
    id: "branch-dn",
    code: "DN-03",
    name: "Da Nang Hub",
    city: "Da Nang",
    address: "88 Bach Dang",
    manager_name: "An Vo",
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
    sidebar_items: [],
    dashboard_panels: [],
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.BRANCHES_MANAGE],
  },
};

describe("BranchesAdminView", () => {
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
    mockBranchesCreate.mockResolvedValue({ id: "branch-new" });
    mockBranchesUpdate.mockResolvedValue({ status: "updated" });
    mockBranchesArchive.mockResolvedValue({ status: "archived" });
  });

  it("renders Active and Archived status badges and shows Archive only for non-HQ active branches", async () => {
    render(
      <LocaleProvider>
        <BranchesAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Saigon HQ")).toBeInTheDocument();
    expect(screen.getByTestId("branch-status-branch-hq")).toHaveTextContent("Active");
    expect(screen.getByTestId("branch-status-branch-hn")).toHaveTextContent("Active");
    expect(screen.getByTestId("branch-status-branch-dn")).toHaveTextContent("Archived");

    expect(screen.queryByTestId("archive-branch-branch-hq")).not.toBeInTheDocument();
    expect(screen.getByTestId("archive-branch-branch-hn")).toBeInTheDocument();
    expect(screen.queryByTestId("archive-branch-branch-dn")).not.toBeInTheDocument();
  });

  it("supports inline edit and save for a branch card, and cancel without calling update", async () => {
    render(
      <LocaleProvider>
        <BranchesAdminView />
      </LocaleProvider>
    );

    await screen.findByText("Hanoi Flagship");

    fireEvent.click(screen.getByTestId("edit-branch-branch-hn"));

    const nameInput = screen.getByLabelText("Edit name for HN-02");
    expect(nameInput).toHaveValue("Hanoi Flagship");
    fireEvent.change(nameInput, { target: { value: "Hanoi Flagship v2" } });
    fireEvent.change(screen.getByLabelText("Edit city for HN-02"), {
      target: { value: "Ha Noi" },
    });
    fireEvent.change(screen.getByLabelText("Edit address for HN-02"), {
      target: { value: "99 Hoan Kiem" },
    });
    fireEvent.change(screen.getByLabelText("Edit manager for HN-02"), {
      target: { value: "Quynh Le" },
    });

    fireEvent.click(screen.getByTestId("cancel-branch-branch-hn"));
    expect(mockBranchesUpdate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("edit-branch-branch-hn"));
    fireEvent.change(screen.getByLabelText("Edit name for HN-02"), {
      target: { value: "Hanoi Flagship v2" },
    });
    fireEvent.change(screen.getByLabelText("Edit city for HN-02"), {
      target: { value: "Ha Noi" },
    });
    fireEvent.change(screen.getByLabelText("Edit address for HN-02"), {
      target: { value: "99 Hoan Kiem" },
    });
    fireEvent.change(screen.getByLabelText("Edit manager for HN-02"), {
      target: { value: "Quynh Le" },
    });
    fireEvent.click(screen.getByTestId("save-branch-branch-hn"));

    await waitFor(() => {
      expect(mockBranchesUpdate).toHaveBeenCalledWith("test-jwt-token", "branch-hn", {
        name: "Hanoi Flagship v2",
        city: "Ha Noi",
        address: "99 Hoan Kiem",
        manager_name: "Quynh Le",
      });
    });
    await waitFor(() => {
      expect(mockBranchesList).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("archives a non-HQ active branch and reloads list and dashboard", async () => {
    render(
      <LocaleProvider>
        <BranchesAdminView />
      </LocaleProvider>
    );

    await screen.findByText("Hanoi Flagship");
    fireEvent.click(screen.getByTestId("archive-branch-branch-hn"));

    await waitFor(() => {
      expect(mockBranchesArchive).toHaveBeenCalledWith("test-jwt-token", "branch-hn");
    });
    await waitFor(() => {
      expect(mockBranchesList).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("hides Edit, Archive, and Create controls when user lacks branches:manage", async () => {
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
      <LocaleProvider>
        <BranchesAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Hanoi Flagship")).toBeInTheDocument();
    expect(screen.queryByTestId("edit-branch-branch-hn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("archive-branch-branch-hn")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Branch Name")).not.toBeInTheDocument();
  });
});
