import { API_ENDPOINTS } from "../constants";
import {
  PortalBundleSchema,
  PublicBlogDetailSchema,
  PublicProductDetailSchema,
  SitemapDataSchema,
  WorkspaceUiConfigSchema,
} from "../schemas";
import { buildQueryString, httpRequest } from "./httpClient";

export const portalApi = {
  getBundle: (options: { companySlug?: string; category?: string; branchId?: string } = {}) => {
    const qs = buildQueryString({
      category: options.category,
      branch_id: options.branchId,
    });
    return httpRequest(`${API_ENDPOINTS.PORTAL}${qs}`, {
      companySlug: options.companySlug,
      schema: PortalBundleSchema,
    });
  },
  updateLayout: (token: string, payload: Record<string, unknown> & { version_lock?: number }) =>
    httpRequest(API_ENDPOINTS.ADMIN_LAYOUT, {
      method: "PUT",
      token,
      body: JSON.stringify(payload),
      schema: WorkspaceUiConfigSchema,
    }),
};

export const publicSeoApi = {
  getProduct: (sku: string, companySlug?: string) =>
    httpRequest(`${API_ENDPOINTS.PUBLIC_PRODUCTS}/${encodeURIComponent(sku)}`, {
      companySlug,
      schema: PublicProductDetailSchema,
    }),
  getBlogPost: (slug: string, companySlug?: string) =>
    httpRequest(`${API_ENDPOINTS.PUBLIC_BLOG}/${encodeURIComponent(slug)}`, {
      companySlug,
      schema: PublicBlogDetailSchema,
    }),
  getSitemapData: (companySlug?: string) =>
    httpRequest(API_ENDPOINTS.PUBLIC_SITEMAP_DATA, {
      companySlug,
      schema: SitemapDataSchema,
    }),
};
