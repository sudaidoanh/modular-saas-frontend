import { z } from "zod";
import { CommissionInvoiceSchema, PlanSchema } from "./billing.schema";

export const DirectoryCompanySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  schema_name: z.string(),
  owner_email: z.string(),
  status: z.string(),
  plan_code: z.string(),
  enabled_modules: z.array(z.string()),
  monthly_price_cents: z.number(),
  max_branches: z.number(),
  version_lock: z.number().int().optional().default(1),
});
export type DirectoryCompany = z.infer<typeof DirectoryCompanySchema>;
export const CompanySummarySchema = DirectoryCompanySchema;

export const DirectoryResponseSchema = z.object({
  plans: z.array(PlanSchema),
  companies: z.array(DirectoryCompanySchema),
  cloud_provider: z.string(),
  mailpit_ui_url: z.string(),
});
export type DirectoryResponse = z.infer<typeof DirectoryResponseSchema>;

export const PlatformOverviewSchema = z.object({
  cloud_provider: z.string(),
  plans: z.array(PlanSchema),
  companies: z.array(DirectoryCompanySchema),
  revenue: z.object({
    subscription_mrr_cents: z.number(),
    commission_collected_cents: z.number(),
    commission_outstanding_cents: z.number(),
    invoices: z.array(CommissionInvoiceSchema),
  }),
});
export type PlatformOverview = z.infer<typeof PlatformOverviewSchema>;

export const MigrationSchemaStatusSchema = z.object({
  target_schema: z.string(),
  company_slug: z.string().nullable(),
  status: z.string(),
  applied_count: z.number(),
  expected_count: z.number(),
  latest_version: z.string().nullable(),
  up_to_date: z.boolean(),
  last_applied_at: z.string().nullable(),
  executed_by_role: z.string().nullable().optional().default(null),
});
export type MigrationSchemaStatus = z.infer<typeof MigrationSchemaStatusSchema>;

export const PlatformMigrationsStatusSchema = z.object({
  latest_control_version: z.string(),
  latest_company_version: z.string(),
  total_control_migrations: z.number(),
  total_company_migrations: z.number(),
  tenant_migrations_managed_by: z.string().optional().default("msb_owner"),
  schemas: z.array(MigrationSchemaStatusSchema),
});
export type PlatformMigrationsStatus = z.infer<typeof PlatformMigrationsStatusSchema>;
