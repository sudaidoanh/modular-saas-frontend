import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PAGINATION } from "~/core/constants";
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
  const [filterQuery, setFilterQuery] = useState("");
  const [page, setPage] = useState(1);

  const filteredInventory = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (row) =>
        row.sku.toLowerCase().includes(q) ||
        row.product_name.toLowerCase().includes(q) ||
        row.branch_name.toLowerCase().includes(q) ||
        row.branch_code.toLowerCase().includes(q)
    );
  }, [inventory, filterQuery]);

  const pageSize = PAGINATION.INVENTORY_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredInventory.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredInventory.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            data-testid="inventory-filter-input"
            aria-label={t.inventoryFilterPlaceholder}
            placeholder={t.inventoryFilterPlaceholder}
            value={filterQuery}
            onChange={(e) => {
              setFilterQuery(e.target.value);
              setPage(1);
            }}
            className="w-64 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
          />
        </div>
        <span
          data-testid="inventory-pagination-summary"
          className="font-mono text-[11px] text-stone-600"
        >
          {t.paginationTotal}: {filteredInventory.length} · {safePage} / {totalPages}
        </span>
      </div>

      <div className="overflow-x-auto">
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
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={canWrite ? 5 : 4} className="px-4 py-8 text-center text-stone-500">
                  {filterQuery.trim()
                    ? t.inventoryEmptyFilter
                    : "No branch inventory records found."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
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
                            className="whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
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

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-2.5 text-xs">
          <button
            type="button"
            data-testid="inventory-pagination-prev"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
          >
            {t.paginationPrev}
          </button>
          <button
            type="button"
            data-testid="inventory-pagination-next"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
          >
            {t.paginationNext}
          </button>
        </div>
      )}
    </div>
  );
}
