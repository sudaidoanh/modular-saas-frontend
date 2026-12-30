import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle, Product } from "~/core/schemas";
import { ProductCard } from "./ProductCard";

interface StorefrontCatalogSectionProps {
  bundle: PortalBundle;
  featured: HomepageBlock | undefined;
  accent: string;
  onAddToCart: (product: Product) => void;
}

export function StorefrontCatalogSection({
  bundle,
  featured,
  accent,
  onAddToCart,
}: StorefrontCatalogSectionProps) {
  const { locale, t } = useLocale();
  const ui = bundle.ui_config;
  const displayTagline = ui.translations?.[locale]?.tagline?.trim() || ui.tagline;
  const rawFeaturedTitle = featured?.title?.trim() || "";
  const featuredTitle =
    !rawFeaturedTitle || (locale === "vi" && /^featured products?$/i.test(rawFeaturedTitle))
      ? t.featuredProductsTitle
      : rawFeaturedTitle;
  const rawFeaturedCta = featured?.cta_label?.trim() || "";
  const featuredCtaLabel =
    !rawFeaturedCta || (locale === "vi" && /^add to cart$/i.test(rawFeaturedCta))
      ? t.addToCartBtn
      : rawFeaturedCta;

  const branchNameById = useMemo(
    () => new Map(bundle.branches.map((b) => [b.id, b.name])),
    [bundle.branches]
  );

  const featuredLimit = Math.max(1, ui.home_featured_limit || 4);
  const featuredProducts = useMemo(
    () => bundle.products.slice(0, featuredLimit),
    [bundle.products, featuredLimit]
  );
  const totalProducts = bundle.total_products ?? bundle.products.length;
  const visibleCategories = useMemo(
    () => bundle.categories.filter((c) => c.is_visible),
    [bundle.categories]
  );

  return (
    <section id="catalog" className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-stone-900">{featuredTitle}</h2>
            <span
              data-testid="catalog-count"
              className="rounded-full bg-stone-200/80 px-2.5 py-0.5 font-mono text-xs font-medium text-stone-700"
            >
              {totalProducts}
            </span>
          </div>
          <p className="text-xs text-stone-500">{featured?.subtitle || displayTagline}</p>
        </div>

        <Link
          to={APP_ROUTES.PUBLIC_CATALOG}
          data-testid="view-all-catalog-link"
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 sm:self-auto"
        >
          {t.viewAllCatalogBtn} ({totalProducts})
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>

      {visibleCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={APP_ROUTES.PUBLIC_CATALOG}
            className="whitespace-nowrap rounded-full bg-stone-900 px-3 py-1 text-xs font-medium text-white"
          >
            {t.allCategories}
          </Link>
          {visibleCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`${APP_ROUTES.PUBLIC_CATALOG}?category=${encodeURIComponent(cat.slug)}`}
              className="whitespace-nowrap rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {featuredProducts.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          {t.publicCatalogEmpty}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {featuredProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              branchName={p.branch_name || (p.branch_id ? branchNameById.get(p.branch_id) : null)}
              accent={accent}
              ctaLabel={featuredCtaLabel}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
