import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Settings, ShoppingBag, Sparkles, UserCheck } from "lucide-react";
import { commerceApi, lookupApi, paymentsApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, SEO_DEFAULTS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { hubUrl } from "~/core/tenant/tenantHost";
import { StorefrontCartDrawer, type CartItem } from "./StorefrontCartDrawer";
import { StorefrontCatalogSection } from "./StorefrontCatalogSection";
import { StorefrontEditorialSection } from "./StorefrontEditorialSection";

export function StorefrontView({ initialBundle }: { initialBundle: PortalBundle | null }) {
  const { token } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [bundle, setBundle] = useState<PortalBundle | null>(initialBundle);
  const [activeCat, setActiveCat] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("Doanh Su");
  const [customerEmail, setCustomerEmail] = useState("buyer@example.test");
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
        requester_email: customerEmail,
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
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-medium text-white"
          style={{ backgroundColor: accent }}
        >
          {announcement.title}
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent }} />
                <span className="text-base font-bold tracking-tight">{ui.brand_name}</span>
                <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                  {bundle.company.plan_code}
                </span>
              </div>
              <p className="font-mono text-[11px] text-stone-500">
                {bundle.company.slug}.localhost · {bundle.company.schema_name}
              </p>
            </div>
            <nav className="hidden items-center gap-5 md:flex">
              {ui.header_menu.map((item, idx) => (
                <a
                  key={`${item.label}-${idx}`}
                  href={item.href}
                  className="text-sm font-medium text-stone-600 transition hover:text-stone-900"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <a
              href={hubUrl(APP_ROUTES.HOME, token)}
              className="hidden rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 sm:inline-block"
            >
              {t.switchCompany}
            </a>
            <Link
              to={APP_ROUTES.MY_PORTAL}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <UserCheck className="h-3.5 w-3.5" /> {t.myPortalLink}
            </Link>
            <Link
              to={APP_ROUTES.ADMIN}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <Settings className="h-3.5 w-3.5" /> {t.adminPanel}
            </Link>
            {modules.has(MODULE_KEYS.COMMERCE) && (
              <button
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                {t.cartLabel} ({cartItems.reduce((s, i) => s + i.qty, 0)})
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {hero && (
          <section className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs md:p-12">
            <div className="max-w-2xl space-y-4">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white"
                style={{ backgroundColor: accent }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {bundle.company.industry.toUpperCase()} · {bundle.branches.length} BRANCHES
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 md:text-4xl">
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
