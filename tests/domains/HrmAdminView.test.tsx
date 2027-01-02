import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, Employee, PayrollRun } from "~/core/schemas";
import { HrmAdminView } from "~/domains/hrm/HrmAdminView";
import { HrmEmployeeDetailView } from "~/domains/hrm/HrmEmployeeDetailView";
import { HrmEmployeeFormView } from "~/domains/hrm/HrmEmployeeFormView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockListEmployees = vi.fn();
const mockListEmployeesPaginated = vi.fn();
const mockGetEmployeeById = vi.fn();
const mockCreateEmployee = vi.fn();
const mockUpdateEmployee = vi.fn();
const mockDeleteEmployee = vi.fn();
const mockListPayrollRuns = vi.fn();
const mockListPayrollPaginated = vi.fn();
const mockRunPayroll = vi.fn();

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
    hrmApi: {
      listEmployees: (...args: unknown[]) => mockListEmployees(...args),
      listEmployeesPaginated: (...args: unknown[]) => mockListEmployeesPaginated(...args),
      getEmployeeById: (...args: unknown[]) => mockGetEmployeeById(...args),
      createEmployee: (...args: unknown[]) => mockCreateEmployee(...args),
      updateEmployee: (...args: unknown[]) => mockUpdateEmployee(...args),
      deleteEmployee: (...args: unknown[]) => mockDeleteEmployee(...args),
      listPayrollRuns: (...args: unknown[]) => mockListPayrollRuns(...args),
      listPayrollPaginated: (...args: unknown[]) => mockListPayrollPaginated(...args),
      runPayroll: (...args: unknown[]) => mockRunPayroll(...args),
    },
  };
});

const SAMPLE_PAYROLL_RUNS: PayrollRun[] = [
  {
    id: "pay-1",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    pay_month: "2026-11",
    employee_count: 5,
    total_salary_cents: 1250000,
    journal_entry_id: "je-pay-1",
    entry_number: "JE-PAY-2026-11",
    status: "posted",
    run_by_email: "owner@kuro.dev",
    created_at: "2026-11-30T10:00:00Z",
  },
];

