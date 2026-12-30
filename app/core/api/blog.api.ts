import { API_ENDPOINTS } from "../constants";
import { BlogPostListSchema } from "../schemas";
import { httpRequest } from "./httpClient";

export const blogApi = {
  listAdmin: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, { token, schema: BlogPostListSchema }),
  createPost: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  updatePost: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deletePost: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, { method: "DELETE", token }),
};
