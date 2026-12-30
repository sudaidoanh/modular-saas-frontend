import { API_ENDPOINTS } from "../constants";
import {
  LoginResponseSchema,
  TeamMemberListSchema,
  TeamMemberSchema,
  UserInfoSchema,
} from "../schemas";
import { httpRequest } from "./httpClient";

export const authApi = {
  login: (email: string, password: string) =>
    httpRequest(API_ENDPOINTS.AUTH_LOGIN, {
      method: "POST",
      body: JSON.stringify({ email, password }),
      schema: LoginResponseSchema,
    }),
  me: (token: string) => httpRequest(API_ENDPOINTS.AUTH_ME, { token, schema: UserInfoSchema }),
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
