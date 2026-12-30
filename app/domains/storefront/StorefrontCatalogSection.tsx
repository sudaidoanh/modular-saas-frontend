import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Building2, Search } from "lucide-react";
import { APP_ROUTES, PAGINATION } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HomepageBlock, PortalBundle, Product } from "~/core/schemas";
import { formatMoney, resolveProductImage } from "~/core/tenant/tenantHost";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const branchNameById = useMemo(
    () => new Map(bundle.branches.map((b) => [b.id, b.name])),
    [bundle.branches]
  );

  useEffect(() => {
    setPage(1);
  }, [searchQuery, activeCat, activeBranchId]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bundle.products.filter((p) => {
      if (activeBranchId && p.branch_id !== null && p.branch_id !== activeBranchId) {
        return false;
      }
      if (query) {
        const matchesName = p.name.toLowerCase().includes(query);
        const matchesSku = p.sku.toLowerCase().includes(query);
        if (!matchesName && !matchesSku) return false;
      }
      return true;
    });
  }, [bundle.products, activeBranchId, searchQuery]);

  const pageSize = PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(
    () => filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredProducts, safePage, pageSize]
  );

  return (
    <section id="catalog" className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-stone-900">
              {featured?.title || t.catalogTitle}
            </h2>
            <span
              data-testid="catalog-count"
              className="rounded-full bg-stone-200/80 px-2.5 py-0.5 font-mono text-xs font-medium text-stone-700"
            >
              {filteredProducts.length}
            </span>
          </div>
          <p className="text-xs text-stone-500">{featured?.subtitle || ui.tagline}</p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.catalogSearchPlaceholder}
              aria-label={t.catalogSearchPlaceholder}
              className="w-full rounded-full border border-stone-300 bg-white py-1.5 pr-3 pl-8 text-xs text-stone-800 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
            />
          </div>

          {bundle.branches.length > 0 && (
            <select
              value={activeBranchId}
              aria-label={t.allBranches}
              onChange={(e) => onActiveBranchIdChange(e.target.value)}
              className="max-w-full rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
            >
              <option value="">{t.allBranches}</option>
              {bundle.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onActiveCatChange("")}
          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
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
              type="button"
              id={`cat-${cat.slug}`}
              onClick={() => onActiveCatChange(cat.slug)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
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

      {paginatedProducts.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          {t.catalogEmptyFilter}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {paginatedProducts.map((p) => {
            const resolvedBranchName =
              p.branch_name || (p.branch_id ? branchNameById.get(p.branch_id) : null);
            const productImg = resolveProductImage(p.image_url, p.sku, p.category_slug);
            const productHref = `${APP_ROUTES.PRODUCTS_BASE}/${encodeURIComponent(p.sku)}`;

            return (
              <div
                key={p.id}
                className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs"
              >
                <Link
                  to={productHref}
                  className="block overflow-hidden border-b border-stone-100 bg-stone-100"
                >
                  <img
                    src={productImg}
                    alt={p.name}
                    className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[11px] text-stone-400">{p.sku}</span>
                      {p.category_name && (
                        <span className="shrink-0 rounded bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                          {p.category_name}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-stone-900">
                      <Link to={productHref} className="hover:underline">
                        {p.name}
                      </Link>
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{p.description}</p>
                    {resolvedBranchName && (
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-medium text-teal-800">
                        <Building2 className="h-3 w-3 shrink-0" /> {resolvedBranchName}
                      </span>
                    )}
                    <div className="mt-3">
                      <Link
                        to={productHref}
                        className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                        style={{ color: accent }}
                      >
                        {t.viewDetailsBtn}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-stone-100 pt-4">
                    <div>
                      <p className="text-base font-bold text-stone-900">
                        {formatMoney(p.price_cents, p.currency)}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {p.stock_qty} {t.inStock}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart(p)}
                      disabled={p.stock_qty <= 0}
                      className="shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                      style={{ backgroundColor: accent }}
                    >
                      {featured?.cta_label || t.cartLabel}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div
          data-testid="catalog-pagination"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600"
        >
          <span>
            {t.paginationPage} <strong className="text-stone-900">{safePage}</strong> / {totalPages}{" "}
            · {t.paginationTotal}:{" "}
            <strong className="text-stone-900">{filteredProducts.length}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={safePage <= 1}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            >
              {t.paginationPrev}
            </button>
            <button
              type="button"
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={safePage >= totalPages}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            >
              {t.paginationNext}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
