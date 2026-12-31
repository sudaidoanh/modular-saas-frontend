import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { ApiError } from "~/core/api/httpClient";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, LookupAdminRecord } from "~/core/schemas";
import { LookupAdminView } from "~/domains/lookup/LookupAdminView";
import { LookupRecordDetailView } from "~/domains/lookup/LookupRecordDetailView";
import { LookupRecordFormView } from "~/domains/lookup/LookupRecordFormView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockNavigate = vi.fn();
const mockListAdminRecords = vi.fn();
const mockListAdminPaginated = vi.fn();
const mockGetRecordById = vi.fn();
const mockCreateRecord = vi.fn();
const mockUpdateRecord = vi.fn();
const mockDeleteRecord = vi.fn();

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
    lookupApi: {
      listAdminRecords: (...args: unknown[]) => mockListAdminRecords(...args),
      listAdminPaginated: (...args: unknown[]) => mockListAdminPaginated(...args),
      getRecordById: (...args: unknown[]) => mockGetRecordById(...args),
      createRecord: (...args: unknown[]) => mockCreateRecord(...args),
      updateRecord: (...args: unknown[]) => mockUpdateRecord(...args),
      deleteRecord: (...args: unknown[]) => mockDeleteRecord(...args),
    },
  };
});

const SAMPLE_RECORDS: LookupAdminRecord[] = [
  {
    id: "rec-1",
    record_code: "CERT-2026-01",
    category: "certificate",
    subject_name: "Organic Lot #01",
    status_badge: "verified",
    summary: "Verified organic single-origin batch",
    description: "",
    details: { issued_by: "Kuro Lab", origin: "Da Lat" },
    query_fee_cents: 350,
    translations: {},
    version_lock: 2,
    created_at: "2026-05-01T00:00:00Z",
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
    enabled_modules: ["commerce", "lookup"],
  },
  branches: [],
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
    permissions: [PERMISSIONS.LOOKUP_MANAGE],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

describe("LookupAdminView & Dedicated Detail/Form Views", () => {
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
    mockListAdminRecords.mockResolvedValue(SAMPLE_RECORDS);
    mockListAdminPaginated.mockResolvedValue({
      items: SAMPLE_RECORDS,
      total: SAMPLE_RECORDS.length,
    });
    mockGetRecordById.mockResolvedValue(SAMPLE_RECORDS[0]);
    mockCreateRecord.mockResolvedValue({ id: "rec-new" });
    mockUpdateRecord.mockResolvedValue({ status: "updated" });
    mockDeleteRecord.mockResolvedValue({ status: "deleted" });
  });

  it("renders a read-only lookup table with zero inline forms and dedicated links", async () => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider>
          <LookupAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("CERT-2026-01")).toBeInTheDocument();
    const tbody = container.querySelector("tbody");
    expect(tbody).not.toBeNull();
    expect(tbody?.querySelectorAll("form, input, select, textarea")).toHaveLength(0);
    expect(screen.getByTestId("pagination-bar")).toBeInTheDocument();

    expect(screen.getByText("Organic Lot #01")).toBeInTheDocument();
    expect(screen.getByTestId("lookup-status-rec-1")).toHaveTextContent(/verified/i);
    expect(screen.getByTestId("lookup-version-rec-1")).toHaveTextContent("v2");
    expect(screen.getByTestId("new-lookup-link")).toHaveAttribute("href", "/admin/lookup/new");
    expect(screen.getByTestId("view-lookup-rec-1")).toHaveAttribute("href", "/admin/lookup/rec-1");
    expect(screen.getByTestId("edit-lookup-rec-1")).toHaveAttribute(
      "href",
      "/admin/lookup/rec-1/edit"
    );
  });

  it("gates lookup record deletion behind ConfirmDangerModal", async () => {
    render(
      <MemoryRouter>
        <LocaleProvider>
          <LookupAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    await screen.findByText("CERT-2026-01");
    fireEvent.click(screen.getByTestId("delete-lookup-rec-1"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockDeleteRecord).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole("dialog")).getByText("Cancel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockDeleteRecord).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("delete-lookup-rec-1"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteRecord).toHaveBeenCalledWith("test-jwt-token", "rec-1");
      expect(mockListAdminPaginated).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("creates a lookup record on /admin/lookup/new sending details (not full_payload) with Idempotency-Key", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/lookup/new"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/lookup/new" element={<LookupRecordFormView mode="create" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Record Code"), {
      target: { value: "cert-2026-99" },
    });
    fireEvent.change(screen.getByLabelText("Subject Name"), {
      target: { value: "Authenticity Batch #99" },
    });
    fireEvent.change(screen.getByLabelText("Summary"), {
      target: { value: "Verified batch summary" },
    });
    fireEvent.click(screen.getByTestId("submit-lookup-form"));

    await waitFor(() => {
      expect(mockCreateRecord).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith("/admin/lookup");
    });

    const [calledToken, payload, key] = mockCreateRecord.mock.calls[0] as [
      string,
      Record<string, unknown>,
      string,
    ];
    expect(calledToken).toBe("test-jwt-token");
    expect(payload.record_code).toBe("CERT-2026-99");
    expect(payload.details).toBeDefined();
    expect(payload).not.toHaveProperty("full_payload");
    expect(payload.query_fee_cents).toBe(350);
    expect(key).toMatch(/^lookup-create-/);
  });

  it("validates JSON details, sends version_lock, and renders StaleVersionBanner on 409 Conflict", async () => {
    mockUpdateRecord.mockRejectedValueOnce(new ApiError("Version conflict", 409));

    render(
      <MemoryRouter initialEntries={["/admin/lookup/rec-1/edit"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/lookup/:id/edit" element={<LookupRecordFormView mode="edit" />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("Organic Lot #01")).toBeInTheDocument();
    expect(screen.getByTestId("lookup-form-version")).toHaveTextContent("v2");

    // Invalid JSON blocks save
    fireEvent.change(screen.getByLabelText("Details (JSON)"), {
      target: { value: "{bad json" },
    });
    fireEvent.click(screen.getByTestId("submit-lookup-form"));
    expect(await screen.findByText(/valid JSON/i)).toBeInTheDocument();
    expect(mockUpdateRecord).not.toHaveBeenCalled();

    // Valid edit triggers 409 conflict -> StaleVersionBanner
    fireEvent.change(screen.getByLabelText("Subject Name"), {
      target: { value: "Organic Lot #01 Reserve" },
    });
    fireEvent.change(screen.getByLabelText("Details (JSON)"), {
      target: { value: '{"issued_by":"Kuro Lab","grade":"A+"}' },
    });
    fireEvent.click(screen.getByTestId("submit-lookup-form"));

    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
    expect(mockUpdateRecord).toHaveBeenCalledWith(
      "test-jwt-token",
      "rec-1",
      expect.objectContaining({
        subject_name: "Organic Lot #01 Reserve",
        details: { issued_by: "Kuro Lab", grade: "A+" },
        version_lock: 2,
      })
    );

    mockGetRecordById.mockResolvedValueOnce({ ...SAMPLE_RECORDS[0], version_lock: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => {
      expect(screen.getByTestId("lookup-form-version")).toHaveTextContent("v3");
    });
  });

  it("renders LookupRecordDetailView and deletes via ConfirmDangerModal", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/lookup/rec-1"]}>
        <LocaleProvider>
          <Routes>
            <Route path="/admin/lookup/:id" element={<LookupRecordDetailView />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Organic Lot #01")).toBeInTheDocument();
    expect(screen.getByTestId("lookup-detail-version")).toHaveTextContent("v2");
    expect(screen.getByTestId("lookup-detail-json")).toHaveTextContent("Da Lat");
    expect(screen.getByTestId("detail-edit-lookup")).toHaveAttribute(
      "href",
      "/admin/lookup/rec-1/edit"
    );

    fireEvent.click(screen.getByTestId("detail-delete-lookup"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteRecord).toHaveBeenCalledWith("test-jwt-token", "rec-1");
      expect(mockNavigate).toHaveBeenCalledWith("/admin/lookup");
    });
  });

  it("hides Create, Edit, and Delete controls and skips admin fetch without lookup:manage", () => {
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

    render(
      <MemoryRouter>
        <LocaleProvider>
          <LookupAdminView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(mockListAdminPaginated).not.toHaveBeenCalled();
    expect(screen.getByText(/No lookup records published yet/i)).toBeInTheDocument();
    expect(screen.queryByTestId("new-lookup-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("edit-lookup-rec-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("delete-lookup-rec-1")).not.toBeInTheDocument();
  });
});
