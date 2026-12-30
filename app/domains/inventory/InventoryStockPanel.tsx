import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory } from "~/core/schemas";

interface InventoryStockPanelProps {
  inventory: BranchInventory[];
  canWrite: boolean;
  stockDrafts: Record<string, string>;
  busyRowId: string | null;
  onStockDraftChange: (rowId: string, value: string) => void;
  onAdjustStock: (row: BranchInventory) => void;
}

export function InventoryStockPanel({
  inventory,
  canWrite,
  stockDrafts,
  busyRowId,
  onStockDraftChange,
  onAdjustStock,
}: InventoryStockPanelProps) {
  const { t } = useLocale();

  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
          <tr>
            <th className="px-4 py-3 font-medium">{t.branchLabel}</th>
            <th className="px-4 py-3 font-medium">SKU</th>
            <th className="px-4 py-3 font-medium">Product</th>
            <th className="px-4 py-3 font-medium">Current Stock</th>
            {canWrite && (
              <th className="px-4 py-3 text-right font-medium">{t.inventoryAdjustBtn}</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {inventory.length === 0 ? (
            <tr>
              <td colSpan={canWrite ? 5 : 4} className="px-4 py-8 text-center text-stone-500">
                No branch inventory records found.
              </td>
            </tr>
          ) : (
            inventory.map((row) => {
              const isBusy = busyRowId === row.id;
              return (
                <tr key={row.id} data-testid={`inventory-row-${row.id}`}>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-stone-900">{row.branch_name}</span>
                    <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      {row.branch_code}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-600">{row.sku}</td>
                  <td className="px-4 py-3 font-medium text-stone-900">{row.product_name}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-teal-800">
                    {row.stock_qty}
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Stock quantity for ${row.sku} at ${row.branch_name}`}
                          data-testid={`stock-input-${row.id}`}
                          value={stockDrafts[row.id] ?? String(row.stock_qty)}
                          onChange={(e) => onStockDraftChange(row.id, e.target.value)}
                          className="w-20 rounded border border-stone-300 bg-white px-2 py-1 text-right font-mono text-xs"
                        />
                        <button
                          type="button"
                          data-testid={`stock-adjust-${row.id}`}
                          disabled={isBusy}
                          onClick={() => onAdjustStock(row)}
                          className="rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.inventoryAdjustBtn}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
