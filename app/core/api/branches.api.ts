import { API_ENDPOINTS } from "../constants";
import { BranchListSchema } from "../schemas";
import { httpRequest } from "./httpClient";

export const branchesApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, { token, schema: BranchListSchema }),
  create: (
    token: string,
    payload: { code: string; name: string; city: string; address: string; manager_name: string }
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  update: (token: string, branchId: string, payload: Record<string, unknown>) =>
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
