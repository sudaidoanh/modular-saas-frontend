import { z } from "zod";

export const MembershipSchema = z.object({
  role: z.string(),
  branch_id: z.string().nullable(),
});

export const UserInfoSchema = z.object({
  id: z.string(),
  email: z.string(),
  full_name: z.string(),
  is_platform_admin: z.boolean(),
  memberships: z.record(MembershipSchema),
});
export type UserInfo = z.infer<typeof UserInfoSchema>;

export const LoginResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  user: UserInfoSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const PlanSchema = z.object({
  code: z.string(),
  name: z.string(),
  monthly_price_cents: z.number(),
  commission_rate_bps: z.number(),
  max_branches: z.number(),
  included_modules: z.array(z.string()),
  description: z.string(),
});
export type Plan = z.infer<typeof PlanSchema>;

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
});
export type DirectoryCompany = z.infer<typeof DirectoryCompanySchema>;

export const DirectoryResponseSchema = z.object({
  plans: z.array(PlanSchema),
  companies: z.array(DirectoryCompanySchema),
  cloud_provider: z.string(),
  mailpit_ui_url: z.string(),
});
export type DirectoryResponse = z.infer<typeof DirectoryResponseSchema>;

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

export const BranchSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  city: z.string(),
  address: z.string(),
  manager_name: z.string(),
  is_headquarters: z.boolean(),
  is_active: z.boolean(),
  created_at: z.string(),
});
export type Branch = z.infer<typeof BranchSchema>;

export const MenuLinkSchema = z.object({ label: z.string(), href: z.string() });
export type MenuLink = z.infer<typeof MenuLinkSchema>;

export const HomepageBlockSchema = z.object({
  id: z.string(),
  type: z.enum(["hero", "announcement", "featured_products", "editorial"]),
  title: z.string(),
  subtitle: z.string(),
  cta_label: z.string(),
  enabled: z.boolean(),
});
export type HomepageBlock = z.infer<typeof HomepageBlockSchema>;

export const SidebarItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  path: z.string(),
  enabled: z.boolean(),
});
export type SidebarItem = z.infer<typeof SidebarItemSchema>;

export const DashboardPanelSchema = z.object({
  id: z.string(),
  title: z.string(),
  enabled: z.boolean(),
});
export type DashboardPanel = z.infer<typeof DashboardPanelSchema>;

export const WorkspaceUiConfigSchema = z.object({
  company_id: z.string(),
  slug: z.string(),
  industry: z.string(),
  schema_name: z.string(),
  brand_name: z.string(),
  tagline: z.string(),
  accent_color: z.string(),
  surface_theme: z.string(),
  seo_title: z.string(),
  seo_description: z.string(),
  seo_keywords: z.string(),
  header_menu: z.array(MenuLinkSchema),
  homepage_blocks: z.array(HomepageBlockSchema),
  sidebar_items: z.array(SidebarItemSchema),
  dashboard_panels: z.array(DashboardPanelSchema),
  updated_at: z.string(),
});
export type WorkspaceUiConfig = z.infer<typeof WorkspaceUiConfigSchema>;

export const CategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  icon: z.string(),
  sort_order: z.number(),
  is_visible: z.boolean(),
});
export type Category = z.infer<typeof CategorySchema>;

export const ProductSchema = z.object({
  id: z.string(),
  branch_id: z.string().nullable(),
  branch_name: z.string().nullable().optional(),
  category_id: z.string().nullable(),
  category_name: z.string().nullable(),
  category_slug: z.string().nullable(),
  sku: z.string(),
  name: z.string(),
  description: z.string(),
  price_cents: z.number(),
  currency: z.string(),
  stock_qty: z.number(),
  image_url: z.string(),
  is_active: z.boolean(),
});
export type Product = z.infer<typeof ProductSchema>;

export const BlogPostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  content_md: z.string(),
  seo_title: z.string(),
  seo_description: z.string(),
  author_name: z.string(),
  is_published: z.boolean(),
  published_at: z.string(),
});
export type BlogPost = z.infer<typeof BlogPostSchema>;

export const LookupPreviewSchema = z.object({
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  query_fee_cents: z.number(),
});
export type LookupPreview = z.infer<typeof LookupPreviewSchema>;

