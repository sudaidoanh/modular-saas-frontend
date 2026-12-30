import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { generateIdempotencyKey, inventoryApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { BranchInventory } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface ProductOption {
  product_id: string;
  sku: string;
  product_name: string;
}

export function InventoryTransferView() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const defaultFromBranchId = dashboard.actor.branch_scope_id || dashboard.branches[0]?.id || "";
  const defaultToBranchId =
    dashboard.branches.find((b) => b.id !== defaultFromBranchId)?.id ||
    dashboard.branches[0]?.id ||
    "";

  const [inventory, setInventory] = useState<BranchInventory[]>([]);
  const [productId, setProductId] = useState("");
  const [fromBranchId, setFromBranchId] = useState(defaultFromBranchId);
  const [toBranchId, setToBranchId] = useState(defaultToBranchId);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("inventory-transfer")
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("inventory-transfer"));

  const loadInventory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      setInventory(await inventoryApi.list(token));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const productOptions = useMemo<ProductOption[]>(() => {
    const byId = new Map<string, ProductOption>();
    for (const row of inventory) {
      if (!byId.has(row.product_id)) {
        byId.set(row.product_id, {
          product_id: row.product_id,
          sku: row.sku,
          product_name: row.product_name,
        });
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.sku.localeCompare(b.sku));
  }, [inventory]);

  useEffect(() => {
    if (!productId && productOptions.length > 0) {
      setProductId(productOptions[0].product_id);
    }
  }, [productId, productOptions]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");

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

    setSubmitting(true);
    try {
      await inventoryApi.transfer(
        token,
        {
          product_id: productId,
          from_branch_id: fromBranchId,
          to_branch_id: toBranchId,
          quantity: qty,
          notes: notes.trim(),
        },
        idempotencyKey
      );
      resetKey();
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_INVENTORY);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Stock transfer failed");
    } finally {
      setSubmitting(false);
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
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-stone-900">
          <ArrowLeftRight className="h-6 w-6 text-teal-700" />
          {t.inventoryTransferTitle}
        </h1>
      </div>

      {error && (
        <div
          data-testid="transfer-error"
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
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <div>
            <label
              htmlFor="transfer-product"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              Product
            </label>
            <select
              id="transfer-product"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                resetKey();
              }}
              required
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">Select product...</option>
              {productOptions.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.sku} — {p.product_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="transfer-from-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.inventoryFromBranch}
              </label>
              <select
                id="transfer-from-branch"
                value={fromBranchId}
                onChange={(e) => {
                  setFromBranchId(e.target.value);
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

            <div>
              <label
                htmlFor="transfer-to-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.inventoryToBranch}
              </label>
              <select
                id="transfer-to-branch"
                value={toBranchId}
                onChange={(e) => {
                  setToBranchId(e.target.value);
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
          </div>

          <div>
            <label
              htmlFor="transfer-quantity"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              {t.inventoryQuantity}
            </label>
            <input
              id="transfer-quantity"
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value);
                resetKey();
              }}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="transfer-notes"
              className="mb-1 block text-xs font-medium text-stone-700"
            >
              {t.inventoryNotesLabel}
            </label>
            <input
              id="transfer-notes"
              type="text"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                resetKey();
              }}
              placeholder="Restock transfer memo (optional)"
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
              disabled={submitting}
              data-testid="submit-transfer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {submitting ? t.saving : t.inventoryTransferBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
