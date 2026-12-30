import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Search } from "lucide-react";
import { commerceApi, portalApi } from "~/core/api/domainApis";
import { APP_ROUTES, PAGINATION, PAGINATION_LIMITS, SEO_DEFAULTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { ProductCard } from "./ProductCard";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { TenantPublicShell } from "./TenantPublicShell";

export interface PublicCatalogViewProps {
  initialPortal: PortalBundle | null;
  initialItems: Product[];
  initialTotal: number;
  initialQuery?: string;
  initialCategory?: string;
  initialBranchId?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function PublicCatalogView({
  initialPortal,
  initialItems,
  initialTotal,
  initialQuery = "",
  initialCategory = "",
  initialBranchId = "",
  initialPage = 1,
  initialPageSize = PAGINATION.STOREFRONT_PRODUCTS_PAGE_SIZE,
}: PublicCatalogViewProps) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [portal, setPortal] = useState<PortalBundle | null>(initialPortal);
  const [items, setItems] = useState<Product[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(
    () => searchParams.get("category") ?? initialCategory
  );
  const [branchId, setBranchId] = useState(initialBranchId);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const searchParamsKey = searchParams.toString();
  const companySlug = portal?.company.slug || initialPortal?.company.slug;
  const mountedRef = useRef(false);
  const paramsSyncedRef = useRef(false);
  const loadedLocaleRef = useRef<string>(locale);

  useEffect(() => {
    if (!paramsSyncedRef.current) {
      paramsSyncedRef.current = true;
      return;
    }
    const urlCategory = new URLSearchParams(searchParamsKey).get("category") || "";
    setActiveCategory((prev) => {
      if (prev !== urlCategory) {
        setPage(1);
        return urlCategory;
      }
      return prev;
    });
  }, [searchParamsKey]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!companySlug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    commerceApi
      .publicCatalog(companySlug, {
        q: searchQuery.trim() || undefined,
        category: activeCategory || undefined,
        branchId: branchId || undefined,
        lang: locale,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setTotal(res.total);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Load failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug, searchQuery, activeCategory, branchId, locale, page, pageSize]);

  useEffect(() => {
    if (loadedLocaleRef.current === locale || !companySlug) return;
    loadedLocaleRef.current = locale;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => {
        if (!cancelled) setPortal(next);
      })
      .catch(() => {
        // Keep current portal shell on background refresh failure
      });
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug]);

  const branchNameById = useMemo(
    () => new Map((portal?.branches || []).map((b) => [b.id, b.name])),
    [portal?.branches]
  );

  function selectCategory(slug: string) {
    setActiveCategory(slug);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("category", slug);
    else next.delete("category");
    setSearchParams(next, { replace: true });
  }

  function addToCart(p: Product) {
    setCart((prev) => ({
      ...prev,
      [p.id]: { product: p, qty: (prev[p.id]?.qty || 0) + 1 },
    }));
    setCartOpen(true);
  }

  function removeFromCart(id: string) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price_cents * item.qty, 0);

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cartItems.length) return;
    setCheckingOut(true);
    setError("");
    try {
      const order = await commerceApi.createOrder({
        branch_id: branchId || portal?.branches[0]?.id,
        customer_name: customerName,
        customer_email: customerEmail,
        items: cartItems.map((ci) => ({ product_id: ci.product.id, quantity: ci.qty })),
      });
      setCart({});
      navigate(APP_ROUTES.CHECKOUT, { state: { order, brand: portal?.ui_config.brand_name } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  }

  if (!portal) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-600">
          {t.recordNotFound}
        </div>
      </div>
    );
  }

  const accent = portal.ui_config.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const visibleCategories = portal.categories.filter((c) => c.is_visible);

  return (
    <TenantPublicShell
      portal={portal}
      activePath={APP_ROUTES.PUBLIC_CATALOG}
      cartCount={cartCount}
      onOpenCart={() => setCartOpen(true)}
      showCartButton
    >
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              {t.publicCatalogTitle}
            </h1>
            <p className="mt-1 text-xs text-stone-500">{t.publicCatalogSubtitle}</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t.catalogSearchPlaceholder}
                aria-label={t.catalogSearchPlaceholder}
                className="w-full rounded-full border border-stone-300 bg-white py-1.5 pr-3 pl-8 text-xs text-stone-800 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
              />
            </div>
            {portal.branches.length > 0 && (
              <select
                value={branchId}
                aria-label={t.allBranches}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  setPage(1);
                }}
                className="max-w-full rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
              >
                <option value="">{t.allBranches}</option>
                {portal.branches.map((b) => (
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
            onClick={() => selectCategory("")}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
              activeCategory === ""
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {t.publicCatalogAllCategories}
          </button>
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                activeCategory === cat.slug
                  ? "text-white"
                  : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
              }`}
              style={activeCategory === cat.slug ? { backgroundColor: accent } : undefined}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            {loading ? t.loadingRecord : t.publicCatalogEmpty}
          </div>
        ) : (
          <div
            className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-70" : ""}`}
          >
            {items.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                branchName={p.branch_name || (p.branch_id ? branchNameById.get(p.branch_id) : null)}
                accent={accent}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          maxPage={PAGINATION_LIMITS.MAX_PAGE}
          pageSizeOptions={PAGINATION_LIMITS.PUBLIC_CATALOG_PAGE_SIZES}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </section>

      {cartOpen && (
        <StorefrontCartDrawer
          cartItems={cartItems}
          cartTotal={cartTotal}
          customerName={customerName}
          customerEmail={customerEmail}
          checkingOut={checkingOut}
          error={error}
          accent={accent}
          onClose={() => setCartOpen(false)}
          onRemoveItem={removeFromCart}
          onCustomerNameChange={setCustomerName}
          onCustomerEmailChange={setCustomerEmail}
          onSubmitCheckout={submitCheckout}
        />
      )}
    </TenantPublicShell>
  );
}
