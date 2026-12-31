import { API_ENDPOINTS } from "../constants";
import {
  LoginResponseSchema,
  TeamMemberListSchema,
  TeamMemberSchema,
  UserInfoSchema,
} from "../schemas";
import { httpRequest, httpRequestPaged } from "./httpClient";

export const authApi = {
  login: (email: string, password: string, realm?: "platform" | "tenant") =>
    httpRequest(API_ENDPOINTS.AUTH_LOGIN, {
      method: "POST",
      headers: realm ? { "X-Auth-Realm": realm } : undefined,
      body: JSON.stringify({ email, password }),
      schema: LoginResponseSchema,
      suppressAuthRedirect: true,
    }),
  me: (token: string) =>
    httpRequest(API_ENDPOINTS.AUTH_ME, {
      token,
      schema: UserInfoSchema,
      suppressGlobalError: true,
    }),
  changePassword: (token: string, payload: { current_password: string; new_password: string }) =>
    httpRequest<Record<string, unknown>>(API_ENDPOINTS.AUTH_CHANGE_PASSWORD, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const teamApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_TEAM, { token, schema: TeamMemberListSchema }),
  listPaginated: (
    token: string,
    params?: { q?: string; role?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_TEAM,
      token,
      {
        q: params?.q,
        role: params?.role,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      TeamMemberListSchema
    ),
  getById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_TEAM}/${id}`, { token, schema: TeamMemberSchema }),
  invite: (
    token: string,
    payload: {
      email: string;
      full_name: string;
      password: string;
      role: string;
      branch_id?: string | null;
    },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_TEAM, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  update: (
    token: string,
    userId: string,
    payload: { role?: string; branch_id?: string | null; clear_branch_scope?: boolean }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_TEAM}/${userId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  remove: (token: string, userId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_TEAM}/${userId}`, {
      method: "DELETE",
      token,
    }),
};
