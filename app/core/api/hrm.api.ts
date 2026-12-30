import { API_ENDPOINTS } from "../constants";
import { EmployeeListSchema, PayrollRunListSchema, PayrollRunSchema } from "../schemas";
import { buildQueryString, httpRequest } from "./httpClient";

export const hrmApi = {
  listEmployees: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_HRM_EMPLOYEES, { token, schema: EmployeeListSchema }),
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
    const qs = buildQueryString({ branch_id: branchId });
    return httpRequest(`${API_ENDPOINTS.ADMIN_HRM_PAYROLL}${qs}`, {
      token,
      schema: PayrollRunListSchema,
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
