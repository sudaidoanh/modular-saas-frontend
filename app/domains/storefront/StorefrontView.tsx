import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Database,
  Lock,
  SearchCheck,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { commerceApi, lookupApi, paymentsApi, portalApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, SEO_DEFAULTS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle, Product } from "~/core/schemas";
import { formatMoney, hubUrl } from "~/core/tenant/tenantHost";

export function StorefrontView({ initialBundle }: { initialBundle: PortalBundle | null }) {
  const { token } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [bundle, setBundle] = useState<PortalBundle | null>(initialBundle);
  const [activeCat, setActiveCat] = useState("");
  const [activeBranchId, setActiveBranchId] = useState("");
  const [cart, setCart] = useState<Record<string, { product: Product; qty: number }>>({});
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
          <section id="catalog" className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-xl font-bold text-stone-900">
                  {featured?.title || t.catalogTitle}
                </h2>
                <p className="text-xs text-stone-500">{featured?.subtitle || ui.tagline}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {bundle.branches.length > 0 && (
                  <select
                    value={activeBranchId}
                    onChange={(e) => setActiveBranchId(e.target.value)}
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
                  onClick={() => setActiveCat("")}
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
                      onClick={() => setActiveCat(cat.slug)}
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
                      onClick={() => addToCart(p)}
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
        )}

        {modules.has(MODULE_KEYS.LOOKUP) && bundle.lookup_records.length > 0 && (
          <section id="lookup" className="space-y-4">
            <div className="flex items-center gap-2">
              <SearchCheck className="h-5 w-5 text-teal-700" />
              <div>
                <h2 className="text-xl font-bold text-stone-900">{t.lookupPublicTitle}</h2>
                <p className="text-xs text-stone-500">{t.lookupPublicSubtitle}</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {bundle.lookup_records.map((rec) => {
                const unlocked = unlockedLookup[rec.record_code];
                return (
                  <div
                    key={rec.record_code}
                    className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-800">
                        {rec.record_code}
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700">
                        {rec.category} · {rec.status_badge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-stone-900">
                      {rec.subject_name}
                    </h3>
                    <p className="mt-1 text-xs text-stone-600">{rec.summary}</p>
                    {unlocked ? (
                      <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <p className="mb-1 text-[11px] font-semibold text-emerald-900">
                          {t.lookupUnlockedBadge}
                        </p>
                        <pre className="overflow-x-auto font-mono text-[11px] text-emerald-950">
                          {JSON.stringify(unlocked, null, 2)}
                        </pre>
                      </div>
                    ) : (
                      <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-800">
                          <Lock className="h-3.5 w-3.5 text-stone-400" />
                          {formatMoney(rec.query_fee_cents)}
                        </span>
                        <button
                          onClick={() => payAndUnlockLookup(rec.record_code)}
                          disabled={lookupBusy === rec.record_code}
                          className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          {t.lookupUnlockBtn}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {modules.has(MODULE_KEYS.BLOG) && bundle.blog_posts.length > 0 && (
          <section id="blog" className="space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-teal-700" />
              <div>
                <h2 className="text-xl font-bold text-stone-900">{t.blogPublicTitle}</h2>
                <p className="text-xs text-stone-500">{t.blogPublicSubtitle}</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {bundle.blog_posts.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <p className="font-mono text-[11px] text-stone-500">
                      /{post.slug} · {post.author_name}
                    </p>
                    <h3 className="mt-1.5 text-base font-semibold text-stone-900">
                      <Link
                        to={`${APP_ROUTES.BLOG_BASE}/${encodeURIComponent(post.slug)}`}
                        className="hover:underline"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-stone-600">{post.excerpt}</p>
                  </div>
                  <div className="mt-4 border-t border-stone-100 pt-3">
                    <Link
                      to={`${APP_ROUTES.BLOG_BASE}/${encodeURIComponent(post.slug)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                      style={{ color: accent }}
                    >
                      {t.readArticleBtn}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {editorial && (
          <section
            id="story"
            className="rounded-2xl border border-stone-200 bg-stone-900 p-8 text-stone-100"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <h3 className="text-lg font-semibold">{editorial.title}</h3>
                <p className="text-sm text-stone-300">{editorial.subtitle}</p>
              </div>
              <div className="rounded-lg border border-stone-700 bg-stone-800/80 px-4 py-3 font-mono text-xs text-stone-200">
                <div className="flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 text-teal-400" />
                  <span>{bundle.company.schema_name}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-stone-400">
                  <Check className="h-3.5 w-3.5 text-teal-400" />
                  <span>cloud={bundle.cloud_provider} · SSR SEO</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30">
          <div className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h3 className="text-base font-semibold">{t.cartLabel}</h3>
              <button onClick={() => setCartOpen(false)} className="rounded p-1 hover:bg-stone-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {cartItems.length === 0 ? (
                <p className="text-sm text-stone-500">{t.cartEmpty}</p>
              ) : (
                cartItems.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-stone-900">{product.name}</p>
                      <p className="text-xs text-stone-500">
                        {qty} × {formatMoney(product.price_cents)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(product.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <form onSubmit={submitCheckout} className="space-y-3 border-t border-stone-200 pt-4">
                <div className="flex justify-between text-sm font-semibold">
                  <span>Total</span>
                  <span>{formatMoney(cartTotal)}</span>
                </div>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={checkingOut}
                  className="w-full rounded-lg py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {t.proceedCheckout}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
