import { useEffect, useRef, useState } from "react";
import { Building2, Package, ShoppingBag, Tag, UserCheck } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { publicSeoApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS, STORAGE_KEYS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PublicProductDetail } from "~/core/schemas";
import { formatMoney, isSafeAssetUrl, resolveProductImage } from "~/core/tenant/tenantHost";

export function ProductDetailView({
  detail: initialDetail,
}: {
  detail: PublicProductDetail | null;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<PublicProductDetail | null>(initialDetail);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  const sku = detail?.product.sku;
  const companySlug = detail?.company.slug;

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !sku || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    publicSeoApi
      .getProduct(sku, companySlug, locale)
      .then((fresh) => {
        if (!cancelled) setDetail(fresh);
      })
      .catch(() => {
        // Fallback seamlessly to inline translations[locale] when API reload is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [locale, sku, companySlug]);

  if (!detail) {
    return (
      <div className="min-h-screen overflow-x-clip bg-stone-50 px-4 py-16 text-stone-900 sm:px-6">
        <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs">
          <Package className="mx-auto h-10 w-10 text-stone-400" />
          <h1 className="mt-4 text-xl font-bold text-stone-900">{t.productNotFoundTitle}</h1>
          <p className="mt-2 text-sm text-stone-600">{t.productNotFoundDesc}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { company, ui_config: ui, product, branch_stock: branchStock } = detail;
  const localizedProduct = product.translations?.[locale];
  const displayName = localizedProduct?.name?.trim() || product.name;
  const displayDesc = localizedProduct?.description?.trim() || product.description;
  const localizedBrand = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const safeLogoUrl = isSafeAssetUrl(ui.logo_url) ? ui.logo_url.trim() : null;
  const hasStock = product.stock_qty > 0 || branchStock.some((row) => row.stock_qty > 0);
  const rawImageUrl = product.image_url?.trim() || "";
  const safeImageUrl = rawImageUrl
    ? isSafeAssetUrl(rawImageUrl)
      ? rawImageUrl
      : null
    : resolveProductImage(null, product.sku, product.category_slug);

  function handleAddToCart() {
    if (!hasStock) return;
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        STORAGE_KEYS.PENDING_CART_ITEM,
        JSON.stringify({
          product_id: product.id,
          sku: product.sku,
          name: displayName,
          price_cents: product.price_cents,
        })
      );
      window.sessionStorage.setItem(STORAGE_KEYS.PENDING_CART_SKU, product.sku);
    }
    navigate(`${APP_ROUTES.HOME}?openCart=1`);
  }

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 max-w-full overflow-x-clip border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {safeLogoUrl ? (
              <img
                src={safeLogoUrl}
                alt={localizedBrand}
                data-testid="tenant-brand-logo"
                className="h-8 w-8 shrink-0 rounded-lg object-contain"
              />
            ) : (
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  to={APP_ROUTES.HOME}
                  className="truncate text-base font-bold tracking-tight text-stone-900 hover:underline"
                >
                  {localizedBrand}
                </Link>
                <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                  {company.plan_code}
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-stone-500">
                {company.slug}
                {SUBDOMAINS.LOCALHOST_SUFFIX} · {company.schema_name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.MY_PORTAL}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              {t.myPortalLink}
            </Link>
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500"
        >
          <Link to={APP_ROUTES.HOME} className="font-medium text-stone-700 hover:underline">
            {localizedBrand}
          </Link>
          <span>/</span>
          <Link to={APP_ROUTES.PUBLIC_CATALOG} className="hover:underline">
            {t.productsHeading}
          </Link>
          <span>/</span>
          <span className="break-all font-mono text-stone-900">{product.sku}</span>
        </nav>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-xs text-stone-700">
                  <Tag className="h-3 w-3 shrink-0" />
                  {product.sku}
                </span>
                {product.category_name && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: accent }}
                  >
                    {product.category_name}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
                {displayName}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-stone-600">{displayDesc}</p>

              {safeImageUrl && (
                <div className="pt-2">
                  <img
                    src={safeImageUrl}
                    alt={displayName}
                    className="aspect-[4/3] max-h-80 w-full max-w-xl rounded-xl border border-stone-200 bg-stone-100 object-cover"
                  />
                </div>
              )}
            </div>

            <div className="w-full shrink-0 rounded-xl border border-stone-200 bg-stone-50 p-5 md:w-64">
              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
                {product.currency}
              </p>
              <p className="mt-1 text-3xl font-bold text-stone-900">
                {formatMoney(product.price_cents, product.currency)}
              </p>
              <p className="mt-2 text-xs text-stone-600">
                <span className="font-semibold text-stone-900">{product.stock_qty}</span>{" "}
                {t.inStock}
              </p>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!hasStock}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: accent }}
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                {t.addToCartBtn}
              </button>
              <Link
                to={APP_ROUTES.PUBLIC_CATALOG}
                className="mt-2 inline-flex w-full items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
              >
                {t.viewAllCatalogBtn}
              </Link>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
            <Building2 className="h-4 w-4 shrink-0 text-stone-600" />
            <h2 className="text-base font-semibold text-stone-900">{t.branchAvailabilityTitle}</h2>
          </div>

          {branchStock.length === 0 ? (
            <p className="py-6 text-sm text-stone-500">
              {product.stock_qty} {t.inStock}
            </p>
          ) : (
            <div className="mt-4 w-full overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-2 pr-4 font-medium">{t.branchLabel}</th>
                    <th className="py-2 pr-4 font-medium">{t.cityLabel}</th>
                    <th className="py-2 text-right font-medium">{t.inStock}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {branchStock.map((row) => (
                    <tr key={row.branch_id}>
                      <td className="py-3 pr-4 font-medium text-stone-900">{row.branch_name}</td>
                      <td className="py-3 pr-4 text-stone-600">{row.city}</td>
                      <td className="py-3 text-right font-mono text-stone-900">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            row.stock_qty > 0
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {row.stock_qty} {t.inStock}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
