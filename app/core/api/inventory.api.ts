import { API_ENDPOINTS } from "../constants";
import {
  BranchInventoryListSchema,
  BranchInventorySchema,
  StockTransferListSchema,
  StockTransferSchema,
} from "../schemas";
import { buildQueryString, httpRequest, httpRequestPaged } from "./httpClient";

export const inventoryApi = {
  list: (token: string, params?: { branchId?: string; productId?: string; q?: string }) => {
    const qs = buildQueryString({
      branch_id: params?.branchId,
      product_id: params?.productId,
      q: params?.q,
    });
    return httpRequest(`${API_ENDPOINTS.ADMIN_INVENTORY}${qs}`, {
      token,
      schema: BranchInventoryListSchema,
    });
  },
  listStockPaginated: (
    token: string,
    params?: { branchId?: string; productId?: string; q?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_INVENTORY,
      token,
      {
        branch_id: params?.branchId,
        product_id: params?.productId,
        q: params?.q,
        page: params?.page,
        page_size: params?.pageSize,
      },
      BranchInventoryListSchema
    ),
  upsertStock: (
    token: string,
    payload: { branch_id: string; product_id: string; stock_qty: number },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_INVENTORY, {
      method: "PUT",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
      schema: BranchInventorySchema,
    }),
  listTransfers: (token: string, branchId?: string) => {
    const qs = buildQueryString({ branch_id: branchId });
    return httpRequest(`${API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS}${qs}`, {
      token,
      schema: StockTransferListSchema,
    });
  },
  listTransfersPaginated: (
    token: string,
    params?: { branchId?: string; q?: string; page?: number; pageSize?: number }
  ) =>
    httpRequestPaged(
      API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS,
      token,
      {
        branch_id: params?.branchId,
        q: params?.q,
        page: params?.page,
        page_size: params?.pageSize,
      },
      StockTransferListSchema
    ),
  transfer: (
    token: string,
    payload: {
      product_id: string;
      from_branch_id: string;
      to_branch_id: string;
      quantity: number;
      notes?: string;
    },
    idempotencyKey?: string
  ) =>
    httpRequest(API_ENDPOINTS.ADMIN_INVENTORY_TRANSFERS, {
      method: "POST",
      token,
      idempotencyKey,
      body: JSON.stringify(payload),
      schema: StockTransferSchema,
    }),
};
