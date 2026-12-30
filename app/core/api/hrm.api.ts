import { API_ENDPOINTS } from "../constants";
import {
  EmployeeListSchema,
  EmployeeSchema,
  PayrollRunListSchema,
  PayrollRunSchema,
} from "../schemas";
import { buildQueryString, httpRequest, httpRequestPaged } from "./httpClient";

export const hrmApi = {
  listEmployees: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_EMPLOYEES, { token, schema: EmployeeListSchema }),
  listEmployeesPaginated: (
    token: string,
    params?: {
      branchId?: string;
      q?: string;
      department?: string;
      page?: number;
      pageSize?: number;
    }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_HRM_EMPLOYEES,
      token,
      {
        branch_id: params?.branchId,
        q: params?.q,
        department: params?.department,
        page: params?.page,
        page_size: params?.pageSize,
      },
      EmployeeListSchema
    ),
  getEmployeeById: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/${id}`, { token, schema: EmployeeSchema }),
  createEmployee: (token: string, payload: Record<string, unknown>, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_EMPLOYEES, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
  updateEmployee: (
    token: string,
    id: string,
    payload: Record<string, unknown> & { version_lock?: number }
  ) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  deleteEmployee: (token: string, id: string) =>
    httpRequest(`${API_ENDPOINTS.ADMIN_HRM_EMPLOYEES}/${id}`, { method: "DELETE", token }),
  listPayrollRuns: (token: string, branchId?: string) => {
    const qs = buildQueryString({ branch_id: branchId });
    return httpRequest(`${API_ENDPOINTS.ADMIN_HRM_PAYROLL}${qs}`, {
      token,
      schema: PayrollRunListSchema,
    });
  },
  listPayrollPaginated: (
    token: string,
    params?: { branchId?: string; payMonth?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_HRM_PAYROLL,
      token,
      {
        branch_id: params?.branchId,
        pay_month: params?.payMonth,
        page: params?.page,
        page_size: params?.pageSize,
      },
      PayrollRunListSchema
    ),
  runPayroll: (
    token: string,
    payload: { pay_month: string; branch_id?: string | null },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_PAYROLL_RUN, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
      schema: PayrollRunSchema,
    }),
};
