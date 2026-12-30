import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
  billingApi: {
    overview: (...args: unknown[]) => mockOverview(...args),
    closeMonth: (...args: unknown[]) => mockCloseMonth(...args),
    payInvoice: (...args: unknown[]) => mockPayInvoice(...args),
    fetchPrintableInvoiceHtml: (...args: unknown[]) => mockFetchPrintableInvoiceHtml(...args),
  },
  paymentsApi: {
    simulateWebhook: vi.fn(),
  },
}));

const SAMPLE_BILLING: CompanyBilling = {
  current_billing_month: "2026-12",
  next_settlement_date: "2027-01-01",
  commission_rate_bps: 100,
  current_month_net_sales_cents: 100000,
  current_month_estimated_fee_cents: 1000,
  plan_code: "enterprise",
  max_branches: 20,
  enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ACCOUNTING, MODULE_KEYS.HRM],
  available_plans: [],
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
    dashboard_panels: [],
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.COMPANY_BILLING],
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
    mockPayInvoice.mockResolvedValue({ status: "paid" });
    mockFetchPrintableInvoiceHtml.mockResolvedValue("<html><body>Printable Invoice</body></html>");
  });

  it("renders red Overdue badge alongside Pay button for overdue invoices and allows paying", async () => {
    renderView();

    expect(await screen.findByText("INV-1PCT-KURO-202611")).toBeInTheDocument();

    const overdueBadge = screen.getByTestId("overdue-badge-inv-overdue");
    expect(overdueBadge).toHaveTextContent("Overdue");
    expect(overdueBadge.className).toContain("red");

    const payBtn = screen.getByRole("button", { name: "Pay 1% Invoice (Owner)" });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(mockPayInvoice).toHaveBeenCalledWith("test-jwt-token", "inv-overdue");
    });
    await waitFor(() => {
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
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
