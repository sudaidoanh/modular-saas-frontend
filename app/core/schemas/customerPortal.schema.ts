import { z } from "zod";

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
export const CustomerOrderListSchema = z.array(CustomerOrderSchema);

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
export const CustomerUnlockedLookupListSchema = z.array(CustomerUnlockedLookupSchema);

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
