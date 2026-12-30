import { z } from "zod";
import { TranslationsMapSchema } from "./auth.schema";

export const CategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  icon: z.string(),
  sort_order: z.number(),
  is_visible: z.boolean(),
  translations: TranslationsMapSchema,
  version_lock: z.number().int().optional().default(1),
});
export type Category = z.infer<typeof CategorySchema>;
export const CategoryListSchema = z.array(CategorySchema);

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
  image_url: z.string().nullable().optional(),
  seo_title: z.string().nullable().optional(),
  seo_description: z.string().nullable().optional(),
  translations: TranslationsMapSchema,
  is_active: z.boolean(),
  version_lock: z.number().int().optional().default(1),
});
export type Product = z.infer<typeof ProductSchema>;
export const PublicProductSchema = ProductSchema;
export const ProductListSchema = z.array(ProductSchema);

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
  version_lock: z.number().int().optional().default(1),
  created_at: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;
export const OrderListSchema = z.array(OrderSchema);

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
export const OrderRefundListSchema = z.array(OrderRefundSchema);

export const OrderItemSchema = z.object({
  id: z.string().optional(),
  product_id: z.string().nullable().optional(),
  sku: z.string(),
  product_name: z.string(),
  quantity: z.number(),
  unit_price_cents: z.number(),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderDetailSchema = OrderSchema.extend({
  items: z.array(OrderItemSchema).optional().default([]),
  refunds: z.array(OrderRefundSchema).optional().default([]),
});
export type OrderDetail = z.infer<typeof OrderDetailSchema>;
