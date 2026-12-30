import { Link } from "react-router";
import { Search, SlidersHorizontal } from "lucide-react";
import { PAGINATION_LIMITS, adminInventoryAdjustPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface InventoryStockPanelProps {
  inventory: BranchInventory[];
  total: number;
  page: number;
  pageSize: number;
  filterQuery: string;
  canWrite: boolean;
  onFilterChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function InventoryStockPanel({
  inventory,
  total,
  page,
  pageSize,
  filterQuery,
  canWrite,
  onFilterChange,
  onPageChange,
  onPageSizeChange,
}: InventoryStockPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-3">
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
              onChange={(e) => onFilterChange(e.target.value)}
              className="w-64 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
            />
          </div>
          <span className="font-mono text-[11px] text-stone-600">
            {t.paginationTotal}: {total}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-4 py-3 font-medium">{t.branchLabel}</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">{t.inventoryCurrentStockLabel}</th>
                {canWrite && <th className="px-4 py-3 text-right font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={canWrite ? 5 : 4} className="px-4 py-8 text-center text-stone-500">
                    {filterQuery.trim()
                      ? t.inventoryEmptyFilter
                      : "No branch inventory records found."}
                  </td>
                </tr>
              ) : (
                inventory.map((row) => (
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
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          to={adminInventoryAdjustPath(row.product_id, row.branch_id)}
                          data-testid={`stock-adjust-${row.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-800 hover:bg-stone-50"
                        >
                          <SlidersHorizontal className="h-3 w-3" /> {t.inventoryAdjustBtn}
                        </Link>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={total}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}
