import React, { useEffect, useState } from "react";
import { ActionIcon, Badge, Box, Button, Container, Drawer, Group, Text } from "@mantine/core";
import { Link } from "react-router";
import { Menu, Settings, ShoppingBag, UserCheck } from "lucide-react";
import { APP_ROUTES, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Locale, TranslationDictionary } from "~/core/i18n/types";
import type { MenuLink, PortalBundle } from "~/core/schemas";
import { isSafeHref, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { translateEnum } from "~/core/ui/StatusBadge";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { TenantSidebarNav } from "./TenantSidebarNav";

const SUBPAGE_ANCHOR_ROUTES: Record<string, string> = {
  "#catalog": APP_ROUTES.PUBLIC_CATALOG,
  "#lookup": APP_ROUTES.PUBLIC_LOOKUP,
  "#blog": APP_ROUTES.PUBLIC_BLOG,
  "#home": APP_ROUTES.HOME,
};

const HEADER_LABEL_KEYS: Record<string, keyof TranslationDictionary> = {
  catalog: "storefrontNavCatalog",
  "all products": "storefrontNavAllProducts",
  "paid lookup": "storefrontNavLookup",
  lookup: "storefrontNavLookup",
  "journal & blog": "storefrontNavBlog",
  journal: "storefrontNavBlog",
  blog: "storefrontNavBlog",
  home: "storefrontNavOverview",
  overview: "storefrontNavOverview",
};

function normalizeHeaderHref(rawHref: string, activePath: string): string {
  const trimmed = rawHref.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "#home") return APP_ROUTES.HOME;
  if (activePath !== APP_ROUTES.HOME && SUBPAGE_ANCHOR_ROUTES[lower]) {
    return SUBPAGE_ANCHOR_ROUTES[lower];
  }
  return trimmed;
}

function localizeHeaderLabel(item: MenuLink, locale: Locale, t: TranslationDictionary): string {
  if (locale === "vi" && item.label_vi?.trim()) return item.label_vi.trim();
  const key = HEADER_LABEL_KEYS[item.label.trim().toLowerCase()];
  return key ? t[key] : item.label;
}

export interface TenantPublicShellProps {
  portal: Pick<PortalBundle, "company" | "ui_config" | "categories" | "branches">;
  activePath?: string;
  pageTitle?: string;
  cartCount?: number;
  onOpenCart?: () => void;
  showCartButton?: boolean;
  children: React.ReactNode;
}