export const PublicCompanySummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  schema_name: z.string(),
  plan_code: z.string(),
  enabled_modules: z.array(z.string()),
});
export type PublicCompanySummary = z.infer<typeof PublicCompanySummarySchema>;

export const PortalBundleSchema = z.object({
  company: PublicCompanySummarySchema,
  cloud_provider: z.string(),
  ui_config: WorkspaceUiConfigSchema,
  branches: z.array(BranchSchema),
  categories: z.array(CategorySchema),
  products: z.array(ProductSchema),
  blog_posts: z.array(BlogPostSchema),
  lookup_records: z.array(LookupPreviewSchema),
});
export type PortalBundle = z.infer<typeof PortalBundleSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  order_number: z.string(),
  customer_email: z.string(),
  customer_name: z.string(),
  status: z.string(),
  payment_status: z.string(),
  total_cents: z.number(),
  refunded_cents: z.number().optional().default(0),
  commission_cents: z.number(),
  currency: z.string(),
  notes: z.string(),
  created_at: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderRefundSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  branch_id: z.string(),
  amount_cents: z.number(),
  commission_reversal_cents: z.number(),
  reason: z.string(),
  restock_items: z.boolean(),
  refunded_by_email: z.string(),
  created_at: z.string(),
});
export type OrderRefund = z.infer<typeof OrderRefundSchema>;

export const TrialBalanceSchema = z.object({
  balanced: z.boolean(),
  total_debit_cents: z.number(),
  total_credit_cents: z.number(),
  trial_balance: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
      account_type: z.string(),
      total_debit_cents: z.number(),
      total_credit_cents: z.number(),
      net_balance_cents: z.number(),
    })
  ),
  recent_entries: z.array(
    z.object({
      id: z.string(),
      entry_number: z.string(),
      reference_type: z.string(),
      description: z.string(),
      entry_date: z.string(),
      branch_name: z.string().nullable(),
      total_debit_cents: z.number(),
      total_credit_cents: z.number(),
    })
  ),
});
export type TrialBalance = z.infer<typeof TrialBalanceSchema>;

export const StatementAccountLineSchema = z.object({
  code: z.string(),
  name: z.string(),
  account_type: z.string(),
  debit_cents: z.number(),
  credit_cents: z.number(),
  balance_cents: z.number(),
});
export type StatementAccountLine = z.infer<typeof StatementAccountLineSchema>;

export const FinancialStatementsSchema = z.object({
  branch_id: z.string().nullable(),
  date_from: z.string().nullable(),
  date_to: z.string().nullable(),
  profit_and_loss: z.object({
    revenue_accounts: z.array(StatementAccountLineSchema),
    expense_accounts: z.array(StatementAccountLineSchema),
    total_revenue_cents: z.number(),
    total_expense_cents: z.number(),
    net_income_cents: z.number(),
  }),
  balance_sheet: z.object({
    asset_accounts: z.array(StatementAccountLineSchema),
    liability_accounts: z.array(StatementAccountLineSchema),
    equity_accounts: z.array(StatementAccountLineSchema),
    total_assets_cents: z.number(),
    total_liabilities_cents: z.number(),
    total_equity_cents: z.number(),
    net_income_cents: z.number(),
    total_equity_plus_net_income_cents: z.number(),
    balanced: z.boolean(),
  }),
});
export type FinancialStatements = z.infer<typeof FinancialStatementsSchema>;

export const AccountingPeriodLockSchema = z.object({
  id: z.string(),
  period_month: z.string(),
  locked_by_email: z.string(),
  locked_at: z.string(),
});
export type AccountingPeriodLock = z.infer<typeof AccountingPeriodLockSchema>;

export const EmployeeSchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  employee_code: z.string(),
  full_name: z.string(),
  email: z.string(),
  department: z.string(),
  job_title: z.string(),
  monthly_salary_cents: z.number(),
  status: z.string(),
  hired_at: z.string(),
});
export type Employee = z.infer<typeof EmployeeSchema>;

export const PayrollRunSchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  pay_month: z.string(),
  employee_count: z.number(),
  total_salary_cents: z.number(),
  journal_entry_id: z.string(),
  entry_number: z.string().optional().default(""),
  status: z.string(),
  run_by_email: z.string(),
  created_at: z.string(),
});
export type PayrollRun = z.infer<typeof PayrollRunSchema>;

