import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "./testUtils";
import { ApiError } from "~/core/api/httpClient";
import {
  APP_ROUTES,
  MODULE_KEYS,
  PERMISSIONS,
  PHASE4C_PERMISSIONS,
  PHASE4C_ROLES,
  PHASE4C_ROOMS,
  PHASE4C_ROUTES,
  TICKET_STATUSES,
} from "~/core/constants";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import {
  MaintenanceAccessRequestSchema,
  MaintenanceTechnicianSchema,
  PlatformKanbanResponseSchema,
  SupportTicketDetailSchema,
  TraceDataResponseSchema,
  TraceLogsResponseSchema,
  type ChatContact,
  type ChatMessage,
  type DashboardResponse,
  type MaintenanceAccessRequest,
  type MaintenanceTechnician,
  type NotificationEvent,
  type PlatformKanbanResponse,
  type SupportTicket,
  type SupportTicketDetail,
} from "~/core/schemas";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";
import { AdminShellView, type AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { AdminSidebarContent } from "~/domains/isolation/AdminSidebarContent";
import { MaintenanceTraceView } from "~/domains/maintenance/MaintenanceTraceView";
import { TenantMessagesView } from "~/domains/messaging/TenantMessagesView";
import { PlatformConsoleView } from "~/domains/platform/PlatformConsoleView";
import { PlatformKanbanPanel } from "~/domains/platform/PlatformKanbanPanel";
import { PlatformMessagesPanel } from "~/domains/platform/PlatformMessagesPanel";

const mockUseAuth = vi.fn();
const mockDashboard = vi.fn();

const mockListTechnicians = vi.fn();
const mockCreateTechnician = vi.fn();
const mockUpdateTechnicianExpiry = vi.fn();
const mockRevokeTechnician = vi.fn();
const mockListRequests = vi.fn();
const mockCreateRequest = vi.fn();
const mockApproveRequest = vi.fn();
const mockRejectRequest = vi.fn();
const mockRevokeRequest = vi.fn();
const mockTraceData = vi.fn();
const mockTraceLogs = vi.fn();

const mockTenantListContacts = vi.fn();
const mockTenantListMessages = vi.fn();
const mockTenantSendMessage = vi.fn();
const mockTenantListTickets = vi.fn();
const mockTenantCreateTicket = vi.fn();
const mockTenantGetTicketDetail = vi.fn();
const mockTenantReplyTicket = vi.fn();

const mockPlatformListContacts = vi.fn();
const mockPlatformListMessages = vi.fn();
const mockPlatformSendMessage = vi.fn();
const mockPlatformGetKanban = vi.fn();
const mockPlatformGetTicketDetail = vi.fn();
const mockPlatformUpdateTicket = vi.fn();
const mockPlatformReplyTicket = vi.fn();

vi.mock("~/core/auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("~/core/api/domainApis", async () => {
  const actual =
    await vi.importActual<typeof import("~/core/api/domainApis")>("~/core/api/domainApis");
  return {
    ...actual,
    isolationApi: {
      ...actual.isolationApi,
      dashboard: (...args: unknown[]) => mockDashboard(...args),
    },
    realtimeApi: {
      ...actual.realtimeApi,
      listTenantNotifications: vi.fn().mockResolvedValue({ unread_count: 0, notifications: [] }),
      markTenantNotificationsRead: vi.fn().mockResolvedValue({ marked_read: 0 }),
      listPlatformNotifications: vi.fn().mockResolvedValue({ unread_count: 0, notifications: [] }),
      markPlatformNotificationsRead: vi.fn().mockResolvedValue({ marked_read: 0 }),
      platformOutboxQueues: vi.fn().mockResolvedValue(null),
    },
    platformApi: {
      ...actual.platformApi,
      overview: vi.fn().mockResolvedValue({
        cloud_provider: "local",
        plans: [],
        companies: [],
        revenue: {
          subscription_mrr_cents: 0,
          commission_collected_cents: 0,
          commission_outstanding_cents: 0,
          invoices: [],
        },
      }),
      migrationsStatus: vi.fn().mockResolvedValue({
        latest_control_version: "0006_phase4c",
        latest_company_version: "0006_phase4c",
        total_control_migrations: 6,
        total_company_migrations: 6,
        tenant_migrations_managed_by: "msb_owner",
        schemas: [],
      }),
    },
    maintenanceApi: {
      listTechnicians: (...args: unknown[]) => mockListTechnicians(...args),
      createTechnician: (...args: unknown[]) => mockCreateTechnician(...args),
      updateTechnicianExpiry: (...args: unknown[]) => mockUpdateTechnicianExpiry(...args),
      revokeTechnician: (...args: unknown[]) => mockRevokeTechnician(...args),
      listRequests: (...args: unknown[]) => mockListRequests(...args),
      createRequest: (...args: unknown[]) => mockCreateRequest(...args),
      approveRequest: (...args: unknown[]) => mockApproveRequest(...args),
      rejectRequest: (...args: unknown[]) => mockRejectRequest(...args),
      revokeRequest: (...args: unknown[]) => mockRevokeRequest(...args),
      traceData: (...args: unknown[]) => mockTraceData(...args),
      traceLogs: (...args: unknown[]) => mockTraceLogs(...args),
    },
    tenantMessagingApi: {
      listContacts: (...args: unknown[]) => mockTenantListContacts(...args),
      listMessages: (...args: unknown[]) => mockTenantListMessages(...args),
      sendMessage: (...args: unknown[]) => mockTenantSendMessage(...args),
      listTickets: (...args: unknown[]) => mockTenantListTickets(...args),
      createTicket: (...args: unknown[]) => mockTenantCreateTicket(...args),
      getTicketDetail: (...args: unknown[]) => mockTenantGetTicketDetail(...args),
      replyTicket: (...args: unknown[]) => mockTenantReplyTicket(...args),
    },
    platformSupportApi: {
      listContacts: (...args: unknown[]) => mockPlatformListContacts(...args),
      listMessages: (...args: unknown[]) => mockPlatformListMessages(...args),
      sendMessage: (...args: unknown[]) => mockPlatformSendMessage(...args),
      getKanban: (...args: unknown[]) => mockPlatformGetKanban(...args),
      getTicketDetail: (...args: unknown[]) => mockPlatformGetTicketDetail(...args),
      updateTicket: (...args: unknown[]) => mockPlatformUpdateTicket(...args),
      replyTicket: (...args: unknown[]) => mockPlatformReplyTicket(...args),
    },
  };
});

