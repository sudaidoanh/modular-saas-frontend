import { Link } from "react-router";
import { Building2, Tag } from "lucide-react";
import { APP_ROUTES, MODULE_KEYS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Locale, TranslationDictionary } from "~/core/i18n/types";
import type { Branch, Category, SidebarItem } from "~/core/schemas";
import { isSafeHref } from "~/core/tenant/tenantHost";

const KNOWN_SIDEBAR_LABEL_BY_ID: Record<string, keyof TranslationDictionary> = {
  home: "storefrontNavOverview",
  overview: "storefrontNavOverview",
  catalog: "storefrontNavAllProducts",
  products: "storefrontNavAllProducts",
  lookup: "storefrontNavLookup",
  blog: "storefrontNavBlog",
  journal: "storefrontNavBlog",
  "my-portal": "myPortalLink",
  my_portal: "myPortalLink",
  portal: "myPortalLink",
};

const KNOWN_SIDEBAR_LABEL_BY_PATH: Record<string, keyof TranslationDictionary> = {
  [APP_ROUTES.HOME]: "storefrontNavOverview",
  [APP_ROUTES.PUBLIC_CATALOG]: "storefrontNavAllProducts",
  [APP_ROUTES.PUBLIC_LOOKUP]: "storefrontNavLookup",
  [APP_ROUTES.PUBLIC_BLOG]: "storefrontNavBlog",
  [APP_ROUTES.MY_PORTAL]: "myPortalLink",
};

function isLiveStorefrontHref(href: string): boolean {
  if (!isSafeHref(href)) return false;
  const normalized = href.trim().toLowerCase().replace(/\/+$/, "") || "/";
  return normalized !== "/about";
}

function resolveSidebarItemLabel(
  item: SidebarItem,
  locale: Locale,
  t: TranslationDictionary
): string {
  const normalizedPath = item.path.trim().replace(/\/+$/, "") || "/";
  const knownKey =
    KNOWN_SIDEBAR_LABEL_BY_ID[item.id.trim().toLowerCase()] ??
    KNOWN_SIDEBAR_LABEL_BY_PATH[normalizedPath];
  if (locale === "vi") {
    if (item.label_vi?.trim()) return item.label_vi.trim();
    if (knownKey) return t[knownKey];
  }
  return item.label.trim() || (knownKey ? t[knownKey] : item.label);
}

interface TenantSidebarNavProps {
  enabledModules: string[];
  configuredItems: SidebarItem[];
  categories: Category[];
  branches: Branch[];
  activePath: string;
  accent: string;
  onNavigate?: () => void;
}

function isActiveNavPath(itemPath: string, activePath: string): boolean {
  if (itemPath === APP_ROUTES.HOME) return activePath === APP_ROUTES.HOME;
  return activePath === itemPath || activePath.startsWith(`${itemPath}/`);
}

export function TenantSidebarNav({
  enabledModules,
  configuredItems,
  categories,
  branches,
  activePath,
  accent,
  onNavigate,
}: TenantSidebarNavProps) {
  const { locale, t } = useLocale();
  const modules = new Set(enabledModules);
  const visibleCategories = categories.filter((c) => c.is_visible);

  const defaultNavItems: SidebarItem[] = [
    { id: "home", label: t.storefrontNavOverview, path: APP_ROUTES.HOME, enabled: true },
    ...(modules.has(MODULE_KEYS.COMMERCE)
      ? [
          {
            id: "catalog",
            label: t.storefrontNavAllProducts,
            path: APP_ROUTES.PUBLIC_CATALOG,
            enabled: true,
          },
        ]
      : []),
    ...(modules.has(MODULE_KEYS.LOOKUP)
      ? [
          {
            id: "lookup",
            label: t.storefrontNavLookup,
            path: APP_ROUTES.PUBLIC_LOOKUP,
            enabled: true,
          },
        ]
      : []),
    ...(modules.has(MODULE_KEYS.BLOG)
      ? [{ id: "blog", label: t.storefrontNavBlog, path: APP_ROUTES.PUBLIC_BLOG, enabled: true }]
      : []),
    { id: "my-portal", label: t.myPortalLink, path: APP_ROUTES.MY_PORTAL, enabled: true },
  ];

  const validConfigured = configuredItems.filter(
    (item) => item.enabled && isLiveStorefrontHref(item.path)
  );
  const navItems = validConfigured.length > 0 ? validConfigured : defaultNavItems;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-xs">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-stone-400">
          {t.storefrontSidebarNavHeading}
        </p>
        <nav aria-label={t.storefrontSidebarNavHeading} className="space-y-1">
          {navItems.map((item) => {
            const target = item.path.trim();
            const label = resolveSidebarItemLabel(item, locale, t);
            const active = isActiveNavPath(target, activePath);
            const classes = `block truncate rounded-lg px-2.5 py-2 text-xs font-medium transition ${
              active ? "text-white" : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
            }`;
            const style = active ? { backgroundColor: accent } : undefined;
            return target.startsWith("/") ? (
              <Link
                key={item.id}
                to={target}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={classes}
                style={style}
              >
                {label}
              </Link>
            ) : (
              <a key={item.id} href={target} onClick={onNavigate} className={classes} style={style}>
                {label}
              </a>
            );
          })}
        </nav>
      </div>

      {modules.has(MODULE_KEYS.COMMERCE) && visibleCategories.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-xs">
          <p className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            <Tag className="h-3 w-3 shrink-0" />
            {t.categoriesHeading}
          </p>
          <div className="space-y-1">
            {visibleCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`${APP_ROUTES.PUBLIC_CATALOG}?category=${encodeURIComponent(cat.slug)}`}
                onClick={onNavigate}
                className="block truncate rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {branches.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-xs">
          <p className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            <Building2 className="h-3 w-3 shrink-0" />
            {t.storefrontSidebarBranchesHeading}
          </p>
          <ul className="space-y-2 px-2">
            {branches.map((branch) => (
              <li key={branch.id} className="min-w-0">
                <p className="truncate text-xs font-semibold text-stone-800">{branch.name}</p>
                <p className="truncate text-[11px] text-stone-500">{branch.city}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
