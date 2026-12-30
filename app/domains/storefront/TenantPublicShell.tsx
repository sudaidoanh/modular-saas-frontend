import React, { useState } from "react";
import { Link } from "react-router";
import { Menu, Settings, ShoppingBag, UserCheck, X } from "lucide-react";
import { APP_ROUTES, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PortalBundle } from "~/core/schemas";
import { isSafeHref, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { TenantSidebarNav } from "./TenantSidebarNav";

export interface TenantPublicShellProps {
  portal: Pick<PortalBundle, "company" | "ui_config" | "categories" | "branches">;
  activePath?: string;
  cartCount?: number;
  onOpenCart?: () => void;
  showCartButton?: boolean;
  children: React.ReactNode;
}

export function TenantPublicShell({
  portal,
  activePath = APP_ROUTES.HOME,
  cartCount = 0,
  onOpenCart,
  showCartButton = false,
  children,
}: TenantPublicShellProps) {
  const { locale, t } = useLocale();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { company, ui_config: ui, categories, branches } = portal;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const showSidebar = ui.show_storefront_sidebar !== false;
  const announcement = ui.homepage_blocks.find((b) => b.type === "announcement" && b.enabled);
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const displayBrandName = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;
  const displayTagline = ui.translations?.[locale]?.tagline?.trim() || ui.tagline?.trim() || "";
  const safeHeaderMenu = ui.header_menu.filter(
    (item) =>
      isSafeHref(item.href) && item.href.trim().toLowerCase().replace(/\/+$/, "") !== "/about"
  );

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
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 px-4 py-3 sm:px-6 lg:flex lg:flex-nowrap lg:items-center lg:justify-between lg:gap-4 lg:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 lg:gap-5">
            {showSidebar && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={t.mobileToggleNav}
                data-testid="storefront-mobile-menu-btn"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}

            <Link to={APP_ROUTES.HOME} className="flex min-w-0 items-center gap-2.5">
              {safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={displayBrandName}
                  data-testid="tenant-brand-logo"
                  className="h-8 w-8 shrink-0 rounded-lg object-contain"
                />
              ) : (
                <span
                  data-testid="tenant-brand-dot"
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-base font-bold tracking-tight text-stone-900">
                    {displayBrandName}
                  </span>
                  <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone-600">
                    {company.plan_code}
                  </span>
                </div>
                {displayTagline ? (
                  <p
                    data-testid="tenant-brand-tagline"
                    className="truncate text-[11px] text-stone-500"
                  >
                    {displayTagline}
                  </p>
                ) : (
                  <p className="truncate font-mono text-[11px] text-stone-500">
                    {company.slug}
                    {SUBDOMAINS.LOCALHOST_SUFFIX}
                  </p>
                )}
              </div>
            </Link>

            {safeHeaderMenu.length > 0 && (
              <nav aria-label="Header navigation" className="hidden items-center gap-4 lg:flex">
                {safeHeaderMenu.map((item, idx) => {
                  const href = item.href.trim();
                  return href.startsWith("/") ? (
                    <Link
                      key={`${item.label}-${idx}`}
                      to={href}
                      className="whitespace-nowrap text-sm font-medium text-stone-600 transition hover:text-stone-900"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      key={`${item.label}-${idx}`}
                      href={href}
                      className="whitespace-nowrap text-sm font-medium text-stone-600 transition hover:text-stone-900"
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>
            )}
          </div>

          {showCartButton && onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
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
          </div>
        </div>
      </header>

      {showSidebar && drawerOpen && (
        <div
          data-testid="storefront-mobile-drawer"
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.storefrontSidebarNavHeading}
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-stone-50 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="truncate text-sm font-bold text-stone-900">{displayBrandName}</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t.mobileCloseNav}
                className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <TenantSidebarNav
              enabledModules={company.enabled_modules}
              configuredItems={ui.storefront_sidebar || []}
              categories={categories}
              branches={branches}
              activePath={activePath}
              accent={accent}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl items-start gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {showSidebar && (
          <aside data-testid="storefront-sidebar" className="hidden w-60 shrink-0 lg:block">
            <div className="sticky top-24">
              <TenantSidebarNav
                enabledModules={company.enabled_modules}
                configuredItems={ui.storefront_sidebar || []}
                categories={categories}
                branches={branches}
                activePath={activePath}
                accent={accent}
              />
            </div>
          </aside>
        )}
        <main className="min-w-0 flex-1 space-y-10">{children}</main>
      </div>
    </div>
  );
}
