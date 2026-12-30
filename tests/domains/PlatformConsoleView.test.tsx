import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { PlatformMigrationsStatus, PlatformOverview } from "~/core/schemas";
import { PlatformConsoleView } from "~/domains/platform/PlatformConsoleView";

const mockUseAuth = vi.fn();
const mockOverview = vi.fn();
const mockProvisionCompany = vi.fn();
const mockUpdateCompanyStatus = vi.fn();
const mockCloseMonthAll = vi.fn();
const mockMarkOverdueInvoices = vi.fn();
const mockMigrationsStatus = vi.fn();
const mockRunMigrations = vi.fn();
const mockPlatformOutboxQueues = vi.fn();
const mockListPlatformNotifications = vi.fn();
const mockMarkPlatformNotificationsRead = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("~/core/api/domainApis", async () => {
  const actualErrors =
    await vi.importActual<typeof import("~/core/api/errors.api")>("~/core/api/errors.api");
  return {
    ...actualErrors,
    platformApi: {
      overview: (...args: unknown[]) => mockOverview(...args),
      provisionCompany: (...args: unknown[]) => mockProvisionCompany(...args),
      updateCompanyStatus: (...args: unknown[]) => mockUpdateCompanyStatus(...args),
      closeMonthAll: (...args: unknown[]) => mockCloseMonthAll(...args),
      markOverdueInvoices: (...args: unknown[]) => mockMarkOverdueInvoices(...args),
      migrationsStatus: (...args: unknown[]) => mockMigrationsStatus(...args),
      runMigrations: (...args: unknown[]) => mockRunMigrations(...args),
    },
    realtimeApi: {
      platformOutboxQueues: (...args: unknown[]) => mockPlatformOutboxQueues(...args),
      listPlatformNotifications: (...args: unknown[]) => mockListPlatformNotifications(...args),
      markPlatformNotificationsRead: (...args: unknown[]) =>
        mockMarkPlatformNotificationsRead(...args),
    },
  };
});

