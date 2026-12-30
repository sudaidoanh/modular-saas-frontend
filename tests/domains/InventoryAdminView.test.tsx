import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BranchInventory, DashboardResponse, StockTransfer } from "~/core/schemas";
import { InventoryAdjustView } from "~/domains/inventory/InventoryAdjustView";
import { InventoryAdminView } from "~/domains/inventory/InventoryAdminView";
import { InventoryTransferView } from "~/domains/inventory/InventoryTransferView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockInventoryList = vi.fn();
const mockInventoryListStockPaginated = vi.fn();
const mockInventoryUpsertStock = vi.fn();
const mockInventoryListTransfers = vi.fn();
const mockInventoryListTransfersPaginated = vi.fn();
const mockInventoryTransfer = vi.fn();
const mockGetProductById = vi.fn();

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
    inventoryApi: {
      list: (...args: unknown[]) => mockInventoryList(...args),
      listStockPaginated: (...args: unknown[]) => mockInventoryListStockPaginated(...args),
      upsertStock: (...args: unknown[]) => mockInventoryUpsertStock(...args),
      listTransfers: (...args: unknown[]) => mockInventoryListTransfers(...args),
      listTransfersPaginated: (...args: unknown[]) => mockInventoryListTransfersPaginated(...args),
      transfer: (...args: unknown[]) => mockInventoryTransfer(...args),
    },
    commerceApi: {
      getProductById: (...args: unknown[]) => mockGetProductById(...args),
    },
  };
});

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
    enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING],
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
    estimated_1pct_fee_cents: 100,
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

const SAMPLE_INVENTORY: BranchInventory[] = [
  {
    id: "inv-1",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    branch_code: "HQ-01",
    product_id: "prod-1",
    sku: "ESP-001",
    product_name: "Single Origin Espresso",
    stock_qty: 24,
    updated_at: "2026-12-01T10:00:00Z",
  },
  {
    id: "inv-2",
    branch_id: "branch-hn",
    branch_name: "Hanoi Flagship",
    branch_code: "HN-02",
    product_id: "prod-1",
    sku: "ESP-001",
    product_name: "Single Origin Espresso",
    stock_qty: 8,
    updated_at: "2026-12-01T10:00:00Z",
  },
];

const SAMPLE_TRANSFERS: StockTransfer[] = [
  {
    id: "tr-1",
    product_id: "prod-1",
    sku: "ESP-001",
    product_name: "Single Origin Espresso",
    from_branch_id: "branch-hq",
    from_branch_name: "Saigon HQ",
    to_branch_id: "branch-hn",
    to_branch_name: "Hanoi Flagship",
    quantity: 5,
    notes: "Weekend restock",
    transferred_by_email: "owner@kuro.dev",
    created_at: "2026-12-05T09:30:00Z",
  },
];

