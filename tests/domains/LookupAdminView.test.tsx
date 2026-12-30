import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { DashboardResponse, LookupAdminRecord } from "~/core/schemas";
import { LookupAdminView } from "~/domains/lookup/LookupAdminView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListAdminRecords = vi.fn();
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
  };
});

vi.mock("~/core/api/domainApis", () => ({
  lookupApi: {
    listAdminRecords: (...args: unknown[]) => mockListAdminRecords(...args),
    createRecord: (...args: unknown[]) => mockCreateRecord(...args),
    updateRecord: (...args: unknown[]) => mockUpdateRecord(...args),
    deleteRecord: (...args: unknown[]) => mockDeleteRecord(...args),
  },
}));

const SAMPLE_RECORDS: LookupAdminRecord[] = [
  {
    id: "rec-1",
    record_code: "CERT-2026-01",
    category: "certificate",
    subject_name: "Organic Lot #01",
    status_badge: "verified",
    summary: "Verified organic single-origin batch",
    details: { issued_by: "Kuro Lab", origin: "Da Lat" },
    query_fee_cents: 350,
    version_lock: 1,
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
    dashboard_panels: [],
    version_lock: 1,
    updated_at: "2026-01-01T00:00:00Z",
  },
  actor: {
    email: "owner@kuro.dev",
    full_name: "Kuro Owner",
    role: "company_owner",
    branch_scope_id: null,
    permissions: [PERMISSIONS.LOOKUP_MANAGE],
  },
};

describe("LookupAdminView", () => {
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
    mockCreateRecord.mockResolvedValue({ id: "rec-new" });
    mockUpdateRecord.mockResolvedValue({ status: "updated" });
    mockDeleteRecord.mockResolvedValue({ status: "deleted" });
  });

  it("loads existing lookup records via lookupApi.listAdminRecords and renders them", async () => {
    render(
      <LocaleProvider>
        <LookupAdminView />
      </LocaleProvider>
    );

    expect(await screen.findByText("CERT-2026-01")).toBeInTheDocument();
    expect(screen.getByText("Organic Lot #01")).toBeInTheDocument();
    expect(mockListAdminRecords).toHaveBeenCalledWith("test-jwt-token");
  });

  it("sends details (NOT full_payload) when creating a lookup record and reloads list and dashboard", async () => {
    render(
      <LocaleProvider>
        <LookupAdminView />
      </LocaleProvider>
    );

    await screen.findByText("CERT-2026-01");

    fireEvent.change(screen.getByPlaceholderText("CERT-2026-09"), {
      target: { value: "cert-2026-99" },
    });
    fireEvent.change(screen.getByPlaceholderText(/Subject Name/i), {
      target: { value: "Authenticity Batch #99" },
    });
    fireEvent.change(screen.getByPlaceholderText(/Public teaser summary/i), {
      target: { value: "Verified batch summary" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Paid Lookup Record/i }));

    await waitFor(() => {
      expect(mockCreateRecord).toHaveBeenCalledTimes(1);
    });

    const [calledToken, payload] = mockCreateRecord.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(calledToken).toBe("test-jwt-token");
    expect(payload.record_code).toBe("CERT-2026-99");
    expect(payload.details).toBeDefined();
    expect(payload).not.toHaveProperty("full_payload");
    expect(payload.query_fee_cents).toBe(350);

    await waitFor(() => {
      expect(mockListAdminRecords).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("supports inline edit of subject_name, summary, status_badge, query_fee_cents, and JSON details", async () => {
    render(
      <LocaleProvider>
        <LookupAdminView />
      </LocaleProvider>
    );

    await screen.findByText("CERT-2026-01");

    fireEvent.click(screen.getByTestId("edit-lookup-rec-1"));
    expect(screen.getByLabelText("Edit subject_name for CERT-2026-01")).toHaveValue(
      "Organic Lot #01"
    );
    expect(screen.getByLabelText("Edit summary for CERT-2026-01")).toHaveValue(
      "Verified organic single-origin batch"
    );
    expect(screen.getByLabelText("Edit status_badge for CERT-2026-01")).toHaveValue("verified");
    expect(screen.getByLabelText("Edit query_fee_cents for CERT-2026-01")).toHaveValue(350);

    // Invalid JSON blocks save and surfaces error
    fireEvent.change(screen.getByLabelText("Edit details JSON for CERT-2026-01"), {
      target: { value: "{bad json" },
    });
    fireEvent.click(screen.getByTestId("save-lookup-rec-1"));
    expect(await screen.findByText(/valid JSON/i)).toBeInTheDocument();
    expect(mockUpdateRecord).not.toHaveBeenCalled();

    // Cancel closes edit without calling update
    fireEvent.click(screen.getByTestId("cancel-lookup-rec-1"));
    expect(mockUpdateRecord).not.toHaveBeenCalled();

    // Valid edit + save
    fireEvent.click(screen.getByTestId("edit-lookup-rec-1"));
    fireEvent.change(screen.getByLabelText("Edit subject_name for CERT-2026-01"), {
      target: { value: "Organic Lot #01 Reserve" },
    });
    fireEvent.change(screen.getByLabelText("Edit summary for CERT-2026-01"), {
      target: { value: "Updated verification teaser" },
    });
    fireEvent.change(screen.getByLabelText("Edit status_badge for CERT-2026-01"), {
      target: { value: "certified" },
    });
    fireEvent.change(screen.getByLabelText("Edit query_fee_cents for CERT-2026-01"), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText("Edit details JSON for CERT-2026-01"), {
      target: { value: '{"issued_by":"Kuro Lab","grade":"A+"}' },
    });
    fireEvent.click(screen.getByTestId("save-lookup-rec-1"));

    await waitFor(() => {
      expect(mockUpdateRecord).toHaveBeenCalledWith("test-jwt-token", "rec-1", {
        subject_name: "Organic Lot #01 Reserve",
        summary: "Updated verification teaser",
        status_badge: "certified",
        query_fee_cents: 500,
        details: { issued_by: "Kuro Lab", grade: "A+" },
      });
    });
    await waitFor(() => {
      expect(mockListAdminRecords).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("deletes a lookup record and reloads list and dashboard", async () => {
    render(
      <LocaleProvider>
        <LookupAdminView />
      </LocaleProvider>
    );

    await screen.findByText("CERT-2026-01");
    fireEvent.click(screen.getByTestId("delete-lookup-rec-1"));

    await waitFor(() => {
      expect(mockDeleteRecord).toHaveBeenCalledWith("test-jwt-token", "rec-1");
    });
    await waitFor(() => {
      expect(mockListAdminRecords).toHaveBeenCalledTimes(2);
      expect(mockReloadDashboard).toHaveBeenCalledTimes(1);
    });
  });

  it("hides Create, Edit, and Delete controls and skips admin fetch when user lacks lookup:manage", () => {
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
      <LocaleProvider>
        <LookupAdminView />
      </LocaleProvider>
    );

    expect(mockListAdminRecords).not.toHaveBeenCalled();
    expect(screen.getByText(/No lookup records published yet/i)).toBeInTheDocument();
    expect(screen.queryByTestId("edit-lookup-rec-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("delete-lookup-rec-1")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("CERT-2026-09")).not.toBeInTheDocument();
  });
});
