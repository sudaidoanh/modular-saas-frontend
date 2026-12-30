import { API_ENDPOINTS } from "../constants";
import { CommissionInvoiceSchema, CompanyBillingSchema } from "../schemas";
import { httpRequest, httpRequestText } from "./httpClient";

export const billingApi = {
  overview: (token: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BILLING, { token, schema: CompanyBillingSchema }),
  closeMonth: (token: string, billingMonth?: string, idempotencyKey?: string) =>
    httpRequest(API_ENDPOINTS.ADMIN_BILLING_CLOSE, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify({ billing_month: billingMonth || null }),
      schema: CommissionInvoiceSchema,
    }),
  payInvoice: (token: string, invoiceId: string) =>
    httpRequest<Record<string, unknown>>(
      `${API_ENDPOINTS.ADMIN_BILLING_INVOICES}/${invoiceId}/pay`,
      { method: "POST", token }
    ),
  fetchPrintableInvoiceHtml: (
    token: string,
    companySlug: string,
    invoiceId: string
  ): Promise<string> =>
    httpRequestText(`${API_ENDPOINTS.ADMIN_BILLING_INVOICES}/${invoiceId}/printable`, {
      token,
      companySlug,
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
