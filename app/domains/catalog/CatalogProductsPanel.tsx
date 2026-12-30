import { Link } from "react-router";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import {
  CURATED_IMAGES,
  PAGINATION,
  adminCatalogDetailPath,
  adminCatalogEditPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney, isSafeAssetUrl } from "~/core/tenant/tenantHost";

interface CatalogProductsPanelProps {
  products: Product[];
  totalProducts: number;
  searchQuery: string;
  page: number;
  canWrite: boolean;
  hasToken: boolean;
  onSearchChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onRequestDeleteProduct: (product: Product) => void;
}

export function CatalogProductsPanel({
  products,
  totalProducts,
  searchQuery,
  page,
  canWrite,
  hasToken,
  onSearchChange,
  onPageChange,
  onRequestDeleteProduct,
}: CatalogProductsPanelProps) {
  const { t } = useLocale();
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGINATION.DEFAULT_PAGE_SIZE));

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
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
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-52 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-3 py-2 font-medium">Product</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium">Price</th>
              <th className="px-3 py-2 font-medium">Stock</th>
              <th className="px-3 py-2 font-medium">Ver</th>
              <th className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-stone-500">
                  {t.catalogEmptyFilter}
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} data-testid={`product-row-${product.id}`}>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={
                          isSafeAssetUrl(product.image_url)
                            ? product.image_url.trim()
                            : CURATED_IMAGES.PRODUCT_COAT
                        }
                        alt={product.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-stone-200 bg-stone-50 object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-stone-900">{product.name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500">
                          <span className="font-mono">{product.sku}</span>
                          {product.branch_name && (
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                              {product.branch_name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-stone-600">{product.category_name || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-stone-900">
                    {formatMoney(product.price_cents, product.currency)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-stone-700">
                    {product.stock_qty}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      v{product.version_lock}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={adminCatalogDetailPath(product.id)}
                        data-testid={`view-product-${product.id}`}
                        className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                      >
                        <Eye className="h-3 w-3" /> {t.viewDetail}
                      </Link>
                      {canWrite && hasToken && (
                        <>
                          <Link
                            to={adminCatalogEditPath(product.id)}
                            data-testid={`edit-product-${product.id}`}
                            className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                          >
                            <Pencil className="h-3 w-3" /> {t.actionEdit}
                          </Link>
                          <button
                            type="button"
                            aria-label={`Delete product ${product.name}`}
                            data-testid={`delete-product-${product.id}`}
                            onClick={() => onRequestDeleteProduct(product)}
                            className="inline-flex items-center rounded border border-red-200 bg-red-50 p-1 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
        <span data-testid="catalog-pagination-summary" className="font-mono text-[11px]">
          {t.paginationTotal}: {totalProducts} · {page} / {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="catalog-pagination-prev"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            {t.paginationPrev}
          </button>
          <button
            type="button"
            data-testid="catalog-pagination-next"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            {t.paginationNext}
          </button>
        </div>
      </div>
    </div>
  );
}
