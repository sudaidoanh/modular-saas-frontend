import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { CompanyBilling, DashboardResponse } from "~/core/schemas";
import { BillingSubscriptionView } from "~/domains/billing/BillingSubscriptionView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockOverview = vi.fn();
const mockCloseMonth = vi.fn();
const mockPayInvoice = vi.fn();
const mockFetchPrintableInvoiceHtml = vi.fn();
const mockSubscribeModule = vi.fn();
const mockCancelModule = vi.fn();
const mockRestoreModule = vi.fn();
const mockCancelPlan = vi.fn();
const mockRestorePlan = vi.fn();
const mockSimulateWebhook = vi.fn();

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
    billingApi: {
      overview: (...args: unknown[]) => mockOverview(...args),
      closeMonth: (...args: unknown[]) => mockCloseMonth(...args),
      payInvoice: (...args: unknown[]) => mockPayInvoice(...args),
      fetchPrintableInvoiceHtml: (...args: unknown[]) => mockFetchPrintableInvoiceHtml(...args),
      subscribeModule: (...args: unknown[]) => mockSubscribeModule(...args),
      cancelModule: (...args: unknown[]) => mockCancelModule(...args),
      restoreModule: (...args: unknown[]) => mockRestoreModule(...args),
      cancelPlan: (...args: unknown[]) => mockCancelPlan(...args),
      restorePlan: (...args: unknown[]) => mockRestorePlan(...args),
    },
    paymentsApi: {
      simulateWebhook: (...args: unknown[]) => mockSimulateWebhook(...args),
    },
  };
});

