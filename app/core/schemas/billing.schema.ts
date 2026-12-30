import { z } from "zod";

export const PlanSchema = z.object({
  code: z.string(),
  name: z.string(),
  monthly_price_cents: z.number(),
  commission_rate_bps: z.number(),
  max_branches: z.number(),
  included_modules: z.array(z.string()),
  description: z.string(),
  version_lock: z.number().int().optional().default(1),
});
export type Plan = z.infer<typeof PlanSchema>;

export const CommissionInvoiceSchema = z.object({
  id: z.string(),
  invoice_number: z.string(),
  company_id: z.string(),
  billing_month: z.string(),
  due_date: z.string(),
  gross_sales_cents: z.number(),
  refunds_cents: z.number(),
  net_sales_cents: z.number(),
  commission_rate_bps: z.number(),
  commission_due_cents: z.number(),
  status: z.string(),
  branch_breakdown: z.array(
    z.object({
      branch_id: z.string(),
      branch_name: z.string(),
      net_sales_cents: z.number(),
      commission_cents: z.number(),
    })
  ),
  paid_at: z.string().nullable(),
  company_name: z.string().optional(),
  company_slug: z.string().optional(),
});
export type CommissionInvoice = z.infer<typeof CommissionInvoiceSchema>;

export const CompanyBillingSchema = z.object({
  current_billing_month: z.string(),
  next_settlement_date: z.string(),
  commission_rate_bps: z.number(),
  current_month_net_sales_cents: z.number(),
  current_month_estimated_fee_cents: z.number(),
  plan_code: z.string(),
  max_branches: z.number(),
  enabled_modules: z.array(z.string()),
  available_plans: z.array(PlanSchema),
  invoices: z.array(CommissionInvoiceSchema),
  recent_accruals: z.array(
    z.object({
      id: z.string(),
      branch_name: z.string(),
      order_number: z.string(),
      billing_month: z.string(),
      entry_type: z.string(),
      gross_amount_cents: z.number(),
      commission_cents: z.number(),
      invoice_id: z.string().nullable(),
      created_at: z.string(),
    })
  ),
});
export type CompanyBilling = z.infer<typeof CompanyBillingSchema>;
