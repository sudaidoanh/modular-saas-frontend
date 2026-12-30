import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Settings, ShoppingBag, Sparkles, UserCheck } from "lucide-react";
import { commerceApi, lookupApi, paymentsApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, SEO_DEFAULTS, STORAGE_KEYS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { hubUrl, isSafeHref } from "~/core/tenant/tenantHost";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { StorefrontCatalogSection } from "./StorefrontCatalogSection";
import { StorefrontEditorialSection } from "./StorefrontEditorialSection";

interface PendingCartItemPayload {
  product_id: string;
  sku: string;
  name: string;
  price_cents: number;
}

function buildFallbackProduct(item: PendingCartItemPayload): Product {
  return {
    id: item.product_id,
    branch_id: null,
    branch_name: null,
    category_id: null,
    category_name: null,
    category_slug: null,
    sku: item.sku,
    name: item.name,
    description: "",
    price_cents: item.price_cents,
    currency: "USD",
    stock_qty: 1,
    image_url: "",
    translations: {},
    is_active: true,
    version_lock: 1,
  };
}

export function StorefrontView({ initialBundle }: { initialBundle: PortalBundle | null }) {
  const { user, token } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bundle, setBundle] = useState<PortalBundle | null>(initialBundle);
  const [activeCat, setActiveCat] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [unlockedLookup, setUnlockedLookup] = useState<Record<string, Record<string, unknown>>>({});
  const [lookupBusy, setLookupBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeCat && !activeBranchId && initialBundle) {
      setBundle(initialBundle);
      return;
    }
    portalApi
      .getBundle({ category: activeCat || undefined, branchId: activeBranchId || undefined })
      .then(setBundle)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [activeCat, activeBranchId, initialBundle]);

  useEffect(() => {
    if (typeof window === "undefined" || !bundle) return;
    const rawItem = window.sessionStorage.getItem(STORAGE_KEYS.PENDING_CART_ITEM);
    const pendingSku = window.sessionStorage.getItem(STORAGE_KEYS.PENDING_CART_SKU);
    let addedProduct: Product | null = null;

    if (rawItem) {
      window.sessionStorage.removeItem(STORAGE_KEYS.PENDING_CART_ITEM);
      window.sessionStorage.removeItem(STORAGE_KEYS.PENDING_CART_SKU);
      try {
        const parsed = JSON.parse(rawItem) as Partial<PendingCartItemPayload>;
        if (parsed && typeof parsed.product_id === "string" && typeof parsed.sku === "string") {
          addedProduct =
            bundle.products.find((p) => p.id === parsed.product_id || p.sku === parsed.sku) ||
            (typeof parsed.name === "string" && typeof parsed.price_cents === "number"
              ? buildFallbackProduct({
                  product_id: parsed.product_id,
                  sku: parsed.sku,
                  name: parsed.name,
                  price_cents: parsed.price_cents,
                })
              : null);
        }
      } catch {
        // Ignore malformed sessionStorage payload
      }
    } else if (pendingSku) {
      window.sessionStorage.removeItem(STORAGE_KEYS.PENDING_CART_SKU);
      addedProduct = bundle.products.find((p) => p.sku === pendingSku) || null;
    }

    if (addedProduct) {
      const productToAdd = addedProduct;
      setCart((prev) => ({
        ...prev,
        [productToAdd.id]: {
          product: productToAdd,
          qty: (prev[productToAdd.id]?.qty || 0) + 1,
        },
      }));
      setCartOpen(true);
    } else if (searchParams.get("openCart") === "1") {
      setCartOpen(true);
    }

    if (searchParams.has("openCart")) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("openCart");
      setSearchParams(nextParams, { replace: true });
    }
  }, [bundle, searchParams, setSearchParams]);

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
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price_cents * item.qty, 0);

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cartItems.length) return;
    setCheckingOut(true);
    setError("");
    try {
      const chosenBranchId = activeBranchId || bundle?.branches[0]?.id;
      const order = await commerceApi.createOrder({
        branch_id: chosenBranchId,
        customer_name: customerName,
        customer_email: customerEmail,
        items: cartItems.map((ci) => ({ product_id: ci.product.id, quantity: ci.qty })),
      });
      setCart({});
      navigate(APP_ROUTES.CHECKOUT, { state: { order, brand: bundle?.ui_config.brand_name } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  }

  async function payAndUnlockLookup(recordCode: string) {
    setLookupBusy(recordCode);
    setError("");
    try {
      const lo = await lookupApi.createOrder({
        record_code: recordCode,
        requester_email: customerEmail.trim() || user?.email || "guest@example.com",
      });
      const settled = await paymentsApi.simulateWebhook({
        flow_type: "lookup",
        reference_id: lo.lookup_order_id,
        intent_id: lo.intent_id,
        event_type: "payment.succeeded",
        idempotency_key: `lk-${lo.lookup_order_id}`,
      });
      setUnlockedLookup((prev) => ({
        ...prev,
        [recordCode]: (settled.unlocked_record as Record<string, unknown>) || settled,
      }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Paid lookup failed");
    } finally {
      setLookupBusy("");
    }
  }

  if (!bundle) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          <p className="font-semibold">{error || "Company portal unavailable"}</p>
          <a href={hubUrl()} className="mt-3 inline-block underline">
            {t.backToHub}
          </a>
        </div>
      </div>
    );
  }

  const ui = bundle.ui_config;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const modules = new Set(bundle.company.enabled_modules);
  const announcement = ui.homepage_blocks.find((b) => b.type === "announcement" && b.enabled);
  const hero = ui.homepage_blocks.find((b) => b.type === "hero" && b.enabled);
  const featured = ui.homepage_blocks.find((b) => b.type === "featured_products" && b.enabled);
  const editorial = ui.homepage_blocks.find((b) => b.type === "editorial" && b.enabled);

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-stone-50 text-stone-900">
      {announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-medium text-white"
          style={{ backgroundColor: accent }}
        >
          {announcement.title}
        </div>
      )}

      <header className="sticky top-0 z-20 max-w-full overflow-x-clip border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 px-4 py-3 sm:px-6 lg:flex lg:flex-nowrap lg:items-center lg:justify-between lg:gap-4 lg:py-4">
          <div className="flex min-w-0 items-center gap-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span className="truncate text-base font-bold tracking-tight">{ui.brand_name}</span>
                <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                  {bundle.company.plan_code}
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-stone-500">
                {bundle.company.slug}
                {SUBDOMAINS.LOCALHOST_SUFFIX} · {bundle.company.schema_name}
              </p>
            </div>
            <nav className="hidden items-center gap-4 lg:flex">
              {ui.header_menu
                .filter((item) => isSafeHref(item.href))
                .map((item, idx) => (
                  <a
                    key={`${item.label}-${idx}`}
                    href={item.href.trim()}
                    className="whitespace-nowrap text-sm font-medium text-stone-600 transition hover:text-stone-900"
                  >
                    {item.label}
                  </a>
                ))}
            </nav>
          </div>

          {modules.has(MODULE_KEYS.COMMERCE) && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-white lg:order-3"
              style={{ backgroundColor: accent }}
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              {t.cartLabel} ({cartCount})
            </button>
          )}

          <div className="col-span-2 flex flex-wrap items-center gap-1.5 lg:order-2 lg:ml-auto lg:flex-nowrap lg:gap-2">
            <LanguageSwitcher />
            <Link
              to={APP_ROUTES.MY_PORTAL}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" /> {t.myPortalLink}
            </Link>
            <Link
              to={APP_ROUTES.ADMIN}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <Settings className="h-3.5 w-3.5 shrink-0" /> {t.adminPanel}
            </Link>
            <a
              href={hubUrl(APP_ROUTES.HOME, token)}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
            >
              {t.switchCompany}
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-10">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {hero && (
          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 md:p-12">
            <div className="max-w-2xl space-y-4">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white"
                style={{ backgroundColor: accent }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {bundle.company.industry.toUpperCase()} · {bundle.branches.length} BRANCHES
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl md:text-4xl">
                {hero.title}
              </h1>
              <p className="text-sm leading-relaxed text-stone-600 md:text-base">{hero.subtitle}</p>
              {hero.cta_label && (
                <a
                  href="#catalog"
                  className="inline-block rounded-lg px-5 py-2.5 text-sm font-medium text-white"
                  style={{ backgroundColor: accent }}
                >
                  {hero.cta_label}
                </a>
              )}
            </div>
          </section>
        )}

        {modules.has(MODULE_KEYS.COMMERCE) && (
          <StorefrontCatalogSection
            bundle={bundle}
            featured={featured}
            accent={accent}
            activeCat={activeCat}
            activeBranchId={activeBranchId}
            onActiveCatChange={setActiveCat}
            onActiveBranchIdChange={setActiveBranchId}
            onAddToCart={addToCart}
          />
        )}

        <StorefrontEditorialSection
          bundle={bundle}
          modules={modules}
          editorial={editorial}
          accent={accent}
          unlockedLookup={unlockedLookup}
          lookupBusy={lookupBusy}
          onUnlockLookup={payAndUnlockLookup}
        />
      </main>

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
    </div>
  );
}
