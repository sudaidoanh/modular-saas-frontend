import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { CURATED_IMAGES, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Category, DashboardResponse, Product } from "~/core/schemas";
import { CatalogAdminView } from "~/domains/catalog/CatalogAdminView";
import { CatalogCategoryFormView } from "~/domains/catalog/CatalogCategoryFormView";
import { CatalogProductDetailView } from "~/domains/catalog/CatalogProductDetailView";
import { CatalogProductFormView } from "~/domains/catalog/CatalogProductFormView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockListCategories = vi.fn();
const mockListCategoriesPaginated = vi.fn();
const mockGetCategoryById = vi.fn();
const mockCreateCategory = vi.fn();
const mockUpdateCategory = vi.fn();
const mockDeleteCategory = vi.fn();
const mockListProductsPaged = vi.fn();
const mockGetProductById = vi.fn();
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
    useNavigate: () => mockNavigate,
  };
});

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    commerceApi: {
      listCategories: (...args: unknown[]) => mockListCategories(...args),
      listCategoriesPaginated: (...args: unknown[]) => mockListCategoriesPaginated(...args),
      getCategoryById: (...args: unknown[]) => mockGetCategoryById(...args),
      createCategory: (...args: unknown[]) => mockCreateCategory(...args),
      updateCategory: (...args: unknown[]) => mockUpdateCategory(...args),
      deleteCategory: (...args: unknown[]) => mockDeleteCategory(...args),
      listProductsPaged: (...args: unknown[]) => mockListProductsPaged(...args),
      getProductById: (...args: unknown[]) => mockGetProductById(...args),
      createProduct: (...args: unknown[]) => mockCreateProduct(...args),
      updateProduct: (...args: unknown[]) => mockUpdateProduct(...args),
      deleteProduct: (...args: unknown[]) => mockDeleteProduct(...args),
    },
  };
});

