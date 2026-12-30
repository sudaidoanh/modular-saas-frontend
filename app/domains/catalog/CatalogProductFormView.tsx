import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { commerceApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, CURATED_IMAGES, PRODUCT_IMAGE_PRESETS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Category } from "~/core/schemas";
import { isSafeAssetUrl } from "~/core/tenant/tenantHost";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

interface CatalogProductFormViewProps {
  mode: "create" | "edit";
}

export function CatalogProductFormView({ mode }: CatalogProductFormViewProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();

  const [categories, setCategories] = useState<Category[]>([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState<string>(CURATED_IMAGES.PRODUCT_COAT);
  const [branchId, setBranchId] = useState(dashboard.branches[0]?.id || "");
  const [categoryId, setCategoryId] = useState("");
  const [priceDollars, setPriceDollars] = useState("99.00");
  const [stockQty, setStockQty] = useState("25");
  const [versionLock, setVersionLock] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("product-create")
  );
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageUrlError, setImageUrlError] = useState("");
  const [staleConflict, setStaleConflict] = useState(false);

  const resetCreateKey = () => {
    if (mode === "create") {
      setIdempotencyKey(generateIdempotencyKey("product-create"));
    }
  };

  const loadRecord = useCallback(async () => {
    if (!token) return;
    setLoading(mode === "edit");
    setError("");
    setImageUrlError("");
    setStaleConflict(false);
    try {
      const catList = await commerceApi.listCategories(token);
      setCategories(catList);
      if (mode === "edit" && id) {
        const prod = await commerceApi.getProductById(token, id);
        setSku(prod.sku);
        setName(prod.name);
        setDescription(prod.description || "");
        setImageUrl(prod.image_url || "");
        setBranchId(prod.branch_id ?? "");
        setCategoryId(prod.category_id ?? "");
        setPriceDollars((prod.price_cents / 100).toFixed(2));
        setStockQty(String(prod.stock_qty));
        setVersionLock(prod.version_lock);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [token, mode, id]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setImageUrlError("");
    setStaleConflict(false);

    const trimmedImageUrl = imageUrl.trim();
    if (trimmedImageUrl && !isSafeAssetUrl(trimmedImageUrl)) {
      setImageUrlError(t.invalidImageUrlError);
      return;
    }

    setSaving(true);
    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      description: description.trim(),
      image_url: trimmedImageUrl || null,
      branch_id: branchId || null,
      category_id: categoryId || null,
      price_cents: Math.round(Number(priceDollars) * 100),
      stock_qty: Math.round(Number(stockQty)),
    };

    try {
      if (mode === "create") {
        await commerceApi.createProduct(token, payload, idempotencyKey);
        setIdempotencyKey(generateIdempotencyKey("product-create"));
      } else if (id) {
        await commerceApi.updateProduct(token, id, {
          ...payload,
          version_lock: versionLock,
        });
      }
      await reloadDashboard();
      navigate(APP_ROUTES.ADMIN_CATALOG);
    } catch (err: unknown) {
      if (mode === "edit" && isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to save product");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={APP_ROUTES.ADMIN_CATALOG}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {mode === "create" ? t.createProductTitle : t.editProductTitle}
          </h1>
        </div>
        {mode === "edit" && (
          <span
            data-testid="product-form-version"
            className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
          >
            {t.versionLockLabel}: v{versionLock}
          </span>
        )}
      </div>

      {staleConflict && <StaleVersionBanner onReload={loadRecord} reloading={loading} />}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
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
                htmlFor="product-sku"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                SKU
              </label>
              <input
                id="product-sku"
                value={sku}
                onChange={(e) => {
                  setSku(e.target.value);
                  resetCreateKey();
                }}
                placeholder="SKU-001"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="product-name"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Product Name
              </label>
              <input
                id="product-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  resetCreateKey();
                }}
                placeholder="Single Origin Reserve"
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="product-description"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Description
              </label>
              <textarea
                id="product-description"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="product-image-url"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.imageUrlLabel}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <img
                  src={isSafeAssetUrl(imageUrl) ? imageUrl.trim() : CURATED_IMAGES.PRODUCT_COAT}
                  alt={name || "Product preview"}
                  data-testid="product-image-preview"
                  className="h-20 w-20 shrink-0 rounded-lg border border-stone-200 bg-stone-50 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <input
                    id="product-image-url"
                    type="text"
                    value={imageUrl}
                    aria-invalid={Boolean(imageUrlError)}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImageUrlError("");
                      resetCreateKey();
                    }}
                    placeholder="/images/product-coat.svg"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                  />
                  {imageUrlError && (
                    <p
                      role="alert"
                      data-testid="product-image-url-error"
                      className="text-xs font-medium text-red-600"
                    >
                      {imageUrlError}
                    </p>
                  )}
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-stone-500">{t.imagePresetLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {PRODUCT_IMAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => {
                            setImageUrl(preset.url);
                            setImageUrlError("");
                            resetCreateKey();
                          }}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            imageUrl === preset.url
                              ? "border-teal-600 bg-teal-50 text-teal-800"
                              : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="product-branch"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.branchLabel}
              </label>
              <select
                id="product-branch"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">{t.allBranches}</option>
                {dashboard.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                Category
              </label>
              <select
                id="product-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  resetCreateKey();
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-price"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.catalogPriceLabel}
              </label>
              <input
                id="product-price"
                type="number"
                step="0.01"
                min="0"
                value={priceDollars}
                onChange={(e) => {
                  setPriceDollars(e.target.value);
                  resetCreateKey();
                }}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="product-stock"
                className="mb-1 block text-xs font-medium text-stone-700"
              >
                {t.catalogStockLabel}
              </label>
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                value={stockQty}
                onChange={(e) => {
                  setStockQty(e.target.value);
                  resetCreateKey();
                }}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4">
            <Link
              to={APP_ROUTES.ADMIN_CATALOG}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {t.actionCancel}
            </Link>
            <button
              type="submit"
              disabled={saving}
              data-testid="submit-product-form"
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? t.saving : mode === "create" ? t.addProduct : t.actionSave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
