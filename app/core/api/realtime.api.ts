import { API_ENDPOINTS } from "../constants";
import {
  NotificationListResponseSchema,
  NotificationMarkReadResponseSchema,
  OutboxDispatchResponseSchema,
  OutboxQueueMetricsSchema,
} from "../schemas";
import { httpRequest } from "./httpClient";

export const realtimeApi = {
  listPlatformNotifications: (token: string) =>
    httpRequest(API_ENDPOINTS.PLATFORM_NOTIFICATIONS, {
      token,
      schema: NotificationListResponseSchema,
    }),
  markPlatformNotificationsRead: (token: string) =>
    httpRequest(API_ENDPOINTS.PLATFORM_NOTIFICATIONS_READ_ALL, {
      method: "POST",
      token,
      schema: NotificationMarkReadResponseSchema,
    }),
  platformOutboxQueues: (token: string) =>
    httpRequest(API_ENDPOINTS.PLATFORM_OUTBOX_QUEUES, {
      token,
      schema: OutboxQueueMetricsSchema,
    }),
  listTenantNotifications: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_NOTIFICATIONS, {
      token,
      schema: NotificationListResponseSchema,
    }),
  markTenantNotificationsRead: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_NOTIFICATIONS_READ_ALL, {
      method: "POST",
      token,
      schema: NotificationMarkReadResponseSchema,
    }),
  tenantOutboxQueueStatus: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_OUTBOX_QUEUE_STATUS, {
      token,
      schema: OutboxQueueMetricsSchema,
    }),
  dispatchTenantOutbox: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_OUTBOX_DISPATCH, {
      method: "POST",
      token,
      schema: OutboxDispatchResponseSchema,
    }),
};
