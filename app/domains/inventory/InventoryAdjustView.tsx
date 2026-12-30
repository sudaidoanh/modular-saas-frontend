import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { commerceApi, generateIdempotencyKey, inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory, Product } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function InventoryAdjustView() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const initialBranch =
    searchParams.get("branch_id") ||
    dashboard.actor.branch_scope_id ||
    dashboard.branches[0]?.id ||
    "";

  const [branchId, setBranchId] = useState(initialBranch);
  const [rows, setRows] = useState<BranchInventory[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [mode, setMode] = useState<"target" | "delta">("target");
  const [targetQty, setTargetQty] = useState("");
  const [deltaQty, setDeltaQty] = useState("0");
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("inventory-adjust")
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("inventory-adjust"));

  const loadData = useCallback(async () => {
    if (!token || !productId) return;
    setLoading(true);
    setError("");
    try {
      const [invRows, prod] = await Promise.all([
        inventoryApi.list(token, { productId }),
        commerceApi.getProductById(token, productId).catch(() => null),
      ]);
      setRows(invRows);
      setProduct(prod);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [token, productId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const currentRow = useMemo(
    () => rows.find((r) => r.branch_id === branchId) ?? null,
    [rows, branchId]
  );
  const currentStock = currentRow?.stock_qty ?? 0;

  useEffect(() => {
    setTargetQty(String(currentStock));
    setDeltaQty("0");
  }, [currentStock, branchId]);

  const productSku = product?.sku || rows[0]?.sku || productId || "";
  const productName = product?.name || rows[0]?.product_name || "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !productId || !branchId) return;
    setError("");

    let nextStock: number;
    if (mode === "target") {
      if (targetQty.trim() === "") {
        setError("Stock quantity must be a non-negative integer.");
        return;
      }
      nextStock = Number(targetQty);
    } else {
      if (deltaQty.trim() === "") {
        setError("Delta quantity must be a valid integer.");
        return;
      }
      const delta = Number(deltaQty);
      if (!Number.isInteger(delta)) {
        setError("Delta quantity must be a valid integer.");
        return;
      }
      nextStock = currentStock + delta;
    }

    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }

    setSaving(true);
    try {
      await inventoryApi.upsertStock(
        token,
        {
          branch_id: branchId,
          product_id: productId,
          stock_qty: nextStock,
        },
        idempotencyKey
      );
      resetKey();
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_INVENTORY);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to adjust stock");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={APP_ROUTES.ADMIN_INVENTORY}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">{t.inventoryAdjustTitle}</h1>
        {productName && (
          <p className="mt-1 text-xs text-stone-600">
            <span className="font-mono text-stone-500">{productSku}</span> · {productName}
          </p>
        )}
      </div>

      {error && (
        <div
          data-testid="adjust-error"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="adjust-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.branchLabel}
              </label>
              <select
                id="adjust-branch"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  resetKey();
                }}
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {dashboard.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
              <p className="text-[11px] font-medium uppercase text-stone-500">
                {t.inventoryCurrentStockLabel}
              </p>
              <p
                data-testid="adjust-current-stock"
                className="mt-1 font-mono text-xl font-bold text-teal-800"
              >
                {currentStock}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("target");
                resetKey();
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                mode === "target"
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {t.inventoryAdjustModeTarget}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("delta");
                resetKey();
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                mode === "delta"
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {t.inventoryAdjustModeDelta}
            </button>
          </div>

          {mode === "target" ? (
            <div>
              <label
                htmlFor="adjust-target-qty"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.inventoryTargetStockLabel}
              </label>
              <input
                id="adjust-target-qty"
                type="number"
                min={0}
                step={1}
                value={targetQty}
                onChange={(e) => {
                  setTargetQty(e.target.value);
                  resetKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="adjust-delta-qty"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.inventoryDeltaLabel}
              </label>
              <input
                id="adjust-delta-qty"
                type="number"
                step={1}
                value={deltaQty}
                onChange={(e) => {
                  setDeltaQty(e.target.value);
                  resetKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          )}

          <div>
            <label htmlFor="adjust-notes" className="mb-1 block text-xs font-medium text-stone-700">
              {t.inventoryNotesLabel}
            </label>
            <input
              id="adjust-notes"
              type="text"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                resetKey();
              }}
              placeholder="Cycle count reconciliation memo (optional)"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_INVENTORY}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-adjust-stock"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : t.inventoryAdjustBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