export const JobsResponseSchema = z.object({
  cloud_provider: z.string(),
  jobs: z.array(
    z.object({
      id: z.string(),
      job_type: z.string(),
      status: z.string(),
      cloud_provider: z.string(),
      storage_bucket: z.string(),
      storage_key: z.string(),
      queue_lane: z.string(),
      message_id: z.string(),
      summary_json: z.record(z.unknown()),
      error_message: z.string(),
      created_at: z.string(),
    })
  ),
  dlq: z.object({
    "relay-fast": z.array(z.record(z.unknown())),
    "pdf-batch": z.array(z.record(z.unknown())),
  }),
});
export type JobsResponse = z.infer<typeof JobsResponseSchema>;

export const IsolationProofSchema = z.object({
  verified_at: z.string(),
  layer_1_schema: z.object({
    schema_name: z.string(),
    active_search_path: z.string(),
    passed: z.boolean(),
  }),
  layer_2_db_role: z.object({
    current_user: z.string(),
    rolsuper: z.boolean(),
    rolbypassrls: z.boolean(),
    passed: z.boolean(),
  }),
  layer_3_force_rls: z.object({
    active_company_id: z.string(),
    tables: z.array(
      z.object({
        table_name: z.string(),
        rls_enabled: z.boolean(),
        rls_forced: z.boolean(),
      })
    ),
    all_tables_forced: z.boolean(),
    own_company_visible_branches: z.number(),
    spoofed_company_visible_branches: z.number(),
    cross_company_write_blocked: z.boolean(),
    passed: z.boolean(),
  }),
});
export type IsolationProof = z.infer<typeof IsolationProofSchema>;

export const DashboardResponseSchema = z.object({
  company: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    industry: z.string(),
    schema_name: z.string(),
    plan_code: z.string(),
    max_branches: z.number(),
    enabled_modules: z.array(z.string()),
  }),
  branches: z.array(BranchSchema),
  metrics: z.record(z.number()),
  billing_summary: z.object({
    current_billing_month: z.string(),
    next_settlement_date: z.string(),
    estimated_1pct_fee_cents: z.number(),
    unpaid_invoices: z.number(),
  }),
  cloud: z.object({
    provider: z.string(),
    secret_metadata: z.record(z.unknown()),
  }),
  ui_config: WorkspaceUiConfigSchema,
  actor: z.object({
    email: z.string(),
    full_name: z.string(),
    role: z.string(),
    branch_scope_id: z.string().nullable(),
    permissions: z.array(z.string()),
  }),
});
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;

export const TeamMemberSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string(),
  branch_id: z.string().nullable(),
  branch_name: z.string().nullable(),
  is_active: z.boolean().optional().default(true),
});
export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const LookupAdminRecordSchema = z.object({
  id: z.string(),
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  details: z.record(z.unknown()),
  query_fee_cents: z.number(),
  created_at: z.string(),
});
export type LookupAdminRecord = z.infer<typeof LookupAdminRecordSchema>;

export const BranchInventorySchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  branch_code: z.string(),
  product_id: z.string(),
  sku: z.string(),
  product_name: z.string(),
  stock_qty: z.number(),
  updated_at: z.string(),
});
export type BranchInventory = z.infer<typeof BranchInventorySchema>;

export const StockTransferSchema = z.object({
  id: z.string(),
  product_id: z.string(),
  sku: z.string(),
  product_name: z.string(),
  from_branch_id: z.string(),
  from_branch_name: z.string(),
  to_branch_id: z.string(),
  to_branch_name: z.string(),
  quantity: z.number(),
  notes: z.string(),
  transferred_by_email: z.string(),
  created_at: z.string(),
});
export type StockTransfer = z.infer<typeof StockTransferSchema>;

export const PublicProductDetailSchema = z.object({
  company: PublicCompanySummarySchema,
  ui_config: WorkspaceUiConfigSchema,
  product: ProductSchema,
  branch_stock: z.array(
    z.object({
      branch_id: z.string(),
      branch_name: z.string(),
      city: z.string(),
      stock_qty: z.number(),
    })
  ),
});
export type PublicProductDetail = z.infer<typeof PublicProductDetailSchema>;

