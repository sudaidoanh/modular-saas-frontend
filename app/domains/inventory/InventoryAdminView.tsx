import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { RefreshCw, Warehouse } from "lucide-react";
import { inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, StockTransfer } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { InventoryStockPanel } from "./InventoryStockPanel";
import { InventoryTransferPanel, type InventoryProductOption } from "./InventoryTransferPanel";

export function InventoryAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const defaultFromBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const defaultToBranchId =
    dashboard.branches.find((b) => b.id !== defaultFromBranchId)?.id ||
    dashboard.branches[0]?.id ||
    "";

  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [inventory, setInventory] = useState<BranchInventory[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [knownProducts, setKnownProducts] = useState<InventoryProductOption[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});

  const [productId, setProductId] = useState("");
  const [fromBranchId, setFromBranchId] = useState(defaultFromBranchId);
  const [toBranchId, setToBranchId] = useState(defaultToBranchId);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");

  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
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
    setStockDrafts(Object.fromEntries(invRows.map((row) => [row.id, String(row.stock_qty)])));

    setKnownProducts((prev) => {
      const byId = new Map<string, InventoryProductOption>(prev.map((p) => [p.product_id, p]));
      for (const row of invRows) {
        byId.set(row.product_id, {
          product_id: row.product_id,
          sku: row.sku,
          product_name: row.product_name,
        });
      }
      return Array.from(byId.values()).sort((a, b) => a.sku.localeCompare(b.sku));
    });
  }, [token, selectedBranchId]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  const productOptions = useMemo(() => knownProducts, [knownProducts]);

  useEffect(() => {
    if (!productId && productOptions.length > 0) {
      setProductId(productOptions[0].product_id);
    }
  }, [productId, productOptions]);

  async function handleAdjustStock(row: BranchInventory) {
    if (!token) return;
    const rawValue = stockDrafts[row.id] ?? String(row.stock_qty);
    if (rawValue.trim() === "") {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }
    const parsedQty = Number(rawValue);
    if (!Number.isInteger(parsedQty) || parsedQty < 0) {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }

    setBusyRowId(row.id);
    setError("");
    setNotice("");
    try {
      await inventoryApi.upsertStock(token, {
        branch_id: row.branch_id,
        product_id: row.product_id,
        stock_qty: parsedQty,
      });
      setNotice(`${t.inventoryAdjustBtn}: ${row.sku} (${row.branch_name}) -> ${parsedQty}`);
      await load();
      await reloadDashboard();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update stock");
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setNotice("");

    if (!productId) {
      setError("Please select a product to transfer.");
      return;
    }
    if (!fromBranchId || !toBranchId) {
      setError("Please select both source and destination branches.");
      return;
    }
    if (fromBranchId === toBranchId) {
      setError("Source and destination branches must be different.");
      return;
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Transfer quantity must be an integer of at least 1.");
      return;
    }

    setSubmittingTransfer(true);
    try {
      await inventoryApi.transfer(token, {
        product_id: productId,
        from_branch_id: fromBranchId,
        to_branch_id: toBranchId,
        quantity: qty,
        notes: notes.trim(),
      });
      const movedProduct = productOptions.find((p) => p.product_id === productId);
      setNotice(
        `${t.inventoryTransferBtn}: ${movedProduct ? movedProduct.sku : productId} x${qty}`
      );
      setQuantity("1");
      setNotes("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Stock transfer failed");
    } finally {
      setSubmittingTransfer(false);
    }
  }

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
        </div>
      </div>

      {notice && (
        <div
          data-testid="inventory-notice"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          {notice}
        </div>
      )}
      {error && (
        <div
          data-testid="inventory-error"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <InventoryStockPanel
        inventory={inventory}
        canWrite={canWrite}
        stockDrafts={stockDrafts}
        busyRowId={busyRowId}
        onStockDraftChange={(rowId, value) =>
          setStockDrafts((prev) => ({ ...prev, [rowId]: value }))
        }
        onAdjustStock={handleAdjustStock}
      />

      <InventoryTransferPanel
        canWrite={canWrite}
        branches={dashboard.branches}
        productOptions={productOptions}
        transfers={transfers}
        productId={productId}
        fromBranchId={fromBranchId}
        toBranchId={toBranchId}
        quantity={quantity}
        notes={notes}
        submittingTransfer={submittingTransfer}
        onProductIdChange={setProductId}
        onFromBranchIdChange={setFromBranchId}
        onToBranchIdChange={setToBranchId}
        onQuantityChange={setQuantity}
        onNotesChange={setNotes}
        onTransfer={handleTransfer}
      />
    </div>
  );
}
