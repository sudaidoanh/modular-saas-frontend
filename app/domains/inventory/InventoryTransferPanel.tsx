import React from "react";
import { ArrowLeftRight } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, StockTransfer } from "~/core/schemas";

export interface InventoryProductOption {
  product_id: string;
  sku: string;
  product_name: string;
}

interface InventoryTransferPanelProps {
  canWrite: boolean;
  branches: Branch[];
  productOptions: InventoryProductOption[];
  transfers: StockTransfer[];
  productId: string;
  fromBranchId: string;
  toBranchId: string;
  quantity: string;
  notes: string;
  submittingTransfer: boolean;
  onProductIdChange: (value: string) => void;
  onFromBranchIdChange: (value: string) => void;
  onToBranchIdChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onTransfer: (e: React.FormEvent) => void;
}

export function InventoryTransferPanel({
  canWrite,
  branches,
  productOptions,
  transfers,
  productId,
  fromBranchId,
  toBranchId,
  quantity,
  notes,
  submittingTransfer,
  onProductIdChange,
  onFromBranchIdChange,
  onToBranchIdChange,
  onQuantityChange,
  onNotesChange,
  onTransfer,
}: InventoryTransferPanelProps) {
  const { t } = useLocale();

  return (
    <>
      {canWrite && (
        <form
          onSubmit={onTransfer}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-5"
        >
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-stone-900">{t.inventoryTransferTitle}</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <label
                htmlFor="transfer-product"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                Product
              </label>
              <select
                id="transfer-product"
                value={productId}
                onChange={(e) => onProductIdChange(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">Select product...</option>
                {productOptions.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.sku} — {p.product_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="transfer-from-branch"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                {t.inventoryFromBranch}
              </label>
              <select
                id="transfer-from-branch"
                value={fromBranchId}
                onChange={(e) => onFromBranchIdChange(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="transfer-to-branch"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                {t.inventoryToBranch}
              </label>
              <select
                id="transfer-to-branch"
                value={toBranchId}
                onChange={(e) => onToBranchIdChange(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="transfer-quantity"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                {t.inventoryQuantity}
              </label>
              <input
                id="transfer-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => onQuantityChange(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-60 flex-1">
              <label
                htmlFor="transfer-notes"
                className="mb-1 block text-[11px] font-medium text-stone-600"
              >
                Notes
              </label>
              <input
                id="transfer-notes"
                type="text"
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder="Restock transfer memo (optional)"
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submittingTransfer}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> {t.inventoryTransferBtn}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.inventoryTransfersHistory} ({transfers.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-3 py-2.5 font-medium">Timestamp</th>
                <th className="px-3 py-2.5 font-medium">SKU / Product</th>
                <th className="px-3 py-2.5 font-medium">Route</th>
                <th className="px-3 py-2.5 font-medium">{t.inventoryQuantity}</th>
                <th className="px-3 py-2.5 font-medium">Actor</th>
                <th className="px-3 py-2.5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {transfers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-stone-500">
                    No stock transfers recorded yet.
                  </td>
                </tr>
              ) : (
                transfers.map((tr) => (
                  <tr key={tr.id} data-testid={`transfer-row-${tr.id}`}>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-stone-500">
                      {tr.created_at}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-stone-500">{tr.sku}</span>{" "}
                      <span className="font-medium text-stone-900">{tr.product_name}</span>
                    </td>
                    <td className="px-3 py-2.5 text-stone-700">
                      <span className="font-medium text-stone-900">{tr.from_branch_name}</span>
                      <span className="mx-1.5 text-stone-400">→</span>
                      <span className="font-medium text-teal-800">{tr.to_branch_name}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-stone-900">
                      {tr.quantity}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">{tr.transferred_by_email}</td>
                    <td className="px-3 py-2.5 text-stone-500">{tr.notes || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