function buildDashboard(overrides?: Partial<DashboardResponse["actor"]>): DashboardResponse {
  return {
    company: {
      id: "comp-1",
      slug: "kuro-group",
      name: "Kuro Group",
      industry: "coffee",
      schema_name: "company_kuro_group",
      plan_code: "enterprise",
      max_branches: 20,
      module_discount_pct: 30,
      enabled_modules: [MODULE_KEYS.COMMERCE, MODULE_KEYS.BLOG],
    },
    branches: [],
    metrics: {},
    billing_summary: {
      current_billing_month: "2026-12",
      next_settlement_date: "2027-01-01",
      estimated_1pct_fee_cents: 1000,
      unpaid_invoices: 0,
    },
    cloud: { provider: "local", secret_metadata: {} },
    ui_config: {
      company_id: "comp-1",
      slug: "kuro-group",
      industry: "coffee",
      schema_name: "company_kuro_group",
      brand_name: "Kuro Group",
      tagline: "Coffee",
      accent_color: "#0F766E",
      surface_theme: "light",
      seo_title: "Kuro",
      seo_description: "Coffee",
      seo_keywords: "coffee",
      header_menu: [],
      homepage_blocks: [],
      sidebar_items: [
        { id: "dashboard", label: "Dashboard", path: APP_ROUTES.ADMIN, enabled: true },
        { id: "branches", label: "Branches", path: APP_ROUTES.ADMIN_BRANCHES, enabled: true },
        { id: "catalog", label: "Catalog", path: APP_ROUTES.ADMIN_CATALOG, enabled: true },
        { id: "billing", label: "Billing", path: APP_ROUTES.ADMIN_BILLING, enabled: true },
      ],
      show_storefront_sidebar: true,
      storefront_sidebar: [],
      custom_pages: [],
      home_featured_limit: 4,
      home_blog_limit: 3,
      home_lookup_limit: 3,
      dashboard_panels: [],
      translations: {},
      version_lock: 1,
      updated_at: "2026-12-30T00:00:00Z",
    },
    retention_notices: [],
    actor: {
      email: "owner@kuro.dev",
      full_name: "Kuro Owner",
      role: "company_owner",
      branch_scope_id: null,
      permissions: [
        ...Object.values(PERMISSIONS),
        PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE,
        PHASE4C_PERMISSIONS.MAINTENANCE_TRACE,
      ],
      is_temp_maintenance: false,
      expires_at: null,
      ...overrides,
    },
  };
}

