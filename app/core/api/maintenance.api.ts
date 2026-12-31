import { PHASE4C_DEFAULTS, PHASE4C_ENDPOINTS } from "../constants";
import {
  MaintenanceAccessRequestListSchema,
  MaintenanceAccessRequestSchema,
  MaintenanceTechnicianListSchema,
  MaintenanceTechnicianSchema,
  TraceDataResponseSchema,
  TraceLogsResponseSchema,
} from "../schemas";
import { buildQueryString, httpRequest } from "./httpClient";

export const maintenanceApi = {
  listTechnicians: (token: string) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_MAINT_TECHNICIANS, {
      token,
      schema: MaintenanceTechnicianListSchema,
    }),

  createTechnician: (
    token: string,
    payload: {
      email: string;
      full_name: string;
      password: string;
      ttl_days?: number;
      notes?: string;
    }
  ) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_MAINT_TECHNICIANS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: MaintenanceTechnicianSchema,
    }),

  updateTechnicianExpiry: (token: string, userId: string, ttlDays: number) =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_TECHNICIANS}/${encodeURIComponent(userId)}/expiry`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({ ttl_days: ttlDays }),
        schema: MaintenanceTechnicianSchema,
      }
    ),

  revokeTechnician: (token: string, userId: string) =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_TECHNICIANS}/${encodeURIComponent(userId)}/revoke`,
      {
        method: "POST",
        token,
        schema: MaintenanceTechnicianSchema,
      }
    ),

  listRequests: (token: string, params?: { status?: string; page?: number; pageSize?: number }) => {
    const qs = buildQueryString({
      status: params?.status,
      page: params?.page,
      page_size: params?.pageSize,
    });
    return httpRequest(`${PHASE4C_ENDPOINTS.ADMIN_MAINT_REQUESTS}${qs}`, {
      token,
      schema: MaintenanceAccessRequestListSchema,
    });
  },

  createRequest: (
    token: string,
    payload: { module_code: string; reason?: string; requested_duration_hours?: number }
  ) =>
    httpRequest(PHASE4C_ENDPOINTS.ADMIN_MAINT_REQUESTS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: MaintenanceAccessRequestSchema,
    }),

  approveRequest: (
    token: string,
    requestId: string,
    payload?: { duration_hours?: number; review_note?: string }
  ) =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_REQUESTS}/${encodeURIComponent(requestId)}/approve`,
      {
        method: "POST",
        token,
        body: JSON.stringify(payload ?? {}),
        schema: MaintenanceAccessRequestSchema,
      }
    ),

  rejectRequest: (token: string, requestId: string, reviewNote = "") =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_REQUESTS}/${encodeURIComponent(requestId)}/reject`,
      {
        method: "POST",
        token,
        body: JSON.stringify({ review_note: reviewNote }),
        schema: MaintenanceAccessRequestSchema,
      }
    ),

  revokeRequest: (token: string, requestId: string, reviewNote = "") =>
    httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_REQUESTS}/${encodeURIComponent(requestId)}/revoke`,
      {
        method: "POST",
        token,
        body: JSON.stringify({ review_note: reviewNote }),
        schema: MaintenanceAccessRequestSchema,
      }
    ),

  traceData: (token: string, moduleCode: string, limit: number = PHASE4C_DEFAULTS.TRACE_LIMIT) => {
    const qs = buildQueryString({ limit });
    return httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_TRACE}/${encodeURIComponent(moduleCode)}/data${qs}`,
      {
        token,
        schema: TraceDataResponseSchema,
      }
    );
  },

  traceLogs: (
    token: string,
    moduleCode: string,
    limit: number = PHASE4C_DEFAULTS.TRACE_LIMIT,
    requestId?: string
  ) => {
    const qs = buildQueryString({ limit, request_id: requestId });
    return httpRequest(
      `${PHASE4C_ENDPOINTS.ADMIN_MAINT_TRACE}/${encodeURIComponent(moduleCode)}/logs${qs}`,
      {
        token,
        schema: TraceLogsResponseSchema,
      }
    );
  },
};
