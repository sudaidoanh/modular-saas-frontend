import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Plus } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { CRUD_ROUTES, PAGINATION, PAGINATION_LIMITS, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category, Product } from "~/core/schemas";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { CatalogCategoriesPanel } from "./CatalogCategoriesPanel";
import { CatalogProductsPanel } from "./CatalogProductsPanel";

type DeleteTarget =
  | { kind: "category"; id: string; label: string }
  | { kind: "product"; id: string; label: string }
  | null;

export function CatalogAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [categories, setCategories] = useState<Category[]>([]);
  const [totalCategories, setTotalCategories] = useState(0);
  const [catPage, setCatPage] = useState(1);
  const [catPageSize, setCatPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    if (!token) return;
    const result = await commerceApi.listCategoriesPaginated(token, {
      page: catPage,
      pageSize: catPageSize,
    });
    setCategories(result.items);
    setTotalCategories(result.total);
  }, [token, catPage, catPageSize]);

  const loadProducts = useCallback(async () => {
    if (!token) return;
    const result = await commerceApi.listProductsPaged(token, {
      q: searchQuery.trim() || undefined,
      page,
      pageSize,
    });
    setProducts(result.items);
    setTotalProducts(result.total);
  }, [token, searchQuery, page, pageSize]);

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

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      if (deleteTarget.kind === "category") {
        await commerceApi.deleteCategory(token, deleteTarget.id);
      } else {
        await commerceApi.deleteProduct(token, deleteTarget.id);
      }
      setDeleteTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.catalogTitle}</h1>
          <p className="font-mono text-xs text-stone-500">{dashboard.company.schema_name}</p>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={CRUD_ROUTES.ADMIN_CATALOG_CATEGORY_NEW}
              data-testid="new-category-link"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" /> {t.newCategoryBtn}
            </Link>
            <Link
              to={CRUD_ROUTES.ADMIN_CATALOG_NEW}
              data-testid="new-product-link"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> {t.newProductBtn}
            </Link>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-6">
        <CatalogCategoriesPanel
          categories={categories}
          totalCategories={totalCategories}
          page={catPage}
          pageSize={catPageSize}
          canWrite={canWrite}
          hasToken={Boolean(token)}
          onPageChange={setCatPage}
          onPageSizeChange={(nextSize) => {
            setCatPageSize(Math.min(PAGINATION_LIMITS.MAX_PAGE_SIZE, nextSize));
            setCatPage(1);
          }}
          onRequestDeleteCategory={(category) =>
            setDeleteTarget({ kind: "category", id: category.id, label: category.name })
          }
        />

        <CatalogProductsPanel
          products={products}
          totalProducts={totalProducts}
          searchQuery={searchQuery}
          page={page}
          pageSize={pageSize}
          canWrite={canWrite}
          hasToken={Boolean(token)}
          onSearchChange={(value) => {
            setSearchQuery(value);
            setPage(1);
          }}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(Math.min(PAGINATION_LIMITS.MAX_PAGE_SIZE, nextSize));
            setPage(1);
          }}
          onRequestDeleteProduct={(product) =>
            setDeleteTarget({ kind: "product", id: product.id, label: product.name })
          }
        />
      </div>

      <ConfirmDangerModal
        open={deleteTarget !== null}
        title={t.dangerDeleteTitle}
        description={deleteTarget ? `${deleteTarget.label} — ${t.dangerDeleteDesc}` : ""}
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
