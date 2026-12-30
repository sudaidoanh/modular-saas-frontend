import { API_ENDPOINTS } from "../constants";
import { BlogPostListSchema, BlogPostSchema } from "../schemas";
import { httpRequest } from "./httpClient";

export const blogApi = {
  listAdmin: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, { token, schema: BlogPostListSchema }),
  getPostById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, { token, schema: BlogPostSchema }),
  createPost: (token: string, payload: Record<string, unknown>, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updatePost: (
    token: string,
    id: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deletePost: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, { method: "DELETE", token }),
};
