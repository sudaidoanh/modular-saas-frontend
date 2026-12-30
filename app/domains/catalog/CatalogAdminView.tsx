import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface CategoryDraft {
  name: string;
  slug: string;
}

interface ProductDraft {
  name: string;
  price_cents: string;
  stock_qty: string;
  branch_id: string;
}

export function CatalogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [sku, setSku] = useState("");
  const [prodName, setProdName] = useState("");
  const [priceDollars, setPriceDollars] = useState("99");
  const [stockQty, setStockQty] = useState("25");
  const [categoryId, setCategoryId] = useState("");
  const [branchId, setBranchId] = useState(dashboard.branches[0]?.id || "");

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catDraft, setCatDraft] = useState<CategoryDraft>({ name: "", slug: "" });
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodDraft, setProdDraft] = useState<ProductDraft>({
    name: "",
    price_cents: "0",
    stock_qty: "0",
    branch_id: "",
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    if (!token) return;
    setCategories(await commerceApi.listCategories(token));
  }, [token]);

  const loadProducts = useCallback(async () => {
    if (!token) return;
    const result = await commerceApi.listProductsPaged(token, {
      q: searchQuery.trim() || undefined,
      page,
      pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
    });
    setProducts(result.items);
    setTotalProducts(result.total);
  }, [token, searchQuery, page]);

  const load = useCallback(async () => {
    if (!token) return;
    await Promise.all([loadCategories(), loadProducts()]);
  }, [token, loadCategories, loadProducts]);

  useEffect(() => {
    loadCategories().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Load failed")
    );
  }, [loadCategories]);

  useEffect(() => {
    loadProducts().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [loadProducts]);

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

  function startEditCategory(category: Category) {
    setError("");
    setEditingCatId(category.id);
    setCatDraft({ name: category.name, slug: category.slug });
  }

  async function saveCategory(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!token) return;
    setBusyId(id);
    setError("");
    try {
      await commerceApi.updateCategory(token, id, {
        name: catDraft.name,
        slug: catDraft.slug,
      });
      setEditingCatId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update category");
    } finally {
      setBusyId(null);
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

  function startEditProduct(product: Product) {
    setError("");
    setEditingProdId(product.id);
    setProdDraft({
      name: product.name,
      price_cents: String(product.price_cents),
      stock_qty: String(product.stock_qty),
      branch_id: product.branch_id ?? "",
    });
  }

  async function saveProduct(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!token) return;
    setBusyId(id);
    setError("");
    try {
      await commerceApi.updateProduct(token, id, {
        name: prodDraft.name,
        price_cents: Math.round(Number(prodDraft.price_cents)),
        stock_qty: Math.round(Number(prodDraft.stock_qty)),
        branch_id: prodDraft.branch_id || null,
      });
      setEditingProdId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setBusyId(null);
    }
  }

  async function runDelete(action: (authToken: string) => Promise<unknown>) {
    if (!token) return;
    setError("");
    try {
      await action(token);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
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
            {categories.map((c) => {
              const isEditing = canWrite && editingCatId === c.id;
              const isBusy = busyId === c.id;

              return (
                <div
                  key={c.id}
                  className="rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-xs"
                >
                  {isEditing ? (
                    <form onSubmit={(e) => saveCategory(e, c.id)} className="space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          aria-label={`Edit name for category ${c.name}`}
                          value={catDraft.name}
                          onChange={(e) =>
                            setCatDraft((prev) => ({ ...prev, name: e.target.value }))
                          }
                          required
                          className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          aria-label={`Edit slug for category ${c.name}`}
                          value={catDraft.slug}
                          onChange={(e) =>
                            setCatDraft((prev) => ({ ...prev, slug: e.target.value }))
                          }
                          required
                          className="rounded border border-stone-300 bg-white px-2 py-1 font-mono text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          data-testid={`save-category-${c.id}`}
                          disabled={isBusy}
                          className="rounded bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.actionSave}
                        </button>
                        <button
                          type="button"
                          data-testid={`cancel-category-${c.id}`}
                          disabled={isBusy}
                          onClick={() => setEditingCatId(null)}
                          className="rounded border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          {t.actionCancel}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-stone-900">{c.name}</span>
                        <span className="ml-2 font-mono text-stone-500">/{c.slug}</span>
                      </div>
                      {canWrite && token && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid={`edit-category-${c.id}`}
                            onClick={() => startEditCategory(c)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900"
                          >
                            <Pencil className="h-3 w-3" /> {t.actionEdit}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete category ${c.name}`}
                            onClick={() =>
                              runDelete((authToken) => commerceApi.deleteCategory(authToken, c.id))
                            }
                            className="text-stone-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-stone-900">
              {t.productsHeading} ({totalProducts})
            </h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                data-testid="catalog-products-search"
                aria-label={t.searchPlaceholder}
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-52 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
              />
            </div>
          </div>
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
                <option value="">{t.allBranches}</option>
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
            {products.map((p) => {
              const isEditing = canWrite && editingProdId === p.id;
              const isBusy = busyId === p.id;

              return (
                <div key={p.id} className="py-2.5 text-xs">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => saveProduct(e, p.id)}
                      className="grid gap-2 rounded-lg bg-stone-50 p-2.5 sm:grid-cols-4"
                    >
                      <input
                        aria-label={`Edit name for product ${p.name}`}
                        value={prodDraft.name}
                        onChange={(e) =>
                          setProdDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                        className="rounded border border-stone-300 bg-white px-2 py-1 text-xs sm:col-span-2"
                      />
                      <input
                        type="number"
                        min={0}
                        aria-label={`Edit price_cents for product ${p.name}`}
                        value={prodDraft.price_cents}
                        onChange={(e) =>
                          setProdDraft((prev) => ({ ...prev, price_cents: e.target.value }))
                        }
                        required
                        className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        aria-label={`Edit stock_qty for product ${p.name}`}
                        value={prodDraft.stock_qty}
                        onChange={(e) =>
                          setProdDraft((prev) => ({ ...prev, stock_qty: e.target.value }))
                        }
                        required
                        className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                      />
                      <select
                        aria-label={`Edit branch for product ${p.name}`}
                        value={prodDraft.branch_id}
                        onChange={(e) =>
                          setProdDraft((prev) => ({ ...prev, branch_id: e.target.value }))
                        }
                        className="rounded border border-stone-300 bg-white px-2 py-1 text-xs sm:col-span-2"
                      >
                        <option value="">{t.allBranches}</option>
                        {dashboard.branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.code})
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2 sm:col-span-2 sm:justify-end">
                        <button
                          type="submit"
                          data-testid={`save-product-${p.id}`}
                          disabled={isBusy}
                          className="rounded bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.actionSave}
                        </button>
                        <button
                          type="button"
                          data-testid={`cancel-product-${p.id}`}
                          disabled={isBusy}
                          onClick={() => setEditingProdId(null)}
                          className="rounded border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          {t.actionCancel}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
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
                          <>
                            <button
                              type="button"
                              data-testid={`edit-product-${p.id}`}
                              onClick={() => startEditProduct(p)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900"
                            >
                              <Pencil className="h-3 w-3" /> {t.actionEdit}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete product ${p.name}`}
                              onClick={() =>
                                runDelete((authToken) => commerceApi.deleteProduct(authToken, p.id))
                              }
                              className="text-stone-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
            <span data-testid="catalog-pagination-summary" className="font-mono text-[11px]">
              {t.paginationTotal}: {totalProducts} · {page} /{" "}
              {Math.max(1, Math.ceil(totalProducts / PAGINATION.DEFAULT_PAGE_SIZE))}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="catalog-pagination-prev"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                {t.paginationPrev}
              </button>
              <button
                type="button"
                data-testid="catalog-pagination-next"
                disabled={
                  page >= Math.max(1, Math.ceil(totalProducts / PAGINATION.DEFAULT_PAGE_SIZE))
                }
                onClick={() =>
                  setPage((p) =>
                    Math.min(
                      Math.max(1, Math.ceil(totalProducts / PAGINATION.DEFAULT_PAGE_SIZE)),
                      p + 1
                    )
                  )
                }
                className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                {t.paginationNext}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
