import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, Order } from "~/core/schemas";
import { OrdersAdminView } from "~/domains/ordering/OrdersAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListOrdersPaged = vi.fn();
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

vi.mock("~/core/api/domainApis", () => ({
  commerceApi: {
    listOrdersPaged: (...args: unknown[]) => mockListOrdersPaged(...args),
    updateOrderStatus: (...args: unknown[]) => mockUpdateOrderStatus(...args),
    refundOrder: (...args: unknown[]) => mockRefundOrder(...args),
  },
}));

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
    version_lock: 1,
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

const BASE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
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
    permissions: [PERMISSIONS.ORDERS_MANAGE],
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <OrdersAdminView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("OrdersAdminView", () => {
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
    mockUpdateOrderStatus.mockResolvedValue({ status: "updated" });
    mockRefundOrder.mockResolvedValue({ id: "ref-1", status: "partially_refunded" });
  });

  it("shows refund button only for refundable paid/partially_refunded orders and renders refund badges and refunded amounts", async () => {
    renderView();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();

    // Paid and partially_refunded orders with remaining balance show Refund button
    expect(screen.getByTestId("open-refund-ord-paid")).toBeInTheDocument();
    expect(screen.getByTestId("open-refund-ord-partial")).toBeInTheDocument();

    // Fully refunded and pending orders do NOT show Refund button
    expect(screen.queryByTestId("open-refund-ord-refunded")).not.toBeInTheDocument();
    expect(screen.queryByTestId("open-refund-ord-pending")).not.toBeInTheDocument();

    // Badges reflect partially_refunded (amber) and refunded (rose)
    const partialBadge = screen.getByText("partially_refunded");
    expect(partialBadge.className).toContain("amber");

    const refundedBadge = screen.getByTestId("payment-status-ord-refunded");
    expect(refundedBadge).toHaveTextContent("refunded");
    expect(refundedBadge.className).toContain("rose");

    // Refunded amount shown under Total only when refunded_cents > 0
    expect(screen.queryByTestId("order-refunded-ord-paid")).not.toBeInTheDocument();
    expect(screen.getByTestId("order-refunded-ord-partial")).toHaveTextContent("$35.00");
    expect(screen.getByTestId("order-refunded-ord-refunded")).toHaveTextContent("$50.00");
  });

  it("hides refund button when actor lacks orders:manage permission", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "accountant@kuro.dev",
          full_name: "Kuro Accountant",
          role: "accountant",
          branch_scope_id: null,
          permissions: [PERMISSIONS.ACCOUNTING_READ],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    renderView();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    expect(screen.queryByTestId("open-refund-ord-paid")).not.toBeInTheDocument();
    expect(screen.queryByTestId("open-refund-ord-partial")).not.toBeInTheDocument();
  });

  it("pre-fills remaining refundable amount and submits refund with exact cents, reason, and restock_items", async () => {
    renderView();

    expect(await screen.findByText("ORD-1002")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("open-refund-ord-partial"));

    // Remaining balance for ORD-1002 is (10000 - 3500) / 100 = 65.00
    const amountInput = screen.getByLabelText("Refund Amount");
    expect(amountInput).toHaveValue(65);

    fireEvent.change(amountInput, { target: { value: "25.50" } });
    fireEvent.change(screen.getByLabelText("Refund Reason"), {
      target: { value: "Damaged item" },
    });
    fireEvent.click(screen.getByLabelText("Restock returned items"));

    fireEvent.click(screen.getByRole("button", { name: "Confirm Refund" }));

    await waitFor(() => {
      expect(mockRefundOrder).toHaveBeenCalledWith("test-jwt-token", "ord-partial", {
        amount_cents: 2550,
        reason: "Damaged item",
        restock_items: true,
      });
    });

    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });

    // Confirmation banner displayed and inline panel closed
    expect(screen.getByTestId("orders-notice")).toHaveTextContent("ORD-1002");
    expect(screen.queryByRole("button", { name: "Confirm Refund" })).not.toBeInTheDocument();
  });

  it("displays an error banner when refundOrder rejects", async () => {
    mockRefundOrder.mockRejectedValueOnce(new Error("Refund exceeds remaining refundable balance"));

    renderView();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("open-refund-ord-paid"));
    fireEvent.change(screen.getByLabelText("Refund Reason"), {
      target: { value: "Customer canceled" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm Refund" }));

    expect(
      await screen.findByText("Refund exceeds remaining refundable balance")
    ).toBeInTheDocument();
    expect(mockReloadDashboard).not.toHaveBeenCalled();
  });

  it("enforces required minLength on refund reason and blocks invalid refund amount in submitRefund", async () => {
    renderView();

    expect(await screen.findByText("ORD-1002")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("open-refund-ord-partial"));

    const reasonInput = screen.getByLabelText("Refund Reason");
    expect(reasonInput).toBeRequired();
    expect(reasonInput).toHaveAttribute("minLength", "3");

    fireEvent.change(reasonInput, { target: { value: "Damaged item" } });
    fireEvent.change(screen.getByLabelText("Refund Amount"), { target: { value: "80.00" } });

    const form = reasonInput.closest("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    expect(await screen.findByText(/Refund amount must be between/i)).toBeInTheDocument();
    expect(mockRefundOrder).not.toHaveBeenCalled();
  });

  it("supports search query, status filter, and Prev/Next pagination via listOrdersPaged", async () => {
    mockListOrdersPaged.mockResolvedValue({
      items: SAMPLE_ORDERS,
      total: 45,
    });

    renderView();

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    expect(mockListOrdersPaged).toHaveBeenCalledWith("test-jwt-token", {
      q: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
    expect(screen.getByTestId("orders-pagination-summary")).toHaveTextContent("45");
    expect(screen.getByTestId("orders-pagination-prev")).toBeDisabled();
    expect(screen.getByTestId("orders-pagination-next")).toBeEnabled();

    fireEvent.click(screen.getByTestId("orders-pagination-next"));
    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: undefined,
        status: undefined,
        page: 2,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("orders-search"), {
      target: { value: "alice" },
    });
    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: "alice",
        status: undefined,
        page: 1,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("orders-status-filter"), {
      target: { value: "paid" },
    });
    await waitFor(() => {
      expect(mockListOrdersPaged).toHaveBeenLastCalledWith("test-jwt-token", {
        q: "alice",
        status: "paid",
        page: 1,
        pageSize: 20,
      });
    });
  });
});
