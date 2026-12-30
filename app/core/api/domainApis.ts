import { z } from "zod";
import { API_ENDPOINTS } from "../constants";
import {
  AccountingPeriodLockSchema,
  AuditLogSchema,
  BlogPostSchema,
  BranchInventorySchema,
  BranchSchema,
  CategorySchema,
  CommissionInvoiceSchema,
  CompanyBillingSchema,
  CustomerOrderSchema,
  CustomerOtpRequestResponseSchema,
  CustomerOtpVerifyResponseSchema,
  CustomerUnlockedLookupSchema,
  DashboardResponseSchema,
  DirectoryResponseSchema,
  EmployeeSchema,
  FinancialStatementsSchema,
  IsolationProofSchema,
  JobsResponseSchema,
  LoginResponseSchema,
  LookupAdminRecordSchema,
  OrderRefundSchema,
  OrderSchema,
  OutboxEventSchema,
  OutboxRelayResponseSchema,
  PayrollRunSchema,
  PlatformMigrationsStatusSchema,
  PlatformOverviewSchema,
  PortalBundleSchema,
  ProductSchema,
  PublicBlogDetailSchema,
  PublicProductDetailSchema,
  SitemapDataSchema,
  StockTransferSchema,
  TeamMemberSchema,
  TrialBalanceSchema,
  UserInfoSchema,
  WorkspaceUiConfigSchema,
} from "../schemas";
import { getApiBase, httpRequest, httpRequestWithResponse } from "./httpClient";

function buildQueryString(query: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  return search.toString() ? `?${search.toString()}` : "";
}

function buildAccountingQuery(params?: { branchId?: string; dateFrom?: string; dateTo?: string }) {
  return buildQueryString({
    branch_id: params?.branchId,
    date_from: params?.dateFrom,
    date_to: params?.dateTo,
  });
}

async function fetchPagedList<T>(
  endpoint: string,
  token: string,
  query: Record<string, string | number | undefined>,
  itemSchema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<{ items: T[]; total: number }> {
  const qs = buildQueryString(query);
  const { data: items, headers } = await httpRequestWithResponse(`${endpoint}${qs}`, {
    token,
    schema: z.array(itemSchema),
  });
  const totalHeader = headers.get("X-Total-Count");
  const parsedTotal =
    totalHeader !== null && totalHeader.trim() !== "" ? Number(totalHeader) : Number.NaN;
  const total = Number.isFinite(parsedTotal) && parsedTotal >= 0 ? parsedTotal : items.length;
  return { items, total };
}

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
  updateCompanyStatus: (token: string, companyId: string, status: "active" | "suspended") =>
    httpRequest(`${API_ENDPOINTS.PLATFORM_COMPANIES}/${companyId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
  updatePlan: (token: string, planCode: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.PLATFORM_PLANS}/${planCode}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  closeMonthAll: (token: string, billingMonth?: string) =>
    httpRequest<{ issued_count: number; invoices: unknown[] }>(API_ENDPOINTS.PLATFORM_CLOSE_MONTH, {
      method: "POST",
      token,
      body: JSON.stringify({ billing_month: billingMonth || null }),
    }),
  markOverdueInvoices: (token: string, asOfDate?: string) =>
    httpRequest<{ overdue_count: number; invoices: unknown[] }>(
      API_ENDPOINTS.PLATFORM_MARK_OVERDUE,
      {
        method: "POST",
        token,
        body: JSON.stringify({ as_of_date: asOfDate || null }),
      }
    ),
  migrationsStatus: (token: string) =>
    httpRequest(API_ENDPOINTS.PLATFORM_MIGRATIONS_STATUS, {
      token,
      schema: PlatformMigrationsStatusSchema,
    }),
  runMigrations: (token: string) =>
    httpRequest<Record<string, unknown>>(API_ENDPOINTS.PLATFORM_MIGRATIONS_RUN, {
      method: "POST",
      token,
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
  fetchPrintableInvoiceHtml: async (
    token: string,
    companySlug: string,
    invoiceId: string
  ): Promise<string> => {
    const res = await fetch(
      `${getApiBase()}${API_ENDPOINTS.ADMIN_BILLING_INVOICES}/${invoiceId}/printable`,
      {
        headers: { Authorization: `Bearer ${token}`, "X-Company-Slug": companySlug },
      }
    );
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const text = await res.text();
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed === "object" && parsed && "detail" in parsed && parsed.detail) {
          msg = String((parsed as { detail: unknown }).detail);
        }
      } catch {
        // Fallback to HTTP status when response body is not JSON
      }
      throw new Error(msg);
    }
    return res.text();
  },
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
  update: (token: string, branchId: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BRANCHES}/${branchId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  archive: (token: string, branchId: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BRANCHES}/${branchId}`, {
      method: "DELETE",
      token,
    }),
};