export const PublicBlogDetailSchema = z.object({
  company: PublicCompanySummarySchema,
  ui_config: WorkspaceUiConfigSchema,
  post: BlogPostSchema,
});
export type PublicBlogDetail = z.infer<typeof PublicBlogDetailSchema>;

export const SitemapDataSchema = z.object({
  company_slug: z.string(),
  brand_name: z.string(),
  updated_at: z.string(),
  product_skus: z.array(
    z.object({
      sku: z.string(),
      updated_at: z.string(),
    })
  ),
  blog_slugs: z.array(
    z.object({
      slug: z.string(),
      published_at: z.string(),
    })
  ),
});
export type SitemapData = z.infer<typeof SitemapDataSchema>;

export const CustomerOrderSchema = z.object({
  id: z.string(),
  order_number: z.string(),
  branch_name: z.string(),
  status: z.string(),
  payment_status: z.string(),
  total_cents: z.number(),
  refunded_cents: z.number(),
  currency: z.string(),
  created_at: z.string(),
  items: z.array(
    z.object({
      sku: z.string(),
      product_name: z.string(),
      quantity: z.number(),
      unit_price_cents: z.number(),
    })
  ),
  refunds: z.array(
    z.object({
      amount_cents: z.number(),
      reason: z.string(),
      created_at: z.string(),
    })
  ),
});
export type CustomerOrder = z.infer<typeof CustomerOrderSchema>;

export const CustomerUnlockedLookupSchema = z.object({
  id: z.string(),
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  details: z.record(z.unknown()),
  fee_cents: z.number(),
  unlocked_at: z.string().nullable(),
  created_at: z.string(),
});
export type CustomerUnlockedLookup = z.infer<typeof CustomerUnlockedLookupSchema>;

export const CustomerOtpRequestResponseSchema = z.object({
  status: z.string(),
  email: z.string(),
  expires_in_seconds: z.number(),
  sandbox_otp_hint: z.string().optional(),
});
export type CustomerOtpRequestResponse = z.infer<typeof CustomerOtpRequestResponseSchema>;

export const CustomerOtpVerifyResponseSchema = z.object({
  customer_token: z.string(),
  email: z.string(),
  company_slug: z.string(),
});
export type CustomerOtpVerifyResponse = z.infer<typeof CustomerOtpVerifyResponseSchema>;

export const AuditLogSchema = z.object({
  id: z.string(),
  branch_id: z.string().nullable(),
  branch_name: z.string().nullable().optional().default(null),
  actor_email: z.string(),
  actor_role: z.string(),
  action: z.string(),
  resource_type: z.string(),
  resource_id: z.string(),
  metadata: z.record(z.unknown()),
  created_at: z.string(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

export const OutboxEventSchema = z.object({
  id: z.string(),
  aggregate_type: z.string(),
  aggregate_id: z.string(),
  event_type: z.string(),
  payload: z.record(z.unknown()),
  status: z.string(),
  attempts: z.number(),
  max_attempts: z.number(),
  last_error: z.string(),
  processed_at: z.string().nullable(),
  created_at: z.string(),
});
export type OutboxEvent = z.infer<typeof OutboxEventSchema>;

export const OutboxRelayResponseSchema = z.object({
  relayed_count: z.number(),
  failed_count: z.number(),
  dead_lettered_count: z.number(),
});
export type OutboxRelayResponse = z.infer<typeof OutboxRelayResponseSchema>;

export const MigrationSchemaStatusSchema = z.object({
  target_schema: z.string(),
  company_slug: z.string().nullable(),
  status: z.string(),
  applied_count: z.number(),
  expected_count: z.number(),
  latest_version: z.string().nullable(),
  up_to_date: z.boolean(),
  last_applied_at: z.string().nullable(),
});
export type MigrationSchemaStatus = z.infer<typeof MigrationSchemaStatusSchema>;

export const PlatformMigrationsStatusSchema = z.object({
  latest_control_version: z.string(),
  latest_company_version: z.string(),
  total_control_migrations: z.number(),
  total_company_migrations: z.number(),
  schemas: z.array(MigrationSchemaStatusSchema),
});
export type PlatformMigrationsStatus = z.infer<typeof PlatformMigrationsStatusSchema>;
