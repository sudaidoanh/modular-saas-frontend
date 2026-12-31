import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { MODULE_KEYS, PERMISSIONS } from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { AuditLog, DashboardResponse, OutboxEvent } from "~/core/schemas";
import { AuditOutboxView } from "~/domains/audit/AuditOutboxView";

const mockUseAuth = vi.fn();
const mockUseOutletContext = vi.fn();
const mockListLogsPaged = vi.fn();
const mockListOutbox = vi.fn();
const mockRelayOutbox = vi.fn();
const mockTenantOutboxQueueStatus = vi.fn();
const mockDispatchTenantOutbox = vi.fn();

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
  auditApi: {
    listLogsPaged: (...args: unknown[]) => mockListLogsPaged(...args),
    listOutbox: (...args: unknown[]) => mockListOutbox(...args),
    relayOutbox: (...args: unknown[]) => mockRelayOutbox(...args),
  },
  realtimeApi: {
    tenantOutboxQueueStatus: (...args: unknown[]) => mockTenantOutboxQueueStatus(...args),
    dispatchTenantOutbox: (...args: unknown[]) => mockDispatchTenantOutbox(...args),
  },
}));

const SAMPLE_LOGS: AuditLog[] = [
  {
    id: "log-1",
    branch_id: "branch-hq",
    branch_name: "Saigon HQ",
    actor_email: "owner@kuro.dev",
    actor_role: "company_owner",
    action: "order.refund",
    resource_type: "order",
    resource_id: "ord-1001",
    metadata: { amount_cents: 2500, restock_items: true },
    request_id: "req-audit-1001",
    created_at: "2026-12-20T09:15:00Z",
  },
  {
    id: "log-2",
    branch_id: null,
    branch_name: null,
    actor_email: "accountant@kuro.dev",
    actor_role: "accountant",
    action: "accounting.period_lock",
    resource_type: "accounting_period_lock",
    resource_id: "2026-11",
    metadata: { period_month: "2026-11" },
    request_id: null,
    created_at: "2026-12-21T10:30:00Z",
  },
];

