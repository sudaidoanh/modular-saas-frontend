import { API_ENDPOINTS } from "../constants";
import {
  CategoryListSchema,
  CategorySchema,
  OrderDetailSchema,
  OrderListSchema,
  OrderRefundListSchema,
  ProductListSchema,
  ProductSchema,
  PublicProductDetailSchema,
  type TranslationsMap,
} from "../schemas";
import { buildQueryString, httpRequest, httpRequestPaged } from "./httpClient";

export const commerceApi = {
  listCategories: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, { token, schema: CategoryListSchema }),
  listCategoriesPaginated: (
    token: string,
    params?: { q?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_CATEGORIES,
      token,
      { q: params?.q, page: params?.page, page_size: params?.pageSize },
      CategoryListSchema
    ),
  getCategoryById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, { token, schema: CategorySchema }),
  createCategory: (
    token: string,
    payload: {
      name: string;
      slug: string;
      description?: string;
      icon?: string;
      sort_order?: number;
      is_visible?: boolean;
      translations?: TranslationsMap;
    },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updateCategory: (
    token: string,
    id: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteCategory: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, { method: "DELETE", token }),
  listProducts: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, { token, schema: ProductListSchema }),
  getProductById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_PRODUCTS}/${id}`, { token, schema: ProductSchema }),
  listProductsPaged: (
    token: string,
    params?: { q?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_PRODUCTS,
      token,
      {
        q: params?.q,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      ProductListSchema
    ),
  createProduct: (token: string, payload: Record<string, unknown>, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updateProduct: (
    token: string,
    id: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_PRODUCTS}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteProduct: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_PRODUCTS}/${id}`, { method: "DELETE", token }),
  createOrder: (
    payload: {
      branch_id?: string;
      customer_name: string;
      customer_email: string;
      items: Array<{ product_id: string; quantity: number }>;
    },
    idempotencyKey?: string
  ) =>
    httpRequest<{
      order_id: string;
      order_number: string;
      intent_id: string;
      total_cents: number;
      customer_email: string;
    }>(API_ENDPOINTS.STOREFRONT_ORDERS, {
      method: "POST",
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  listOrders: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ORDERS, { token, schema: OrderListSchema }),
  getOrderById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${id}`, { token, schema: OrderDetailSchema }),
  listOrdersPaged: (
    token: string,
    params?: { q?: string; status?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_ORDERS,
      token,
      {
        q: params?.q,
        status: params?.status,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      OrderListSchema
    ),
  updateOrderStatus: (token: string, orderId: string, status: string, versionLock?: number) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify(
        versionLock !== undefined ? { status, version_lock: versionLock } : { status }
      ),
    }),
  refundOrder: (
    token: string,
    orderId: string,
    payload: { amount_cents: number; reason: string; restock_items: boolean },
    idempotencyKey?: string
  ) =>
    httpRequest<Record<string, unknown>>(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/refund`, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  listOrderRefunds: (token: string, orderId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/refunds`, {
      token,
      schema: OrderRefundListSchema,
    }),
  publicCatalog: (
    companySlug?: string,
    params?: {
      q?: string;
      category?: string;
      branchId?: string;
      lang?: string;
      page?: number;
      pageSize?: number;
    }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.PUBLIC_PRODUCTS,
      null,
      {
        q: params?.q,
        category: params?.category,
        branch_id: params?.branchId,
        lang: params?.lang,
        page: params?.page,
        page_size: params?.pageSize,
      },
      ProductListSchema,
      companySlug
    ),
  publicProductDetail: (companySlug: string | undefined, sku: string, lang?: string) =>
    httpRequest(
      `${API_ENDPOINTS.PUBLIC_PRODUCTS}/${encodeURIComponent(sku)}${buildQueryString({ lang })}`,
      { companySlug, schema: PublicProductDetailSchema }
    ),
};
