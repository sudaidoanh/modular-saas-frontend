import { z } from "zod";
import { API_ENDPOINTS } from "../constants";
import {
  BlogPostSchema,
  BranchSchema,
  CategorySchema,
  CommissionInvoiceSchema,
  CompanyBillingSchema,
  DashboardResponseSchema,
  DirectoryResponseSchema,
  EmployeeSchema,
  IsolationProofSchema,
  JobsResponseSchema,
  LoginResponseSchema,
  OrderSchema,
  PlatformOverviewSchema,
  PortalBundleSchema,
  ProductSchema,
  TrialBalanceSchema,
  UserInfoSchema,
  WorkspaceUiConfigSchema,
} from "../schemas";
import { getApiBase, httpRequest } from "./httpClient";

export const authApi = {
  login: (email: string, password: string) =>
    httpRequest(API_ENDPOINTS.AUTH_LOGIN, {
      method: "POST",
      body: JSON.stringify({ email, password }),
      schema: LoginResponseSchema,
    }),
  me: (token: string) => httpRequest(API_ENDPOINTS.AUTH_ME, { token, schema: UserInfoSchema }),
};

export const platformApi = {
  directory: () => httpRequest(API_ENDPOINTS.DIRECTORY, { schema: DirectoryResponseSchema }),
  overview: (token: string) =>
    httpRequest(API_ENDPOINTS.PLATFORM_OVERVIEW, { token, schema: PlatformOverviewSchema }),
  provisionCompany: (
    token: string,
    payload: {
      slug: string;
      name: string;
      industry: string;
      owner_email: string;
      plan_code: string;
    }
  ) =>
    httpRequest(API_ENDPOINTS.PLATFORM_COMPANIES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  closeMonthAll: (token: string, billingMonth?: string) =>
    httpRequest<{ issued_count: number; invoices: unknown[] }>(API_ENDPOINTS.PLATFORM_CLOSE_MONTH, {
      method: "POST",
      token,
      body: JSON.stringify({ billing_month: billingMonth || null }),
    }),
};

export const billingApi = {
  overview: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BILLING, { token, schema: CompanyBillingSchema }),
  closeMonth: (token: string, billingMonth?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BILLING_CLOSE, {
      method: "POST",
      token,
      body: JSON.stringify({ billing_month: billingMonth || null }),
      schema: CommissionInvoiceSchema,
    }),
  payInvoice: (token: string, invoiceId: string) =>
    httpRequest<Record<string, unknown>>(
      `${API_ENDPOINTS.ADMIN_BILLING_INVOICES}/${invoiceId}/pay`,
      { method: "POST", token }
    ),
};

export const branchesApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, { token, schema: z.array(BranchSchema) }),
  create: (
    token: string,
    payload: { code: string; name: string; city: string; address: string; manager_name: string }
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_BRANCHES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const portalApi = {
  getBundle: (options: { companySlug?: string; category?: string; branchId?: string } = {}) => {
    const params = new URLSearchParams();
    if (options.category) params.set("category", options.category);
    if (options.branchId) params.set("branch_id", options.branchId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return httpRequest(`${API_ENDPOINTS.PORTAL}${qs}`, {
      companySlug: options.companySlug,
      schema: PortalBundleSchema,
    });
  },
  updateLayout: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_LAYOUT, {
      method: "PUT",
      token,
      body: JSON.stringify(payload),
      schema: WorkspaceUiConfigSchema,
    }),
};

export const commerceApi = {
  listCategories: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, { token, schema: z.array(CategorySchema) }),
  createCategory: (token: string, payload: { name: string; slug: string }) =>
    httpRequest(API_ENDPOINTS.ADMIN_CATEGORIES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  deleteCategory: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, { method: "DELETE", token }),
  listProducts: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, { token, schema: z.array(ProductSchema) }),
  createProduct: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, {
      method: "POST",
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
    httpRequest(API_ENDPOINTS.ADMIN_ORDERS, { token, schema: z.array(OrderSchema) }),
  updateOrderStatus: (token: string, orderId: string, status: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ORDERS}/${orderId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
};

export const paymentsApi = {
  simulateWebhook: (payload: {
    flow_type: "order" | "commission_invoice" | "subscription" | "lookup";
    reference_id: string;
    intent_id: string;
    event_type: "payment.succeeded" | "payment.failed" | "payment.refunded";
    idempotency_key: string;
    plan_code?: string;
  }) =>
    httpRequest<Record<string, unknown>>(API_ENDPOINTS.PAYMENTS_SIMULATE, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const accountingApi = {
  trialBalance: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_TB, { token, schema: TrialBalanceSchema }),
  postManualJournal: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_JOURNALS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const hrmApi = {
  listEmployees: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_EMPLOYEES, { token, schema: z.array(EmployeeSchema) }),
  createEmployee: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_EMPLOYEES, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const lookupApi = {
  createOrder: (payload: { record_code: string; requester_email: string }) =>
    httpRequest<{
      lookup_order_id: string;
      record_code: string;
      subject_name: string;
      fee_cents: number;
      intent_id: string;
    }>(API_ENDPOINTS.PUBLIC_LOOKUP_ORDERS, { method: "POST", body: JSON.stringify(payload) }),
  createRecord: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_LOOKUP_RECORDS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const blogApi = {
  listAdmin: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, { token, schema: z.array(BlogPostSchema) }),
  createPost: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_BLOG, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
};

export const jobsApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_JOBS, { token, schema: JobsResponseSchema }),
  importProducts: (token: string, formData: FormData) =>
    httpRequest<{ storage_location: string; message_id: string }>(API_ENDPOINTS.ADMIN_JOBS_IMPORT, {
      method: "POST",
      token,
      body: formData,
    }),
  exportOrders: (token: string) =>
    httpRequest<{ message_id: string }>(API_ENDPOINTS.ADMIN_JOBS_EXPORT, {
      method: "POST",
      token,
    }),
  processWorker: (token: string) =>
    httpRequest<{ processed: unknown[]; dead_lettered: unknown[] }>(
      API_ENDPOINTS.ADMIN_JOBS_PROCESS,
      { method: "POST", token }
    ),
  downloadExportBlob: async (token: string, companySlug: string, jobId: string) => {
    const res = await fetch(`${getApiBase()}${API_ENDPOINTS.ADMIN_JOBS}/${jobId}/download`, {
      headers: { Authorization: `Bearer ${token}`, "X-Company-Slug": companySlug },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.blob();
  },
};

export const isolationApi = {
  dashboard: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_DASHBOARD, { token, schema: DashboardResponseSchema }),
  proof: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ISOLATION_PROOF, { token, schema: IsolationProofSchema }),
};
