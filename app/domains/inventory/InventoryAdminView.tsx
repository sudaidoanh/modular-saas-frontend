import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { ArrowLeftRight, RefreshCw, Warehouse } from "lucide-react";
import { inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { CRUD_ROUTES, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, StockTransfer } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { InventoryStockPanel } from "./InventoryStockPanel";
import { InventoryTransferPanel } from "./InventoryTransferPanel";

export function InventoryAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [inventory, setInventory] = useState<BranchInventory[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setError("");
    const [invRows, transferRows] = await Promise.all([
      selectedBranchId
        ? inventoryApi.list(token, { branchId: selectedBranchId })
        : inventoryApi.list(token),
      selectedBranchId
        ? inventoryApi.listTransfers(token, selectedBranchId)
        : inventoryApi.listTransfers(token),
    ]);
    setInventory(invRows);
    setTransfers(transferRows);
  }, [token, selectedBranchId]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Warehouse className="h-6 w-6 text-teal-700" />
            {t.inventoryTitle}
          </h1>
          <p className="mt-1 text-sm text-stone-600">{t.inventorySubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.branchLabel}
            data-testid="inventory-branch-filter"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
          >
            <option value="">{t.allBranches}</option>
            {dashboard.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {t.refresh}
          </button>
          {canWrite && (
            <Link
              to={CRUD_ROUTES.ADMIN_INVENTORY_TRANSFER}
              data-testid="new-stock-transfer-link"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> {t.newTransferBtn}
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div
          data-testid="inventory-error"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <InventoryStockPanel inventory={inventory} canWrite={canWrite} />
      <InventoryTransferPanel transfers={transfers} />
    </div>
  );
}