const SAMPLE_EMPLOYEES: Employee[] = [
  {
    id: "emp-1",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    employee_code: "EMP-001",
    full_name: "An Nguyen",
    email: "an@kuro.dev",
    department: "Operations",
    job_title: "Lead Barista",
    monthly_salary_cents: 250000,
    status: "active",
    version_lock: 2,
    hired_at: "2026-01-15T00:00:00Z",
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
    enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.HRM],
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
    estimated_1pct_fee_cents: 0,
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
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.HRM_READ, PERMISSIONS.HRM_WRITE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <HrmAdminView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("HrmAdminView & Dedicated Detail/Form Views", () => {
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
    mockListEmployees.mockResolvedValue(SAMPLE_EMPLOYEES);
    mockListEmployeesPaginated.mockResolvedValue({
      items: SAMPLE_EMPLOYEES,
      total: SAMPLE_EMPLOYEES.length,
    });
    mockGetEmployeeById.mockResolvedValue(SAMPLE_EMPLOYEES[0]);
    mockCreateEmployee.mockResolvedValue({ id: "emp-new" });
    mockUpdateEmployee.mockResolvedValue({ status: "updated" });
    mockDeleteEmployee.mockResolvedValue({ status: "deleted" });
    mockListPayrollRuns.mockResolvedValue(SAMPLE_PAYROLL_RUNS);
    mockListPayrollPaginated.mockResolvedValue({
      items: SAMPLE_PAYROLL_RUNS,
      total: SAMPLE_PAYROLL_RUNS.length,
    });
    mockRunPayroll.mockResolvedValue({
      id: "pay-2",
      branch_id: "branch-hn",
      branch_name: "Hanoi Flagship",
      pay_month: "2026-12",
      employee_count: 3,
      total_salary_cents: 780000,
      journal_entry_id: "je-pay-2",
      entry_number: "JE-PAY-2026-12",
      status: "posted",
      run_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T10:00:00Z",
    });
  });

  it("renders a read-only employees table with zero inline inputs/selects and dedicated links", async () => {
    const { container } = renderView();

    expect(await screen.findByText("An Nguyen")).toBeInTheDocument();
    const employeeRow = screen.getByTestId("employee-row-emp-1");
    expect(employeeRow.querySelectorAll("input, select, form")).toHaveLength(0);
    expect(container.querySelector("input[placeholder='EMP-099']")).toBeNull();

    expect(screen.getByTestId("new-employee-link")).toHaveAttribute("href", "/admin/hrm/new");
    expect(screen.getByTestId("view-employee-emp-1")).toHaveAttribute("href", "/admin/hrm/emp-1");
    expect(screen.getByTestId("edit-employee-emp-1")).toHaveAttribute(
      "href",
      "/admin/hrm/emp-1/edit"
    );
  });

  it("gates employee deletion behind ConfirmDangerModal", async () => {
    renderView();

    expect(await screen.findByText("An Nguyen")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-employee-emp-1"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockDeleteEmployee).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockDeleteEmployee).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("delete-employee-emp-1"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteEmployee).toHaveBeenCalledWith("test-jwt-token", "emp-1");
      expect(mockListEmployeesPaginated).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("gates Run Monthly Payroll behind ConfirmDangerModal and reuses Idempotency-Key across retry", async () => {
    mockRunPayroll.mockRejectedValueOnce(new Error("Temporary ledger lock")).mockResolvedValueOnce({
      id: "pay-2",
      branch_id: "branch-hn",
      branch_name: "Hanoi Flagship",
      pay_month: "2026-12",
      employee_count: 3,
      total_salary_cents: 780000,
      journal_entry_id: "je-pay-2",
      entry_number: "JE-PAY-2026-12",
      status: "posted",
      run_by_email: "owner@kuro.dev",
      created_at: "2026-12-30T10:00:00Z",
    });

    renderView();

    expect(await screen.findByText("JE-PAY-2026-11")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Pay Month (YYYY-MM)"));
    fireEvent.click(await screen.findByRole("button", { name: "Dec" }));
    fireEvent.change(screen.getByLabelText("Payroll Branch"), {
      target: { value: "branch-hn" },
    });

    // Submit opens modal without calling runPayroll yet
    fireEvent.click(screen.getByRole("button", { name: "Run Monthly Payroll" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockRunPayroll).not.toHaveBeenCalled();

    // Cancel closes modal safely
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockRunPayroll).not.toHaveBeenCalled();

    // Confirm first attempt -> transient failure
    fireEvent.click(screen.getByRole("button", { name: "Run Monthly Payroll" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Run Monthly Payroll" })
    );
    expect(await screen.findByText("Temporary ledger lock")).toBeInTheDocument();

    // Retry reuses the EXACT same Idempotency-Key
    fireEvent.click(screen.getByRole("button", { name: "Run Monthly Payroll" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Run Monthly Payroll" })
    );

    await waitFor(() => {
      expect(mockRunPayroll).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId("payroll-notice")).toHaveTextContent("JE-PAY-2026-12");
    });

    const expectedDecMonth = `${new Date().getFullYear()}-12`;
    const firstKey = mockRunPayroll.mock.calls[0]?.[2];
    const secondKey = mockRunPayroll.mock.calls[1]?.[2];
    expect(firstKey).toMatch(new RegExp(`^payroll-run-${expectedDecMonth}-`));
    expect(secondKey).toBe(firstKey);
    expect(mockRunPayroll).toHaveBeenLastCalledWith(
      "test-jwt-token",
      { pay_month: expectedDecMonth, branch_id: "branch-hn" },
      firstKey
    );
  });

  it("hides Create, Edit, Delete, and Run Payroll controls without hrm:write while keeping Detail link", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "viewer@kuro.dev",
          full_name: "HR Viewer",
          role: "accountant",
          branch_scope_id: null,
          permissions: [PERMISSIONS.HRM_READ],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    renderView();

    expect(await screen.findByText("An Nguyen")).toBeInTheDocument();
    expect(screen.getByTestId("view-employee-emp-1")).toBeInTheDocument();
    expect(screen.queryByTestId("new-employee-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-employee-emp-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("delete-employee-emp-1")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Run Monthly Payroll" })).not.toBeInTheDocument();
    expect(screen.getByText("JE-PAY-2026-11")).toBeInTheDocument();
  });

  it("shows upgrade prompt when HRM module is locked", () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        company: {
          ...BASE_DASHBOARD.company,
          enabled_modules: [MODULE_KEYS.COMMERCE],
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    renderView();

    expect(screen.getByText(/HTTP 402 Payment Required/i)).toBeInTheDocument();
    expect(mockListEmployeesPaginated).not.toHaveBeenCalled();
    expect(mockListPayrollPaginated).not.toHaveBeenCalled();
  });

  it("creates an employee on /admin/hrm/new with Idempotency-Key", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/hrm/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/hrm/new" element={<HrmEmployeeFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Employee Code"), { target: { value: "emp-099" } });
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Linh Pham" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "linh@kuro.dev" } });
    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "Roasting" } });
    fireEvent.change(screen.getByLabelText("Job Title"), { target: { value: "Head Roaster" } });
    fireEvent.change(screen.getByLabelText("Monthly Salary (USD)"), {
      target: { value: "3200.00" },
    });
    fireEvent.click(screen.getByTestId("submit-employee-form"));

    await waitFor(() => {
      expect(mockCreateEmployee).toHaveBeenCalledWith(
        "test-jwt-token",
        {
          branch_id: "branch-hq",
          employee_code: "EMP-099",
          full_name: "Linh Pham",
          email: "linh@kuro.dev",
          department: "Roasting",
          job_title: "Head Roaster",
          monthly_salary_cents: 320000,
        },
        expect.stringMatching(/^employee-create-/)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/admin/hrm");
    });
  });

  it("edits an employee with version_lock and displays StaleVersionBanner on 409 Conflict", async () => {
    mockUpdateEmployee.mockRejectedValueOnce(new ApiError("Version conflict", 409));

    render(
      <MemoryRouter initialEntries={["/admin/hrm/emp-1/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/hrm/:id/edit" element={<HrmEmployeeFormView mode="edit" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("An Nguyen")).toBeInTheDocument();
    expect(screen.getByTestId("employee-form-version")).toHaveTextContent("v2");

    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "Roasting" } });
    fireEvent.click(screen.getByTestId("submit-employee-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateEmployee).toHaveBeenCalledWith(
      "test-jwt-token",
      "emp-1",
      expect.objectContaining({ department: "Roasting", version_lock: 2 })
    );

    mockGetEmployeeById.mockResolvedValueOnce({ ...SAMPLE_EMPLOYEES[0], version_lock: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("employee-form-version")).toHaveTextContent("v3");
    });
  });

  it("renders HrmEmployeeDetailView and deletes via ConfirmDangerModal redirecting to /admin/hrm", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/hrm/emp-1"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/hrm/:id" element={<HrmEmployeeDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("An Nguyen")).toBeInTheDocument();
    expect(screen.getByTestId("employee-detail-version")).toHaveTextContent("v2");
    expect(screen.getByTestId("detail-edit-employee")).toHaveAttribute(
      "href",
      "/admin/hrm/emp-1/edit"
    );

    fireEvent.click(screen.getByTestId("detail-delete-employee"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteEmployee).toHaveBeenCalledWith("test-jwt-token", "emp-1");
      expect(mockNavigate).toHaveBeenCalledWith("/admin/hrm");
    });
  });

  it("defaults payrollBranchId to actor.branch_scope_id when scoped and guards hrm:read", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          ...BASE_DASHBOARD.actor,
          branch_scope_id: "branch-hn",
        },
      },
      reloadDashboard: mockReloadDashboard,
    });

    const { unmount } = renderView();
    expect(await screen.findByText("JE-PAY-2026-11")).toBeInTheDocument();
    expect(screen.getByLabelText("Payroll Branch")).toHaveValue("branch-hn");
    unmount();

    vi.clearAllMocks();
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
      reloadDashboard: mockReloadDashboard,
    });

    renderView();
    expect(screen.getByTestId("hrm-permission-denied")).toHaveTextContent(PERMISSIONS.HRM_READ);
    expect(mockListEmployeesPaginated).not.toHaveBeenCalled();
    expect(mockListPayrollPaginated).not.toHaveBeenCalled();
  });
});
