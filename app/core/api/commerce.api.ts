import { API_ENDPOINTS } from "../constants";
import {
  CategoryListSchema,
  OrderListSchema,
  OrderRefundListSchema,
  ProductListSchema,
} from "../schemas";
import { httpRequest, httpRequestPaged } from "./httpClient";

export const commerceApi = {
  listCategories: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, { token, schema: CategoryListSchema }),
  createCategory: (token: string, payload: { name: string; slug: string }) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  updateCategory: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteCategory: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, { method: "DELETE", token }),
  listProducts: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, { token, schema: ProductListSchema }),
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
  createProduct: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  updateProduct: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_PRODUCTS}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteProduct: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_PRODUCTS}/${id}`, { method: "DELETE", token }),
  createOrder: (payload: {
    branch_id?: string;
    customer_name: string;
    customer_email: string;
    items: Array<{ product_id: string; quantity: number }>;
  }) =>
    httpRequest<{
      order_id: string;
      order_number: string;
      intent_id: string;
      total_cents: number;
      customer_email: string;
    }>(API_ENDPOINTS.STOREFRONT_ORDERS, { method: "POST", body: JSON.stringify(payload) }),
  listOrders: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ORDERS, { token, schema: OrderListSchema }),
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
  updateOrderStatus: (token: string, orderId: string, status: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
  refundOrder: (
    token: string,
    orderId: string,
    payload: { amount_cents: number; reason: string; restock_items: boolean }
  ) =>
    httpRequest<Record<string, unknown>>(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/refund`, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  listOrderRefunds: (token: string, orderId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/refunds`, {
      token,
      schema: OrderRefundListSchema,
    }),
};
