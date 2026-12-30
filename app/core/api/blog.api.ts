import { API_ENDPOINTS } from "../constants";
import { BlogPostListSchema, BlogPostSchema, PublicBlogDetailSchema } from "../schemas";
import { buildQueryString, httpRequest, httpRequestPaged } from "./httpClient";

export const blogApi = {
  listAdmin: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, { token, schema: BlogPostListSchema }),
  listAdminPaginated: (token: string, params?: { q?: string; page?: number; pageSize?: number }) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_BLOG,
      token,
      { q: params?.q, page: params?.page, page_size: params?.pageSize },
      BlogPostListSchema
    ),
  listPublicPaginated: (
    companySlug?: string,
    params?: { q?: string; lang?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.PUBLIC_BLOG,
      null,
      {
        q: params?.q,
        lang: params?.lang,
        page: params?.page,
        page_size: params?.pageSize,
      },
      BlogPostListSchema,
      companySlug
    ),
  publicPostDetail: (companySlug: string | undefined, slug: string, lang?: string) =>
    httpRequest(
      `${API_ENDPOINTS.PUBLIC_BLOG}/${encodeURIComponent(slug)}${buildQueryString({ lang })}`,
      { companySlug, schema: PublicBlogDetailSchema }
    ),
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
