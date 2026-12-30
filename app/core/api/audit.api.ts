import { API_ENDPOINTS } from "../constants";
import { AuditLogListSchema, OutboxEventListSchema, OutboxRelayResponseSchema } from "../schemas";
import { httpRequest, httpRequestPaged } from "./httpClient";

export const auditApi = {
  listLogsPaged: (
    token: string,
    params?: { q?: string; action?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_AUDIT_LOGS,
      token,
      {
        q: params?.q,
        action: params?.action,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      AuditLogListSchema
    ),
  listOutbox: (token: string, params?: { status?: string; page?: number; pageSize?: number }) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_AUDIT_OUTBOX,
      token,
      {
        status: params?.status,
        page: params?.page,
        page_size: params?.pageSize,
      },
      OutboxEventListSchema
    ),
  relayOutbox: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_AUDIT_OUTBOX_RELAY, {
      method: "POST",
      token,
      schema: OutboxRelayResponseSchema,
    }),
};
