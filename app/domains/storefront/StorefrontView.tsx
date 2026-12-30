import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Sparkles } from "lucide-react";
import { commerceApi, lookupApi, paymentsApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, SEO_DEFAULTS, STORAGE_KEYS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { StorefrontCatalogSection } from "./StorefrontCatalogSection";
import { StorefrontEditorialSection } from "./StorefrontEditorialSection";
import { TenantPublicShell } from "./TenantPublicShell";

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
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bundle, setBundle] = useState<PortalBundle | null>(initialBundle);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [unlockedLookup, setUnlockedLookup] = useState<Record<string, Record<string, unknown>>>({});
  const [lookupBusy, setLookupBusy] = useState("");
  const [error, setError] = useState("");

  const companySlug = bundle?.company.slug || initialBundle?.company.slug;
  const loadedLocaleRef = useRef<string | null>(initialBundle ? locale : null);

  useEffect(() => {
    if (loadedLocaleRef.current === locale && initialBundle) return;
    let cancelled = false;
    portalApi
      .publicPortal(companySlug, locale)
      .then((next) => {
        if (!cancelled) {
          loadedLocaleRef.current = locale;
          setBundle(next);
          setError("");
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Load failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale, companySlug, initialBundle]);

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
      const chosenBranchId = bundle?.branches[0]?.id;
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
          <p className="font-semibold">{error || t.recordNotFound}</p>
        </div>
      </div>
    );
  }

  const ui = bundle.ui_config;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const modules = new Set(bundle.company.enabled_modules);
  const hero = ui.homepage_blocks.find((b) => b.type === "hero" && b.enabled);
  const featured = ui.homepage_blocks.find((b) => b.type === "featured_products" && b.enabled);
  const editorial = ui.homepage_blocks.find((b) => b.type === "editorial" && b.enabled);
  const rawHeroCta = hero?.cta_label?.trim() || "";
  const heroCtaLabel =
    rawHeroCta &&
    locale === "vi" &&
    /^(browse catalog|explore catalog|shop catalog|view catalog|browse products|explore)$/i.test(
      rawHeroCta
    )
      ? t.browseCatalogBtn
      : rawHeroCta;

  return (
    <TenantPublicShell
      portal={bundle}
      activePath={APP_ROUTES.HOME}
      cartCount={cartCount}
      onOpenCart={() => setCartOpen(true)}
      showCartButton={modules.has(MODULE_KEYS.COMMERCE)}
    >
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {hero && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 md:p-10">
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
            {heroCtaLabel && (
              <Link
                to={APP_ROUTES.PUBLIC_CATALOG}
                className="inline-block rounded-lg px-5 py-2.5 text-sm font-medium text-white"
                style={{ backgroundColor: accent }}
              >
                {heroCtaLabel}
              </Link>
            )}
          </div>
        </section>
      )}

      {modules.has(MODULE_KEYS.COMMERCE) && (
        <StorefrontCatalogSection
          bundle={bundle}
          featured={featured}
          accent={accent}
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
