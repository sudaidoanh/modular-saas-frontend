import { PAGINATION_LIMITS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { StockTransfer } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";

interface InventoryTransferPanelProps {
  transfers: StockTransfer[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function InventoryTransferPanel({
  transfers,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: InventoryTransferPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-900">
        {t.inventoryTransfersHistory} ({total})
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
              <th className="px-3 py-2.5 font-medium">{t.inventoryNotesLabel}</th>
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
