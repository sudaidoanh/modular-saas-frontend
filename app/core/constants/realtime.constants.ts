export const REALTIME_API_ENDPOINTS = {
  PLATFORM_NOTIFICATIONS: "/api/platform/notifications",
  PLATFORM_NOTIFICATIONS_READ_ALL: "/api/platform/notifications/read-all",
  PLATFORM_OUTBOX_QUEUES: "/api/platform/ops/outbox-queues",
  ADMIN_NOTIFICATIONS: "/api/admin/notifications",
  ADMIN_NOTIFICATIONS_READ_ALL: "/api/admin/notifications/read-all",
  ADMIN_OUTBOX_QUEUE_STATUS: "/api/admin/audit/outbox/queue-status",
  ADMIN_OUTBOX_DISPATCH: "/api/admin/audit/outbox/dispatch",
  WS_PLATFORM: "/api/ws/platform",
  WS_TENANT_BASE: "/api/ws/tenant",
} as const;

export const WS_CLOSE_CODES = {
  UNAUTHORIZED: 4401,
  FORBIDDEN: 4403,
} as const;

export const REALTIME_LIMITS = {
  MAX_NOTIFICATIONS: 50,
  MAX_TOASTS: 5,
  TOAST_TTL_MS: 5000,
  RECONNECT_DELAYS_MS: [2000, 5000, 10000] as const,
} as const;

export const HTTP_ERROR_EVENT = "msb:http-error" as const;

export const REQUEST_ID_HEADER = "X-Request-ID" as const;

export const REQUEST_ID_QUERY_PARAM = "request_id" as const;
