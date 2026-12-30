import { API_ENDPOINTS } from "../constants";
import {
  DirectoryResponseSchema,
  PlatformMigrationsStatusSchema,
  PlatformOverviewSchema,
} from "../schemas";
import { httpRequest } from "./httpClient";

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
    },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.PLATFORM_COMPANIES, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updateCompanyStatus: (
    token: string,
    companyId: string,
    status: "active" | "suspended",
    versionLock?: number
  ) =>
    httpRequest(`${API_ENDPOINTS.PLATFORM_COMPANIES}/${companyId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify(
        versionLock !== undefined ? { status, version_lock: versionLock } : { status }
      ),
    }),
  updatePlan: (
    token: string,
    planCode: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.PLATFORM_PLANS}/${planCode}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  closeMonthAll: (token: string, billingMonth?: string, idempotencyKey?: string) =>
    httpRequest<{ issued_count: number; invoices: unknown[] }>(API_ENDPOINTS.PLATFORM_CLOSE_MONTH, {
      method: "POST",
      token,
      idempotencyKey,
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
