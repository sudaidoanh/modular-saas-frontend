import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { PlatformOverview } from "~/core/schemas";
import { PlatformConsoleView } from "~/domains/platform/PlatformConsoleView";

const mockUseAuth = vi.fn();
const mockOverview = vi.fn();
const mockCloseMonthAll = vi.fn();
const mockMarkOverdueInvoices = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("~/core/api/domainApis", () => ({
  platformApi: {
    overview: (...args: unknown[]) => mockOverview(...args),
    provisionCompany: vi.fn(),
    updateCompanyStatus: vi.fn(),
    closeMonthAll: (...args: unknown[]) => mockCloseMonthAll(...args),
    markOverdueInvoices: (...args: unknown[]) => mockMarkOverdueInvoices(...args),
  },
}));

const SAMPLE_OVERVIEW: PlatformOverview = {
  cloud_provider: "local",
  plans: [
    {
      code: "growth",
      name: "Growth",
      monthly_price_cents: 9900,
      commission_rate_bps: 100,
      max_branches: 5,
      included_modules: ["commerce", "accounting"],
      description: "Growth plan",
    },
  ],
  companies: [],
  revenue: {
    subscription_mrr_cents: 9900,
    commission_collected_cents: 1500,
    commission_outstanding_cents: 2000,
    invoices: [
      {
        id: "inv-1",
        invoice_number: "INV-1PCT-KURO-202611",
        company_id: "comp-1",
        company_name: "Kuro Group",
        company_slug: "kuro-group",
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
        id: "inv-2",
        invoice_number: "INV-1PCT-VOLT-202611",
        company_id: "comp-2",
        company_name: "Volt Labs",
        company_slug: "volt-labs",
        billing_month: "2026-11",
        due_date: "2026-12-01",
        gross_sales_cents: 150000,
        refunds_cents: 0,
        net_sales_cents: 150000,
        commission_rate_bps: 100,
        commission_due_cents: 1500,
        status: "paid",
        branch_breakdown: [],
        paid_at: "2026-12-01T10:00:00Z",
      },
    ],
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <PlatformConsoleView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("PlatformConsoleView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      token: "platform-jwt-token",
      user: {
        id: "user-platform",
        email: "platform@nexus.dev",
        full_name: "Platform Admin",
        is_platform_admin: true,
        memberships: {},
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockOverview.mockResolvedValue(SAMPLE_OVERVIEW);
    mockMarkOverdueInvoices.mockResolvedValue({ overdue_count: 1, invoices: [] });
  });

  it("styles overdue invoices with red badge and invokes markOverdueInvoices then reloads overview", async () => {
    renderView();

    expect(await screen.findByText("INV-1PCT-KURO-202611")).toBeInTheDocument();

    const overdueStatus = screen.getByText("overdue");
    expect(overdueStatus.className).toContain("bg-red-50");
    expect(overdueStatus.className).toContain("text-red-700");

    fireEvent.click(screen.getByRole("button", { name: "Mark Overdue Invoices" }));

    await waitFor(() => {
      expect(mockMarkOverdueInvoices).toHaveBeenCalledWith("platform-jwt-token");
    });
    await waitFor(() => {
      expect(mockOverview).toHaveBeenCalledTimes(2);
    });
  });
});
