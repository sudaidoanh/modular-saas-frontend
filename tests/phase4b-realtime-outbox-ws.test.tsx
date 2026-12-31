import { act, fireEvent, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithMantine as render } from "./testUtils";
import { LocaleProvider } from "~/core/i18n/LocaleContext";
import { useNotificationSocket } from "~/core/realtime/useNotificationSocket";
import {
  NotificationEventSchema,
  NotificationMarkReadResponseSchema,
  OutboxDispatchResponseSchema,
  OutboxQueueMetricsSchema,
  type NotificationEvent,
  type OutboxQueueMetrics,
  type PlatformOverview,
} from "~/core/schemas";
import { LiveToastStack } from "~/core/ui/LiveToastStack";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { OutboxQueueTelemetryCard } from "~/domains/audit/OutboxQueueTelemetryCard";
import { PlatformOpsPanel } from "~/domains/platform/PlatformOpsPanel";

const mockListPlatformNotifications = vi.fn();
const mockMarkPlatformNotificationsRead = vi.fn();
const mockListTenantNotifications = vi.fn();
const mockMarkTenantNotificationsRead = vi.fn();

vi.mock("~/core/api/domainApis", async () => {
  const actual =
    await vi.importActual<typeof import("~/core/api/domainApis")>("~/core/api/domainApis");
  return {
    ...actual,
    realtimeApi: {
      ...actual.realtimeApi,
      listPlatformNotifications: (...args: unknown[]) => mockListPlatformNotifications(...args),
      markPlatformNotificationsRead: (...args: unknown[]) =>
        mockMarkPlatformNotificationsRead(...args),
      listTenantNotifications: (...args: unknown[]) => mockListTenantNotifications(...args),
      markTenantNotificationsRead: (...args: unknown[]) => mockMarkTenantNotificationsRead(...args),
    },
  };
});

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  closed = false;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  close() {
    this.closed = true;
  }

  emitOpen() {
    this.onopen?.(new Event("open"));
  }

  emitMessage(data: unknown) {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(data) }));
  }

  emitClose(code = 1006) {
    this.onclose?.({ code } as CloseEvent);
  }
}

const SAMPLE_NOTIF_1: NotificationEvent = {
  id: "notif-1",
  channel: "platform",
  event_type: "company.provisioned",
  severity: "success",
  title: "Company Provisioned",
  message: "Schema company_kuro_group is ready.",
  metadata: { slug: "kuro-group" },
  request_id: null,
  read: false,
  created_at: "2026-12-30T10:00:00Z",
};

const SAMPLE_NOTIF_2: NotificationEvent = {
  id: "notif-2",
  channel: "tenant:kuro-group",
  event_type: "outbox.scale_up",
  severity: "warning",
  title: "Outbox Queue Scaled Up",
  message: "Active partitions increased to 2 under burst load.",
  metadata: { active_queues: 2 },
  request_id: null,
  read: false,
  created_at: "2026-12-30T10:05:00Z",
};

const SAMPLE_QUEUE_METRICS: OutboxQueueMetrics = {
  running: true,
  auto_dispatch_enabled: true,
  active_queues: 2,
  min_queues: 1,
  max_queues: 8,
  total_depth: 5,
  total_dispatched: 42,
  total_relayed: 39,
  total_failed: 1,
  total_dead_lettered: 0,
  scale_up_count: 2,
  scale_down_count: 1,
  avg_latency_ms: 14.25,
  queues: [
    { queue_id: "queue-0", depth: 2, processed: 24, busy: true },
    { queue_id: "queue-1", depth: 3, processed: 15, busy: false },
  ],
  recent_scale_events: [
    {
      action: "scale_up",
      active_queues: 2,
      reason: "depth_threshold_exceeded",
      depth: 8,
      avg_latency_ms: 18.4,
      timestamp: "2026-12-30T10:04:12Z",
    },
  ],
  connections: {
    platform_connections: 2,
    tenant_connections: 7,
  },
};

