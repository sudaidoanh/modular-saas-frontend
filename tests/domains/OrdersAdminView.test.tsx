import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, Order, OrderDetail } from "~/core/schemas";
import { OrderDetailView } from "~/domains/ordering/OrderDetailView";
import { OrdersAdminView } from "~/domains/ordering/OrdersAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListOrdersPaged = vi.fn();
const mockGetOrderById = vi.fn();
const mockUpdateOrderStatus = vi.fn();
const mockRefundOrder = vi.fn();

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
    commerceApi: {
      listOrdersPaged: (...args: unknown[]) => mockListOrdersPaged(...args),
      getOrderById: (...args: unknown[]) => mockGetOrderById(...args),
      updateOrderStatus: (...args: unknown[]) => mockUpdateOrderStatus(...args),
      refundOrder: (...args: unknown[]) => mockRefundOrder(...args),
    },
  };
});

const SAMPLE_ORDERS: Order[] = [
  {
    id: "ord-paid",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    order_number: "ORD-1001",
    customer_email: "alice@example.com",
    customer_name: "Alice Tran",
    status: "paid",
    payment_status: "paid",
    total_cents: 10000,
    refunded_cents: 0,
    commission_cents: 100,
    currency: "USD",
    notes: "",
    version_lock: 2,
    created_at: "2026-12-01T10:00:00Z",
  },
  {
    id: "ord-partial",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    order_number: "ORD-1002",
    customer_email: "bob@example.com",
    customer_name: "Bob Le",
    status: "paid",
    payment_status: "partially_refunded",
    total_cents: 10000,
    refunded_cents: 3500,
    commission_cents: 65,
    currency: "USD",
    notes: "",
    version_lock: 1,
    created_at: "2026-12-02T10:00:00Z",
  },
  {
    id: "ord-refunded",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    order_number: "ORD-1003",
    customer_email: "carol@example.com",
    customer_name: "Carol Pham",
    status: "refunded",
    payment_status: "refunded",
    total_cents: 5000,
    refunded_cents: 5000,
    commission_cents: 0,
    currency: "USD",
    notes: "",
    version_lock: 1,
    created_at: "2026-12-03T10:00:00Z",
  },
  {
    id: "ord-pending",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    order_number: "ORD-1004",
    customer_email: "dave@example.com",
    customer_name: "Dave Vo",
    status: "pending_payment",
    payment_status: "pending",
    total_cents: 4000,
    refunded_cents: 0,
    commission_cents: 0,
    currency: "USD",
    notes: "",
    version_lock: 1,
    created_at: "2026-12-04T10:00:00Z",
  },
];