const SAMPLE_OVERVIEW: PlatformOverview = {
  cloud_provider: "local",
  plans: [
    {
      code: "growth",
      name: "Growth",
      monthly_price_cents: 9900,
      commission_rate_bps: 100,
      max_branches: 5,
      module_discount_pct: 15,
      default_modules: ["blog"],
      included_modules: ["commerce", "accounting"],
      description: "Growth plan",
      version_lock: 1,
    },
  ],
  companies: [
    {
      id: "comp-1",
      slug: "kuro-group",
      name: "Kuro Group",
      industry: "coffee",
      schema_name: "company_kuro_group",
      owner_email: "owner@kuro.dev",
      status: "active",
      plan_code: "enterprise",
      enabled_modules: ["commerce", "accounting"],
      monthly_price_cents: 19900,
      max_branches: 20,
      version_lock: 4,
    },
  ],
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
        plan_fee_cents: 9900,
        modules_fee_cents: 0,
        total_due_cents: 11900,
        period_start: null,
        period_end: null,
        module_breakdown: [],
        calculated_by_role: "msb_owner",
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
        plan_fee_cents: 9900,
        modules_fee_cents: 0,
        total_due_cents: 11400,
        period_start: null,
        period_end: null,
        module_breakdown: [],
        calculated_by_role: "msb_owner",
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
  tenant_migrations_managed_by: "msb_owner",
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
      executed_by_role: "msb_admin",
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
      executed_by_role: "msb_owner",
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
    mockProvisionCompany.mockResolvedValue({ id: "comp-new" });
    mockUpdateCompanyStatus.mockResolvedValue({ status: "suspended" });
    mockCloseMonthAll.mockResolvedValue({ issued_count: 2, invoices: [] });
    mockMarkOverdueInvoices.mockResolvedValue({ overdue_count: 1, invoices: [] });
    mockMigrationsStatus.mockResolvedValue(SAMPLE_MIGRATIONS);
    mockRunMigrations.mockResolvedValue({ applied_count: 1 });
    mockPlatformOutboxQueues.mockResolvedValue(null);
    mockListPlatformNotifications.mockResolvedValue({ unread_count: 0, notifications: [] });
    mockMarkPlatformNotificationsRead.mockResolvedValue({ marked_read: 0 });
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

  it("gates Suspend Company behind ConfirmDangerModal, passes version_lock, and shows StaleVersionBanner on 409", async () => {
    mockUpdateCompanyStatus.mockRejectedValueOnce(new ApiError("Company updated elsewhere", 409));

    renderView();

    expect(await screen.findByTestId("company-version-comp-1")).toHaveTextContent("v4");

    // Click Suspend -> modal opens, no API call yet
    fireEvent.click(screen.getByTestId("toggle-company-status-comp-1"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockUpdateCompanyStatus).not.toHaveBeenCalled();

    // Cancel closes safely
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockUpdateCompanyStatus).not.toHaveBeenCalled();

    // Confirm Suspend -> passes version_lock=4 -> 409 Conflict shows StaleVersionBanner
    fireEvent.click(screen.getByTestId("toggle-company-status-comp-1"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Suspend Company" })
    );

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateCompanyStatus).toHaveBeenCalledWith(
      "platform-jwt-token",
      "comp-1",
      "suspended",
      4
    );

    // Clicking Reload latest refreshes overview
    mockOverview.mockResolvedValueOnce({
      ...SAMPLE_OVERVIEW,
      companies: [{ ...SAMPLE_OVERVIEW.companies[0], version_lock: 5 }],
    });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("company-version-comp-1")).toHaveTextContent("v5");
    });
  });

  it("gates Close Month (1% Commission) behind ConfirmDangerModal and reuses Idempotency-Key across retry", async () => {
    mockCloseMonthAll
      .mockRejectedValueOnce(new Error("Temporary billing timeout"))
      .mockResolvedValueOnce({ issued_count: 2, invoices: [] });

    renderView();

    expect(await screen.findByTestId("platform-close-month-btn")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("platform-close-month-btn"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockCloseMonthAll).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockCloseMonthAll).not.toHaveBeenCalled();

    // First confirm fails transiently
    fireEvent.click(screen.getByTestId("platform-close-month-btn"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /Run 1st-of-Month Billing Close/i,
      })
    );
    expect(await screen.findByText("Temporary billing timeout")).toBeInTheDocument();

    // Retry reuses the EXACT same Idempotency-Key
    fireEvent.click(screen.getByTestId("platform-close-month-btn"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /Run 1st-of-Month Billing Close/i,
      })
    );

    await waitFor(() => {
      expect(mockCloseMonthAll).toHaveBeenCalledTimes(2);
    });
    const firstKey = mockCloseMonthAll.mock.calls[0]?.[2];
    const secondKey = mockCloseMonthAll.mock.calls[1]?.[2];
    expect(firstKey).toMatch(/^platform-close-month-/);
    expect(secondKey).toBe(firstKey);
  });

  it("gates Run Pending Migrations behind ConfirmDangerModal then reloads", async () => {
    renderView();

    expect(await screen.findByTestId("platform-migrations-card")).toBeInTheDocument();
    expect(screen.getByText("Schema Migrations Status")).toBeInTheDocument();
    expect(screen.getByText("0005_company_audit_outbox")).toBeInTheDocument();
    expect(screen.getByTestId("migration-status-public")).toHaveTextContent("Up to Date");
    expect(screen.getByTestId("migration-status-company_kuro_group")).toHaveTextContent("Pending");

    fireEvent.click(screen.getByTestId("platform-run-migrations-btn"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockRunMigrations).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockRunMigrations).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("platform-run-migrations-btn"));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Run Pending Migrations" })
    );

    await waitFor(() => {
      expect(mockRunMigrations).toHaveBeenCalledWith("platform-jwt-token");
      expect(mockOverview).toHaveBeenCalledTimes(2);
      expect(mockMigrationsStatus).toHaveBeenCalledTimes(2);
    });
  });
});
