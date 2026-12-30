import { API_ENDPOINTS } from "../constants";
import {
  AccountingPeriodLockListSchema,
  AccountingPeriodLockSchema,
  FinancialStatementsSchema,
  JournalEntryListSchema,
  TrialBalanceSchema,
} from "../schemas";
import { buildQueryString, httpRequest, httpRequestPaged } from "./httpClient";

function buildAccountingQuery(params?: { branchId?: string; dateFrom?: string; dateTo?: string }) {
  return buildQueryString({
    branch_id: params?.branchId,
    date_from: params?.dateFrom,
    date_to: params?.dateTo,
  });
}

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
      schema: AccountingPeriodLockListSchema,
    }),
  lockPeriod: (token: string, periodMonth: string, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify({ period_month: periodMonth }),
      schema: AccountingPeriodLockSchema,
    }),
  unlockPeriod: (token: string, periodMonth: string) =>
    httpRequest(
      `${API_ENDPOINTS.ADMIN_ACCOUNTING_PERIOD_LOCKS}/${encodeURIComponent(periodMonth)}`,
      {
        method: "DELETE",
        token,
      }
    ),
  listJournalsPaginated: (
    token: string,
    params?: {
      branchId?: string;
      q?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: number;
      pageSize?: number;
    }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_ACCOUNTING_JOURNALS,
      token,
      {
        branch_id: params?.branchId,
        q: params?.q,
        date_from: params?.dateFrom,
        date_to: params?.dateTo,
        page: params?.page,
        page_size: params?.pageSize,
      },
      JournalEntryListSchema
    ),
  postManualJournal: (token: string, payload: Record<string, unknown>, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_ACCOUNTING_JOURNALS, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
    }),
};
