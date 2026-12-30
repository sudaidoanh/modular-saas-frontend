import { z } from "zod";

export const PlanSchema = z.object({
  code: z.string(),
  name: z.string(),
  monthly_price_cents: z.number(),
  commission_rate_bps: z.number(),
  max_branches: z.number(),
  module_discount_pct: z.number().int().optional().default(0),
  default_modules: z.array(z.string()).optional().default([]),
  included_modules: z.array(z.string()),
  description: z.string(),
  version_lock: z.number().int().optional().default(1),
});
export type Plan = z.infer<typeof PlanSchema>;

export const RetentionNoticeSchema = z.object({
  scope: z.enum(["plan", "module"]),
  target_code: z.string(),
  target_name: z.string(),
  status: z.string(),
  cancelled_at: z.string().nullable(),
  purge_after: z.string(),
  days_remaining: z.number().int(),
  warning_email_sent: z.boolean(),
});
export type RetentionNotice = z.infer<typeof RetentionNoticeSchema>;

export const ModuleCatalogEntrySchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string(),
  base_monthly_price_cents: z.number(),
  effective_price_cents: z.number(),
  is_default_free: z.boolean(),
  depends_on: z.array(z.string()),
  sort_order: z.number().int(),
  status: z.string(),
  subscribed_at: z.string().nullable(),
  cancelled_at: z.string().nullable(),
  purge_after: z.string().nullable(),
  days_remaining: z.number().int().nullable(),
  warning_email_sent: z.boolean(),
  migrated_at: z.string().nullable(),
});
export type ModuleCatalogEntry = z.infer<typeof ModuleCatalogEntrySchema>;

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
  plan_fee_cents: z.number().optional().default(0),
  modules_fee_cents: z.number().optional().default(0),
  total_due_cents: z.number().optional().default(0),
  period_start: z.string().nullable().optional().default(null),
  period_end: z.string().nullable().optional().default(null),
  module_breakdown: z
    .array(
      z.object({
        module_code: z.string(),
        module_name: z.string().optional(),
        name: z.string().optional(),
        effective_price_cents: z.number(),
      })
    )
    .optional()
    .default([]),
  calculated_by_role: z.string().optional().default("app_runtime"),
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
  module_discount_pct: z.number().int().optional().default(0),
  registered_at: z.string().nullable().optional().default(null),
  billing_anchor_day: z.number().int().optional().default(1),
  next_billing_at: z.string().nullable().optional().default(null),
  plan_status: z.string().optional().default("active"),
  plan_cancelled_at: z.string().nullable().optional().default(null),
  plan_purge_after: z.string().nullable().optional().default(null),
  plan_days_remaining: z.number().int().nullable().optional().default(null),
  enabled_modules: z.array(z.string()),
  module_catalog: z.array(ModuleCatalogEntrySchema).optional().default([]),
  retention_notices: z.array(RetentionNoticeSchema).optional().default([]),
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
