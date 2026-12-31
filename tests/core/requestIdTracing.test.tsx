import { act, fireEvent, render as rawRender, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes, useLocation } from "react-router";
import { MantineProvider } from "@mantine/core";
import { Notifications, notifications } from "@mantine/notifications";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { auditApi, jobsApi, maintenanceApi } from "~/core/api/domainApis";
import {
  ApiError,
  httpRequest,
  httpRequestText,
  httpRequestWithResponse,
} from "~/core/api/httpClient";
import {
  API_ENDPOINTS,
  APP_ROUTES,
  HTTP_ERROR_EVENT,
  MODULE_KEYS,
  PERMISSIONS,
  PHASE4C_DEFAULTS,
  PHASE4C_ENDPOINTS,
  PHASE4C_PERMISSIONS,
  REQUEST_ID_HEADER,
} from "~/core/constants";
import { en } from "~/core/i18n/en";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import type { Locale } from "~/core/i18n/types";
import { vi as viDict } from "~/core/i18n/vi";
import {
  AsyncJobSchema,
  AuditLogSchema,
  NotificationEventSchema,
  OutboxEventSchema,
  RequestTraceTimelineSchema,
  type DashboardResponse,
  type RequestTraceTimeline,
} from "~/core/schemas";
import { HttpErrorBridge } from "~/core/ui/HttpErrorBridge";
import type { HttpErrorEventDetail } from "~/core/ui/HttpErrorFormatter";
import { AuditOutboxView } from "~/domains/audit/AuditOutboxView";
import { RequestTraceDrawer } from "~/domains/audit/RequestTraceDrawer";
import { AsyncJobsView } from "~/domains/async_jobs/AsyncJobsView";
import { ForbiddenView } from "~/domains/identity/ForbiddenView";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { MaintenanceTraceView } from "~/domains/maintenance/MaintenanceTraceView";

const mockUseAuth = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

function mockJsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function LocationProbe() {
  const loc = useLocation();
  return (
    <div data-testid="loc-probe">
      {loc.pathname}
      {loc.search}
    </div>
  );
}

const SAMPLE_DASHBOARD: DashboardResponse = {
  company: {
    id: "comp-1",
    slug: "kuro-group",
    name: "Kuro Group",
    industry: "coffee",
    schema_name: "company_kuro_group",
    plan_code: "enterprise",
    max_branches: 20,
    module_discount_pct: 30,
    enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.ASYNC_JOBS],
  },
  branches: [],
  metrics: {},
  billing_summary: {
    current_billing_month: "2026-12",
    next_settlement_date: "2027-01-01",
    estimated_1pct_fee_cents: 165,
    unpaid_invoices: 0,
  },
  cloud: { provider: "local", secret_metadata: {} },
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
    permissions: [
      PERMISSIONS.ISOLATION_INSPECT,
      PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE,
      PHASE4C_PERMISSIONS.MAINTENANCE_TRACE,
    ],
    is_temp_maintenance: false,
    expires_at: null,
  },
};

const SAMPLE_TRACE_TIMELINE: RequestTraceTimeline = {
  request_id: "req-trace-9999-abcd",
  company_slug: "kuro-group",
  counts: { audit_logs: 1, outbox_events: 1, async_jobs: 1, payment_ledger: 1 },
  audit_logs: [
    {
      id: "aud-1",
      branch_id: "b-1",
      branch_name: "Saigon HQ",
      actor_email: "owner@kuro.dev",
      actor_role: "company_owner",
      action: "order.refund",
      resource_type: "order",
      resource_id: "ord-1001",
      metadata: {},
      request_id: "req-trace-9999-abcd",
      created_at: "2026-12-30T10:00:00Z",
    },
  ],
  outbox_events: [
    {
      id: "ob-1",
      aggregate_type: "order",
      aggregate_id: "ord-1001",
      event_type: "order.refunded",
      payload: {},
      status: "sent",
      attempts: 1,
      max_attempts: 5,
      last_error: "",
      processed_at: "2026-12-30T10:00:02Z",
      request_id: "req-trace-9999-abcd",
      created_at: "2026-12-30T10:00:01Z",
    },
  ],
  async_jobs: [
    {
      id: "job-1",
      job_type: "export_orders",
      status: "completed",
      cloud_provider: "local",
      queue_lane: "relay-fast",
      message_id: "msg-1",
      summary_json: {},
      error_message: "",
      request_id: "req-trace-9999-abcd",
      created_at: "2026-12-30T10:00:03Z",
    },
  ],
  payment_ledger: [
    {
      id: "pay-1",
      provider: "sandbox",
      event_id: "evt-pay-1",
      payment_type: "order_refund",
      reference_id: "ord-1001",
      status: "succeeded",
      amount_cents: 2500,
      currency: "USD",
      request_id: "req-trace-9999-abcd",
      created_at: "2026-12-30T10:00:04Z",
    },
  ],
};

