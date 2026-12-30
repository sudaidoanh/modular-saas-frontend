import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Category, DashboardResponse, Product } from "~/core/schemas";
import { CatalogAdminView } from "~/domains/catalog/CatalogAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListCategories = vi.fn();
const mockCreateCategory = vi.fn();
const mockUpdateCategory = vi.fn();
const mockDeleteCategory = vi.fn();
const mockListProductsPaged = vi.fn();
const mockCreateProduct = vi.fn();
const mockUpdateProduct = vi.fn();
const mockDeleteProduct = vi.fn();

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
  commerceApi: {
    listCategories: (...args: unknown[]) => mockListCategories(...args),
    createCategory: (...args: unknown[]) => mockCreateCategory(...args),
    updateCategory: (...args: unknown[]) => mockUpdateCategory(...args),
    deleteCategory: (...args: unknown[]) => mockDeleteCategory(...args),
    listProductsPaged: (...args: unknown[]) => mockListProductsPaged(...args),
    createProduct: (...args: unknown[]) => mockCreateProduct(...args),
    updateProduct: (...args: unknown[]) => mockUpdateProduct(...args),
    deleteProduct: (...args: unknown[]) => mockDeleteProduct(...args),
  },
}));

const SAMPLE_CATEGORIES: Category[] = [
  {
    id: "cat-1",
    name: "Espresso",
    slug: "espresso",
    description: "",
    icon: "coffee",
    sort_order: 1,
    is_visible: true,
    version_lock: 1,
  },
];

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    category_id: "cat-1",
    category_name: "Espresso",
    category_slug: "espresso",
    sku: "ESP-001",
    name: "Single Origin",
    description: "",
    price_cents: 1200,
    currency: "USD",
    stock_qty: 15,
    image_url: "",
    is_active: true,
    version_lock: 1,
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
  branches: [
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
  ],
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
    permissions: [PERMISSIONS.CATALOG_WRITE],
  },
};

describe("CatalogAdminView", () => {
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
    mockListCategories.mockResolvedValue(SAMPLE_CATEGORIES);
    mockListProductsPaged.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      total: SAMPLE_PRODUCTS.length,
    });
    mockCreateCategory.mockResolvedValue({ id: "cat-new" });
    mockUpdateCategory.mockResolvedValue({ status: "updated" });
    mockDeleteCategory.mockResolvedValue({ status: "deleted" });
    mockCreateProduct.mockResolvedValue({ id: "prod-new" });
    mockUpdateProduct.mockResolvedValue({ status: "updated" });
    mockDeleteProduct.mockResolvedValue({ status: "deleted" });
  });

  it("allows inline editing of a category name and slug via commerceApi.updateCategory", async () => {
    render(
      <LocaleProvider>
        <CatalogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("/espresso")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("edit-category-cat-1"));
    expect(screen.getByLabelText("Edit name for category Espresso")).toHaveValue("Espresso");
    expect(screen.getByLabelText("Edit slug for category Espresso")).toHaveValue("espresso");

    fireEvent.click(screen.getByTestId("cancel-category-cat-1"));
    expect(mockUpdateCategory).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("edit-category-cat-1"));
    fireEvent.change(screen.getByLabelText("Edit name for category Espresso"), {
      target: { value: "Filter Coffee" },
    });
    fireEvent.change(screen.getByLabelText("Edit slug for category Espresso"), {
      target: { value: "filter-coffee" },
    });
    fireEvent.click(screen.getByTestId("save-category-cat-1"));

    await waitFor(() => {
      expect(mockUpdateCategory).toHaveBeenCalledWith("test-jwt-token", "cat-1", {
        name: "Filter Coffee",
        slug: "filter-coffee",
      });
    });
    await waitFor(() => {
      expect(mockListCategories).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("allows inline editing of a product name, price_cents, stock_qty, and branch_id", async () => {
    render(
      <LocaleProvider>
        <CatalogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("edit-product-prod-1"));
    expect(screen.getByLabelText("Edit name for product Single Origin")).toHaveValue(
      "Single Origin"
    );
    expect(screen.getByLabelText("Edit price_cents for product Single Origin")).toHaveValue(1200);
    expect(screen.getByLabelText("Edit stock_qty for product Single Origin")).toHaveValue(15);
    expect(screen.getByLabelText("Edit branch for product Single Origin")).toHaveValue("branch-hq");

    fireEvent.click(screen.getByTestId("cancel-product-prod-1"));
    expect(mockUpdateProduct).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("edit-product-prod-1"));
    fireEvent.change(screen.getByLabelText("Edit name for product Single Origin"), {
      target: { value: "Single Origin Reserve" },
    });
    fireEvent.change(screen.getByLabelText("Edit price_cents for product Single Origin"), {
      target: { value: "1850" },
    });
    fireEvent.change(screen.getByLabelText("Edit stock_qty for product Single Origin"), {
      target: { value: "40" },
    });
    fireEvent.change(screen.getByLabelText("Edit branch for product Single Origin"), {
      target: { value: "branch-hn" },
    });
    fireEvent.click(screen.getByTestId("save-product-prod-1"));

    await waitFor(() => {
      expect(mockUpdateProduct).toHaveBeenCalledWith("test-jwt-token", "prod-1", {
        name: "Single Origin Reserve",
        price_cents: 1850,
        stock_qty: 40,
        branch_id: "branch-hn",
      });
    });
    await waitFor(() => {
      expect(mockListProductsPaged).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("displays error banner when deleting a product fails", async () => {
    mockDeleteProduct.mockRejectedValueOnce(new Error("Cannot delete product in use"));

    render(
      <LocaleProvider>
        <CatalogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Delete product Single Origin"));

    await waitFor(() => {
      expect(mockDeleteProduct).toHaveBeenCalledWith("test-jwt-token", "prod-1");
    });
    expect(await screen.findByText("Cannot delete product in use")).toBeInTheDocument();
    expect(mockReloadDashboard).not.toHaveBeenCalled();
  });

  it("hides edit, delete, and create controls when user lacks catalog:write", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "viewer@kuro.dev",
          full_name: "Viewer",
          role: "customer_service",
          branch_scope_id: null,
          permissions: [],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    render(
      <LocaleProvider>
        <CatalogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(screen.queryByTestId("edit-category-cat-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-product-prod-1")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Category name")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("SKU")).not.toBeInTheDocument();
  });

  it("supports product search query and Prev/Next pagination via listProductsPaged", async () => {
    mockListProductsPaged.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      total: 42,
    });

    render(
      <LocaleProvider>
        <CatalogAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(mockListProductsPaged).toHaveBeenCalledWith("test-jwt-token", {
      q: undefined,
      page: 1,
      pageSize: 20,
    });
    expect(screen.getByTestId("catalog-pagination-summary")).toHaveTextContent("42");
    expect(screen.getByTestId("catalog-pagination-prev")).toBeDisabled();
    expect(screen.getByTestId("catalog-pagination-next")).toBeEnabled();

    fireEvent.click(screen.getByTestId("catalog-pagination-next"));
    await waitFor(() => {
      expect(mockListProductsPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: undefined,
        page: 2,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("catalog-products-search"), {
      target: { value: "ESP-001" },
    });
    await waitFor(() => {
      expect(mockListProductsPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: "ESP-001",
        page: 1,
        pageSize: 20,
      });
    });
  });
});
