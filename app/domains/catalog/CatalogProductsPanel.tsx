import React from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { PAGINATION } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Branch, Category, Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

export interface ProductDraft {
  name: string;
  price_cents: string;
  stock_qty: string;
  branch_id: string;
}

interface CatalogProductsPanelProps {
  products: Product[];
  categories: Category[];
  branches: Branch[];
  totalProducts: number;
  searchQuery: string;
  page: number;
  canWrite: boolean;
  hasToken: boolean;
  sku: string;
  prodName: string;
  priceDollars: string;
  stockQty: string;
  categoryId: string;
  branchId: string;
  editingProdId: string | null;
  prodDraft: ProductDraft;
  busyId: string | null;
  onSearchChange: (value: string) => void;
  onPageChange: (nextPage: number) => void;
  onSkuChange: (value: string) => void;
  onProdNameChange: (value: string) => void;
  onPriceDollarsChange: (value: string) => void;
  onStockQtyChange: (value: string) => void;
  onCategoryIdChange: (value: string) => void;
  onBranchIdChange: (value: string) => void;
  onProdDraftChange: (updater: (prev: ProductDraft) => ProductDraft) => void;
  onAddProduct: (e: React.FormEvent) => void;
  onStartEditProduct: (product: Product) => void;
  onSaveProduct: (e: React.FormEvent, id: string) => void;
  onCancelEditProduct: () => void;
  onDeleteProduct: (id: string) => void;
}

export function CatalogProductsPanel(props: CatalogProductsPanelProps) {
  const { t } = useLocale();
  const totalPages = Math.max(1, Math.ceil(props.totalProducts / PAGINATION.DEFAULT_PAGE_SIZE));

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.productsHeading} ({props.totalProducts})
        </h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            data-testid="catalog-products-search"
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            value={props.searchQuery}
            onChange={(e) => props.onSearchChange(e.target.value)}
            className="w-52 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
          />
        </div>
      </div>

      {props.canWrite && (
        <form
          onSubmit={props.onAddProduct}
          className="grid gap-2 rounded-lg bg-stone-50 p-3 sm:grid-cols-2"
        >
          <input
            value={props.sku}
            onChange={(e) => props.onSkuChange(e.target.value)}
            placeholder="SKU"
            required
            className="rounded border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
          />
          <input
            value={props.prodName}
            onChange={(e) => props.onProdNameChange(e.target.value)}
            placeholder="Product Name"
            required
            className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <select
            value={props.branchId}
            onChange={(e) => props.onBranchIdChange(e.target.value)}
            className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">{t.allBranches}</option>
            {props.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <select
            value={props.categoryId}
            onChange={(e) => props.onCategoryIdChange(e.target.value)}
            className="rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">No category</option>
            {props.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div>
            <label
              htmlFor="catalog-add-price"
              className="mb-1 block text-[11px] font-medium text-stone-600"
            >
              {t.catalogPriceLabel}
            </label>
            <input
              id="catalog-add-price"
              type="number"
              step="0.01"
              min="0"
              value={props.priceDollars}
              onChange={(e) => props.onPriceDollarsChange(e.target.value)}
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="catalog-add-stock"
              className="mb-1 block text-[11px] font-medium text-stone-600"
            >
              {t.catalogStockLabel}
            </label>
            <input
              id="catalog-add-stock"
              type="number"
              min="0"
              value={props.stockQty}
              onChange={(e) => props.onStockQtyChange(e.target.value)}
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <button className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white sm:col-span-2">
            {t.addProduct}
          </button>
        </form>
      )}

      <div className="divide-y divide-stone-100">
        {props.products.map((p) => {
          const isEditing = props.canWrite && props.editingProdId === p.id;
          const isBusy = props.busyId === p.id;

          return (
            <div key={p.id} className="py-2.5 text-xs">
              {isEditing ? (
                <form
                  onSubmit={(e) => props.onSaveProduct(e, p.id)}
                  className="grid gap-2 rounded-lg bg-stone-50 p-2.5 sm:grid-cols-4"
                >
                  <input
                    aria-label={`Edit name for product ${p.name}`}
                    value={props.prodDraft.name}
                    onChange={(e) =>
                      props.onProdDraftChange((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                    className="rounded border border-stone-300 bg-white px-2 py-1 text-xs sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    aria-label={`Edit price_cents for product ${p.name}`}
                    value={props.prodDraft.price_cents}
                    onChange={(e) =>
                      props.onProdDraftChange((prev) => ({ ...prev, price_cents: e.target.value }))
                    }
                    required
                    className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    aria-label={`Edit stock_qty for product ${p.name}`}
                    value={props.prodDraft.stock_qty}
                    onChange={(e) =>
                      props.onProdDraftChange((prev) => ({ ...prev, stock_qty: e.target.value }))
                    }
                    required
                    className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                  />
                  <select
                    aria-label={`Edit branch for product ${p.name}`}
                    value={props.prodDraft.branch_id}
                    onChange={(e) =>
                      props.onProdDraftChange((prev) => ({ ...prev, branch_id: e.target.value }))
                    }
                    className="rounded border border-stone-300 bg-white px-2 py-1 text-xs sm:col-span-2"
                  >
                    <option value="">{t.allBranches}</option>
                    {props.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2 sm:col-span-2 sm:justify-end">
                    <button
                      type="submit"
                      data-testid={`save-product-${p.id}`}
                      disabled={isBusy}
                      className="rounded bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {t.actionSave}
                    </button>
                    <button
                      type="button"
                      data-testid={`cancel-product-${p.id}`}
                      disabled={isBusy}
                      onClick={props.onCancelEditProduct}
                      className="rounded border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                    >
                      {t.actionCancel}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-stone-400">{p.sku}</span>{" "}
                    <span className="font-semibold text-stone-900">{p.name}</span>
                    {p.branch_name && (
                      <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                        {p.branch_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatMoney(p.price_cents)}</span>
                    <span className="text-stone-500">qty {p.stock_qty}</span>
                    {props.canWrite && props.hasToken && (
                      <>
                        <button
                          type="button"
                          data-testid={`edit-product-${p.id}`}
                          onClick={() => props.onStartEditProduct(p)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900"
                        >
                          <Pencil className="h-3 w-3" /> {t.actionEdit}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete product ${p.name}`}
                          onClick={() => props.onDeleteProduct(p.id)}
                          className="text-stone-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
        <span data-testid="catalog-pagination-summary" className="font-mono text-[11px]">
          {t.paginationTotal}: {props.totalProducts} · {props.page} / {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="catalog-pagination-prev"
            disabled={props.page <= 1}
            onClick={() => props.onPageChange(Math.max(1, props.page - 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            {t.paginationPrev}
          </button>
          <button
            type="button"
            data-testid="catalog-pagination-next"
            disabled={props.page >= totalPages}
            onClick={() => props.onPageChange(Math.min(totalPages, props.page + 1))}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            {t.paginationNext}
          </button>
        </div>
      </div>
    </div>
  );
}
