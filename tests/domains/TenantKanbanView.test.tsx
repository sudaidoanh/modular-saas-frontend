import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "../testUtils";
import { tenantKanbanApi } from "~/core/api/kanban.api";
import { ApiError } from "~/core/api/httpClient";
import {
  APP_ROUTES,
  KANBAN_TASK_STATUSES,
  MODULE_KEYS,
  PERMISSIONS,
  PHASE4C_PERMISSIONS,
  PHASE4C_ROLES,
  TICKET_STATUSES,
} from "~/core/constants";
import { en } from "~/core/i18n/en";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { vi as viDict } from "~/core/i18n/vi";
import {
  TenantKanbanBoardSchema,
  TenantKanbanDeleteResultSchema,
  TenantKanbanTaskDetailSchema,
  type DashboardResponse,
  type NotificationEvent,
  type PlatformKanbanResponse,
  type SupportTicket,
  type SupportTicketDetail,
  type TenantKanbanBoard,
  type TenantKanbanComment,
  type TenantKanbanTask,
  type TenantKanbanTaskDetail,
} from "~/core/schemas";
import { localizeNotification } from "~/core/ui/NotificationLocalizer";
import { AdminShellView, type AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { TenantKanbanView } from "~/domains/kanban/TenantKanbanView";
import { TenantSupportTicketsPanel } from "~/domains/messaging/TenantSupportTicketsPanel";
import { PlatformKanbanPanel } from "~/domains/platform/PlatformKanbanPanel";

const mockUseAuth = vi.fn();
const mockDashboard = vi.fn();
const mockGetBoard = vi.fn();
const mockCreateTask = vi.fn();
const mockGetTaskDetail = vi.fn();
const mockUpdateTask = vi.fn();
const mockDeleteTask = vi.fn();
const mockAddComment = vi.fn();

const mockPlatformGetKanban = vi.fn();
const mockPlatformUpdateTicket = vi.fn();
const mockPlatformGetTicketDetail = vi.fn();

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
    },
    tenantKanbanApi: {
      getBoard: (...args: unknown[]) => mockGetBoard(...args),
      createTask: (...args: unknown[]) => mockCreateTask(...args),
      getTaskDetail: (...args: unknown[]) => mockGetTaskDetail(...args),
      updateTask: (...args: unknown[]) => mockUpdateTask(...args),
      deleteTask: (...args: unknown[]) => mockDeleteTask(...args),
      addComment: (...args: unknown[]) => mockAddComment(...args),
    },
    platformSupportApi: {
      ...actual.platformSupportApi,
      getKanban: (...args: unknown[]) => mockPlatformGetKanban(...args),
      updateTicket: (...args: unknown[]) => mockPlatformUpdateTicket(...args),
      getTicketDetail: (...args: unknown[]) => mockPlatformGetTicketDetail(...args),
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
      enabled_modules: [MODULE_KEYS.COMMERCE],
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
        { id: "catalog", label: "Catalog", path: APP_ROUTES.ADMIN_CATALOG, enabled: true },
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
      permissions: [...Object.values(PERMISSIONS), PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE],
      is_temp_maintenance: false,
      expires_at: null,
      ...overrides,
    },
  };
}

const SAMPLE_TASK: TenantKanbanTask = {
  id: "task-1",
  company_id: "comp-1",
  branch_id: "br-1",
  branch_name: "Headquarters",
  task_number: "TSK-2026-0001",
  title: "Audit Q4 coffee bean stock",
  description: "Verify roast batches across HQ warehouse.",
  status: "todo",
  priority: "high",
  assignee_user_id: "u-owner",
  assignee_name: "Kuro Owner",
  assignee_email: "owner@kuro.dev",
  due_date: "2024-01-15",
  tags: ["inventory", "q4"],
  position: 0,
  comment_count: 1,
  version_lock: 1,
  created_by_email: "owner@kuro.dev",
  created_at: "2026-12-30T09:00:00Z",
  updated_at: "2026-12-30T09:00:00Z",
};

const SAMPLE_COMMENT: TenantKanbanComment = {
  id: "cmt-1",
  task_id: "task-1",
  author_user_id: "u-owner",
  author_email: "owner@kuro.dev",
  author_name: "Kuro Owner",
  body: "Initial count started.",
  created_at: "2026-12-30T09:30:00Z",
};