describe("Phase 4B: Real-Time WebSocket Notifications & Dynamic Outbox Queue Telemetry", () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    vi.clearAllMocks();
    MockWebSocket.instances = [];
    globalThis.WebSocket = MockWebSocket as unknown as typeof WebSocket;
    mockListPlatformNotifications.mockResolvedValue({ unread_count: 0, notifications: [] });
    mockMarkPlatformNotificationsRead.mockResolvedValue({ marked_read: 1 });
    mockListTenantNotifications.mockResolvedValue({ unread_count: 0, notifications: [] });
    mockMarkTenantNotificationsRead.mockResolvedValue({ marked_read: 1 });
  });

  afterEach(() => {
    globalThis.WebSocket = originalWebSocket;
    vi.useRealTimers();
  });

  it("connects useNotificationSocket to /api/ws/platform, handles connected snapshot, live push, toast auto-dismiss, and markAllRead", async () => {
    vi.useFakeTimers();

    const { result, unmount } = renderHook(() =>
      useNotificationSocket({
        realm: "platform",
        token: "platform-jwt-123",
        enabled: true,
      })
    );

    expect(MockWebSocket.instances).toHaveLength(1);
    const ws = MockWebSocket.instances[0];
    expect(ws.url).toBe("ws://localhost:8000/api/ws/platform?token=platform-jwt-123");
    expect(mockListPlatformNotifications).toHaveBeenCalledWith("platform-jwt-123");

    act(() => {
      ws.emitMessage({
        type: "connected",
        unread_count: 1,
        notifications: [SAMPLE_NOTIF_1],
      });
    });

    expect(result.current.connected).toBe(true);
    expect(result.current.unreadCount).toBe(1);
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.notifications[0].id).toBe("notif-1");

    const livePush: NotificationEvent = {
      ...SAMPLE_NOTIF_2,
      channel: "platform",
    };

    act(() => {
      ws.emitMessage({
        type: "notification",
        unread_count: 2,
        notification: livePush,
      });
    });

    expect(result.current.unreadCount).toBe(2);
    expect(result.current.notifications[0].id).toBe("notif-2");
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].id).toBe("notif-2");

    // Toast auto-dismisses after 5 seconds
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.toasts).toHaveLength(0);

    // markAllRead calls REST endpoint and zeroes unread count
    await act(async () => {
      await result.current.markAllRead();
    });
    expect(mockMarkPlatformNotificationsRead).toHaveBeenCalledWith("platform-jwt-123");
    expect(result.current.unreadCount).toBe(0);
    expect(result.current.notifications.every((n) => n.read)).toBe(true);

    unmount();
    expect(ws.closed).toBe(true);
  });

  it("connects useNotificationSocket to /api/ws/tenant/kuro-group, reconnects on network drop, and stops reconnecting on 4403 auth rejection", () => {
    vi.useFakeTimers();

    const { result, unmount } = renderHook(() =>
      useNotificationSocket({
        realm: "tenant",
        companySlug: "kuro-group",
        token: "tenant-jwt-xyz",
        enabled: true,
      })
    );

    expect(MockWebSocket.instances).toHaveLength(1);
    expect(MockWebSocket.instances[0].url).toBe(
      "ws://localhost:8000/api/ws/tenant/kuro-group?token=tenant-jwt-xyz"
    );
    expect(mockListTenantNotifications).toHaveBeenCalledWith("tenant-jwt-xyz");

    // Unexpected close triggers backoff reconnect after 2s
    act(() => {
      MockWebSocket.instances[0].emitClose(1006);
    });
    expect(result.current.connected).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(MockWebSocket.instances).toHaveLength(2);

    // 4403 auth rejection must NOT schedule another reconnect
    act(() => {
      MockWebSocket.instances[1].emitClose(4403);
    });
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(MockWebSocket.instances).toHaveLength(2);

    unmount();
  });

  it("renders NotificationBell live dot, unread badge, popover items, and mark-all-read action", async () => {
    const onMarkAllRead = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <LocaleProvider>
        <NotificationBell
          connected={true}
          notifications={[SAMPLE_NOTIF_1, SAMPLE_NOTIF_2]}
          unreadCount={2}
          onMarkAllRead={onMarkAllRead}
        />
      </LocaleProvider>
    );

    const bellBtn = screen.getByTestId("notification-bell-btn");
    expect(bellBtn).toHaveAttribute("aria-label", "Notifications (Live, 2)");
    expect(screen.getByTestId("ws-status-dot").className).toContain("bg-emerald-500");
    expect(screen.getByTestId("notification-unread-badge")).toHaveTextContent("2");

    fireEvent.click(bellBtn);
    const popover = screen.getByTestId("notification-popover");
    expect(popover).toBeInTheDocument();
    expect(popover.className).not.toContain("fixed");
    expect(popover.style.maxWidth).toBe("calc(100vw - 2rem)");
    expect(popover).toHaveTextContent("Live");
    expect(popover).toHaveTextContent("Company Provisioned");
    expect(popover).toHaveTextContent("company.provisioned");
    expect(popover).toHaveTextContent("Outbox Queue Scaled Up");
    expect(popover).toHaveTextContent("outbox.scale_up");

    fireEvent.click(screen.getByTestId("notification-mark-read-btn"));
    await waitFor(() => {
      expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    });

    // Offline state shows amber dot and empty message when no items
    rerender(
      <LocaleProvider>
        <NotificationBell
          connected={false}
          notifications={[]}
          unreadCount={0}
          onMarkAllRead={onMarkAllRead}
        />
      </LocaleProvider>
    );
    expect(screen.getByTestId("ws-status-dot").className).toContain("bg-amber-400");
    expect(screen.queryByTestId("notification-unread-badge")).not.toBeInTheDocument();
    expect(screen.getByTestId("notification-popover")).toHaveTextContent("No notifications yet.");
  });

  it("renders LiveToastStack notifications and fires onDismiss when close button is clicked", () => {
    const onDismiss = vi.fn();

    render(
      <LocaleProvider>
        <LiveToastStack toasts={[SAMPLE_NOTIF_2]} onDismiss={onDismiss} />
      </LocaleProvider>
    );

    expect(screen.getByTestId("live-toast-stack")).toBeInTheDocument();
    expect(screen.getByTestId("live-toast-notif-2")).toHaveTextContent("Outbox Queue Scaled Up");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(onDismiss).toHaveBeenCalledWith("notif-2");
  });

  it("renders OutboxQueueTelemetryCard partitions, scale-up events, and triggers dispatch callback", () => {
    const onDispatchQueue = vi.fn();

    render(
      <LocaleProvider>
        <OutboxQueueTelemetryCard
          metrics={SAMPLE_QUEUE_METRICS}
          dispatchBusy={false}
          onDispatchQueue={onDispatchQueue}
        />
      </LocaleProvider>
    );

    const card = screen.getByTestId("outbox-queue-telemetry");
    expect(card).toHaveTextContent("2 / 8");
    expect(card).toHaveTextContent("+2 / -1");
    expect(card).toHaveTextContent("14.3 ms");

    expect(screen.getByTestId("outbox-partition-queue-0")).toHaveTextContent("queue-0");
    expect(screen.getByTestId("outbox-partition-queue-0")).toHaveTextContent("24");
    expect(screen.getByTestId("outbox-partition-queue-1")).toHaveTextContent("queue-1");
    expect(screen.getByTestId("outbox-partition-queue-1")).toHaveTextContent("15");
    expect(screen.getByTestId("outbox-scale-event-0")).toHaveTextContent(
      "depth_threshold_exceeded"
    );

    fireEvent.click(screen.getByTestId("outbox-dispatch-btn"));
    expect(onDispatchQueue).toHaveBeenCalledTimes(1);
  });

  it("renders aggregate Dynamic Outbox Queue Health card in PlatformOpsPanel with WS connection counts", () => {
    const overview: PlatformOverview = {
      cloud_provider: "local",
      plans: [],
      companies: [],
      revenue: {
        subscription_mrr_cents: 0,
        commission_collected_cents: 0,
        commission_outstanding_cents: 0,
        invoices: [],
      },
    };

    render(
      <LocaleProvider>
        <PlatformOpsPanel
          overview={overview}
          migrations={null}
          outboxQueues={SAMPLE_QUEUE_METRICS}
          busy={false}
          onRunPendingMigrations={vi.fn().mockResolvedValue(undefined)}
        />
      </LocaleProvider>
    );

    const card = screen.getByTestId("platform-outbox-queues-card");
    expect(card).toHaveTextContent("2 / 8");
    expect(card).toHaveTextContent("39");
    expect(card).toHaveTextContent("platform: 2");
    expect(card).toHaveTextContent("tenant: 7");
  });

  it("parses realtime Zod schemas and falls back unknown severity to info", () => {
    const parsedNotif = NotificationEventSchema.parse({
      id: "n-fallback",
      channel: "platform",
      event_type: "ops.ping",
      severity: "unknown_level",
      title: "Ping",
      message: "Test",
      created_at: "2026-12-30T10:00:00Z",
    });
    expect(parsedNotif.severity).toBe("info");
    expect(parsedNotif.read).toBe(false);
    expect(parsedNotif.metadata).toEqual({});

    const parsedMarkRead = NotificationMarkReadResponseSchema.parse({ marked_read: 3 });
    expect(parsedMarkRead.marked_read).toBe(3);

    const parsedMetrics = OutboxQueueMetricsSchema.parse(SAMPLE_QUEUE_METRICS);
    expect(parsedMetrics.active_queues).toBe(2);

    const parsedDispatch = OutboxDispatchResponseSchema.parse({
      dispatched_count: 4,
      queue_metrics: SAMPLE_QUEUE_METRICS,
    });
    expect(parsedDispatch.dispatched_count).toBe(4);
  });

  it("clears stale notifications on token/slug change, ignores invalid WS frames, and prevents stale REST from overwriting WS snapshot", async () => {
    let resolveRest!: (val: { unread_count: number; notifications: NotificationEvent[] }) => void;
    mockListTenantNotifications.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRest = resolve;
        })
    );

    const { result, rerender, unmount } = renderHook(
      ({ slug, token, enabled }: { slug: string; token: string | null; enabled: boolean }) =>
        useNotificationSocket({ realm: "tenant", companySlug: slug, token, enabled }),
      { initialProps: { slug: "kuro-group", token: "tok-1", enabled: true } }
    );

    const ws1 = MockWebSocket.instances[0];
    act(() => {
      // Malformed / invalid frames must be ignored safely
      ws1.emitMessage(null);
      ws1.emitMessage({ type: "notification", notification: { title: "missing id" } });
      // Valid WS snapshot arrives before initial REST resolves
      ws1.emitMessage({
        type: "connected",
        unread_count: 1,
        notifications: [SAMPLE_NOTIF_2],
      });
    });

    expect(result.current.notifications.map((n) => n.id)).toEqual(["notif-2"]);
    expect(result.current.unreadCount).toBe(1);

    // Late REST response must NOT overwrite the newer WS snapshot
    await act(async () => {
      resolveRest({ unread_count: 0, notifications: [] });
      await Promise.resolve();
    });
    expect(result.current.notifications.map((n) => n.id)).toEqual(["notif-2"]);
    expect(result.current.unreadCount).toBe(1);

    // Switching tenant slug or disabling immediately clears stale state
    rerender({ slug: "volt-labs", token: "tok-2", enabled: false });
    expect(result.current.notifications).toEqual([]);
    expect(result.current.unreadCount).toBe(0);
    expect(result.current.toasts).toEqual([]);
    expect(result.current.connected).toBe(false);

    // markAllRead is a no-op while disabled
    await act(async () => {
      await result.current.markAllRead();
    });
    expect(mockMarkTenantNotificationsRead).not.toHaveBeenCalled();

    unmount();
  });
});