function renderListView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <InventoryAdminView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("InventoryAdminView & Dedicated Adjust/Transfer Views", () => {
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
    mockInventoryList.mockResolvedValue(SAMPLE_INVENTORY);
    mockInventoryListStockPaginated.mockResolvedValue({
      items: SAMPLE_INVENTORY,
      total: SAMPLE_INVENTORY.length,
    });
    mockInventoryListTransfers.mockResolvedValue(SAMPLE_TRANSFERS);
    mockInventoryListTransfersPaginated.mockResolvedValue({
      items: SAMPLE_TRANSFERS,
      total: SAMPLE_TRANSFERS.length,
    });
    mockGetProductById.mockResolvedValue({
      id: "prod-1",
      sku: "ESP-001",
      name: "Single Origin Espresso",
      version_lock: 1,
    });
    mockInventoryUpsertStock.mockResolvedValue({
      ...SAMPLE_INVENTORY[0],
      stock_qty: 40,
    });
    mockInventoryTransfer.mockResolvedValue({
      ...SAMPLE_TRANSFERS[0],
      id: "tr-2",
      quantity: 6,
    });
  });

  it("renders read-only stock matrix and transfer history with zero inline table inputs and dedicated route links", async () => {
    const { container } = renderListView();

    expect(await screen.findByTestId("inventory-row-inv-1")).toHaveTextContent("Saigon HQ");
    expect(screen.getByTestId("inventory-row-inv-1")).toHaveTextContent("24");
    expect(screen.getByTestId("transfer-row-tr-1")).toHaveTextContent("Weekend restock");

    // ZERO inline inputs or selects inside tbody
    const tbodies = container.querySelectorAll("tbody");
    expect(tbodies.length).toBe(2);
    tbodies.forEach((tbody) => {
      expect(tbody.querySelectorAll("input, select, textarea")).toHaveLength(0);
    });

    expect(screen.getByTestId("stock-adjust-inv-1")).toHaveAttribute(
      "href",
      "/admin/inventory/prod-1/adjust?branch_id=branch-hq"
    );
    expect(screen.getByTestId("new-stock-transfer-link")).toHaveAttribute(
      "href",
      "/admin/inventory/transfer"
    );
  });

  it("supports server-side stock search and PaginationBar navigation", async () => {
    mockInventoryListStockPaginated.mockResolvedValue({
      items: SAMPLE_INVENTORY,
      total: 42,
    });

    renderListView();

    expect(await screen.findByTestId("inventory-row-inv-1")).toBeInTheDocument();
    const [stockBar] = screen.getAllByTestId("pagination-bar");
    expect(within(stockBar).getByTestId("pagination-total")).toHaveTextContent("42");

    fireEvent.click(within(stockBar).getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(mockInventoryListStockPaginated).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: undefined,
        q: undefined,
        page: 2,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("inventory-filter-input"), {
      target: { value: "Matcha" },
    });
    await waitFor(() => {
      expect(mockInventoryListStockPaginated).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: undefined,
        q: "Matcha",
        page: 1,
        pageSize: 20,
      });
    });
  });

  it("hides write links without catalog:write and filters by branch", async () => {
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

    renderListView();

    await screen.findByTestId("inventory-row-inv-1");
    expect(screen.queryByTestId("stock-adjust-inv-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("new-stock-transfer-link")).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId("inventory-branch-filter"), {
      target: { value: "branch-hn" },
    });

    await waitFor(() => {
      expect(mockInventoryListStockPaginated).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: "branch-hn",
        q: undefined,
        page: 1,
        pageSize: 20,
      });
      expect(mockInventoryListTransfersPaginated).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: "branch-hn",
        page: 1,
        pageSize: 20,
      });
    });
  });

  it("submits dedicated Adjust Branch Stock page with Idempotency-Key and validates empty input", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/inventory/prod-1/adjust?branch_id=branch-hq"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/inventory/:productId/adjust" element={<InventoryAdjustView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByTestId("adjust-current-stock")).toHaveTextContent("24");

    const targetInput = screen.getByLabelText("New Target Stock");
    fireEvent.change(targetInput, { target: { value: "" } });
    fireEvent.click(screen.getByTestId("submit-adjust-stock"));
    expect(await screen.findByTestId("adjust-error")).toHaveTextContent(
      /Stock quantity must be a non-negative integer/i
    );
    expect(mockInventoryUpsertStock).not.toHaveBeenCalled();

    fireEvent.change(targetInput, { target: { value: "40" } });
    fireEvent.click(screen.getByTestId("submit-adjust-stock"));

    await waitFor(() => {
      expect(mockInventoryUpsertStock).toHaveBeenCalledWith(
        "test-jwt-token",
        { branch_id: "branch-hq", product_id: "prod-1", stock_qty: 40 },
        expect.stringMatching(/^inventory-adjust-/)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/admin/inventory");
    });
  });

  it("validates same-branch transfer client-side and submits valid transfer with Idempotency-Key", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/inventory/transfer"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/inventory/transfer" element={<InventoryTransferView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(mockInventoryList).toHaveBeenCalled());

    fireEvent.change(screen.getByLabelText("Source Branch"), { target: { value: "branch-hq" } });
    fireEvent.change(screen.getByLabelText("Destination Branch"), {
      target: { value: "branch-hq" },
    });
    fireEvent.click(screen.getByTestId("submit-transfer"));

    expect(await screen.findByTestId("transfer-error")).toHaveTextContent(
      /Source and destination branches must be different/i
    );
    expect(mockInventoryTransfer).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Destination Branch"), {
      target: { value: "branch-hn" },
    });
    fireEvent.change(screen.getByLabelText("Transfer Quantity"), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "Holiday restock" } });
    fireEvent.click(screen.getByTestId("submit-transfer"));

    await waitFor(() => {
      expect(mockInventoryTransfer).toHaveBeenCalledWith(
        "test-jwt-token",
        {
          product_id: "prod-1",
          from_branch_id: "branch-hq",
          to_branch_id: "branch-hn",
          quantity: 6,
          notes: "Holiday restock",
        },
        expect.stringMatching(/^inventory-transfer-/)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/admin/inventory");
    });
  });
});
