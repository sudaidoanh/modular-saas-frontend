import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, Product } from "~/core/schemas";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { CatalogCategoriesPanel, type CategoryDraft } from "./CatalogCategoriesPanel";
import { CatalogProductsPanel, type ProductDraft } from "./CatalogProductsPanel";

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
        <CatalogCategoriesPanel
          categories={categories}
          canWrite={canWrite}
          hasToken={Boolean(token)}
          catName={catName}
          catSlug={catSlug}
          editingCatId={editingCatId}
          catDraft={catDraft}
          busyId={busyId}
          onCatNameChange={setCatName}
          onCatSlugChange={setCatSlug}
          onCatDraftChange={setCatDraft}
          onAddCategory={addCategory}
          onStartEditCategory={startEditCategory}
          onSaveCategory={saveCategory}
          onCancelEditCategory={() => setEditingCatId(null)}
          onDeleteCategory={(id) =>
            runDelete((authToken) => commerceApi.deleteCategory(authToken, id))
          }
        />

        <CatalogProductsPanel
          products={products}
          categories={categories}
          branches={dashboard.branches}
          totalProducts={totalProducts}
          searchQuery={searchQuery}
          page={page}
          canWrite={canWrite}
          hasToken={Boolean(token)}
          sku={sku}
          prodName={prodName}
          priceDollars={priceDollars}
          stockQty={stockQty}
          categoryId={categoryId}
          branchId={branchId}
          editingProdId={editingProdId}
          prodDraft={prodDraft}
          busyId={busyId}
          onSearchChange={(value) => {
            setSearchQuery(value);
            setPage(1);
          }}
          onPageChange={setPage}
          onSkuChange={setSku}
          onProdNameChange={setProdName}
          onPriceDollarsChange={setPriceDollars}
          onStockQtyChange={setStockQty}
          onCategoryIdChange={setCategoryId}
          onBranchIdChange={setBranchId}
          onProdDraftChange={setProdDraft}
          onAddProduct={addProduct}
          onStartEditProduct={startEditProduct}
          onSaveProduct={saveProduct}
          onCancelEditProduct={() => setEditingProdId(null)}
          onDeleteProduct={(id) =>
            runDelete((authToken) => commerceApi.deleteProduct(authToken, id))
          }
        />
      </div>
    </div>
  );
}
