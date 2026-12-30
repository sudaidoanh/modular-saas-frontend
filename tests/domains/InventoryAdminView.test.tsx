import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { BranchInventory, DashboardResponse, StockTransfer } from "~/core/schemas";
import { InventoryAdminView } from "~/domains/inventory/InventoryAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockInventoryList = vi.fn();
const mockInventoryUpsertStock = vi.fn();
const mockInventoryListTransfers = vi.fn();
const mockInventoryTransfer = vi.fn();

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
  inventoryApi: {
    list: (...args: unknown[]) => mockInventoryList(...args),
    upsertStock: (...args: unknown[]) => mockInventoryUpsertStock(...args),
    listTransfers: (...args: unknown[]) => mockInventoryListTransfers(...args),
    transfer: (...args: unknown[]) => mockInventoryTransfer(...args),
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
    estimated_1pct_fee_cents: 100,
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

function renderView() {
  return render(
    <LocaleProvider>
      <InventoryAdminView />
    </LocaleProvider>
  );
}

describe("InventoryAdminView", () => {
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
    mockInventoryListTransfers.mockResolvedValue(SAMPLE_TRANSFERS);
    mockInventoryUpsertStock.mockResolvedValue({
      ...SAMPLE_INVENTORY[0],
      stock_qty: 40,
    });
    mockInventoryTransfer.mockResolvedValue({
      id: "tr-2",
      product_id: "prod-1",
      sku: "ESP-001",
      product_name: "Single Origin Espresso",
      from_branch_id: "branch-hq",
      from_branch_name: "Saigon HQ",
      to_branch_id: "branch-hn",
      to_branch_name: "Hanoi Flagship",
      quantity: 6,
      notes: "Holiday replenishment",
      transferred_by_email: "owner@kuro.dev",
      created_at: "2026-12-06T12:00:00Z",
    });
  });

  it("renders per-branch stock matrix and transfer audit log", async () => {
    renderView();

    expect(await screen.findByTestId("inventory-row-inv-1")).toHaveTextContent("Saigon HQ");
    expect(screen.getByTestId("inventory-row-inv-1")).toHaveTextContent("ESP-001");
    expect(screen.getByTestId("inventory-row-inv-1")).toHaveTextContent("24");
    expect(screen.getByTestId("inventory-row-inv-2")).toHaveTextContent("Hanoi Flagship");
    expect(screen.getByTestId("inventory-row-inv-2")).toHaveTextContent("8");

    const transferRow = screen.getByTestId("transfer-row-tr-1");
    expect(transferRow).toHaveTextContent("Weekend restock");
    expect(transferRow).toHaveTextContent("owner@kuro.dev");
    expect(transferRow).toHaveTextContent("Saigon HQ");
    expect(transferRow).toHaveTextContent("Hanoi Flagship");
  });

  it("adjusts branch stock inline via inventoryApi.upsertStock and reloads", async () => {
    renderView();

    const stockInput = await screen.findByTestId("stock-input-inv-1");
    expect(stockInput).toHaveValue(24);

    fireEvent.change(stockInput, { target: { value: "40" } });
    fireEvent.click(screen.getByTestId("stock-adjust-inv-1"));

    await waitFor(() => {
      expect(mockInventoryUpsertStock).toHaveBeenCalledWith("test-jwt-token", {
        branch_id: "branch-hq",
        product_id: "prod-1",
        stock_qty: 40,
      });
    });
    await waitFor(() => {
      expect(mockInventoryList).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId("inventory-notice")).toHaveTextContent("ESP-001");
  });

  it("blocks empty stock input instead of silently writing 0", async () => {
    renderView();

    const stockInput = await screen.findByTestId("stock-input-inv-1");
    fireEvent.change(stockInput, { target: { value: "" } });
    fireEvent.click(screen.getByTestId("stock-adjust-inv-1"));

    expect(await screen.findByTestId("inventory-error")).toHaveTextContent(
      /Stock quantity must be a non-negative integer/i
    );
    expect(mockInventoryUpsertStock).not.toHaveBeenCalled();
  });

  it("rejects same-branch transfer client-side without calling inventoryApi.transfer", async () => {
    renderView();

    await screen.findByTestId("inventory-row-inv-1");

    fireEvent.change(screen.getByLabelText("Source Branch"), {
      target: { value: "branch-hq" },
    });
    fireEvent.change(screen.getByLabelText("Destination Branch"), {
      target: { value: "branch-hq" },
    });
    fireEvent.change(screen.getByLabelText("Transfer Quantity"), {
      target: { value: "3" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Transfer Stock" }));

    expect(await screen.findByTestId("inventory-error")).toHaveTextContent(
      /Source and destination branches must be different/i
    );
    expect(mockInventoryTransfer).not.toHaveBeenCalled();
  });

  it("submits a valid inter-branch transfer via inventoryApi.transfer and reloads inventory, transfers, and dashboard", async () => {
    renderView();

    await screen.findByTestId("inventory-row-inv-1");

    fireEvent.change(screen.getByLabelText("Product"), {
      target: { value: "prod-1" },
    });
    fireEvent.change(screen.getByLabelText("Source Branch"), {
      target: { value: "branch-hq" },
    });
    fireEvent.change(screen.getByLabelText("Destination Branch"), {
      target: { value: "branch-hn" },
    });
    fireEvent.change(screen.getByLabelText("Transfer Quantity"), {
      target: { value: "6" },
    });
    fireEvent.change(screen.getByLabelText("Notes"), {
      target: { value: "Holiday replenishment" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Transfer Stock" }));

    await waitFor(() => {
      expect(mockInventoryTransfer).toHaveBeenCalledWith("test-jwt-token", {
        product_id: "prod-1",
        from_branch_id: "branch-hq",
        to_branch_id: "branch-hn",
        quantity: 6,
        notes: "Holiday replenishment",
      });
    });

    await waitFor(() => {
      expect(mockInventoryList).toHaveBeenCalledTimes(2);
      expect(mockInventoryListTransfers).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId("inventory-notice")).toHaveTextContent("ESP-001");
  });

  it("filters inventory and transfers when branch filter changes and hides write controls without catalog:write", async () => {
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

    renderView();

    await screen.findByTestId("inventory-row-inv-1");
    expect(screen.queryByTestId("stock-adjust-inv-1")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Transfer Stock" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId("inventory-branch-filter"), {
      target: { value: "branch-hn" },
    });

    await waitFor(() => {
      expect(mockInventoryList).toHaveBeenCalledWith("test-jwt-token", {
        branchId: "branch-hn",
      });
      expect(mockInventoryListTransfers).toHaveBeenCalledWith("test-jwt-token", "branch-hn");
    });
  });

  it("filters rows client-side by SKU/name and paginates 15 rows per page", async () => {
    const manyRows: BranchInventory[] = Array.from({ length: 18 }, (_, i) => ({
      id: `inv-${i + 1}`,
      branch_id: "branch-hq",
      branch_name: "Saigon HQ",
      branch_code: "HQ-01",
      product_id: `prod-${i + 1}`,
      sku: `SKU-${String(i + 1).padStart(3, "0")}`,
      product_name: i === 17 ? "Special Matcha Reserve" : `Roast Blend ${i + 1}`,
      stock_qty: 10 + i,
      updated_at: "2026-12-01T10:00:00Z",
    }));
    mockInventoryList.mockResolvedValueOnce(manyRows);

    renderView();

    expect(await screen.findByTestId("inventory-row-inv-1")).toBeInTheDocument();
    expect(screen.getByTestId("inventory-row-inv-15")).toBeInTheDocument();
    expect(screen.queryByTestId("inventory-row-inv-16")).not.toBeInTheDocument();
    expect(screen.getByTestId("inventory-pagination-summary")).toHaveTextContent("18 · 1 / 2");

    fireEvent.click(screen.getByTestId("inventory-pagination-next"));
    expect(screen.getByTestId("inventory-row-inv-16")).toBeInTheDocument();
    expect(screen.getByTestId("inventory-row-inv-18")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("inventory-filter-input"), {
      target: { value: "Matcha" },
    });
    expect(screen.getByTestId("inventory-row-inv-18")).toBeInTheDocument();
    expect(screen.queryByTestId("inventory-row-inv-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("inventory-pagination-summary")).toHaveTextContent("1 · 1 / 1");
  });
});
