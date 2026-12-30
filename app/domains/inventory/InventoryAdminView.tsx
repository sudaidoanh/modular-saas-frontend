import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { ArrowLeftRight, RefreshCw, Warehouse } from "lucide-react";
import { inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, StockTransfer } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface ProductOption {
  product_id: string;
  sku: string;
  product_name: string;
}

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
  const [knownProducts, setKnownProducts] = useState<ProductOption[]>([]);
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
      const byId = new Map<string, ProductOption>(prev.map((p) => [p.product_id, p]));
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

      {/* Per-Branch Stock Matrix */}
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
                            onChange={(e) =>
                              setStockDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))
                            }
                            className="w-20 rounded border border-stone-300 bg-white px-2 py-1 text-right font-mono text-xs"
                          />
                          <button
                            type="button"
                            data-testid={`stock-adjust-${row.id}`}
                            disabled={isBusy}
                            onClick={() => handleAdjustStock(row)}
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

      {/* Inter-Branch Stock Transfer Form */}
      {canWrite && (
        <form
          onSubmit={handleTransfer}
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
                onChange={(e) => setProductId(e.target.value)}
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
                onChange={(e) => setFromBranchId(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {dashboard.branches.map((b) => (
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
                onChange={(e) => setToBranchId(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {dashboard.branches.map((b) => (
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
                onChange={(e) => setQuantity(e.target.value)}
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
                onChange={(e) => setNotes(e.target.value)}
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

      {/* Transfer Audit Log */}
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
    </div>
  );
}
