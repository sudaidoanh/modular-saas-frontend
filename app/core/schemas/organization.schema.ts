import { z } from "zod";
import { TranslationsMapSchema } from "./auth.schema";
import { RetentionNoticeSchema } from "./billing.schema";
import { CustomPageSchema } from "./customPage.schema";

export const BranchSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  city: z.string(),
  address: z.string(),
  manager_name: z.string(),
  description: z.string().optional().default(""),
  translations: TranslationsMapSchema,
  is_headquarters: z.boolean(),
  is_active: z.boolean(),
  version_lock: z.number().int().optional().default(1),
  created_at: z.string(),
});
export type Branch = z.infer<typeof BranchSchema>;
export const BranchListSchema = z.array(BranchSchema);

export const MenuLinkSchema = z.object({
  label: z.string(),
  label_vi: z.string().optional(),
  href: z.string(),
});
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
  label_vi: z.string().optional(),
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
  logo_url: z.string().nullable().optional(),
  accent_color: z.string(),
  surface_theme: z.string(),
  seo_title: z.string(),
  seo_description: z.string(),
  seo_keywords: z.string(),
  header_menu: z.array(MenuLinkSchema),
  homepage_blocks: z.array(HomepageBlockSchema),
  sidebar_items: z.array(SidebarItemSchema),
  show_storefront_sidebar: z.boolean().optional().default(true),
  storefront_sidebar: z.array(SidebarItemSchema).optional().default([]),
  custom_pages: z.array(CustomPageSchema).optional().default([]),
  home_featured_limit: z.number().int().optional().default(4),
  home_blog_limit: z.number().int().optional().default(3),
  home_lookup_limit: z.number().int().optional().default(3),
  dashboard_panels: z.array(DashboardPanelSchema),
  translations: TranslationsMapSchema,
  version_lock: z.number().int().optional().default(1),
  updated_at: z.string(),
});
export type WorkspaceUiConfig = z.infer<typeof WorkspaceUiConfigSchema>;

export const LogoUploadResponseSchema = z.object({
  logo_url: z.string(),
  version_lock: z.number().int().optional(),
  content_type: z.string().optional(),
  size_bytes: z.number().int().optional(),
});
export type LogoUploadResponse = z.infer<typeof LogoUploadResponseSchema>;

export const PublicCompanySummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  industry: z.string(),
  schema_name: z.string(),
  plan_code: z.string(),
  enabled_modules: z.array(z.string()),
  version_lock: z.number().int().optional().default(1),
});
export type PublicCompanySummary = z.infer<typeof PublicCompanySummarySchema>;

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
    module_discount_pct: z.number().int().optional().default(0),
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
  retention_notices: z.array(RetentionNoticeSchema).optional().default([]),
  actor: z.object({
    email: z.string(),
    full_name: z.string(),
    role: z.string(),
    branch_scope_id: z.string().nullable(),
    permissions: z.array(z.string()),
    is_temp_maintenance: z.boolean().optional().default(false),
    expires_at: z.string().nullable().optional().default(null),
  }),
});
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;
