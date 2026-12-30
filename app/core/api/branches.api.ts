import { API_ENDPOINTS } from "../constants";
import { BranchListSchema, BranchSchema, type TranslationsMap } from "../schemas";
import { httpRequest, httpRequestPaged } from "./httpClient";

export const branchesApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, { token, schema: BranchListSchema }),
  listPaginated: (token: string, params?: { q?: string; page?: number; pageSize?: number }) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_BRANCHES,
      token,
      { q: params?.q, page: params?.page, page_size: params?.pageSize },
      BranchListSchema
    ),
  getById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BRANCHES}/${id}`, { token, schema: BranchSchema }),
  create: (
    token: string,
    payload: {
      code: string;
      name: string;
      city: string;
      address: string;
      manager_name: string;
      description?: string;
      translations?: TranslationsMap;
    },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  update: (
    token: string,
    branchId: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BRANCHES}/${branchId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  archive: (token: string, branchId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BRANCHES}/${branchId}`, {
      method: "DELETE",
      token,
    }),
};
