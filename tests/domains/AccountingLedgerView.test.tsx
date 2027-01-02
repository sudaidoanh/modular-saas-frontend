import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type {
  AccountingPeriodLock,
  DashboardResponse,
  FinancialStatements,
  TrialBalance,
} from "~/core/schemas";
import { AccountingLedgerView } from "~/domains/accounting/AccountingLedgerView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockTrialBalance = vi.fn();
const mockFinancialStatements = vi.fn();
const mockListJournalsPaginated = vi.fn();
const mockListPeriodLocks = vi.fn();
const mockLockPeriod = vi.fn();
const mockUnlockPeriod = vi.fn();
const mockPostManualJournal = vi.fn();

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
    accountingApi: {
      trialBalance: (...args: unknown[]) => mockTrialBalance(...args),
      financialStatements: (...args: unknown[]) => mockFinancialStatements(...args),
      listJournalsPaginated: (...args: unknown[]) => mockListJournalsPaginated(...args),
      listPeriodLocks: (...args: unknown[]) => mockListPeriodLocks(...args),
      lockPeriod: (...args: unknown[]) => mockLockPeriod(...args),
      unlockPeriod: (...args: unknown[]) => mockUnlockPeriod(...args),
      postManualJournal: (...args: unknown[]) => mockPostManualJournal(...args),
    },
  };
});

const SAMPLE_TRIAL_BALANCE: TrialBalance = {
  balanced: true,
  total_debit_cents: 250000,
  total_credit_cents: 250000,
  trial_balance: [
    {
      code: "1120",
      name: "Operating Bank",
      account_type: "asset",
      total_debit_cents: 150000,
      total_credit_cents: 50000,
      net_balance_cents: 100000,
    },
    {
      code: "4000",
      name: "Product Sales Revenue",
      account_type: "revenue",
      total_debit_cents: 0,
      total_credit_cents: 150000,
      net_balance_cents: 150000,
    },
    {
      code: "4900",
      name: "Sales Returns & Refunds",
      account_type: "revenue",
      total_debit_cents: 20000,
      total_credit_cents: 0,
      net_balance_cents: -20000,
    },
    {
      code: "5300",
      name: "Payroll Expense",
      account_type: "expense",
      total_debit_cents: 80000,
      total_credit_cents: 0,
      net_balance_cents: 80000,
    },
  ],
  recent_entries: [
    {
      id: "je-1",
      entry_number: "JE-2026-0001",
      reference_type: "order",
      description: "Order ORD-1001 Settlement",
      entry_date: "2026-12-10",
      branch_name: "Saigon HQ",
      total_debit_cents: 150000,
      total_credit_cents: 150000,
    },
  ],
};

const SAMPLE_STATEMENTS: FinancialStatements = {
  branch_id: null,
  date_from: null,
  date_to: null,
  profit_and_loss: {
    revenue_accounts: [
      {
        code: "4000",
        name: "Product Sales Revenue",
        account_type: "revenue",
        debit_cents: 0,
        credit_cents: 150000,
        balance_cents: 150000,
      },
      {
        code: "4900",
        name: "Sales Returns & Refunds",
        account_type: "revenue",
        debit_cents: 20000,
        credit_cents: 0,
        balance_cents: -20000,
      },
    ],
    expense_accounts: [
      {
        code: "5300",
        name: "Payroll Expense",
        account_type: "expense",
        debit_cents: 80000,
        credit_cents: 0,
        balance_cents: 80000,
      },
    ],
    total_revenue_cents: 130000,
    total_expense_cents: 80000,
    net_income_cents: 50000,
  },
  balance_sheet: {
    asset_accounts: [
      {
        code: "1120",
        name: "Operating Bank",
        account_type: "asset",
        debit_cents: 150000,
        credit_cents: 50000,
        balance_cents: 100000,
      },
    ],
    liability_accounts: [
      {
        code: "2150",
        name: "Platform Commission Payable",
        account_type: "liability",
        debit_cents: 0,
        credit_cents: 20000,
        balance_cents: 20000,
      },
    ],
    equity_accounts: [
      {
        code: "3100",
        name: "Owner Capital",
        account_type: "equity",
        debit_cents: 0,
        credit_cents: 30000,
        balance_cents: 30000,
      },
    ],
    total_assets_cents: 100000,
    total_liabilities_cents: 20000,
    total_equity_cents: 30000,
    net_income_cents: 50000,
    total_equity_plus_net_income_cents: 80000,
    balanced: true,
  },
};