const SAMPLE_BILLING: CompanyBilling = {
  current_billing_month: "2026-12",
  next_settlement_date: "2027-01-01",
  commission_rate_bps: 100,
  current_month_net_sales_cents: 100000,
  current_month_estimated_fee_cents: 1000,
  plan_code: "enterprise",
  max_branches: 20,
  module_discount_pct: 30,
  registered_at: "2026-01-15T00:00:00Z",
  billing_anchor_day: 15,
  next_billing_at: "2027-01-15T00:00:00Z",
  plan_status: "active",
  plan_cancelled_at: null,
  plan_purge_after: null,
  plan_days_remaining: null,
  enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING, MODULE_KEYS.HRM],
  module_catalog: [],
  retention_notices: [],
  available_plans: [
    {
      code: "growth",
      name: "Growth",
      monthly_price_cents: 9900,
      commission_rate_bps: 100,
      max_branches: 5,
      module_discount_pct: 15,
      default_modules: [MODULE_KEYS.BLOG],
      included_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING],
      description: "Growth tier",
      version_lock: 1,
    },
    {
      code: "enterprise",
      name: "Enterprise",
      monthly_price_cents: 29900,
      commission_rate_bps: 100,
      max_branches: 20,
      module_discount_pct: 30,
      default_modules: [MODULE_KEYS.BLOG],
      included_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING, MODULE_KEYS.HRM],
      description: "Enterprise tier",
      version_lock: 1,
    },
  ],
  invoices: [
    {
      id: "inv-overdue",
      invoice_number: "INV-1PCT-KURO-202611",
      company_id: "comp-1",
      billing_month: "2026-11",
      due_date: "2026-12-01",
      gross_sales_cents: 200000,
      refunds_cents: 0,
      net_sales_cents: 200000,
      commission_rate_bps: 100,
      commission_due_cents: 2000,
      plan_fee_cents: 29900,
      modules_fee_cents: 7000,
      total_due_cents: 38900,
      period_start: "2026-11-01",
      period_end: "2026-12-01",
      module_breakdown: [],
      calculated_by_role: "msb_owner",
      status: "overdue",
      branch_breakdown: [],
      paid_at: null,
    },
    {
      id: "inv-paid",
      invoice_number: "INV-1PCT-KURO-202610",
      company_id: "comp-1",
      billing_month: "2026-10",
      due_date: "2026-11-01",
      gross_sales_cents: 150000,
      refunds_cents: 0,
      net_sales_cents: 150000,
      commission_rate_bps: 100,
      commission_due_cents: 1500,
      plan_fee_cents: 29900,
      modules_fee_cents: 7000,
      total_due_cents: 38400,
      period_start: "2026-10-01",
      period_end: "2026-11-01",
      module_breakdown: [],
      calculated_by_role: "app_runtime",
      status: "paid",
      branch_breakdown: [],
      paid_at: "2026-11-01T12:00:00Z",
    },
  ],
  recent_accruals: [],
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
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 1000,
    unpaid_invoices: 1,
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
    permissions: [PERMISSIONS.COMPANY_BILLING],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <BillingSubscriptionView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("BillingSubscriptionView", () => {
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
    mockOverview.mockResolvedValue(SAMPLE_BILLING);
    mockCloseMonth.mockResolvedValue({
      invoice_number: "INV-1PCT-KURO-202612",
      due_date: "2027-01-01",
      commission_due_cents: 1000,
    });
    mockPayInvoice.mockResolvedValue({ status: "paid" });
    mockFetchPrintableInvoiceHtml.mockResolvedValue("<html><body>Printable Invoice</body></html>");
    mockSimulateWebhook.mockResolvedValue({ status: "processed" });
  });

  it("gates Pay 1% Invoice behind ConfirmDangerModal and pays on confirmation", async () => {
    renderView();

    expect(await screen.findByText("INV-1PCT-KURO-202611")).toBeInTheDocument();

    const overdueBadge = screen.getByTestId("overdue-badge-inv-overdue");
    expect(overdueBadge).toHaveTextContent("Overdue");
    expect(overdueBadge.querySelector("[data-status-color]")).toHaveAttribute(
      "data-status-color",
      "red"
    );

    const payBtn = screen.getByRole("button", { name: "Pay 1% Invoice (Owner)" });
    fireEvent.click(payBtn);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(mockPayInvoice).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockPayInvoice).not.toHaveBeenCalled();

    fireEvent.click(payBtn);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Pay 1% Invoice (Owner)" })
    );

    await waitFor(() => {
      expect(mockPayInvoice).toHaveBeenCalledWith("test-jwt-token", "inv-overdue");
    });
    await waitFor(() => {
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("gates Generate 1st-of-Month Invoice behind ConfirmDangerModal and reuses Idempotency-Key across transient retries", async () => {
    mockCloseMonth.mockRejectedValueOnce(new Error("Temporary 503"));

    renderView();
    expect(await screen.findByText("INV-1PCT-KURO-202611")).toBeInTheDocument();

    const closeBtn = screen.getByRole("button", { name: "Generate 1st-of-Month Invoice Now" });
    fireEvent.click(closeBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockCloseMonth).not.toHaveBeenCalled();

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Generate 1st-of-Month Invoice Now",
      })
    );
    expect(await screen.findByText("Temporary 503")).toBeInTheDocument();
    const firstKey = mockCloseMonth.mock.calls[0]?.[2] as string;
    expect(firstKey).toMatch(/^billing-close-/);

    // Retry reuses the exact same Idempotency-Key
    fireEvent.click(closeBtn);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Generate 1st-of-Month Invoice Now",
      })
    );
    await waitFor(() => {
      expect(mockCloseMonth).toHaveBeenCalledTimes(2);
    });
    expect(mockCloseMonth.mock.calls[1]?.[2]).toBe(firstKey);

    // After success, the next closeMonth generates a fresh Idempotency-Key
    fireEvent.click(closeBtn);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Generate 1st-of-Month Invoice Now",
      })
    );
    await waitFor(() => {
      expect(mockCloseMonth).toHaveBeenCalledTimes(3);
    });
    expect(mockCloseMonth.mock.calls[2]?.[2]).not.toBe(firstKey);
  });

  it("persists switchPlan Idempotency-Key per planCode across transient retries and clears on success", async () => {
    mockSimulateWebhook.mockRejectedValueOnce(new Error("Gateway timeout"));

    renderView();
    expect(await screen.findByText("Growth")).toBeInTheDocument();

    const switchBtn = screen.getByRole("button", { name: "Switch Plan (Pay via HMAC)" });
    fireEvent.click(switchBtn);
    expect(await screen.findByText("Gateway timeout")).toBeInTheDocument();

    const firstPayload = mockSimulateWebhook.mock.calls[0]?.[0] as { idempotency_key: string };
    expect(firstPayload.idempotency_key).toMatch(/^sub-growth-/);

    // Retry after transient failure reuses exact same Idempotency-Key
    fireEvent.click(switchBtn);
    await waitFor(() => {
      expect(mockSimulateWebhook).toHaveBeenCalledTimes(2);
    });
    const secondPayload = mockSimulateWebhook.mock.calls[1]?.[0] as { idempotency_key: string };
    expect(secondPayload.idempotency_key).toBe(firstPayload.idempotency_key);

    // Subsequent click after success rotates to a new Idempotency-Key
    fireEvent.click(switchBtn);
    await waitFor(() => {
      expect(mockSimulateWebhook).toHaveBeenCalledTimes(3);
    });
    const thirdPayload = mockSimulateWebhook.mock.calls[2]?.[0] as { idempotency_key: string };
    expect(thirdPayload.idempotency_key).not.toBe(firstPayload.idempotency_key);
  });

  it("fetches printable invoice HTML and opens a new Blob tab", async () => {
    const createObjectUrlSpy = vi.fn((_obj: Blob | MediaSource) => "blob:http://localhost/inv-1");
    const revokeObjectUrlSpy = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectUrlSpy,
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectUrlSpy,
      writable: true,
    });

    renderView();

    expect(await screen.findByText("INV-1PCT-KURO-202611")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("print-invoice-inv-overdue"));

    await waitFor(() => {
      expect(mockFetchPrintableInvoiceHtml).toHaveBeenCalledWith(
        "test-jwt-token",
        "kuro-group",
        "inv-overdue"
      );
    });
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    const blobArg = createObjectUrlSpy.mock.calls[0]?.[0] as Blob;
    expect(blobArg).toBeInstanceOf(Blob);
    expect(blobArg.type).toBe("text/html;charset=utf-8");
    expect(openSpy).toHaveBeenCalledWith(
      "blob:http://localhost/inv-1",
      "_blank",
      "noopener,noreferrer"
    );

    openSpy.mockRestore();
  });

  it("displays an error message when printable invoice fetch fails", async () => {
    mockFetchPrintableInvoiceHtml.mockRejectedValueOnce(new Error("HTTP 500"));

    renderView();

    expect(await screen.findByText("INV-1PCT-KURO-202610")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("print-invoice-inv-paid"));

    expect(await screen.findByText("HTTP 500")).toBeInTheDocument();
  });
});
