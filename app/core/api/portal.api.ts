import { API_ENDPOINTS } from "../constants";
import {
  LogoUploadResponseSchema,
  PortalBundleSchema,
  PublicBlogDetailSchema,
  PublicCustomPageSchema,
  PublicProductDetailSchema,
  SitemapDataSchema,
  WorkspaceUiConfigSchema,
} from "../schemas";
import { buildQueryString, httpRequest } from "./httpClient";

export const portalApi = {
  getBundle: (
    options: { companySlug?: string; category?: string; branchId?: string; lang?: string } = {}
  ) => {
    const qs = buildQueryString({
      category: options.category,
      branch_id: options.branchId,
      lang: options.lang,
    });
    return httpRequest(`${API_ENDPOINTS.PORTAL}${qs}`, {
      companySlug: options.companySlug,
      schema: PortalBundleSchema,
    });
  },
  publicPortal: (companySlug?: string, lang?: string) => {
    const qs = buildQueryString({ lang });
    return httpRequest(`${API_ENDPOINTS.PORTAL}${qs}`, {
      companySlug,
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
  uploadLogo: (token: string, file: File | Blob, filename?: string) => {
    const formData = new FormData();
    if (filename) {
      formData.append("file", file, filename);
    } else {
      formData.append("file", file);
    }
    return httpRequest(API_ENDPOINTS.ADMIN_WORKSPACE_LOGO, {
      method: "POST",
      token,
      body: formData,
      schema: LogoUploadResponseSchema,
    });
  },
};

export const publicSeoApi = {
  getProduct: (sku: string, companySlug?: string, lang?: string) => {
    const qs = buildQueryString({ lang });
    return httpRequest(`${API_ENDPOINTS.PUBLIC_PRODUCTS}/${encodeURIComponent(sku)}${qs}`, {
      companySlug,
      schema: PublicProductDetailSchema,
    });
  },
  getBlogPost: (slug: string, companySlug?: string, lang?: string) => {
    const qs = buildQueryString({ lang });
    return httpRequest(`${API_ENDPOINTS.PUBLIC_BLOG}/${encodeURIComponent(slug)}${qs}`, {
      companySlug,
      schema: PublicBlogDetailSchema,
    });
  },
  getCustomPage: (slug: string, companySlug?: string, lang?: string) => {
    const qs = buildQueryString({ lang });
    return httpRequest(`${API_ENDPOINTS.PUBLIC_PAGES}/${encodeURIComponent(slug)}${qs}`, {
      companySlug,
      schema: PublicCustomPageSchema,
    });
  },
  getSitemapData: (companySlug?: string) =>
    httpRequest(API_ENDPOINTS.PUBLIC_SITEMAP_DATA, {
      companySlug,
      schema: SitemapDataSchema,
    }),
};