function renderWithOutletContext(dashboard: DashboardResponse, element: React.ReactNode) {
  const ctx: AdminOutletContext = {
    dashboard,
    reloadDashboard: vi.fn().mockResolvedValue(undefined),
    lastNotification: null,
  };
  return render(
    <MemoryRouter>
      <LocaleProvider>
        <Routes>
          <Route element={<Outlet context={ctx} />}>
            <Route index element={element} />
          </Route>
        </Routes>
      </LocaleProvider>
    </MemoryRouter>
  );
}

const SAMPLE_TECH: MaintenanceTechnician = {
  user_id: "tech-1",
  email: "tech@kuro.dev",
  full_name: "Trace Tech",
  role: PHASE4C_ROLES.MAINTENANCE_TECH,
  is_temp_maintenance: true,
  status: "active",
  is_expired: false,
  is_revoked: false,
  expires_at: "2027-01-02T12:00:00Z",
  revoked_at: null,
  notes: "Order debugging",
  created_at: "2026-12-30T12:00:00Z",
};

const SAMPLE_PENDING_REQ: MaintenanceAccessRequest = {
  id: "req-1",
  technician_user_id: "tech-1",
  technician_email: "tech@kuro.dev",
  technician_name: "Trace Tech",
  module_code: "commerce",
  reason: "Investigate rounding discrepancy",
  status: "pending",
  effective_status: "pending",
  requested_duration_hours: 24,
  approved_by_email: null,
  approved_at: null,
  expires_at: null,
  revoked_at: null,
  review_note: "",
  version_lock: 1,
  created_at: "2026-12-30T12:05:00Z",
};

const SAMPLE_APPROVED_REQ: MaintenanceAccessRequest = {
  ...SAMPLE_PENDING_REQ,
  id: "req-2",
  status: "approved",
  effective_status: "approved",
  approved_by_email: "owner@kuro.dev",
  approved_at: "2026-12-30T12:10:00Z",
  expires_at: "2026-12-31T12:10:00Z",
};

const SAMPLE_TICKET: SupportTicket = {
  id: "tkt-1",
  ticket_number: "SUP-2026-0001",
  company_id: "comp-1",
  company_slug: "kuro-group",
  company_name: "Kuro Group",
  created_by_user_id: "u-owner",
  created_by_email: "owner@kuro.dev",
  subject: "Checkout rounding mismatch",
  description: "1 cent diff on promo orders",
  category: "bug",
  priority: "high",
  module_code: "commerce",
  status: "new",
  assignee_user_id: null,
  assignee_email: null,
  assignee_name: null,
  resolution_summary: "",
  version_lock: 1,
  created_at: "2026-12-30T10:00:00Z",
  updated_at: "2026-12-30T10:00:00Z",
};

const SAMPLE_TICKET_DETAIL: SupportTicketDetail = {
  ticket: SAMPLE_TICKET,
  messages: [
    {
      id: "tm-1",
      ticket_id: "tkt-1",
      sender_realm: "tenant",
      sender_user_id: "u-owner",
      sender_email: "owner@kuro.dev",
      sender_name: "Kuro Owner",
      body: "Seeing rounding issue on order #42.",
      created_at: "2026-12-30T10:01:00Z",
    },
  ],
};

