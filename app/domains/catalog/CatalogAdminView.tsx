import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Plus, Trash2 } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function CatalogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [sku, setSku] = useState("");
  const [prodName, setProdName] = useState("");
  const [priceDollars, setPriceDollars] = useState("99");
  const [stockQty, setStockQty] = useState("25");
  const [categoryId, setCategoryId] = useState("");
  const [branchId, setBranchId] = useState(dashboard.branches[0]?.id || "");

  const load = useCallback(async () => {
    if (!token) return;
    const [cats, prods] = await Promise.all([
      commerceApi.listCategories(token),
      commerceApi.listProducts(token),
    ]);
    setCategories(cats);
    setProducts(prods);
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    try {
      await commerceApi.createCategory(token, { name: catName, slug: catSlug });
      setCatName("");
      setCatSlug("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    try {
      await commerceApi.createProduct(token, {
        sku,
        name: prodName,
        branch_id: branchId || null,
        category_id: categoryId || null,
        price_cents: Math.round(Number(priceDollars) * 100),
        stock_qty: Number(stockQty),
      });
      setSku("");
      setProdName("");
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.catalogTitle}</h1>
        <p className="font-mono text-xs text-stone-500">{dashboard.company.schema_name}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-stone-900">
            {t.categoriesHeading} ({categories.length})
          </h2>
          <div className="space-y-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-stone-900">{c.name}</span>
                  <span className="ml-2 font-mono text-stone-500">/{c.slug}</span>
                </div>
                {canWrite && token && (
                  <button
                    onClick={async () => {
                      await commerceApi.deleteCategory(token, c.id);
                      await load();
                    }}
                    className="text-stone-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {canWrite && (
            <form onSubmit={addCategory} className="space-y-2 border-t border-stone-100 pt-3">
              <input
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  setCatSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "")
                  );
                }}
                placeholder="Category name"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
              />
              <input
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="slug"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs"
              />
              <button className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white">
                <Plus className="h-3.5 w-3.5" /> {t.addCategory}
              </button>
            </form>
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-stone-900">
            {t.productsHeading} ({products.length})
          </h2>
          {canWrite && (
            <form
              onSubmit={addProduct}
              className="grid gap-2 rounded-lg bg-stone-50 p-3 sm:grid-cols-2"
            >
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU"
                required
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
              />
              <input
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Product Name"
                required
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">All Branches</option>
                {dashboard.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <button className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white sm:col-span-2">
                {t.addProduct}
              </button>
            </form>
          )}

          <div className="divide-y divide-stone-100">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <span className="font-mono text-stone-400">{p.sku}</span>{" "}
                  <span className="font-semibold text-stone-900">{p.name}</span>
                  {p.branch_name && (
                    <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      {p.branch_name}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatMoney(p.price_cents)}</span>
                  <span className="text-stone-500">qty {p.stock_qty}</span>
                  {canWrite && token && (
                    <button
                      onClick={async () => {
                        await commerceApi.deleteProduct(token, p.id);
                        await load();
                        await reloadDashboard();
                      }}
                      className="text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