const SAMPLE_ORDER_DETAIL: OrderDetail = {
  ...SAMPLE_ORDERS[1],
  version_lock: 4,
  items: [
    {
      id: "item-1",
      product_id: "prod-1",
      sku: "ESP-001",
      product_name: "Single Origin",
      quantity: 2,
      unit_price_cents: 5000,
    },
  ],
  refunds: [
    {
      id: "ref-0",
      order_id: "ord-partial",
      branch_id: "branch-hq",
      amount_cents: 3500,
      commission_reversal_cents: 35,
      reason: "Partial goodwill credit",
      restock_items: false,
      refunded_by_email: "owner@kuro.dev",
      created_at: "2026-12-02T12:00:00Z",
    },
  ],
};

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
    enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING, MODULE_KEYS.HRM],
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
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 165,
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
    permissions: [PERMISSIONS.ORDERS_MANAGE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderOrdersList() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <OrdersAdminView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("OrdersAdminView & OrderDetailView", () => {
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
    mockListOrdersPaged.mockResolvedValue({
      items: SAMPLE_ORDERS,
      total: SAMPLE_ORDERS.length,
    });
    mockGetOrderById.mockResolvedValue(SAMPLE_ORDER_DETAIL);
    mockUpdateOrderStatus.mockResolvedValue({ status: "updated" });
    mockRefundOrder.mockResolvedValue({ id: "ref-1", status: "partially_refunded" });
  });

  it("renders read-only orders table with zero inline selects/inputs, status badges, view detail links, and eligible refund triggers", async () => {
    const { container } = renderOrdersList();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();

    // ZERO inline inputs or selects inside tbody
    const tbody = container.querySelector("tbody");
    expect(tbody).not.toBeNull();
    expect(tbody!.querySelectorAll("input, select, textarea")).toHaveLength(0);

    // Status badges & View Detail links
    expect(screen.getByTestId("order-status-ord-paid")).toHaveTextContent(/paid/i);
    expect(screen.getByTestId("view-order-ord-paid")).toHaveAttribute(
      "href",
      "/admin/orders/ord-paid"
    );

    // Refund trigger only on eligible paid/partially_refunded orders
    expect(screen.getByTestId("open-refund-ord-paid")).toBeInTheDocument();
    expect(screen.getByTestId("open-refund-ord-partial")).toBeInTheDocument();
    expect(screen.queryByTestId("open-refund-ord-refunded")).not.toBeInTheDocument();
    expect(screen.queryByTestId("open-refund-ord-pending")).not.toBeInTheDocument();
    expect(screen.getByTestId("order-refunded-ord-partial")).toHaveTextContent("$35.00");
  });

  it("gates list quick-refund behind ConfirmDangerModal, cancels safely, and reuses the same Idempotency-Key across retry after failure", async () => {
    mockRefundOrder.mockRejectedValueOnce(new Error("Gateway timeout"));

    renderOrdersList();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("open-refund-ord-paid"));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(mockRefundOrder).not.toHaveBeenCalled();

    // (a) Cancelling ConfirmDangerModal must NOT invoke refundOrder
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockRefundOrder).not.toHaveBeenCalled();

    // First attempt fails with transient timeout
    fireEvent.click(screen.getByTestId("open-refund-ord-paid"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Confirm Refund" })
    );

    expect(await screen.findByText("Gateway timeout")).toBeInTheDocument();
    expect(mockRefundOrder).toHaveBeenCalledTimes(1);
    const firstAttemptKey = mockRefundOrder.mock.calls[0][3] as string;
    expect(firstAttemptKey).toMatch(/^order-refund-ord-paid-/);

    // (b) Reopening modal and retrying MUST reuse the exact same Idempotency-Key
    fireEvent.click(screen.getByTestId("open-refund-ord-paid"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Confirm Refund" })
    );

    await waitFor(() => {
      expect(mockRefundOrder).toHaveBeenCalledTimes(2);
    });
    expect(mockRefundOrder).toHaveBeenNthCalledWith(
      2,
      "test-jwt-token",
      "ord-paid",
      {
        amount_cents: 10000,
        reason: "Admin full refund",
        restock_items: false,
      },
      firstAttemptKey
    );
    expect(await screen.findByTestId("orders-notice")).toHaveTextContent("ORD-1001");
  });

  it("supports search query, status filter, and Prev/Next pagination via listOrdersPaged", async () => {
    mockListOrdersPaged.mockResolvedValue({
      items: SAMPLE_ORDERS,
      total: 45,
    });

    renderOrdersList();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: undefined,
        status: undefined,
        page: 2,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("orders-search"), { target: { value: "alice" } });
    fireEvent.change(screen.getByTestId("orders-status-filter"), { target: { value: "paid" } });
    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: "alice",
        status: "paid",
        page: 1,
        pageSize: 20,
      });
    });
  });

  it("renders OrderDetailView with line items, refund history, status update with version_lock & 409 StaleVersionBanner, and ConfirmDangerModal-gated refund form", async () => {
    mockUpdateOrderStatus.mockRejectedValueOnce(new ApiError("Version conflict", 409));

    render(
      <MemoryRouter initialEntries={["/admin/orders/ord-partial"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/orders/:id" element={<OrderDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Single Origin")).toBeInTheDocument();
    expect(screen.getByTestId("order-version-lock")).toHaveTextContent("v4");
    expect(screen.getByTestId("refund-history-ref-0")).toHaveTextContent("Partial goodwill credit");

    // Trigger 409 Conflict on status update
    fireEvent.change(screen.getByTestId("order-detail-status-select"), {
      target: { value: "shipped" },
    });
    fireEvent.click(screen.getByTestId("save-order-status-btn"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateOrderStatus).toHaveBeenCalledWith(
      "test-jwt-token",
      "ord-partial",
      "shipped",
      4
    );

    // Reload latest version
    mockGetOrderById.mockResolvedValueOnce({ ...SAMPLE_ORDER_DETAIL, version_lock: 5 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("order-version-lock")).toHaveTextContent("v5");
    });

    // Refund Order form gated by ConfirmDangerModal + Idempotency-Key
    const amountInput = screen.getByLabelText("Refund Amount");
    expect(amountInput).toHaveValue(65);
    fireEvent.change(amountInput, { target: { value: "25.50" } });
    fireEvent.change(screen.getByLabelText("Refund Reason"), {
      target: { value: "Damaged item" },
    });
    fireEvent.click(screen.getByLabelText("Restock returned items"));
    fireEvent.click(screen.getByTestId("detail-refund-submit"));

    // Modal must open BEFORE API is called
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockRefundOrder).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirm Refund" }));
    await waitFor(() => {
      expect(mockRefundOrder).toHaveBeenCalledWith(
        "test-jwt-token",
        "ord-partial",
        {
          amount_cents: 2550,
          reason: "Damaged item",
          restock_items: true,
        },
        expect.stringMatching(/^order-refund-/)
      );
    });
  });
});