const SAMPLE_OUTBOX: OutboxEvent[] = [
  {
    id: "evt-1",
    aggregate_type: "order",
    aggregate_id: "ord-1001",
    event_type: "order.refunded",
    payload: { order_id: "ord-1001" },
    status: "pending",
    attempts: 0,
    max_attempts: 5,
    last_error: "",
    processed_at: null,
    request_id: "req-audit-1001",
    created_at: "2026-12-20T09:15:01Z",
  },
  {
    id: "evt-2",
    aggregate_type: "payroll_run",
    aggregate_id: "pr-2026-12",
    event_type: "hrm.payroll_posted",
    payload: { pay_month: "2026-12" },
    status: "sent",
    attempts: 1,
    max_attempts: 5,
    last_error: "",
    processed_at: "2026-12-21T11:00:00Z",
    request_id: "req-payroll-2026",
    created_at: "2026-12-21T10:59:55Z",
  },
  {
    id: "evt-3",
    aggregate_type: "webhook",
    aggregate_id: "wh-99",
    event_type: "order.paid",
    payload: {},
    status: "dead_lettered",
    attempts: 5,
    max_attempts: 5,
    last_error: "SMTP timeout after 5 attempts",
    processed_at: null,
    request_id: null,
    created_at: "2026-12-22T08:00:00Z",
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
    permissions: [PERMISSIONS.ISOLATION_INSPECT],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <AuditOutboxView />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("AuditOutboxView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      token: "audit-jwt-token",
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
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });
    mockListLogsPaged.mockResolvedValue({
      items: SAMPLE_LOGS,
      total: 42,
    });
    mockListOutbox.mockResolvedValue({
      items: SAMPLE_OUTBOX,
      total: SAMPLE_OUTBOX.length,
    });
    mockRelayOutbox.mockResolvedValue({
      relayed_count: 3,
      failed_count: 1,
      dead_lettered_count: 0,
    });
    mockTenantOutboxQueueStatus.mockResolvedValue({
      running: true,
      auto_dispatch_enabled: true,
      active_queues: 2,
      min_queues: 1,
      max_queues: 8,
      total_depth: 1,
      total_dispatched: 10,
      total_relayed: 9,
      total_failed: 0,
      total_dead_lettered: 0,
      scale_up_count: 1,
      scale_down_count: 0,
      avg_latency_ms: 8.5,
      queues: [{ queue_id: "queue-0", depth: 1, processed: 9, busy: false }],
      recent_scale_events: [],
    });
    mockDispatchTenantOutbox.mockResolvedValue({
      dispatched_count: 2,
      queue_metrics: {
        running: true,
        auto_dispatch_enabled: true,
        active_queues: 2,
        min_queues: 1,
        max_queues: 8,
        total_depth: 0,
        total_dispatched: 12,
        total_relayed: 11,
        total_failed: 0,
        total_dead_lettered: 0,
        scale_up_count: 1,
        scale_down_count: 0,
        avg_latency_ms: 7.2,
        queues: [{ queue_id: "queue-0", depth: 0, processed: 11, busy: false }],
        recent_scale_events: [],
      },
    });
  });

  it("loads Audit Logs with search, action filter, and Prev/Next pagination", async () => {
    renderView();

    expect(await screen.findByText("owner@kuro.dev")).toBeInTheDocument();
    expect(screen.getByText("Saigon HQ")).toBeInTheDocument();
    expect(screen.getByText("ord-1001")).toBeInTheDocument();
    expect(screen.getByText('{"amount_cents":2500,"restock_items":true}')).toBeInTheDocument();

    expect(mockListLogsPaged).toHaveBeenCalledWith("audit-jwt-token", {
      q: undefined,
      action: undefined,
      page: 1,
      pageSize: 20,
    });

    expect(screen.getByTestId("pagination-total")).toHaveTextContent("42");
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(mockListLogsPaged).toHaveBeenLastCalledWith("audit-jwt-token", {
        q: undefined,
        action: undefined,
        page: 2,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("audit-logs-search"), {
      target: { value: "refund" },
    });
    await waitFor(() => {
      expect(mockListLogsPaged).toHaveBeenLastCalledWith("audit-jwt-token", {
        q: "refund",
        action: undefined,
        page: 1,
        pageSize: 20,
      });
    });

    fireEvent.change(screen.getByTestId("audit-action-filter"), {
      target: { value: "order.refund" },
    });
    await waitFor(() => {
      expect(mockListLogsPaged).toHaveBeenLastCalledWith("audit-jwt-token", {
        q: "refund",
        action: "order.refund",
        page: 1,
        pageSize: 20,
      });
    });
  });

  it("switches to Outbox tab, filters by status, relays pending outbox and displays summary", async () => {
    renderView();

    expect(await screen.findByText("owner@kuro.dev")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("audit-tab-outbox"));

    expect(await screen.findByText("order.refunded")).toBeInTheDocument();
    expect(screen.getByText("hrm.payroll_posted")).toBeInTheDocument();
    expect(screen.getByText("SMTP timeout after 5 attempts")).toBeInTheDocument();

    expect(
      screen.getByTestId("outbox-status-evt-1").querySelector("[data-status-color]")
    ).toHaveAttribute("data-status-color", "yellow");
    expect(
      screen.getByTestId("outbox-status-evt-2").querySelector("[data-status-color]")
    ).toHaveAttribute("data-status-color", "teal");
    expect(
      screen.getByTestId("outbox-status-evt-3").querySelector("[data-status-color]")
    ).toHaveAttribute("data-status-color", "red");

    fireEvent.change(screen.getByTestId("outbox-status-filter"), {
      target: { value: "pending" },
    });
    await waitFor(() => {
      expect(mockListOutbox).toHaveBeenLastCalledWith("audit-jwt-token", {
        status: "pending",
        page: 1,
        pageSize: 20,
      });
    });

    const outboxCallsBeforeRelay = mockListOutbox.mock.calls.length;
    fireEvent.click(screen.getByTestId("outbox-relay-btn"));

    await waitFor(() => {
      expect(mockRelayOutbox).toHaveBeenCalledWith("audit-jwt-token");
    });

    await waitFor(() => {
      expect(mockListOutbox.mock.calls.length).toBeGreaterThan(outboxCallsBeforeRelay);
    });

    const notice = screen.getByTestId("audit-notice");
    expect(notice).toHaveTextContent("3");
    expect(notice).toHaveTextContent("1");
    expect(notice).toHaveTextContent("0");

    // Switching tabs clears the relay notice
    fireEvent.click(screen.getByTestId("audit-tab-logs"));
    expect(screen.queryByTestId("audit-notice")).not.toBeInTheDocument();
  });

  it("hides Outbox tab when actor is branch-scoped (branch_scope_id !== null)", async () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          ...BASE_DASHBOARD.actor,
          branch_scope_id: "branch-hq",
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    renderView();

    expect(await screen.findByText("owner@kuro.dev")).toBeInTheDocument();
    expect(screen.getByTestId("audit-tab-logs")).toBeInTheDocument();
    expect(screen.queryByTestId("audit-tab-outbox")).not.toBeInTheDocument();
    expect(mockListOutbox).not.toHaveBeenCalled();
  });

  it("blocks access and skips API calls when actor lacks isolation:inspect permission", () => {
    mockUseOutletContext.mockReturnValue({
      dashboard: {
        ...BASE_DASHBOARD,
        actor: {
          email: "seller@kuro.dev",
          full_name: "Kuro Seller",
          role: "seller",
          branch_scope_id: "branch-hq",
          permissions: [PERMISSIONS.ORDERS_MANAGE],
        },
      },
      reloadDashboard: vi.fn().mockResolvedValue(undefined),
    });

    renderView();

    expect(screen.getByTestId("audit-permission-denied")).toBeInTheDocument();
    expect(mockListLogsPaged).not.toHaveBeenCalled();
    expect(mockListOutbox).not.toHaveBeenCalled();
  });

  it("loads OutboxQueueTelemetryCard on Outbox tab and dispatches queue on demand", async () => {
    renderView();

    expect(await screen.findByText("owner@kuro.dev")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("audit-tab-outbox"));

    const telemetry = await screen.findByTestId("outbox-queue-telemetry");
    expect(telemetry).toHaveTextContent("2 / 8");
    expect(mockTenantOutboxQueueStatus).toHaveBeenCalledWith("audit-jwt-token");

    fireEvent.click(screen.getByTestId("outbox-dispatch-btn"));
    await waitFor(() => {
      expect(mockDispatchTenantOutbox).toHaveBeenCalledWith("audit-jwt-token");
    });
    expect(screen.getByTestId("audit-notice")).toHaveTextContent("2");
  });
});