export function TenantPublicShell({
  portal,
  activePath = APP_ROUTES.HOME,
  pageTitle,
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
  const safeHeaderMenu = ui.header_menu
    .filter(
      (item) =>
        isSafeHref(item.href) && item.href.trim().toLowerCase().replace(/\/+$/, "") !== "/about"
    )
    .map((item) => ({
      href: normalizeHeaderHref(item.href, activePath),
      label: localizeHeaderLabel(item, locale, t),
    }));

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (pageTitle) {
      document.title = `${pageTitle} — ${displayBrandName}`;
    } else {
      document.title = displayTagline
        ? `${displayBrandName} — ${displayTagline}`
        : displayBrandName;
    }
  }, [pageTitle, displayBrandName, displayTagline, locale]);

  const cartButton = showCartButton ? (
    onOpenCart ? (
      <Button
        type="button"
        size="xs"
        onClick={onOpenCart}
        leftSection={<ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        style={{ backgroundColor: accent, color: "#ffffff" }}
        className="shrink-0"
      >
        {t.cartLabel} ({cartCount})
      </Button>
    ) : (
      <Button
        component={Link}
        to={`${APP_ROUTES.HOME}?openCart=1`}
        size="xs"
        leftSection={<ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        style={{ backgroundColor: accent, color: "#ffffff" }}
        className="shrink-0"
      >
        {t.cartLabel}
      </Button>
    )
  ) : null;

  return (
    <Box mih="100vh" className="max-w-full overflow-x-clip">
      {announcement && (
        <Box px="md" py={8} ta="center" style={{ backgroundColor: accent }}>
          <Text size="xs" fw={500} c="white">
            {announcement.title}
          </Text>
        </Box>
      )}

      <Box
        component="header"
        pos="sticky"
        top={0}
        className="max-w-full overflow-x-clip"
        style={{
          zIndex: 20,
          backgroundColor: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Container size="xl" py="xs">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-between lg:gap-4">
            <div className="flex min-w-0 items-center gap-2.5 lg:gap-5">
              {showSidebar && (
                <ActionIcon
                  type="button"
                  variant="default"
                  size="md"
                  radius="md"
                  onClick={() => setDrawerOpen(true)}
                  aria-label={t.mobileToggleNav}
                  data-testid="storefront-mobile-menu-btn"
                  className="shrink-0 lg:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </ActionIcon>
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
                    <Text size="sm" fw={700} truncate className="sm:text-base">
                      {displayBrandName}
                    </Text>
                    <Badge
                      variant="light"
                      color="gray"
                      size="xs"
                      ff="monospace"
                      className="hidden shrink-0 sm:inline-flex"
                    >
                      {t.storefrontPlanBannerPrefix}: {translateEnum(company.plan_code, t)}
                    </Badge>
                  </div>
                  {displayTagline ? (
                    <Text size="xs" c="dimmed" truncate data-testid="tenant-brand-tagline">
                      {displayTagline}
                    </Text>
                  ) : (
                    <Text size="xs" c="dimmed" ff="monospace" truncate>
                      {company.slug}
                      {SUBDOMAINS.LOCALHOST_SUFFIX}
                    </Text>
                  )}
                </div>
              </Link>

              {safeHeaderMenu.length > 0 && (
                <nav aria-label="Header navigation" className="hidden items-center gap-4 lg:flex">
                  {safeHeaderMenu.map((item, idx) =>
                    item.href.startsWith("/") ? (
                      <Link
                        key={`${item.label}-${idx}`}
                        to={item.href}
                        className="whitespace-nowrap text-sm font-medium transition hover:opacity-80"
                        style={{ color: "var(--mantine-color-text)" }}
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        key={`${item.label}-${idx}`}
                        href={item.href}
                        className="whitespace-nowrap text-sm font-medium transition hover:opacity-80"
                        style={{ color: "var(--mantine-color-text)" }}
                      >
                        {item.label}
                      </a>
                    )
                  )}
                </nav>
              )}
            </div>

            <Group gap={6} wrap="nowrap" className="shrink-0 lg:order-2 lg:ml-auto">
              <ThemeToggle />
              <LanguageSwitcher />
            </Group>

            <div className="col-span-2 flex flex-wrap items-center justify-between gap-1.5 lg:order-3 lg:col-span-1 lg:flex-nowrap lg:justify-end lg:gap-2">
              <Group gap={6} wrap="wrap">
                <Button
                  component={Link}
                  to={APP_ROUTES.MY_PORTAL}
                  variant="default"
                  size="xs"
                  leftSection={<UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  className="shrink-0"
                >
                  {t.myPortalLink}
                </Button>
                <Button
                  component={Link}
                  to={APP_ROUTES.ADMIN}
                  variant="default"
                  size="xs"
                  leftSection={<Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  className="shrink-0"
                >
                  {t.adminPanel}
                </Button>
              </Group>
              {cartButton}
            </div>
          </div>
        </Container>
      </Box>

      {showSidebar && (
        <Drawer
          opened={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          size={288}
          padding="md"
          title={displayBrandName}
          closeButtonProps={{ "aria-label": t.mobileCloseNav }}
          transitionProps={{ duration: 0 }}
          className="lg:hidden"
        >
          <Box data-testid="storefront-mobile-drawer">
            <TenantSidebarNav
              enabledModules={company.enabled_modules}
              configuredItems={ui.storefront_sidebar || []}
              categories={categories}
              branches={branches}
              activePath={activePath}
              accent={accent}
              onNavigate={() => setDrawerOpen(false)}
            />
          </Box>
        </Drawer>
      )}

      <Container size="xl" py={{ base: "md", sm: "xl" }}>
        <div className="flex w-full items-start gap-6">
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
      </Container>
    </Box>
  );
}