describe("Phase 4C: Trace & Maintain, Tenant/Platform Messaging & Support Kanban", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      token: "test-jwt",
      user: {
        id: "u-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_platform_admin: false,
        realm: "tenant",
        memberships: { "kuro-group": { role: "company_owner", branch_id: null } },
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("MaintenanceTraceView: Admin creates technician (default ttl_days=3), approves request & revokes tech", async () => {
    mockListTechnicians.mockResolvedValue([SAMPLE_TECH]);
    mockListRequests.mockResolvedValue([SAMPLE_PENDING_REQ]);
    mockCreateTechnician.mockResolvedValue(SAMPLE_TECH);
    mockApproveRequest.mockResolvedValue(SAMPLE_APPROVED_REQ);
    mockRevokeTechnician.mockResolvedValue({ ...SAMPLE_TECH, is_revoked: true, status: "revoked" });

    renderWithOutletContext(buildDashboard(), <MaintenanceTraceView />);

    expect(await screen.findByTestId("tech-row-tech-1")).toHaveTextContent("tech@kuro.dev");
    const ttlInput = screen.getByTestId("tech-ttl-input") as HTMLInputElement;
    expect(ttlInput.value).toBe("3");

    fireEvent.change(screen.getByTestId("tech-email-input"), {
      target: { value: "newtech@kuro.dev" },
    });
    fireEvent.change(screen.getByTestId("tech-fullname-input"), {
      target: { value: "New Tech" },
    });
    fireEvent.change(screen.getByTestId("tech-password-input"), {
      target: { value: "TempPass123!" },
    });
    fireEvent.click(screen.getByTestId("create-tech-submit-btn"));

    await waitFor(() => {
      expect(mockCreateTechnician).toHaveBeenCalledWith(
        "test-jwt",
        expect.objectContaining({
          email: "newtech@kuro.dev",
          full_name: "New Tech",
          ttl_days: 3,
        })
      );
    });

    // Approve pending access request
    fireEvent.click(screen.getByTestId("approve-request-req-1"));
    await waitFor(() => {
      expect(mockApproveRequest).toHaveBeenCalledWith("test-jwt", "req-1");
    });

    // Revoke technician gated behind ConfirmDangerModal
    fireEvent.click(screen.getByTestId("revoke-tech-tech-1"));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));
    await waitFor(() => {
      expect(mockRevokeTechnician).toHaveBeenCalledWith("test-jwt", "tech-1");
    });
  });

  it("MaintenanceTraceView: Technician submits request & inspects read-only data + trace logs with POSTGRESQL READ-ONLY badge", async () => {
    mockListRequests.mockResolvedValue([SAMPLE_APPROVED_REQ]);
    mockCreateRequest.mockResolvedValue(SAMPLE_PENDING_REQ);
    mockTraceData.mockResolvedValue({
      company_slug: "kuro-group",
      module_code: "commerce",
      read_only_transaction: true,
      tables: [
        {
          table_name: "orders",
          row_count: 12,
          sample_rows: [{ order_number: "ORD-1001", total_cents: 5000 }],
        },
      ],
    });
    mockTraceLogs.mockResolvedValue({
      company_slug: "kuro-group",
      module_code: "commerce",
      read_only_transaction: true,
      audit_logs: [{ action: "order.refund", actor_email: "owner@kuro.dev" }],
      outbox_events: [{ event_type: "order.settled", status: "sent" }],
    });

    const techDashboard = buildDashboard({
      email: "tech@kuro.dev",
      full_name: "Trace Tech",
      role: PHASE4C_ROLES.MAINTENANCE_TECH,
      permissions: [PHASE4C_PERMISSIONS.MAINTENANCE_TRACE],
      is_temp_maintenance: true,
      expires_at: "2027-01-02T12:00:00Z",
    });

    renderWithOutletContext(techDashboard, <MaintenanceTraceView />);

    expect(await screen.findByTestId("tech-readonly-banner")).toBeInTheDocument();
    expect(screen.getByTestId("tech-expiry-badge")).toBeInTheDocument();
    expect(screen.queryByTestId("maintenance-technicians-panel")).not.toBeInTheDocument();

    // Submit a new module request
    fireEvent.change(screen.getByTestId("request-reason-input"), {
      target: { value: "Verify stock sync" },
    });
    fireEvent.click(screen.getByTestId("submit-access-request-btn"));
    await waitFor(() => {
      expect(mockCreateRequest).toHaveBeenCalledWith(
        "test-jwt",
        expect.objectContaining({ module_code: "commerce", reason: "Verify stock sync" })
      );
    });

    // Click Inspect Read-Only on approved commerce grant
    fireEvent.click(screen.getByTestId("inspect-module-commerce"));
    expect(await screen.findByTestId("readonly-tx-proof-badge")).toHaveTextContent(
      "POSTGRESQL READ-ONLY TRANSACTION"
    );
    expect(screen.getByTestId("trace-table-orders")).toHaveTextContent("ORD-1001");

    // Switch to Audit & Outbox Trace tab
    fireEvent.click(screen.getByTestId("inspector-tab-logs"));
    expect(screen.getByTestId("inspector-logs-view")).toHaveTextContent("order.refund");
    expect(screen.getByTestId("inspector-logs-view")).toHaveTextContent("order.settled");
  });

  it("TenantMessagesView: sends Team Chat, creates Support Ticket & replies; hides Support tab for maintenance_tech", async () => {
    const contacts: ChatContact[] = [
      {
        user_id: "u-owner",
        email: "owner@kuro.dev",
        full_name: "Kuro Owner",
        is_self: true,
        is_temp_maintenance: false,
      },
      {
        user_id: "u-seller",
        email: "seller@kuro.dev",
        full_name: "Kuro Seller",
        is_self: false,
        is_temp_maintenance: false,
      },
    ];
    const messages: ChatMessage[] = [
      {
        id: "m-1",
        room_key: PHASE4C_ROOMS.TENANT_GENERAL,
        sender_user_id: "u-seller",
        sender_email: "seller@kuro.dev",
        sender_name: "Kuro Seller",
        recipient_user_id: null,
        body: "Morning team!",
        created_at: "2026-12-30T09:00:00Z",
      },
    ];
    mockTenantListContacts.mockResolvedValue(contacts);
    mockTenantListMessages.mockResolvedValue(messages);
    mockTenantSendMessage.mockResolvedValue(messages[0]);
    mockTenantListTickets.mockResolvedValue([SAMPLE_TICKET]);
    mockTenantCreateTicket.mockResolvedValue(SAMPLE_TICKET);
    mockTenantGetTicketDetail.mockResolvedValue(SAMPLE_TICKET_DETAIL);
    mockTenantReplyTicket.mockResolvedValue(SAMPLE_TICKET_DETAIL.messages[0]);

    const { unmount } = renderWithOutletContext(buildDashboard(), <TenantMessagesView />);

    expect(await screen.findByTestId("tenant-msg-m-1")).toHaveTextContent("Morning team!");
    expect(screen.getByTestId("tab-tenant-support")).toBeInTheDocument();

    // Send a message in Team General
    fireEvent.change(screen.getByTestId("tenant-chat-input"), { target: { value: "Hello all!" } });
    fireEvent.click(screen.getByTestId("tenant-chat-send"));
    await waitFor(() => {
      expect(mockTenantSendMessage).toHaveBeenCalledWith("test-jwt", {
        body: "Hello all!",
        room_key: PHASE4C_ROOMS.TENANT_GENERAL,
      });
    });

    // Switch to Platform Support Tickets tab, create ticket & reply
    fireEvent.click(screen.getByTestId("tab-tenant-support"));
    expect(await screen.findByTestId("tenant-ticket-item-tkt-1")).toHaveTextContent(
      "SUP-2026-0001"
    );

    fireEvent.change(screen.getByTestId("ticket-subject-input"), {
      target: { value: "Invoice sync issue" },
    });
    fireEvent.click(screen.getByTestId("create-ticket-submit-btn"));
    await waitFor(() => {
      expect(mockTenantCreateTicket).toHaveBeenCalledWith(
        "test-jwt",
        expect.objectContaining({ subject: "Invoice sync issue" })
      );
    });

    fireEvent.change(screen.getByTestId("tenant-ticket-reply-input"), {
      target: { value: "Attached logs." },
    });
    fireEvent.click(screen.getByTestId("tenant-ticket-reply-send"));
    await waitFor(() => {
      expect(mockTenantReplyTicket).toHaveBeenCalledWith("test-jwt", "tkt-1", "Attached logs.");
    });

    unmount();

    // Temp maintenance technician must NOT see Platform Support tab
    const techDashboard = buildDashboard({
      email: "tech@kuro.dev",
      role: PHASE4C_ROLES.MAINTENANCE_TECH,
      is_temp_maintenance: true,
    });
    renderWithOutletContext(techDashboard, <TenantMessagesView />);
    expect(await screen.findByTestId("tab-tenant-chat")).toBeInTheDocument();
    expect(screen.queryByTestId("tab-tenant-support")).not.toBeInTheDocument();
  });

  it("PlatformKanbanPanel: renders all 6 lanes with counts, moves status with version_lock, opens detail & handles 409", async () => {
    const kanbanData: PlatformKanbanResponse = {
      columns: {
        new: [SAMPLE_TICKET],
        triaging: [],
        investigating: [],
        waiting_tenant: [],
        resolved: [],
        closed: [],
      },
      column_counts: {
        new: 1,
        triaging: 0,
        investigating: 0,
        waiting_tenant: 0,
        resolved: 0,
        closed: 0,
      },
      assignees: [
        {
          user_id: "p-1",
          email: "platform@nexus.dev",
          full_name: "Platform Admin",
          is_self: true,
          is_temp_maintenance: false,
        },
        {
          user_id: "p-2",
          email: "ops@nexus.dev",
          full_name: "Platform Ops",
          is_self: false,
          is_temp_maintenance: false,
        },
      ],
      tickets: [SAMPLE_TICKET],
      total: 1,
    };

    mockPlatformGetKanban.mockResolvedValue(kanbanData);
    mockPlatformUpdateTicket
      .mockResolvedValueOnce({ ...SAMPLE_TICKET, status: "investigating", version_lock: 2 })
      .mockRejectedValueOnce(new ApiError("Stale version lock", 409));
    mockPlatformGetTicketDetail.mockResolvedValue(SAMPLE_TICKET_DETAIL);
    mockPlatformReplyTicket.mockResolvedValue({
      id: "tm-2",
      ticket_id: "tkt-1",
      sender_realm: "platform",
      sender_user_id: "p-1",
      sender_email: "platform@nexus.dev",
      sender_name: "Platform Admin",
      body: "Investigating now.",
      created_at: "2026-12-30T10:15:00Z",
    });

    render(
      <LocaleProvider>
        <PlatformKanbanPanel token="platform-jwt" />
      </LocaleProvider>
    );

    expect(await screen.findByTestId("kanban-ticket-tkt-1")).toHaveTextContent("SUP-2026-0001");
    for (const status of TICKET_STATUSES) {
      expect(screen.getByTestId(`kanban-lane-${status}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("kanban-count-new")).toHaveTextContent("1");
    expect(screen.getByTestId("kanban-count-resolved")).toHaveTextContent("0");

    // Quick-move ticket from new -> investigating
    fireEvent.change(screen.getByTestId("kanban-move-tkt-1"), {
      target: { value: "investigating" },
    });
    await waitFor(() => {
      expect(mockPlatformUpdateTicket).toHaveBeenCalledWith("platform-jwt", "tkt-1", {
        status: "investigating",
        version_lock: 1,
      });
    });

    // Open ticket detail panel, reply, and trigger 409 stale banner on save
    fireEvent.click(screen.getByTestId("kanban-open-tkt-1"));
    expect(await screen.findByTestId("platform-ticket-detail-panel")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("platform-ticket-reply-input"), {
      target: { value: "Investigating now." },
    });
    fireEvent.click(screen.getByTestId("platform-ticket-reply-send"));
    await waitFor(() => {
      expect(mockPlatformReplyTicket).toHaveBeenCalledWith(
        "platform-jwt",
        "tkt-1",
        "Investigating now."
      );
    });

    fireEvent.change(screen.getByTestId("detail-assignee-select"), { target: { value: "p-2" } });
    fireEvent.click(screen.getByTestId("detail-save-btn"));
    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
  });

  it("PlatformMessagesPanel: renders Ops General + ops@nexus.dev contact and sends internal message", async () => {
    mockPlatformListContacts.mockResolvedValue([
      {
        user_id: "p-1",
        email: "platform@nexus.dev",
        full_name: "Platform Admin",
        is_self: true,
        is_temp_maintenance: false,
      },
      {
        user_id: "p-2",
        email: "ops@nexus.dev",
        full_name: "Platform Ops",
        is_self: false,
        is_temp_maintenance: false,
      },
    ]);
    mockPlatformListMessages.mockResolvedValue([
      {
        id: "pm-1",
        room_key: PHASE4C_ROOMS.PLATFORM_OPS_GENERAL,
        sender_user_id: "p-2",
        sender_email: "ops@nexus.dev",
        sender_name: "Platform Ops",
        recipient_user_id: null,
        body: "Triaging SUP-2026-0001",
        created_at: "2026-12-30T10:20:00Z",
      },
    ]);
    mockPlatformSendMessage.mockResolvedValue({
      id: "pm-2",
      room_key: PHASE4C_ROOMS.PLATFORM_OPS_GENERAL,
      sender_user_id: "p-1",
      sender_email: "platform@nexus.dev",
      sender_name: "Platform Admin",
      recipient_user_id: null,
      body: "Sounds good!",
      created_at: "2026-12-30T10:21:00Z",
    });

    render(
      <LocaleProvider>
        <PlatformMessagesPanel token="platform-jwt" currentUserEmail="platform@nexus.dev" />
      </LocaleProvider>
    );

    expect(await screen.findByTestId("platform-msg-pm-1")).toHaveTextContent(
      "Triaging SUP-2026-0001"
    );
    expect(screen.getByTestId("platform-contact-p-2")).toHaveTextContent("ops@nexus.dev");

    fireEvent.change(screen.getByTestId("platform-chat-input"), {
      target: { value: "Sounds good!" },
    });
    fireEvent.click(screen.getByTestId("platform-chat-send"));
    await waitFor(() => {
      expect(mockPlatformSendMessage).toHaveBeenCalledWith("platform-jwt", {
        body: "Sounds good!",
        room_key: PHASE4C_ROOMS.PLATFORM_OPS_GENERAL,
      });
    });
  });

  it("AdminSidebarContent, AdminShellView & DemoRoleButtons: places new nav links in groups, restricts maintenance_tech sidebar & shows ops@nexus.dev on platform host", async () => {
    const ownerDash = buildDashboard();
    const sidebarRender = render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <AdminSidebarContent
            dashboard={ownerDash}
            accent="#0F766E"
            sidebarItems={[
              ...ownerDash.ui_config.sidebar_items,
              {
                id: "messages",
                label: "Messages & Support",
                path: PHASE4C_ROUTES.ADMIN_MESSAGES,
                enabled: true,
              },
              {
                id: "maintenance",
                label: "Trace & Maintain",
                path: PHASE4C_ROUTES.ADMIN_MAINTENANCE,
                enabled: true,
              },
            ]}
            enabledModules={new Set(ownerDash.company.enabled_modules)}
            scopedBranchName={null}
            onLogout={vi.fn()}
          />
        </LocaleProvider>
      </MemoryRouter>
    );

    const collabGroup = screen.getByTestId("admin-sidebar-group-collaboration");
    expect(within(collabGroup).getByRole("link", { name: "Messages & Support" })).toHaveAttribute(
      "href",
      PHASE4C_ROUTES.ADMIN_MESSAGES
    );
    const opsGroup = screen.getByTestId("admin-sidebar-group-ops");
    expect(within(opsGroup).getByRole("link", { name: "Trace & Maintain" })).toHaveAttribute(
      "href",
      PHASE4C_ROUTES.ADMIN_MAINTENANCE
    );
    sidebarRender.unmount();

    // Restrict maintenance_tech sidebar in AdminShellView to Overview + Messages + Trace & Maintain only
    mockDashboard.mockResolvedValueOnce(
      buildDashboard({
        email: "tech@kuro.dev",
        full_name: "Trace Tech",
        role: PHASE4C_ROLES.MAINTENANCE_TECH,
        permissions: [PHASE4C_PERMISSIONS.MAINTENANCE_TRACE],
        is_temp_maintenance: true,
        expires_at: "2027-01-02T12:00:00Z",
      })
    );

    const shellRender = render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route index element={<div>Tech Home</div>} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Tech Home")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Dashboard" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Messages & Support" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Trace & Maintain" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "Team & Scope" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Branches" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Catalog" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Billing & 1% Fee" })).not.toBeInTheDocument();
    // NotificationBell hides Mark All Read for temporary read-only technician
    fireEvent.click(screen.getByTestId("notification-bell-btn"));
    expect(screen.queryByTestId("notification-mark-read-btn")).not.toBeInTheDocument();
    shellRender.unmount();

    // DemoRoleButtons shows BOTH platform@nexus.dev and ops@nexus.dev on platform hostMode
    const onSelect = vi.fn();
    render(
      <LocaleProvider>
        <DemoRoleButtons onSelect={onSelect} hostMode={{ kind: "platform" }} />
      </LocaleProvider>
    );
    expect(screen.getByText("platform@nexus.dev")).toBeInTheDocument();
    expect(screen.getByText("ops@nexus.dev")).toBeInTheDocument();
    expect(screen.queryByText("owner@kuro.dev")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("ops@nexus.dev"));
    expect(onSelect).toHaveBeenCalledWith("ops@nexus.dev");
  });

  it("PlatformConsoleView switches cleanly between Overview, Support Kanban, and Platform Team Chat tabs", async () => {
    mockUseAuth.mockReturnValue({
      token: "platform-jwt",
      user: {
        id: "p-1",
        email: "platform@nexus.dev",
        full_name: "Platform Admin",
        is_platform_admin: true,
        realm: "platform",
        memberships: {},
      },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    mockPlatformGetKanban.mockResolvedValue({
      columns: {
        new: [SAMPLE_TICKET],
        triaging: [],
        investigating: [],
        waiting_tenant: [],
        resolved: [],
        closed: [],
      },
      column_counts: {
        new: 1,
        triaging: 0,
        investigating: 0,
        waiting_tenant: 0,
        resolved: 0,
        closed: 0,
      },
      assignees: [],
      tickets: [SAMPLE_TICKET],
      total: 1,
    });
    mockPlatformListContacts.mockResolvedValue([]);
    mockPlatformListMessages.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <LocaleProvider>
          <PlatformConsoleView />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByTestId("platform-tab-overview")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("platform-tab-kanban"));
    expect(await screen.findByTestId("platform-kanban-panel")).toBeInTheDocument();
    expect(await screen.findByTestId("kanban-ticket-tkt-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("platform-tab-chat"));
    expect(await screen.findByTestId("platform-messages-panel")).toBeInTheDocument();
  });

  it("dedupes lastNotification in PlatformKanbanPanel without infinite refetch loop, hides Update TTL on revoked techs, and guards NotificationBell markAllRead", async () => {
    const kanbanData: PlatformKanbanResponse = {
      columns: {
        new: [SAMPLE_TICKET],
        triaging: [],
        investigating: [],
        waiting_tenant: [],
        resolved: [],
        closed: [],
      },
      column_counts: {
        new: 1,
        triaging: 0,
        investigating: 0,
        waiting_tenant: 0,
        resolved: 0,
        closed: 0,
      },
      assignees: [],
      tickets: [SAMPLE_TICKET],
      total: 1,
    };
    const notif1: NotificationEvent = {
      id: "notif-support-1",
      channel: "platform",
      event_type: "support.ticket_updated",
      severity: "info",
      title: "Ticket Updated",
      message: "SUP-2026-0001 updated",
      metadata: {},
      request_id: null,
      read: false,
      created_at: "2026-12-30T10:30:00Z",
    };

    mockPlatformGetKanban.mockResolvedValue(kanbanData);
    mockPlatformGetTicketDetail.mockResolvedValue(SAMPLE_TICKET_DETAIL);

    const { rerender, unmount } = render(
      <LocaleProvider>
        <PlatformKanbanPanel token="platform-jwt" lastNotification={null} />
      </LocaleProvider>
    );

    expect(await screen.findByTestId("kanban-ticket-tkt-1")).toHaveTextContent("High");
    fireEvent.click(screen.getByTestId("kanban-open-tkt-1"));
    expect(await screen.findByTestId("platform-ticket-detail-panel")).toBeInTheDocument();

    // Type unsaved resolution edit
    const resInput = screen.getByTestId("detail-resolution-input") as HTMLTextAreaElement;
    fireEvent.change(resInput, { target: { value: "Unsaved draft note" } });

    const callsBeforeNotif = mockPlatformGetTicketDetail.mock.calls.length;
    rerender(
      <LocaleProvider>
        <PlatformKanbanPanel token="platform-jwt" lastNotification={notif1} />
      </LocaleProvider>
    );

    await waitFor(() => {
      expect(mockPlatformGetTicketDetail).toHaveBeenCalledTimes(callsBeforeNotif + 1);
    });
    // Wait a tick and verify NO infinite refetch loop happened
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(mockPlatformGetTicketDetail).toHaveBeenCalledTimes(callsBeforeNotif + 1);
    // Unsaved draft preserved because (id, version_lock) did not change
    expect(resInput.value).toBe("Unsaved draft note");
    unmount();

    // Revoked technician row hides Update TTL controls
    mockListTechnicians.mockResolvedValue([
      { ...SAMPLE_TECH, user_id: "tech-revoked", status: "revoked", is_revoked: true },
    ]);
    mockListRequests.mockResolvedValue([]);
    const maintRender = renderWithOutletContext(buildDashboard(), <MaintenanceTraceView />);
    expect(await screen.findByTestId("tech-row-tech-revoked")).toBeInTheDocument();
    expect(screen.queryByTestId("extend-tech-tech-revoked")).not.toBeInTheDocument();
    expect(screen.queryByTestId("revoke-tech-tech-revoked")).not.toBeInTheDocument();
    maintRender.unmount();

    // NotificationBell respects canMarkAllRead=false
    render(
      <LocaleProvider>
        <NotificationBell
          connected={true}
          notifications={[notif1]}
          unreadCount={1}
          onMarkAllRead={vi.fn()}
          canMarkAllRead={false}
        />
      </LocaleProvider>
    );
    fireEvent.click(screen.getByTestId("notification-bell-btn"));
    expect(screen.queryByTestId("notification-mark-read-btn")).not.toBeInTheDocument();
  });

  it("parses Phase 4C Zod schemas cleanly", () => {
    expect(MaintenanceTechnicianSchema.parse(SAMPLE_TECH).email).toBe("tech@kuro.dev");
    expect(MaintenanceAccessRequestSchema.parse(SAMPLE_APPROVED_REQ).effective_status).toBe(
      "approved"
    );
    expect(
      TraceDataResponseSchema.parse({
        company_slug: "kuro-group",
        module_code: "commerce",
        read_only_transaction: true,
        tables: [],
      }).read_only_transaction
    ).toBe(true);
    expect(
      TraceLogsResponseSchema.parse({
        company_slug: "kuro-group",
        module_code: "commerce",
        read_only_transaction: true,
        audit_logs: [],
        outbox_events: [],
      }).read_only_transaction
    ).toBe(true);
    expect(SupportTicketDetailSchema.parse(SAMPLE_TICKET_DETAIL).ticket.ticket_number).toBe(
      "SUP-2026-0001"
    );
    expect(
      PlatformKanbanResponseSchema.parse({
        columns: { new: [SAMPLE_TICKET] },
        column_counts: { new: 1 },
        assignees: [],
        tickets: [SAMPLE_TICKET],
        total: 1,
      }).total
    ).toBe(1);
  });
});