export const teamApi = {
  list: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_TEAM, { token, schema: z.array(TeamMemberSchema) }),
  invite: (
    token: string,
    payload: {
      email: string;
      full_name: string;
      password: string;
      role: string;
      branch_id?: string | null;
    }
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_TEAM, {
      method: "POST",
      token,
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
  updateCategory: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteCategory: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_CATEGORIES}/${id}`, { method: "DELETE", token }),
  listProducts: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_PRODUCTS, { token, schema: z.array(ProductSchema) }),
  listProductsPaged: (
    token: string,
    params?: { q?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    fetchPagedList(
      API_ENDPOINTS.ADMIN_PRODUCTS,
      token,
      {
        q: params?.q,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      ProductSchema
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
    httpRequest(API_ENDPOINTS.ADMIN_ORDERS, { token, schema: z.array(OrderSchema) }),
  listOrdersPaged: (
    token: string,
    params?: { q?: string; status?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    fetchPagedList(
      API_ENDPOINTS.ADMIN_ORDERS,
      token,
      {
        q: params?.q,
        status: params?.status,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      OrderSchema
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
      schema: z.array(OrderRefundSchema),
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
  trialBalance: (
    token: string,
    params?: { branchId?: string; dateFrom?: string; dateTo?: string }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ACCOUNTING_TB}${buildAccountingQuery(params)}`, {
      token,
      schema: TrialBalanceSchema,
    }),
  financialStatements: (
    token: string,
    params?: { branchId?: string; dateFrom?: string; dateTo?: string }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ACCOUNTING_STATEMENTS}${buildAccountingQuery(params)}`, {
      token,
      schema: FinancialStatementsSchema,
    }),
  listPeriodLocks: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS, {
      token,
      schema: z.array(AccountingPeriodLockSchema),
    }),
  lockPeriod: (token: string, periodMonth: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS, {
      method: "POST",
      token,
      body: JSON.stringify({ period_month: periodMonth }),
      schema: AccountingPeriodLockSchema,
    }),
  unlockPeriod: (token: string, periodMonth: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS}/${periodMonth}`, {
      method: "DELETE",
      token,
    }),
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
  updateEmployee: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteEmployee: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/${id}`, { method: "DELETE", token }),
  listPayrollRuns: (token: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (branchId) params.set("branch_id", branchId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return httpRequest(`${API_ENDPOINTS.ADMIN_HRM_PAYROLL}${qs}`, {
      token,
      schema: z.array(PayrollRunSchema),
    });
  },
  runPayroll: (token: string, payload: { pay_month: string; branch_id?: string | null }) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_PAYROLL_RUN, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: PayrollRunSchema,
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
  listAdminRecords: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_LOOKUP_RECORDS, {
      token,
      schema: z.array(LookupAdminRecordSchema),
    }),
  createRecord: (token: string, payload: Record<string, unknown>) =>
    httpRequest(API_ENDPOINTS.ADMIN_LOOKUP_RECORDS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),
  updateRecord: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteRecord: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_LOOKUP_RECORDS}/${id}`, { method: "DELETE", token }),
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
  updatePost: (token: string, id: string, payload: Record<string, unknown>) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deletePost: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_BLOG}/${id}`, { method: "DELETE", token }),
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
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const text = await res.text();
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed === "object" && parsed && "detail" in parsed && parsed.detail) {
          msg = String((parsed as { detail: unknown }).detail);
        }
      } catch {
        // Fallback to HTTP status when response body is not JSON
      }
      throw new Error(msg);
    }
    return res.blob();
  },
};

export const isolationApi = {
  dashboard: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_DASHBOARD, { token, schema: DashboardResponseSchema }),
  proof: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ISOLATION_PROOF, { token, schema: IsolationProofSchema }),
};

export const inventoryApi = {
  list: (token: string, params?: { branchId?: string; productId?: string; q?: string }) => {
    const qs = buildQueryString({
      branch_id: params?.branchId,
      product_id: params?.productId,
      q: params?.q,
    });
    return httpRequest(`${API_ENDPOINTS.ADMIN_INVENTORY}${qs}`, {
      token,
      schema: z.array(BranchInventorySchema),
    });
  },
  upsertStock: (
    token: string,
    payload: { branch_id: string; product_id: string; stock_qty: number }
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_INVENTORY, {
      method: "PUT",
      token,
      body: JSON.stringify(payload),
      schema: BranchInventorySchema,
    }),
  listTransfers: (token: string, branchId?: string) => {
    const qs = buildQueryString({ branch_id: branchId });
    return httpRequest(`${API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS}${qs}`, {
      token,
      schema: z.array(StockTransferSchema),
    });
  },
  transfer: (
    token: string,
    payload: {
      product_id: string;
      from_branch_id: string;
      to_branch_id: string;
      quantity: number;
      notes?: string;
    }
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
      schema: StockTransferSchema,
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

export const customerPortalApi = {
  requestCode: (email: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_REQUEST_CODE, {
      method: "POST",
      companySlug,
      body: JSON.stringify({ email }),
      schema: CustomerOtpRequestResponseSchema,
    }),
  verifyCode: (email: string, code: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_VERIFY, {
      method: "POST",
      companySlug,
      body: JSON.stringify({ email, code }),
      schema: CustomerOtpVerifyResponseSchema,
    }),
  listOrders: (customerToken: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_ORDERS, {
      token: customerToken,
      companySlug,
      schema: z.array(CustomerOrderSchema),
    }),
  listLookups: (customerToken: string, companySlug?: string) =>
    httpRequest(API_ENDPOINTS.CUSTOMER_LOOKUPS, {
      token: customerToken,
      companySlug,
      schema: z.array(CustomerUnlockedLookupSchema),
    }),
};

export const auditApi = {
  listLogsPaged: (
    token: string,
    params?: { q?: string; action?: string; branchId?: string; page?: number; pageSize?: number }
  ) =>
    fetchPagedList(
      API_ENDPOINTS.ADMIN_AUDIT_LOGS,
      token,
      {
        q: params?.q,
        action: params?.action,
        branch_id: params?.branchId,
        page: params?.page,
        page_size: params?.pageSize,
      },
      AuditLogSchema
    ),
  listOutbox: (token: string, params?: { status?: string; page?: number; pageSize?: number }) =>
    fetchPagedList(
      API_ENDPOINTS.ADMIN_AUDIT_OUTBOX,
      token,
      {
        status: params?.status,
        page: params?.page,
        page_size: params?.pageSize,
      },
      OutboxEventSchema
    ),
  relayOutbox: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_AUDIT_OUTBOX_RELAY, {
      method: "POST",
      token,
      schema: OutboxRelayResponseSchema,
    }),
};