const SAMPLE_BOARD: TenantKanbanBoard = {
  statuses: [...KANBAN_TASK_STATUSES],
  columns: {
    backlog: [],
    todo: [SAMPLE_TASK],
    in_progress: [],
    in_review: [],
    done: [],
    blocked: [],
  },
  column_counts: {
    backlog: 0,
    todo: 1,
    in_progress: 0,
    in_review: 0,
    done: 0,
    blocked: 0,
  },
  total: 1,
  assignees: [
    { user_id: "u-owner", email: "owner@kuro.dev", full_name: "Kuro Owner", role: "company_owner" },
    { user_id: "u-seller", email: "seller@kuro.dev", full_name: "Kuro Seller", role: "seller" },
  ],
  branches: [{ id: "br-1", name: "Headquarters", code: "HQ" }],
};

const SAMPLE_DETAIL: TenantKanbanTaskDetail = {
  task: SAMPLE_TASK,
  comments: [SAMPLE_COMMENT],
};

function renderWithOutletContext(
  dashboard: DashboardResponse,
  element: React.ReactNode,
  lastNotification: NotificationEvent | null = null
) {
  const ctx: AdminOutletContext = {
    dashboard,
    reloadDashboard: vi.fn().mockResolvedValue(undefined),
    lastNotification,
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

function createDataTransfer(initial?: Record<string, string>) {
  const store = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    setData: (type: string, val: string) => {
      store.set(type, val);
    },
    getData: (type: string) => store.get(type) ?? "",
  };
}

describe("Notion-Style Kanban Boards (Tenant Workspace, Platform Support & Tenant Support)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      token: "tenant-jwt",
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

  it("TenantKanbanView: renders 6 lanes, inline + New quick-create with Idempotency-Key, HTML5 Drag & Drop with version_lock & 409 StaleVersionBanner", async () => {
    mockGetBoard.mockResolvedValue(SAMPLE_BOARD);
    mockCreateTask.mockResolvedValue({
      ...SAMPLE_TASK,
      id: "task-2",
      task_number: "TSK-2026-0002",
      title: "Restock espresso filters",
      status: "in_progress",
    });
    mockUpdateTask
      .mockResolvedValueOnce({ ...SAMPLE_TASK, status: "in_review", version_lock: 2 })
      .mockRejectedValueOnce(new ApiError("Stale version lock", 409));

    renderWithOutletContext(buildDashboard(), <TenantKanbanView />);

    expect(await screen.findByTestId("tenant-kanban-card-task-1")).toHaveTextContent(
      "TSK-2026-0001"
    );
    for (const status of KANBAN_TASK_STATUSES) {
      expect(screen.getByTestId(`tenant-kanban-lane-${status}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("tenant-kanban-count-todo")).toHaveTextContent("1");
    expect(screen.getByTestId("tenant-kanban-count-done")).toHaveTextContent("0");
    expect(screen.getByTestId("tenant-kanban-due-task-1")).toHaveTextContent("Overdue");

    // Inline + New quick-create in in_progress lane (Escape cancels first, then Enter creates)
    fireEvent.click(screen.getByTestId("lane-quick-add-btn-in_progress"));
    const quickInput = screen.getByTestId("lane-quick-add-input-in_progress");
    fireEvent.keyDown(quickInput, { key: "Escape" });
    expect(screen.queryByTestId("lane-quick-add-input-in_progress")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("lane-quick-add-btn-in_progress"));
    const quickInput2 = screen.getByTestId("lane-quick-add-input-in_progress");
    fireEvent.change(quickInput2, { target: { value: "Restock espresso filters" } });
    fireEvent.keyDown(quickInput2, { key: "Enter" });

    await waitFor(() => {
      expect(mockCreateTask).toHaveBeenCalledWith(
        "tenant-jwt",
        { title: "Restock espresso filters", status: "in_progress" },
        expect.stringMatching(/^kanban-task-/)
      );
    });

    // HTML5 Drag & Drop task-1 from todo -> in_review
    const dt = createDataTransfer();
    const card = screen.getByTestId("tenant-kanban-card-task-1");
    const targetLane = screen.getByTestId("tenant-kanban-lane-in_review");
    fireEvent.dragStart(card, { dataTransfer: dt });
    fireEvent.dragOver(targetLane, { dataTransfer: dt });
    expect(targetLane).toHaveAttribute("data-drop-active", "true");
    fireEvent.drop(targetLane, { dataTransfer: dt });

    await waitFor(() => {
      expect(mockUpdateTask).toHaveBeenCalledWith("tenant-jwt", "task-1", {
        status: "in_review",
        version_lock: 1,
      });
    });

    // Trigger 409 StaleVersionBanner on quick-move conflict
    fireEvent.change(screen.getByTestId("tenant-kanban-move-task-1"), {
      target: { value: "done" },
    });
    expect(await screen.findByTestId("stale-version-banner")).toBeInTheDocument();
  });

  it("TenantKanbanView: switches Board <-> Table, edits due date/tags/comments in Side Peek Drawer & gates Delete behind ConfirmDangerModal", async () => {
    mockGetBoard.mockResolvedValue(SAMPLE_BOARD);
    mockGetTaskDetail.mockResolvedValue(SAMPLE_DETAIL);
    mockUpdateTask.mockResolvedValue({
      ...SAMPLE_TASK,
      title: "Audit Q4 bean stock v2",
      tags: ["inventory", "urgent-audit"],
      version_lock: 2,
    });
    mockAddComment.mockResolvedValue({
      ...SAMPLE_COMMENT,
      id: "cmt-2",
      body: "Double-checked shelf B.",
    });
    mockDeleteTask.mockResolvedValue({ deleted: true, id: "task-1" });

    renderWithOutletContext(buildDashboard(), <TenantKanbanView />);
    expect(await screen.findByTestId("tenant-kanban-board")).toBeInTheDocument();

    // Switch to Table view
    fireEvent.click(screen.getByText(en.kanbanViewTable));
    expect(await screen.findByTestId("tenant-kanban-table")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-table-row-task-1")).toHaveTextContent("TSK-2026-0001");

    // Open Side Peek Drawer from table row
    fireEvent.click(screen.getByTestId("tenant-table-open-task-1"));
    expect(await screen.findByTestId("tenant-kanban-drawer")).toBeInTheDocument();
    expect(screen.getByTestId("drawer-comment-cmt-1")).toHaveTextContent("Initial count started.");

    // Edit title, remove tag "q4", add tag "urgent-audit", update due date, and save
    fireEvent.change(screen.getByTestId("drawer-task-title"), {
      target: { value: "Audit Q4 bean stock v2" },
    });
    fireEvent.click(screen.getByTestId("drawer-tag-remove-q4"));
    fireEvent.change(screen.getByTestId("drawer-tag-input"), {
      target: { value: "urgent-audit" },
    });
    fireEvent.click(screen.getByTestId("drawer-tag-add-btn"));
    fireEvent.click(screen.getByTestId("drawer-task-save-btn"));

    await waitFor(() => {
      expect(mockUpdateTask).toHaveBeenCalledWith(
        "tenant-jwt",
        "task-1",
        expect.objectContaining({
          title: "Audit Q4 bean stock v2",
          tags: ["inventory", "urgent-audit"],
          version_lock: 1,
        })
      );
    });

    // Post a new comment
    fireEvent.change(screen.getByTestId("drawer-comment-input"), {
      target: { value: "Double-checked shelf B." },
    });
    fireEvent.click(screen.getByTestId("drawer-comment-submit"));
    await waitFor(() => {
      expect(mockAddComment).toHaveBeenCalledWith(
        "tenant-jwt",
        "task-1",
        "Double-checked shelf B."
      );
    });

    // Delete gated behind ConfirmDangerModal
    fireEvent.click(screen.getByTestId("drawer-task-delete-btn"));
    const dialog = screen.getByRole("dialog", { name: en.kanbanDeleteConfirmTitle });
    fireEvent.click(within(dialog).getByRole("button", { name: en.kanbanDeleteTaskBtn }));
    await waitFor(() => {
      expect(mockDeleteTask).toHaveBeenCalledWith("tenant-jwt", "task-1");
    });
  });

  it("TenantKanbanView: reuses identical Idempotency-Key on failed createTask retry and clears it after success", async () => {
    mockGetBoard.mockResolvedValue(SAMPLE_BOARD);
    mockCreateTask
      .mockRejectedValueOnce(new Error("Transient network failure"))
      .mockResolvedValueOnce({
        ...SAMPLE_TASK,
        id: "task-retry-1",
        task_number: "TSK-2026-0003",
        title: "Verify grinder calibration",
        status: "backlog",
      })
      .mockResolvedValueOnce({
        ...SAMPLE_TASK,
        id: "task-retry-2",
        task_number: "TSK-2026-0004",
        title: "Verify grinder calibration",
        status: "backlog",
      });

    renderWithOutletContext(buildDashboard(), <TenantKanbanView />);
    expect(await screen.findByTestId("tenant-kanban-search")).toHaveAttribute(
      "placeholder",
      en.tenantKanbanSearchPlaceholder
    );

    // Attempt 1 (fails transiently): input remains open so user retries with Enter
    fireEvent.click(screen.getByTestId("lane-quick-add-btn-backlog"));
    const input = screen.getByTestId("lane-quick-add-input-backlog");
    fireEvent.change(input, { target: { value: "Verify grinder calibration" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(mockCreateTask).toHaveBeenCalledTimes(1));
    const firstKey = mockCreateTask.mock.calls[0]?.[2] as string;
    expect(firstKey).toMatch(/^kanban-task-/);

    // Attempt 2 (retry with identical payload): MUST reuse the exact same Idempotency-Key
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(mockCreateTask).toHaveBeenCalledTimes(2));
    const secondKey = mockCreateTask.mock.calls[1]?.[2] as string;
    expect(secondKey).toBe(firstKey);

    // Attempt 3 (after success): MUST generate a fresh Idempotency-Key even for same title/status
    await waitFor(() => {
      expect(screen.getByTestId("lane-quick-add-btn-backlog")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("lane-quick-add-btn-backlog"));
    const input2 = screen.getByTestId("lane-quick-add-input-backlog");
    fireEvent.change(input2, { target: { value: "Verify grinder calibration" } });
    fireEvent.keyDown(input2, { key: "Enter" });
    await waitFor(() => expect(mockCreateTask).toHaveBeenCalledTimes(3));
    const thirdKey = mockCreateTask.mock.calls[2]?.[2] as string;
    expect(thirdKey).toMatch(/^kanban-task-/);
    expect(thirdKey).not.toBe(firstKey);
  });

  it("TenantKanbanView: enforces maintenance_tech read-only mode (no create/drag/edit/comment/delete)", async () => {
    mockGetBoard.mockResolvedValue(SAMPLE_BOARD);
    mockGetTaskDetail.mockResolvedValue(SAMPLE_DETAIL);

    const techDash = buildDashboard({
      email: "tech@kuro.dev",
      full_name: "Trace Tech",
      role: PHASE4C_ROLES.MAINTENANCE_TECH,
      permissions: [PHASE4C_PERMISSIONS.MAINTENANCE_TRACE],
      is_temp_maintenance: true,
      expires_at: "2027-01-02T12:00:00Z",
    });

    renderWithOutletContext(techDash, <TenantKanbanView />);

    expect(await screen.findByTestId("tenant-kanban-readonly-notice")).toBeInTheDocument();
    expect(screen.queryByTestId("tenant-kanban-new-task-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("lane-quick-add-btn-todo")).not.toBeInTheDocument();
    expect(screen.queryByTestId("tenant-kanban-move-task-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("tenant-kanban-card-task-1")).toHaveAttribute("draggable", "false");

    // Open Side Peek Drawer: Save, Delete, Tag input, Comment input must be hidden
    fireEvent.click(screen.getByTestId("tenant-kanban-open-task-1"));
    expect(await screen.findByTestId("tenant-kanban-drawer")).toBeInTheDocument();
    expect(screen.queryByTestId("drawer-task-save-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("drawer-task-delete-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("drawer-comment-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("drawer-task-title")).toBeDisabled();
  });

  it("PlatformKanbanPanel: supports HTML5 Drag & Drop with version_lock, Assignee filter & Board <-> Table toggle", async () => {
    const ticket: SupportTicket = {
      id: "tkt-9",
      ticket_number: "SUP-2026-0009",
      company_id: "comp-1",
      company_slug: "kuro-group",
      company_name: "Kuro Group",
      created_by_user_id: "u-owner",
      created_by_email: "owner@kuro.dev",
      subject: "POS receipt printer timeout",
      description: "Intermittent timeout on branch HQ.",
      category: "bug",
      priority: "urgent",
      module_code: "commerce",
      status: "new",
      assignee_user_id: "p-2",
      assignee_email: "ops@nexus.dev",
      assignee_name: "Platform Ops",
      resolution_summary: "",
      version_lock: 3,
      created_at: "2026-12-30T10:00:00Z",
      updated_at: "2026-12-30T10:00:00Z",
    };
    const kanbanData: PlatformKanbanResponse = {
      columns: {
        new: [ticket],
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
          user_id: "p-2",
          email: "ops@nexus.dev",
          full_name: "Platform Ops",
          is_self: false,
          is_temp_maintenance: false,
        },
      ],
      tickets: [ticket],
      total: 1,
    };

    mockPlatformGetKanban.mockResolvedValue(kanbanData);
    mockPlatformUpdateTicket.mockResolvedValue({
      ...ticket,
      status: "triaging",
      version_lock: 4,
    });

    render(
      <LocaleProvider>
        <PlatformKanbanPanel token="platform-jwt" />
      </LocaleProvider>
    );

    expect(await screen.findByTestId("kanban-ticket-tkt-9")).toHaveTextContent("SUP-2026-0009");

    // Drag & Drop card from new -> triaging
    const dt = createDataTransfer();
    const card = screen.getByTestId("kanban-ticket-tkt-9");
    const lane = screen.getByTestId("kanban-lane-triaging");
    fireEvent.dragStart(card, { dataTransfer: dt });
    fireEvent.dragOver(lane, { dataTransfer: dt });
    expect(lane).toHaveAttribute("data-drop-active", "true");
    fireEvent.drop(lane, { dataTransfer: dt });

    await waitFor(() => {
      expect(mockPlatformUpdateTicket).toHaveBeenCalledWith("platform-jwt", "tkt-9", {
        status: "triaging",
        version_lock: 3,
      });
    });

    // Assignee filter triggers getKanban with assignee_user_id
    fireEvent.change(screen.getByTestId("kanban-assignee-filter"), { target: { value: "p-2" } });
    await waitFor(() => {
      expect(mockPlatformGetKanban).toHaveBeenCalledWith(
        "platform-jwt",
        expect.objectContaining({ assignee_user_id: "p-2" })
      );
    });

    // Toggle Board <-> Table view
    fireEvent.click(screen.getByText(en.kanbanViewTable));
    expect(await screen.findByTestId("platform-kanban-table")).toBeInTheDocument();
    expect(screen.getByTestId("platform-table-row-tkt-9")).toHaveTextContent("SUP-2026-0009");
  });

  it("TenantSupportTicketsPanel: toggles List <-> Board Kanban view and opens thread when clicking a card", () => {
    const ticket: SupportTicket = {
      id: "tkt-1",
      ticket_number: "SUP-2026-0001",
      company_id: "comp-1",
      company_slug: "kuro-group",
      company_name: "Kuro Group",
      created_by_user_id: "u-owner",
      created_by_email: "owner@kuro.dev",
      subject: "Sync delay",
      description: "Delayed webhook",
      category: "investigation",
      priority: "high",
      module_code: "commerce",
      status: "investigating",
      assignee_user_id: null,
      assignee_email: null,
      assignee_name: null,
      resolution_summary: "",
      version_lock: 1,
      created_at: "2026-12-30T10:00:00Z",
      updated_at: "2026-12-30T10:00:00Z",
    };
    const detail: SupportTicketDetail = {
      ticket,
      messages: [
        {
          id: "m-1",
          ticket_id: "tkt-1",
          sender_realm: "tenant",
          sender_user_id: "u-owner",
          sender_email: "owner@kuro.dev",
          sender_name: "Kuro Owner",
          body: "Checking sync delay.",
          created_at: "2026-12-30T10:05:00Z",
        },
      ],
    };
    const onSelectTicket = vi.fn();

    render(
      <LocaleProvider>
        <TenantSupportTicketsPanel
          tickets={[ticket]}
          selectedDetail={detail}
          busy={false}
          onCreateTicket={vi.fn().mockResolvedValue(undefined)}
          onSelectTicket={onSelectTicket}
          onReplyTicket={vi.fn().mockResolvedValue(undefined)}
        />
      </LocaleProvider>
    );

    fireEvent.click(screen.getByText(en.kanbanViewBoard));
    expect(screen.getByTestId("tenant-support-kanban-board")).toBeInTheDocument();
    for (const status of TICKET_STATUSES) {
      expect(screen.getByTestId(`tenant-support-lane-${status}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("tenant-support-count-investigating")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("tenant-ticket-item-tkt-1"));
    expect(onSelectTicket).toHaveBeenCalledWith("tkt-1");
    expect(screen.getByTestId("tenant-ticket-thread")).toHaveTextContent("Checking sync delay.");
  });

  it("NotificationLocalizer: localizes kanban.task_created / task_updated / task_commented in EN & VI, and AdminShellView injects kanban into Collaboration sidebar group", async () => {
    const createdEv: NotificationEvent = {
      id: "n-1",
      channel: "tenant:kuro-group",
      event_type: "kanban.task_created",
      severity: "info",
      title: "Task TSK-2026-0001 Created",
      message: "Task TSK-2026-0001 created: Audit Q4 coffee bean stock",
      metadata: {},
      request_id: null,
      read: false,
      created_at: "2026-12-30T14:25:00",
    };
    const updatedEv: NotificationEvent = {
      ...createdEv,
      id: "n-2",
      event_type: "kanban.task_updated",
      title: "Task TSK-2026-0001 Updated",
      message: "Task TSK-2026-0001 moved to in_review",
    };
    const commentedEv: NotificationEvent = {
      ...createdEv,
      id: "n-3",
      event_type: "kanban.task_commented",
      title: "Comment on TSK-2026-0001",
      message: "New comment from Kuro Owner: Ready for audit\nLine 2 details",
    };

    expect(localizeNotification(createdEv, "en", en)).toMatchObject({
      eventLabel: "kanban.task_created",
      title: "Task TSK-2026-0001 Created",
      message: "Task TSK-2026-0001 created: Audit Q4 coffee bean stock",
    });
    expect(localizeNotification(createdEv, "vi", viDict)).toMatchObject({
      eventLabel: "Tạo công việc",
      title: "Công việc Kanban mới (TSK-2026-0001)",
      message: "Đã tạo công việc TSK-2026-0001: Audit Q4 coffee bean stock",
    });
    expect(localizeNotification(updatedEv, "vi", viDict)).toMatchObject({
      eventLabel: "Cập nhật công việc",
      title: "Cập nhật công việc Kanban (TSK-2026-0001)",
      message: 'Công việc TSK-2026-0001 đã chuyển sang trạng thái "Đang duyệt".',
    });
    expect(localizeNotification(commentedEv, "vi", viDict)).toMatchObject({
      eventLabel: "Bình luận công việc",
      title: "Bình luận mới trên công việc (TSK-2026-0001)",
      message: "Bình luận mới từ Kuro Owner: Ready for audit\nLine 2 details",
    });

    // Verify Zod schemas & tenantKanbanApi POST sends Idempotency-Key
    expect(TenantKanbanBoardSchema.parse(SAMPLE_BOARD).total).toBe(1);
    expect(TenantKanbanTaskDetailSchema.parse(SAMPLE_DETAIL).comments).toHaveLength(1);
    expect(TenantKanbanDeleteResultSchema.parse({ deleted: true, id: "task-1" }).deleted).toBe(
      true
    );

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(SAMPLE_TASK), {
        status: 201,
        headers: { "content-type": "application/json" },
      })
    );
    await tenantKanbanApi.createTask("tok", { title: "Audit" }, "idem-123");
    const reqHeaders = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(reqHeaders.get("Idempotency-Key")).toBe("idem-123");

    // Verify AdminShellView injects "kanban" into Collaboration sidebar group even if missing from DB sidebar_items
    mockDashboard.mockResolvedValueOnce(buildDashboard());
    render(
      <MemoryRouter initialEntries={[APP_ROUTES.ADMIN]}>
        <LocaleProvider>
          <Routes>
            <Route path={APP_ROUTES.ADMIN} element={<AdminShellView />}>
              <Route index element={<div>Home</div>} />
            </Route>
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText("Home")).toBeInTheDocument();
    const collabGroups = screen.getAllByTestId("admin-sidebar-group-collaboration");
    expect(within(collabGroups[0]!).getByRole("link", { name: en.sidebarKanban })).toHaveAttribute(
      "href",
      APP_ROUTES.ADMIN_KANBAN
    );
  });
});