const SAMPLE_CATEGORIES: Category[] = [
  {
    id: "cat-1",
    name: "Espresso",
    slug: "espresso",
    description: "Dark roasted espresso",
    icon: "coffee",
    sort_order: 1,
    is_visible: true,
    translations: {},
    version_lock: 2,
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
    description: "Washed highland Arabica",
    price_cents: 1200,
    currency: "USD",
    stock_qty: 15,
    image_url: CURATED_IMAGES.PRODUCT_COAT,
    translations: {},
    is_active: true,
    version_lock: 3,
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
    permissions: [PERMISSIONS.CATALOG_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

describe("CatalogAdminView & Dedicated CRUD Views", () => {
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
    mockListCategoriesPaginated.mockResolvedValue({
      items: SAMPLE_CATEGORIES,
      total: SAMPLE_CATEGORIES.length,
    });
    mockGetCategoryById.mockResolvedValue(SAMPLE_CATEGORIES[0]);
    mockListProductsPaged.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      total: SAMPLE_PRODUCTS.length,
    });
    mockGetProductById.mockResolvedValue(SAMPLE_PRODUCTS[0]);
    mockCreateCategory.mockResolvedValue({ id: "cat-new" });
    mockUpdateCategory.mockResolvedValue({ status: "updated" });
    mockDeleteCategory.mockResolvedValue({ status: "deleted" });
    mockCreateProduct.mockResolvedValue({ id: "prod-new" });
    mockUpdateProduct.mockResolvedValue({ status: "updated" });
    mockDeleteProduct.mockResolvedValue({ status: "deleted" });
  });

  it("renders read-only Categories and Products tables with zero inline inputs, thumbnails, and dedicated action links", async () => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <CatalogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(screen.getByText("/espresso")).toBeInTheDocument();
    expect(screen.getByText("v3")).toBeInTheDocument();
    expect(screen.getByText("v2")).toBeInTheDocument();

    // Zero inline inputs or selects inside tbody
    const tbodies = container.querySelectorAll("tbody");
    expect(tbodies.length).toBe(2);
    tbodies.forEach((tbody) => {
      expect(tbody.querySelectorAll("input, select, textarea")).toHaveLength(0);
    });

    // Thumbnail & dedicated navigation links
    const thumb = screen.getByAltText("Single Origin");
    expect(thumb).toHaveAttribute("src", CURATED_IMAGES.PRODUCT_COAT);
    expect(screen.getByTestId("new-product-link")).toHaveAttribute("href", "/admin/catalog/new");
    expect(screen.getByTestId("new-category-link")).toHaveAttribute(
      "href",
      "/admin/catalog/categories/new"
    );
    expect(screen.getByTestId("view-product-prod-1")).toHaveAttribute(
      "href",
      "/admin/catalog/prod-1"
    );
    expect(screen.getByTestId("edit-product-prod-1")).toHaveAttribute(
      "href",
      "/admin/catalog/prod-1/edit"
    );
    expect(screen.getByTestId("edit-category-cat-1")).toHaveAttribute(
      "href",
      "/admin/catalog/categories/cat-1/edit"
    );
  });

  it("gates product deletion behind ConfirmDangerModal and displays error on failure", async () => {
    mockDeleteProduct.mockRejectedValueOnce(new Error("Cannot delete product in use"));

    render(
      <MemoryRouter>
        <LocaleProvider>
          <CatalogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Delete product Single Origin"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockDeleteProduct).not.toHaveBeenCalled();

    // Cancel closes modal without deleting
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockDeleteProduct).not.toHaveBeenCalled();

    // Confirm triggers API delete
    fireEvent.click(screen.getByLabelText("Delete product Single Origin"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteProduct).toHaveBeenCalledWith("test-jwt-token", "prod-1");
    });
    expect(await screen.findByText("Cannot delete product in use")).toBeInTheDocument();
    expect(mockReloadDashboard).not.toHaveBeenCalled();
  });

  it("hides create/edit/delete controls without catalog:write while preserving View link", async () => {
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
      <MemoryRouter>
        <LocaleProvider>
          <CatalogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(screen.getByTestId("view-product-prod-1")).toBeInTheDocument();
    expect(screen.queryByTestId("new-product-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("new-category-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-category-cat-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-product-prod-1")).not.toBeInTheDocument();
  });

  it("supports product search query and Prev/Next pagination via listProductsPaged", async () => {
    mockListProductsPaged.mockResolvedValue({
      items: SAMPLE_PRODUCTS,
      total: 42,
    });

    render(
      <MemoryRouter>
        <LocaleProvider>
          <CatalogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    const bars = screen.getAllByTestId("pagination-bar");
    const productBar = bars[bars.length - 1];
    expect(within(productBar).getByTestId("pagination-total")).toHaveTextContent("42");

    fireEvent.click(within(productBar).getByRole("button", { name: /next/i }));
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

  it("creates a product with preset image preview and Idempotency-Key on dedicated create page", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/catalog/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/catalog/new" element={<CatalogProductFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(mockListCategories).toHaveBeenCalled());

    fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "KEY-01" } });
    fireEvent.change(screen.getByLabelText("Product Name"), {
      target: { value: "Studio Mechanical Keyboard" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Mechanical Keyboard" }));
    expect(screen.getByTestId("product-image-preview")).toHaveAttribute(
      "src",
      CURATED_IMAGES.PRODUCT_KEYBOARD
    );

    fireEvent.click(screen.getByTestId("submit-product-form"));

    await waitFor(() => {
      expect(mockCreateProduct).toHaveBeenCalledWith(
        "test-jwt-token",
        expect.objectContaining({
          sku: "KEY-01",
          name: "Studio Mechanical Keyboard",
          image_url: CURATED_IMAGES.PRODUCT_KEYBOARD,
        }),
        expect.stringMatching(/^product-create-/)
      );
    });
    expect(mockNavigate).toHaveBeenCalledWith("/admin/catalog");
  });

  it("edits a product with version_lock and displays StaleVersionBanner on 409 Conflict with reload recovery", async () => {
    mockUpdateProduct.mockRejectedValueOnce(new ApiError("Version mismatch", 409));

    render(
      <MemoryRouter initialEntries={["/admin/catalog/prod-1/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route
              path="/admin/catalog/:id/edit"
              element={<CatalogProductFormView mode="edit" />}
            />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("Single Origin")).toBeInTheDocument();
    expect(screen.getByTestId("product-form-version")).toHaveTextContent("v3");

    fireEvent.change(screen.getByLabelText("Product Name"), {
      target: { value: "Single Origin Updated" },
    });
    fireEvent.click(screen.getByTestId("submit-product-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateProduct).toHaveBeenCalledWith(
      "test-jwt-token",
      "prod-1",
      expect.objectContaining({
        name: "Single Origin Updated",
        version_lock: 3,
      })
    );

    // Reload latest version from server
    mockGetProductById.mockResolvedValueOnce({ ...SAMPLE_PRODUCTS[0], version_lock: 4 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));

    await waitFor(() => {
      expect(screen.getByTestId("product-form-version")).toHaveTextContent("v4");
    });
    expect(screen.queryByTestId("stale-version-banner")).not.toBeInTheDocument();
  });

  it("renders Product Detail view and redirects to /admin/catalog after confirmed delete", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/catalog/prod-1"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/catalog/:id" element={<CatalogProductDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(screen.getByTestId("product-version-lock")).toHaveTextContent("v3");
    expect(screen.getByTestId("detail-edit-product")).toHaveAttribute(
      "href",
      "/admin/catalog/prod-1/edit"
    );

    fireEvent.click(screen.getByTestId("detail-delete-product"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteProduct).toHaveBeenCalledWith("test-jwt-token", "prod-1");
      expect(mockNavigate).toHaveBeenCalledWith("/admin/catalog");
    });
  });

  it("edits a category with version_lock and handles 409 conflict with StaleVersionBanner", async () => {
    mockUpdateCategory.mockRejectedValueOnce(new ApiError("Conflict", 409));

    render(
      <MemoryRouter initialEntries={["/admin/catalog/categories/cat-1/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route
              path="/admin/catalog/categories/:id/edit"
              element={<CatalogCategoryFormView mode="edit" />}
            />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("Espresso")).toBeInTheDocument();
    expect(screen.getByTestId("category-form-version")).toHaveTextContent("v2");

    fireEvent.click(screen.getByTestId("submit-category-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateCategory).toHaveBeenCalledWith(
      "test-jwt-token",
      "cat-1",
      expect.objectContaining({ version_lock: 2 })
    );
  });

  it("falls back to safe product image and rejects unsafe imageUrl on submit across admin catalog views", async () => {
    const unsafeProduct: Product = {
      ...SAMPLE_PRODUCTS[0],
      id: "prod-unsafe",
      name: "Unsafe Image Item",
      image_url: "javascript:alert(1)",
    };
    mockListProductsPaged.mockResolvedValueOnce({ items: [unsafeProduct], total: 1 });

    const { container, unmount } = render(
      <MemoryRouter>
        <LocaleProvider>
          <CatalogAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText("Unsafe Image Item")).toBeInTheDocument();
    expect(screen.getByAltText("Unsafe Image Item")).toHaveAttribute(
      "src",
      CURATED_IMAGES.PRODUCT_COAT
    );
    // Stacked full-width layout (no side-by-side 12-col grid clipping action buttons)
    expect(container.querySelector(".lg\\:grid-cols-12")).toBeNull();
    unmount();

    mockGetProductById.mockResolvedValueOnce({
      ...unsafeProduct,
      image_url: "data:image/svg+xml,<svg/>",
    });
    const detail = render(
      <MemoryRouter initialEntries={["/admin/catalog/prod-unsafe"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/catalog/:id" element={<CatalogProductDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText("Unsafe Image Item")).toBeInTheDocument();
    expect(screen.getByAltText("Unsafe Image Item")).toHaveAttribute(
      "src",
      CURATED_IMAGES.PRODUCT_COAT
    );
    detail.unmount();

    render(
      <MemoryRouter initialEntries={["/admin/catalog/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/catalog/new" element={<CatalogProductFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    await waitFor(() => expect(mockListCategories).toHaveBeenCalled());

    fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "SAFE-01" } });
    fireEvent.change(screen.getByLabelText("Product Name"), { target: { value: "Safe Check" } });
    fireEvent.change(screen.getByLabelText("Product Image URL"), {
      target: { value: "//evil.com/pwn.png" },
    });
    expect(screen.getByTestId("product-image-preview")).toHaveAttribute(
      "src",
      CURATED_IMAGES.PRODUCT_COAT
    );
    fireEvent.click(screen.getByTestId("submit-product-form"));

    expect(await screen.findByTestId("product-image-url-error")).toBeInTheDocument();
    expect(mockCreateProduct).not.toHaveBeenCalled();
  });
});
