import { Link } from "react-router";
import { ArrowRight, Building2 } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle, Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface StorefrontCatalogSectionProps {
  bundle: PortalBundle;
  featured: HomepageBlock | undefined;
  accent: string;
  activeCat: string;
  activeBranchId: string;
  onActiveCatChange: (slug: string) => void;
  onActiveBranchIdChange: (branchId: string) => void;
  onAddToCart: (product: Product) => void;
}

export function StorefrontCatalogSection({
  bundle,
  featured,
  accent,
  activeCat,
  activeBranchId,
  onActiveCatChange,
  onActiveBranchIdChange,
  onAddToCart,
}: StorefrontCatalogSectionProps) {
  const { t } = useLocale();
  const ui = bundle.ui_config;

  return (
    <section id="catalog" className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{featured?.title || t.catalogTitle}</h2>
          <p className="text-xs text-stone-500">{featured?.subtitle || ui.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {bundle.branches.length > 0 && (
            <select
              value={activeBranchId}
              onChange={(e) => onActiveBranchIdChange(e.target.value)}
              className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700"
            >
              <option value="">{t.allBranches}</option>
              {bundle.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => onActiveCatChange("")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              activeCat === ""
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {t.allCategories}
          </button>
          {bundle.categories
            .filter((c) => c.is_visible)
            .map((cat) => (
              <button
                key={cat.id}
                id={`cat-${cat.slug}`}
                onClick={() => onActiveCatChange(cat.slug)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  activeCat === cat.slug
                    ? "text-white"
                    : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                }`}
                style={activeCat === cat.slug ? { backgroundColor: accent } : undefined}
              >
                {cat.name}
              </button>
            ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {bundle.products.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-stone-400">{p.sku}</span>
                {p.category_name && (
                  <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                    {p.category_name}
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-base font-semibold text-stone-900">
                <Link
                  to={`${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(p.sku)}`}
                  className="hover:underline"
                >
                  {p.name}
                </Link>
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{p.description}</p>
              {p.branch_name && (
                <p className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-stone-500">
                  <Building2 className="h-3 w-3" /> {p.branch_name}
                </p>
              )}
              <div className="mt-3">
                <Link
                  to={`${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(p.sku)}`}
                  className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                  style={{ color: accent }}
                >
                  {t.viewDetailsBtn}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
              <div>
                <p className="text-base font-bold text-stone-900">
                  {formatMoney(p.price_cents, p.currency)}
                </p>
                <p className="text-[11px] text-stone-500">
                  {p.stock_qty} {t.inStock}
                </p>
              </div>
              <button
                onClick={() => onAddToCart(p)}
                disabled={p.stock_qty <= 0}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: accent }}
              >
                {featured?.cta_label || t.cartLabel}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
