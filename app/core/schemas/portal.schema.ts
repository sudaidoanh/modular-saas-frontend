import { z } from "zod";
import { CategorySchema, ProductSchema } from "./commerce.schema";
import { BlogPostSchema, LookupPreviewSchema } from "./content.schema";
import { CustomPageSchema } from "./customPage.schema";
import {
  BranchSchema,
  PublicCompanySummarySchema,
  WorkspaceUiConfigSchema,
} from "./organization.schema";

export const PortalBundleSchema = z.object({
  company: PublicCompanySummarySchema,
  cloud_provider: z.string(),
  ui_config: WorkspaceUiConfigSchema,
  branches: z.array(BranchSchema),
  categories: z.array(CategorySchema),
  products: z.array(ProductSchema),
  blog_posts: z.array(BlogPostSchema),
  lookup_records: z.array(LookupPreviewSchema),
  total_products: z.number().int().optional(),
  total_blog_posts: z.number().int().optional(),
  total_lookup_records: z.number().int().optional(),
});
export type PortalBundle = z.infer<typeof PortalBundleSchema>;
export const PublicPortalSchema = PortalBundleSchema;
export type PublicPortal = PortalBundle;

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

export const PublicCustomPageSchema = z.object({
  company: PublicCompanySummarySchema,
  cloud_provider: z.string(),
  ui_config: WorkspaceUiConfigSchema,
  page: CustomPageSchema,
  branches: z.array(BranchSchema),
  categories: z.array(CategorySchema),
  products: z.array(ProductSchema),
});
export type PublicCustomPage = z.infer<typeof PublicCustomPageSchema>;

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
  custom_page_slugs: z
    .array(
      z.object({
        slug: z.string(),
        updated_at: z.string(),
      })
    )
    .optional()
    .default([]),
});
export type SitemapData = z.infer<typeof SitemapDataSchema>;
