import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PERMISSIONS, adminCatalogEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { TranslationsPreviewCard } from "~/core/ui/TranslationsPreviewCard";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

export function CatalogProductDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canWrite = dashboard.actor.permissions.includes(PERMISSIONS.CATALOG_WRITE);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      setProduct(await commerceApi.getProductById(token, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  async function handleDelete() {
    if (!token || !product) return;
    setDeleting(true);
    setError("");
    try {
      await commerceApi.deleteProduct(token, product.id);
      setConfirmOpen(false);
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_CATALOG);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={APP_ROUTES.ADMIN_CATALOG}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
        </Link>

        {product && canWrite && (
          <div className="flex items-center gap-2">
            <Link
              to={adminCatalogEditPath(product.id)}
              data-testid="detail-edit-product"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" /> {t.editRecord}
            </Link>
            <button
              type="button"
              data-testid="detail-delete-product"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t.actionDelete}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : !product ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <div className="space-y-6 rounded-xl border border-stone-200 bg-white p-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <img
                src={resolveAssetUrl(product.image_url) ?? CURATED_IMAGES.PRODUCT_COAT}
                alt={product.translations?.[locale]?.name?.trim() || product.name}
                className="aspect-square w-full rounded-xl border border-stone-200 bg-stone-50 object-cover"
              />
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs text-stone-700">
                  {product.sku}
                </span>
                <span
                  data-testid="product-version-lock"
                  className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs text-teal-800"
                >
                  {t.versionLockLabel}: v{product.version_lock}
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-xs ${
                    product.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {product.is_active ? t.statusActive : t.statusArchived}
                </span>
              </div>

              <h1 className="text-2xl font-bold text-stone-900">
                {product.translations?.[locale]?.name?.trim() || product.name}
              </h1>

              <p className="text-sm leading-relaxed text-stone-600">
                {product.translations?.[locale]?.description?.trim() ||
                  product.description ||
                  "No product description provided."}
              </p>

              <dl className="grid gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    {t.catalogPriceLabel}
                  </dt>
                  <dd className="mt-1 text-lg font-bold text-stone-900">
                    {formatMoney(product.price_cents, product.currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    {t.catalogStockLabel}
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-teal-800">
                    {product.stock_qty}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Category
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-800">
                    {product.category_name || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    {t.branchLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-800">
                    {product.branch_name || t.allBranches}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    {t.seoTitleLabel}
                  </dt>
                  <dd className="mt-1 text-xs font-medium text-stone-800">
                    {product.translations?.[locale]?.seo_title?.trim() || product.seo_title || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    {t.seoDescLabel}
                  </dt>
                  <dd className="mt-1 text-xs text-stone-700">
                    {product.translations?.[locale]?.seo_description?.trim() ||
                      product.seo_description ||
                      "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <TranslationsPreviewCard
            translations={product.translations}
            fields={[
              { key: "name", label: "Product Name" },
              { key: "description", label: "Description" },
              { key: "seo_title", label: t.seoTitleLabel },
              { key: "seo_description", label: t.seoDescLabel },
            ]}
          />
        </div>
      )}

      <ConfirmDangerModal
        open={confirmOpen}
        title={t.dangerDeleteTitle}
        description={product ? `${product.name} (${product.sku}) — ${t.dangerDeleteDesc}` : ""}
        confirmLabel={t.actionDelete}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
