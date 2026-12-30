import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { PlatformMigrationsStatus, PlatformOverview } from "~/core/schemas";
import { PlatformConsoleView } from "~/domains/platform/PlatformConsoleView";

const mockUseAuth = vi.fn();
const mockOverview = vi.fn();
const mockCloseMonthAll = vi.fn();
const mockMarkOverdueInvoices = vi.fn();
const mockMigrationsStatus = vi.fn();
const mockRunMigrations = vi.fn();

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
    migrationsStatus: (...args: unknown[]) => mockMigrationsStatus(...args),
    runMigrations: (...args: unknown[]) => mockRunMigrations(...args),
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
      version_lock: 1,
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

const SAMPLE_MIGRATIONS: PlatformMigrationsStatus = {
  latest_control_version: "0003_control_audit_meta",
  latest_company_version: "0005_company_audit_outbox",
  total_control_migrations: 3,
  total_company_migrations: 5,
  schemas: [
    {
      target_schema: "public",
      company_slug: null,
      status: "active",
      applied_count: 3,
      expected_count: 3,
      latest_version: "0003_control_audit_meta",
      up_to_date: true,
      last_applied_at: "2026-12-20T08:00:00Z",
    },
    {
      target_schema: "company_kuro_group",
      company_slug: "kuro-group",
      status: "active",
      applied_count: 4,
      expected_count: 5,
      latest_version: "0004_branch_inventory",
      up_to_date: false,
      last_applied_at: "2026-12-19T12:00:00Z",
    },
  ],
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
    mockMigrationsStatus.mockResolvedValue(SAMPLE_MIGRATIONS);
    mockRunMigrations.mockResolvedValue({ applied_count: 1 });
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
      expect(mockMigrationsStatus).toHaveBeenCalledTimes(2);
    });
  });

  it("renders Tenant-Aware Schema Migrations card and triggers runMigrations then reloads", async () => {
    renderView();

    expect(await screen.findByTestId("platform-migrations-card")).toBeInTheDocument();
    expect(screen.getByText("Schema Migrations Status")).toBeInTheDocument();
    expect(screen.getByText("0005_company_audit_outbox")).toBeInTheDocument();
    expect(screen.getByText("public")).toBeInTheDocument();
    expect(screen.getByText("company_kuro_group")).toBeInTheDocument();
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(screen.getByText("4 / 5")).toBeInTheDocument();

    const publicBadge = screen.getByTestId("migration-status-public");
    expect(publicBadge).toHaveTextContent("Up to Date");
    expect(publicBadge.className).toContain("emerald");

    const kuroBadge = screen.getByTestId("migration-status-company_kuro_group");
    expect(kuroBadge).toHaveTextContent("Pending");
    expect(kuroBadge.className).toContain("amber");

    fireEvent.click(screen.getByRole("button", { name: "Run Pending Migrations" }));

    await waitFor(() => {
      expect(mockRunMigrations).toHaveBeenCalledWith("platform-jwt-token");
    });
    await waitFor(() => {
      expect(mockOverview).toHaveBeenCalledTimes(2);
      expect(mockMigrationsStatus).toHaveBeenCalledTimes(2);
    });
  });
});
