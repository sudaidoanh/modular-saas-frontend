import { API_ENDPOINTS } from "../constants";
import { LookupAdminRecordListSchema, LookupAdminRecordSchema } from "../schemas";
import { httpRequest } from "./httpClient";

export const lookupApi = {
  createOrder: (
    payload: { record_code: string; requester_email: string },
    idempotencyKey?: string
  ) =>
    httpRequest<{
      lookup_order_id: string;
      record_code: string;
      subject_name: string;
      fee_cents: number;
      intent_id: string;
    }>(API_ENDPOINTS.PUBLIC_LOOKUP_ORDERS, {
      method: "POST",
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  listAdminRecords: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_LOOKUP_RECORDS, {
      token,
      schema: LookupAdminRecordListSchema,
    }),
  getRecordById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/${encodeURIComponent(id)}`, {
      token,
      schema: LookupAdminRecordSchema,
    }),
  createRecord: (token: string, payload: Record<string, unknown>, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_LOOKUP_RECORDS, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updateRecord: (
    token: string,
    id: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteRecord: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/${id}`, { method: "DELETE", token }),
};
