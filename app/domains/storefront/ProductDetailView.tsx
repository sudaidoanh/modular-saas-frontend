import { ArrowLeft, Building2, Package, Tag, UserCheck } from "lucide-react";
import { Link } from "react-router";
import { APP_ROUTES, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PublicProductDetail } from "~/core/schemas";
import { serializeJsonLd } from "~/core/seo/buildMeta";
import { formatMoney } from "~/core/tenant/tenantHost";

function isSafeHttpImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export function ProductDetailView({ detail }: { detail: PublicProductDetail | null }) {
  const { t } = useLocale();

  if (!detail) {
    return (
      <div className="min-h-screen bg-stone-50 px-6 py-16 text-stone-900">
        <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs">
          <Package className="mx-auto h-10 w-10 text-stone-400" />
          <h1 className="mt-4 text-xl font-bold text-stone-900">Product Not Found</h1>
          <p className="mt-2 text-sm text-stone-600">
            The requested product could not be found in this company catalog.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { company, ui_config: ui, product, branch_stock: branchStock } = detail;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const hasStock = product.stock_qty > 0 || branchStock.some((row) => row.stock_qty > 0);
  const safeImageUrl = isSafeHttpImageUrl(product.image_url) ? product.image_url.trim() : null;

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    brand: {
      "@type": "Brand",
      name: ui.brand_name,
    },
    ...(product.category_name ? { category: product.category_name } : {}),
    ...(safeImageUrl ? { image: safeImageUrl } : {}),
    offers: {
      "@type": "Offer",
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: product.currency || "USD",
      availability: hasStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />

      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent }} />
            <div>
              <div className="flex items-center gap-2">
                <Link
                  to={APP_ROUTES.HOME}
                  className="text-base font-bold tracking-tight text-stone-900 hover:underline"
                >
                  {ui.brand_name}
                </Link>
                <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                  {company.plan_code}
                </span>
              </div>
              <p className="font-mono text-[11px] text-stone-500">
                {company.slug}
                {SUBDOMAINS.LOCALHOST_SUFFIX} · {company.schema_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.MY_PORTAL}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {t.myPortalLink}
            </Link>
            <Link
              to={APP_ROUTES.HOME}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              {t.backToPortal}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-stone-500">
          <Link to={APP_ROUTES.HOME} className="font-medium text-stone-700 hover:underline">
            {ui.brand_name}
          </Link>
          <span>/</span>
          <span>{t.productsHeading}</span>
          <span>/</span>
          <span className="font-mono text-stone-900">{product.sku}</span>
        </nav>

        <section className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-xs text-stone-700">
                  <Tag className="h-3 w-3" />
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
                {product.name}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-stone-600">
                {product.description}
              </p>

              {safeImageUrl && (
                <div className="pt-2">
                  <img
                    src={safeImageUrl}
                    alt={product.name}
                    className="max-h-72 rounded-xl border border-stone-200 object-cover"
                  />
                </div>
              )}
            </div>

            <div className="min-w-[220px] rounded-xl border border-stone-200 bg-stone-50 p-5">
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
              <Link
                to={APP_ROUTES.HOME}
                className="mt-4 inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: accent }}
              >
                {t.backToPortal}
              </Link>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
            <Building2 className="h-4 w-4 text-stone-600" />
            <h2 className="text-base font-semibold text-stone-900">{t.branchAvailabilityTitle}</h2>
          </div>

          {branchStock.length === 0 ? (
            <p className="py-6 text-sm text-stone-500">
              {product.stock_qty} {t.inStock}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-2 pr-4 font-medium">{t.branchLabel}</th>
                    <th className="py-2 pr-4 font-medium">City</th>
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
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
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