function renderAdminOutlet(
  routePath: string,
  initialEntry: string,
  element: React.ReactNode,
  locale: Locale = "en"
) {
  const ctx: AdminOutletContext = {
    dashboard: SAMPLE_DASHBOARD,
    reloadDashboard: vi.fn().mockResolvedValue(undefined),
    lastNotification: null,
  };
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocaleProvider initialLocale={locale}>
        <Routes>
          <Route element={<Outlet context={ctx} />}>
            <Route path={routePath} element={element} />
            <Route path="*" element={<LocationProbe />} />
          </Route>
        </Routes>
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("End-to-End request_id Propagation, Error Badges & Trace Timeline UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockUseAuth.mockReturnValue({
      token: "trace-jwt",
      user: {
        id: "u-1",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    act(() => {
      notifications.clean();
    });
    vi.restoreAllMocks();
  });

  it("httpClient NEVER sends X-Request-ID from browser, reads gateway/server response header or body request_id, and leaves requestId undefined when absent", async () => {
    const events: HttpErrorEventDetail[] = [];
    const listener = (ev: Event) => events.push((ev as CustomEvent<HttpErrorEventDetail>).detail);
    window.addEventListener(HTTP_ERROR_EVENT, listener);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({ ok: true }, 200, { [REQUEST_ID_HEADER]: "gw-echo-1234" })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({ detail: "Internal crash", request_id: "body-req-5678" }, 500)
      )
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Unproxied error" }, 502))
      .mockResolvedValueOnce(new Response("<html>ok</html>", { status: 200 }));

    try {
      const okRes = await httpRequestWithResponse<{ ok: boolean }>("/api/health");
      expect(new Headers(fetchSpy.mock.calls[0]?.[1]?.headers).has(REQUEST_ID_HEADER)).toBe(false);
      expect(okRes.requestId).toBe("gw-echo-1234");

      let caughtWithBody: unknown;
      try {
        await httpRequest("/api/admin/orders", { token: "trace-jwt" });
      } catch (err) {
        caughtWithBody = err;
      }
      expect(new Headers(fetchSpy.mock.calls[1]?.[1]?.headers).has(REQUEST_ID_HEADER)).toBe(false);
      expect(caughtWithBody).toBeInstanceOf(ApiError);
      expect((caughtWithBody as ApiError).status).toBe(500);
      expect((caughtWithBody as ApiError).requestId).toBe("body-req-5678");
      expect(events[0]?.requestId).toBe("body-req-5678");

      let caughtWithoutId: unknown;
      try {
        await httpRequest("/api/admin/orders", { token: "trace-jwt" });
      } catch (err) {
        caughtWithoutId = err;
      }
      expect(new Headers(fetchSpy.mock.calls[2]?.[1]?.headers).has(REQUEST_ID_HEADER)).toBe(false);
      expect(caughtWithoutId).toBeInstanceOf(ApiError);
      expect((caughtWithoutId as ApiError).status).toBe(502);
      expect((caughtWithoutId as ApiError).requestId).toBeUndefined();
      expect(events[1]?.requestId).toBeUndefined();

      await httpRequestText("/api/admin/billing/invoices/1/printable", { token: "trace-jwt" });
      expect(new Headers(fetchSpy.mock.calls[3]?.[1]?.headers).has(REQUEST_ID_HEADER)).toBe(false);
    } finally {
      window.removeEventListener(HTTP_ERROR_EVENT, listener);
    }
  });

  it("HttpErrorBridge handles HTTP 500 with RequestIdBadge + /admin Trace button and passes requestId to /403 ForbiddenView", async () => {
    const toastSpy = vi.spyOn(notifications, "show").mockImplementation(() => "toast-500");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse(
          { detail: "Internal server error", request_id: "req-500-crash-1234" },
          500,
          { [REQUEST_ID_HEADER]: "req-500-crash-1234" }
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          { detail: "Missing permission: company:billing", request_id: "req-403-deny-5678" },
          403,
          { [REQUEST_ID_HEADER]: "req-403-deny-5678" }
        )
      );

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <LocaleProvider initialLocale="en">
          <HttpErrorBridge />
          <Routes>
            <Route path={APP_ROUTES.FORBIDDEN} element={<ForbiddenView />} />
            <Route path="*" element={<LocationProbe />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await act(async () => {
      await expect(httpRequest("/api/admin/orders", { token: "trace-jwt" })).rejects.toMatchObject({
        status: 500,
        requestId: "req-500-crash-1234",
      });
    });

    const call500 = toastSpy.mock.calls.at(-1)?.[0];
    expect(call500).toMatchObject({ color: "red", title: en.http500Title });

    const toastRendered = render(
      <LocaleProvider initialLocale="en">{call500?.message}</LocaleProvider>
    );
    expect(toastRendered.container).toHaveTextContent(en.http500Message);
    expect(toastRendered.getByTestId("request-id-badge")).toHaveAttribute(
      "data-request-id",
      "req-500-crash-1234"
    );
    fireEvent.click(toastRendered.getByTestId("request-id-trace-btn"));
    toastRendered.unmount();

    await waitFor(() => {
      expect(screen.getByTestId("loc-probe")).toHaveTextContent(
        "/admin/audit?request_id=req-500-crash-1234"
      );
    });

    await act(async () => {
      await expect(httpRequest("/api/admin/billing", { token: "trace-jwt" })).rejects.toMatchObject(
        {
          status: 403,
          requestId: "req-403-deny-5678",
        }
      );
    });

    expect(await screen.findByTestId("forbidden-view")).toBeInTheDocument();
    expect(screen.getByTestId("forbidden-request-id")).toBeInTheDocument();
    expect(screen.getByTestId("request-id-badge")).toHaveAttribute(
      "data-request-id",
      "req-403-deny-5678"
    );
  });

  it("renders real Mantine <Notifications /> OUTSIDE <LocaleProvider> (matching root.tsx) on 500 and 400 without throwing, and restricts Trace button to /admin paths", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse(
          { detail: "Internal server error", request_id: "req-real-500-root" },
          500,
          { [REQUEST_ID_HEADER]: "req-real-500-root" }
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse({ detail: "Bad input", request_id: "req-real-400-root" }, 400, {
          [REQUEST_ID_HEADER]: "req-real-400-root",
        })
      )
      .mockResolvedValueOnce(mockJsonResponse({ detail: "Upstream gateway timeout" }, 504));

    // Exact app/root.tsx hierarchy: <Notifications /> is a sibling ABOVE <LocaleProvider>!
    const adminTree = rawRender(
      <MantineProvider env="test" withCssVariables={false} withGlobalClasses={false}>
        <Notifications transitionDuration={0} />
        <LocaleProvider initialLocale="vi">
          <MemoryRouter initialEntries={["/admin/orders"]}>
            <HttpErrorBridge />
            <Routes>
              <Route path="*" element={<LocationProbe />} />
            </Routes>
          </MemoryRouter>
        </LocaleProvider>
      </MantineProvider>
    );

    await act(async () => {
      await expect(httpRequest("/api/admin/orders", { token: "trace-jwt" })).rejects.toMatchObject({
        status: 500,
        requestId: "req-real-500-root",
      });
    });

    const badge500 = await screen.findByTestId("request-id-badge");
    expect(badge500).toHaveAttribute("data-request-id", "req-real-500-root");
    expect(screen.getByText(viDict.http500Title)).toBeInTheDocument();
    expect(screen.getByText(`${viDict.requestIdLabel}:`)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("request-id-trace-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("loc-probe")).toHaveTextContent(
        "/admin/audit?request_id=req-real-500-root"
      );
    });
    act(() => {
      notifications.clean();
    });
    adminTree.unmount();

    // Non-admin route `/administrator` must NOT match `/admin` prefix for Trace button
    const nonAdminTree = rawRender(
      <MantineProvider env="test" withCssVariables={false} withGlobalClasses={false}>
        <Notifications transitionDuration={0} />
        <LocaleProvider initialLocale="en">
          <MemoryRouter initialEntries={["/administrator"]}>
            <HttpErrorBridge />
            <Routes>
              <Route path="*" element={<LocationProbe />} />
            </Routes>
          </MemoryRouter>
        </LocaleProvider>
      </MantineProvider>
    );

    await act(async () => {
      await expect(httpRequest("/api/public/test", { token: "trace-jwt" })).rejects.toMatchObject({
        status: 400,
        requestId: "req-real-400-root",
      });
    });

    const badge400 = await screen.findByTestId("request-id-badge");
    expect(badge400).toHaveAttribute("data-request-id", "req-real-400-root");
    expect(screen.queryByTestId("request-id-trace-btn")).not.toBeInTheDocument();
    act(() => {
      notifications.clean();
    });

    // When neither header nor body includes request_id, toast renders cleanly with NO empty badge
    await act(async () => {
      await expect(
        httpRequest("/api/public/timeout", { token: "trace-jwt" })
      ).rejects.toMatchObject({
        status: 504,
        requestId: undefined,
      });
    });
    expect(await screen.findByText("Upstream gateway timeout")).toBeInTheDocument();
    expect(screen.queryByTestId("request-id-badge")).not.toBeInTheDocument();
    act(() => {
      notifications.clean();
    });
    nonAdminTree.unmount();
  });

  it("RequestTraceDrawer renders all 4 correlated sections in EN & VI and handles empty trace cleanly", async () => {
    const traceSpy = vi
      .spyOn(auditApi, "getRequestTrace")
      .mockResolvedValueOnce(SAMPLE_TRACE_TIMELINE)
      .mockResolvedValueOnce(SAMPLE_TRACE_TIMELINE)
      .mockResolvedValueOnce({
        request_id: "req-empty-000",
        company_slug: "kuro-group",
        counts: { audit_logs: 0, outbox_events: 0, async_jobs: 0, payment_ledger: 0 },
        audit_logs: [],
        outbox_events: [],
        async_jobs: [],
        payment_ledger: [],
      });

    const { unmount } = render(
      <LocaleProvider initialLocale="en">
        <RequestTraceDrawer opened requestId="req-trace-9999-abcd" onClose={vi.fn()} />
      </LocaleProvider>
    );

    expect(await screen.findByTestId("trace-section-audit")).toHaveTextContent("order.refund");
    expect(screen.getByTestId("trace-section-outbox")).toHaveTextContent("order.refunded");
    expect(screen.getByTestId("trace-section-jobs")).toHaveTextContent("export_orders");
    expect(screen.getByTestId("trace-section-payments")).toHaveTextContent("25.00 USD");
    expect(screen.getByTestId("trace-summary-counts")).toHaveTextContent(
      `${en.traceSectionAudit}: 1`
    );
    unmount();

    const viView = render(
      <LocaleProvider initialLocale="vi">
        <RequestTraceDrawer opened requestId="req-trace-9999-abcd" onClose={vi.fn()} />
      </LocaleProvider>
    );
    expect(await viView.findByText(viDict.traceTimelineTitle)).toBeInTheDocument();
    expect(viView.getByTestId("trace-summary-counts")).toHaveTextContent(
      `${viDict.traceSectionPayments}: 1`
    );
    viView.unmount();

    const emptyView = render(
      <LocaleProvider initialLocale="en">
        <RequestTraceDrawer opened requestId="req-empty-000" onClose={vi.fn()} />
      </LocaleProvider>
    );
    expect(await emptyView.findByTestId("trace-timeline-empty")).toHaveTextContent(
      en.traceTimelineEmpty
    );
    expect(traceSpy).toHaveBeenCalledTimes(3);
  });

  it("AuditOutboxView syncs ?request_id deep link and opens RequestTraceDrawer", async () => {
    const logsSpy = vi.spyOn(auditApi, "listLogsPaged").mockResolvedValue({
      items: SAMPLE_TRACE_TIMELINE.audit_logs,
      total: 1,
    });
    const traceSpy = vi.spyOn(auditApi, "getRequestTrace").mockResolvedValue(SAMPLE_TRACE_TIMELINE);

    renderAdminOutlet(
      APP_ROUTES.ADMIN_AUDIT,
      `${APP_ROUTES.ADMIN_AUDIT}?request_id=req-trace-9999-abcd`,
      <AuditOutboxView />
    );

    await waitFor(() => {
      expect(logsSpy).toHaveBeenCalledWith("trace-jwt", {
        q: undefined,
        action: undefined,
        requestId: "req-trace-9999-abcd",
        page: 1,
        pageSize: 20,
      });
    });

    expect(screen.getByTestId("audit-active-request-id-bar")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("open-trace-drawer-btn"));
    expect(await screen.findByTestId("trace-section-payments")).toHaveTextContent("25.00 USD");
    expect(traceSpy).toHaveBeenCalledWith("trace-jwt", "req-trace-9999-abcd");
  });

  it("MaintenanceTraceView filters Trace Logs by Request ID and renders clickable RequestIdBadge chips", async () => {
    vi.spyOn(maintenanceApi, "listTechnicians").mockResolvedValue([]);
    vi.spyOn(maintenanceApi, "listRequests").mockResolvedValue([
      {
        id: "mreq-1",
        technician_user_id: "tech-1",
        technician_email: "tech@kuro.dev",
        technician_name: "Trace Tech",
        module_code: "commerce",
        reason: "Investigate timeout",
        status: "approved",
        effective_status: "approved",
        requested_duration_hours: 24,
        approved_by_email: "owner@kuro.dev",
        approved_at: "2026-12-30T09:00:00Z",
        expires_at: "2026-12-31T09:00:00Z",
        revoked_at: null,
        review_note: "",
        version_lock: 1,
        created_at: "2026-12-30T08:55:00Z",
      },
    ]);
    vi.spyOn(maintenanceApi, "traceData").mockResolvedValue({
      company_slug: "kuro-group",
      module_code: "commerce",
      read_only_transaction: true,
      tables: [],
    });
    const traceLogsSpy = vi.spyOn(maintenanceApi, "traceLogs").mockResolvedValue({
      company_slug: "kuro-group",
      module_code: "commerce",
      read_only_transaction: true,
      audit_logs: [{ id: "a-1", action: "order.refund", request_id: "req-maint-42" }],
      outbox_events: [{ id: "o-1", event_type: "order.refunded", request_id: "req-maint-42" }],
    });

    renderAdminOutlet("/admin/maintenance", "/admin/maintenance", <MaintenanceTraceView />);

    fireEvent.click(await screen.findByTestId("inspect-module-commerce"));
    await waitFor(() => {
      expect(traceLogsSpy).toHaveBeenCalledWith(
        "trace-jwt",
        "commerce",
        PHASE4C_DEFAULTS.TRACE_LIMIT,
        undefined
      );
    });

    fireEvent.click(screen.getByTestId("inspector-tab-logs"));
    const chips = await screen.findByTestId("maint-trace-request-id-chips");
    expect(chips).toHaveTextContent("req-maint-42");

    fireEvent.click(screen.getByTestId("request-id-trace-btn"));
    await waitFor(() => {
      expect(traceLogsSpy).toHaveBeenLastCalledWith(
        "trace-jwt",
        "commerce",
        PHASE4C_DEFAULTS.TRACE_LIMIT,
        "req-maint-42"
      );
    });
  });

  it("AsyncJobsView displays RequestIdBadge on job rows and navigates to /admin/audit?request_id=...", async () => {
    const jobsSpy = vi.spyOn(jobsApi, "listPaginated").mockResolvedValue({
      cloud_provider: "local",
      jobs: [
        {
          id: "job-99",
          job_type: "import_products",
          status: "completed",
          cloud_provider: "local",
          storage_bucket: "local-bucket",
          storage_key: "batch.csv",
          queue_lane: "relay-fast",
          message_id: "msg-99",
          summary_json: { imported: 5 },
          error_message: "",
          request_id: "req-job-7788",
          created_at: "2026-12-30T11:00:00Z",
        },
      ],
      items: [
        {
          id: "job-99",
          job_type: "import_products",
          status: "completed",
          cloud_provider: "local",
          storage_bucket: "local-bucket",
          storage_key: "batch.csv",
          queue_lane: "relay-fast",
          message_id: "msg-99",
          summary_json: { imported: 5 },
          error_message: "",
          request_id: "req-job-7788",
          created_at: "2026-12-30T11:00:00Z",
        },
      ],
      dlq: { "relay-fast": [], "pdf-batch": [] },
      total: 1,
    });

    renderAdminOutlet(APP_ROUTES.ADMIN_JOBS, APP_ROUTES.ADMIN_JOBS, <AsyncJobsView />);

    expect(await screen.findByText("import_products")).toBeInTheDocument();
    expect(screen.getByTestId("request-id-badge")).toHaveAttribute(
      "data-request-id",
      "req-job-7788"
    );
    expect(jobsSpy).toHaveBeenCalledWith("trace-jwt", { page: 1, pageSize: 20 });

    fireEvent.change(screen.getByTestId("jobs-request-id-filter"), {
      target: { value: "req-filter-99" },
    });
    await waitFor(() => {
      expect(jobsSpy).toHaveBeenLastCalledWith("trace-jwt", {
        page: 1,
        pageSize: 20,
        requestId: "req-filter-99",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: en.clearRequestIdFilter }));
    await waitFor(() => {
      expect(jobsSpy).toHaveBeenLastCalledWith("trace-jwt", { page: 1, pageSize: 20 });
    });

    fireEvent.click(screen.getByTestId("request-id-trace-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("loc-probe")).toHaveTextContent(
        "/admin/audit?request_id=req-job-7788"
      );
    });
  });

  it("schemas, API query params, and EN/VI i18n keys stay symmetric and contract-compliant", async () => {
    expect(
      AuditLogSchema.parse({
        id: "a1",
        branch_id: null,
        actor_email: "a@b.com",
        actor_role: "company_owner",
        action: "order.refund",
        resource_type: "order",
        resource_id: "o1",
        metadata: {},
        created_at: "2026-12-30T00:00:00Z",
      }).request_id
    ).toBeNull();

    expect(
      OutboxEventSchema.parse({
        id: "e1",
        aggregate_type: "order",
        aggregate_id: "o1",
        event_type: "order.paid",
        payload: {},
        status: "sent",
        attempts: 1,
        max_attempts: 5,
        last_error: "",
        processed_at: null,
        request_id: "req-ob-1",
        created_at: "2026-12-30T00:00:00Z",
      }).request_id
    ).toBe("req-ob-1");

    expect(
      AsyncJobSchema.parse({
        id: "j1",
        job_type: "export_orders",
        status: "queued",
        cloud_provider: "local",
        storage_bucket: "b",
        storage_key: "k",
        queue_lane: "relay-fast",
        message_id: "m1",
        summary_json: {},
        error_message: "",
        created_at: "2026-12-30T00:00:00Z",
      }).request_id
    ).toBeNull();

    expect(
      NotificationEventSchema.parse({
        id: "n1",
        channel: "platform",
        event_type: "order.paid",
        severity: "info",
        title: "Paid",
        message: "Paid",
        created_at: "2026-12-30T00:00:00Z",
      }).request_id
    ).toBeNull();

    expect(RequestTraceTimelineSchema.parse(SAMPLE_TRACE_TIMELINE).counts.payment_ledger).toBe(1);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse(SAMPLE_TRACE_TIMELINE))
      .mockResolvedValueOnce(
        mockJsonResponse({
          company_slug: "kuro-group",
          module_code: "commerce",
          read_only_transaction: true,
          audit_logs: [],
          outbox_events: [],
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          cloud_provider: "local",
          jobs: [],
          dlq: { "relay-fast": [], "pdf-batch": [] },
        })
      );

    await auditApi.getRequestTrace("tok", "req/with space");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_AUDIT_TRACE}/req%2Fwith%20space`
    );

    await maintenanceApi.traceLogs("tok", "commerce", 25, "req-m-1");
    expect(fetchSpy.mock.calls[1]?.[0]).toContain(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_TRACE}/commerce/logs?limit=25&request_id=req-m-1`
    );

    await jobsApi.listPaginated("tok", { requestId: "req-j-1", page: 1, pageSize: 10 });
    expect(fetchSpy.mock.calls[2]?.[0]).toContain(
      `${API_ENDPOINTS.ADMIN_JOBS}?request_id=req-j-1&page=1&page_size=10`
    );

    const reqIdKeys = [
      "http500Title",
      "http500Message",
      "http429Title",
      "http429Message",
      "requestIdLabel",
      "copyRequestId",
      "requestIdCopied",
      "traceRequestId",
      "traceTimelineTitle",
      "traceTimelineEmpty",
      "traceTimelineSubtitle",
      "traceSectionAudit",
      "traceSectionOutbox",
      "traceSectionJobs",
      "traceSectionPayments",
      "auditColRequestId",
      "auditRequestIdPlaceholder",
      "maintTraceRequestIdPlaceholder",
      "clearRequestIdFilter",
    ] as const;
    for (const key of reqIdKeys) {
      expect(en[key].trim().length, `Missing EN key ${key}`).toBeGreaterThan(0);
      expect(viDict[key].trim().length, `Missing VI key ${key}`).toBeGreaterThan(0);
    }
  });
});
