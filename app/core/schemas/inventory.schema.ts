import { z } from "zod";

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
export const BranchInventoryListSchema = z.array(BranchInventorySchema);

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
export const StockTransferListSchema = z.array(StockTransferSchema);