const SAMPLE_LOCKS: AccountingPeriodLock[] = [
  {
    id: "lock-1",
    period_month: "2026-11",
    locked_by_email: "accountant@kuro.dev",
    locked_at: "2026-12-01T00:00:00Z",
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
    estimated_1pct_fee_cents: 1300,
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
    email: "accountant@kuro.dev",
    full_name: "Kuro Accountant",
    role: "accountant",
    branch_scope_id: null,
    permissions: [PERMISSIONS.ACCOUNTING_READ, PERMISSIONS.ACCOUNTING_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <AccountingLedgerView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("AccountingLedgerView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      token: "test-jwt-token",
      user: {
        id: "user-acct",
        email: "accountant@kuro.dev",
        full_name: "Kuro Accountant",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "accountant", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockUseOutletContext.mockReturnValue({
      dashboard: BASE_DASHBOARD,
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });
    mockTrialBalance.mockResolvedValue(SAMPLE_TRIAL_BALANCE);
    mockFinancialStatements.mockResolvedValue(SAMPLE_STATEMENTS);
    mockListJournalsPaginated.mockResolvedValue({
      items: SAMPLE_TRIAL_BALANCE.recent_entries,
      total: SAMPLE_TRIAL_BALANCE.recent_entries.length,
    });
    mockListPeriodLocks.mockResolvedValue(SAMPLE_LOCKS);
    mockLockPeriod.mockResolvedValue({
      id: "lock-2",
      period_month: "2026-12",
      locked_by_email: "accountant@kuro.dev",
      locked_at: "2026-12-31T23:59:00Z",
    });
    mockUnlockPeriod.mockResolvedValue({ status: "unlocked" });
    mockPostManualJournal.mockResolvedValue({ id: "je-new" });
  });

  it("switches to Profit & Loss tab and displays revenue, contra-revenue 4900, payroll 5300, and Net Income", async () => {
    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Profit & Loss" }));

    expect(await screen.findByTestId("pnl-net-income-card")).toHaveTextContent("Net Income");
    expect(screen.getByTestId("pnl-net-income-card")).toHaveTextContent("$500.00");
    expect(screen.getByText("4900")).toBeInTheDocument();
    expect(screen.getByText("Sales Returns & Refunds")).toBeInTheDocument();
    expect(screen.getByText("5300")).toBeInTheDocument();
    expect(screen.getByText("Payroll Expense")).toBeInTheDocument();
    expect(screen.getByTestId("pnl-net-income-card")).toHaveTextContent("$1,300.00");
  });

  it("switches to Balance Sheet tab and displays balanced Assets == Liabilities + Equity + Net Income", async () => {
    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Balance Sheet" }));

    expect(await screen.findByTestId("bs-total-assets")).toHaveTextContent("$1,000.00");
    expect(screen.getByTestId("bs-total-liabilities-equity")).toHaveTextContent("$1,000.00");
    expect(screen.getByTestId("bs-balanced-badge")).toHaveTextContent(
      /Assets =+ Liabilities \+ Equity \+ Net Income/i
    );
    expect(screen.getByText("Operating Bank")).toBeInTheDocument();
    expect(screen.getByText("Platform Commission Payable")).toBeInTheDocument();
    expect(screen.getByText("Owner Capital")).toBeInTheDocument();
  });

  it("gates lockPeriod and unlockPeriod behind ConfirmDangerModal with cancel-safety and Idempotency-Key", async () => {
    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Period Locks/i }));

    expect(await screen.findByText("2026-11")).toBeInTheDocument();

    // Lock a new month via MonthPickerInput — cancel first
    fireEvent.click(screen.getByLabelText("Period Month"));
    fireEvent.click(await screen.findByRole("button", { name: "Dec" }));
    fireEvent.click(screen.getByRole("button", { name: "Lock Period" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockLockPeriod).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockLockPeriod).not.toHaveBeenCalled();

    // Confirm Lock Period
    fireEvent.click(screen.getByRole("button", { name: "Lock Period" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Lock Period" })
    );

    const expectedDecMonth = `${new Date().getFullYear()}-12`;
    await waitFor(() => {
      expect(mockLockPeriod).toHaveBeenCalledWith(
        "test-jwt-token",
        expectedDecMonth,
        expect.stringMatching(new RegExp(`^period-lock-${expectedDecMonth}-`))
      );
      expect(mockListPeriodLocks).toHaveBeenCalledTimes(2);
    });

    // Unlock an existing locked month — cancel first
    fireEvent.click(screen.getByTestId("unlock-period-2026-11"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockUnlockPeriod).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockUnlockPeriod).not.toHaveBeenCalled();

    // Confirm Unlock
    fireEvent.click(screen.getByTestId("unlock-period-2026-11"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Unlock" }));

    await waitFor(() => {
      expect(mockUnlockPeriod).toHaveBeenCalledWith("test-jwt-token", "2026-11");
      expect(mockListPeriodLocks).toHaveBeenCalledTimes(3);
    });
  });

  it("reloads trialBalance and financialStatements when branch and date filters change", async () => {
    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("accounting-filter-branch"), {
      target: { value: "branch-hn" },
    });
    fireEvent.change(screen.getByTestId("accounting-filter-date-from"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.change(screen.getByTestId("accounting-filter-date-to"), {
      target: { value: "2026-12-31" },
    });

    await waitFor(() => {
      expect(mockTrialBalance).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: "branch-hn",
        dateFrom: "2026-12-01",
        dateTo: "2026-12-31",
      });
      expect(mockFinancialStatements).toHaveBeenLastCalledWith("test-jwt-token", {
        branchId: "branch-hn",
        dateFrom: "2026-12-01",
        dateTo: "2026-12-31",
      });
    });
  });

  it("hides period lock/unlock controls when actor lacks accounting:write permission", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "viewer@kuro.dev",
          full_name: "Read-Only Auditor",
          role: "branch_manager",
          branch_scope_id: null,
          permissions: [PERMISSIONS.ACCOUNTING_READ],
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Period Locks/i }));

    expect(await screen.findByText("2026-11")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lock Period" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("unlock-period-2026-11")).not.toBeInTheDocument();
  });

  it("sends Idempotency-Key when posting manual journal and reuses it on transient retry", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          ...BASE_DASHBOARD.actor,
          branch_scope_id: "branch-hn",
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    mockPostManualJournal
      .mockRejectedValueOnce(new Error("Temporary posting error"))
      .mockResolvedValueOnce({ id: "je-new" });

    renderView();

    expect(await screen.findByText("JE-2026-0001")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Post/i }));
    expect(await screen.findByText("Temporary posting error")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Post/i }));
    await waitFor(() => {
      expect(mockPostManualJournal).toHaveBeenCalledTimes(2);
    });

    const firstKey = mockPostManualJournal.mock.calls[0]?.[2];
    const secondKey = mockPostManualJournal.mock.calls[1]?.[2];
    expect(firstKey).toMatch(/^journal-post-/);
    expect(secondKey).toBe(firstKey);
    expect(mockPostManualJournal).toHaveBeenLastCalledWith(
      "test-jwt-token",
      expect.objectContaining({
        branch_id: "branch-hn",
      }),
      firstKey
    );
  });

  it("shows friendly permission card and skips API calls when actor lacks accounting:read", () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "seller@kuro.dev",
          full_name: "Branch Seller",
          role: "seller",
          branch_scope_id: "branch-hq",
          permissions: [PERMISSIONS.CATALOG_READ, PERMISSIONS.ORDERS_READ],
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    renderView();

    expect(screen.getByTestId("accounting-permission-denied")).toHaveTextContent(
      PERMISSIONS.ACCOUNTING_READ
    );
    expect(mockTrialBalance).not.toHaveBeenCalled();
    expect(mockFinancialStatements).not.toHaveBeenCalled();
    expect(mockListJournalsPaginated).not.toHaveBeenCalled();
    expect(mockListPeriodLocks).not.toHaveBeenCalled();
  });
});
