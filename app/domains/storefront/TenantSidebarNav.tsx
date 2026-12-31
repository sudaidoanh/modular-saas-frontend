import { useState } from "react";
import { Button, Group, Paper, Stack, Text } from "@mantine/core";
import { Link } from "react-router";
import { Building2, ChevronDown, ChevronUp, Settings, Tag, UserCheck } from "lucide-react";
import { APP_ROUTES, MODULE_KEYS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Locale, TranslationDictionary } from "~/core/i18n/types";
import type { Branch, Category, SidebarItem } from "~/core/schemas";
import { isSafeHref } from "~/core/tenant/tenantHost";

const COLLAPSED_BRANCH_LIMIT = 5;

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
  const [showAllBranches, setShowAllBranches] = useState(false);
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
  ];

  const validConfigured = configuredItems.filter(
    (item) => item.enabled && isLiveStorefrontHref(item.path)
  );
  const navItems = validConfigured.length > 0 ? validConfigured : defaultNavItems;
  const hasPortalInNav = navItems.some(
    (item) => item.path.trim().replace(/\/+$/, "") === APP_ROUTES.MY_PORTAL
  );
  const hasAdminInNav = navItems.some(
    (item) => item.path.trim().replace(/\/+$/, "") === APP_ROUTES.ADMIN
  );
  const showPortalsCard = !hasPortalInNav || !hasAdminInNav;

  const hasExtraBranches = branches.length > COLLAPSED_BRANCH_LIMIT;
  const visibleBranches =
    showAllBranches || !hasExtraBranches ? branches : branches.slice(0, COLLAPSED_BRANCH_LIMIT);

  return (
    <Stack gap="md">
      <Paper withBorder radius="md" p="sm">
        <Text size="xs" fw={600} tt="uppercase" c="dimmed" px={8} mb={6}>
          {t.storefrontSidebarNavHeading}
        </Text>
        <Stack component="nav" aria-label={t.storefrontSidebarNavHeading} gap={4}>
          {navItems.map((item) => {
            const target = item.path.trim();
            const label = resolveSidebarItemLabel(item, locale, t);
            const active = isActiveNavPath(target, activePath);
            const commonProps = {
              fullWidth: true,
              justify: "flex-start" as const,
              size: "xs" as const,
              variant: active ? ("filled" as const) : ("subtle" as const),
              color: active ? undefined : ("gray" as const),
              onClick: onNavigate,
              style: active ? { backgroundColor: accent, color: "#ffffff" } : undefined,
              styles: { label: { overflow: "hidden", textOverflow: "ellipsis" } },
            };
            return target.startsWith("/") ? (
              <Button
                key={item.id}
                component={Link}
                to={target}
                aria-current={active ? "page" : undefined}
                {...commonProps}
              >
                {label}
              </Button>
            ) : (
              <Button key={item.id} component="a" href={target} {...commonProps}>
                {label}
              </Button>
            );
          })}
        </Stack>
      </Paper>

      {modules.has(MODULE_KEYS.COMMERCE) && visibleCategories.length > 0 && (
        <Paper withBorder radius="md" p="sm">
          <Group gap={6} px={8} mb={6}>
            <Tag className="h-3 w-3 shrink-0" style={{ color: "var(--mantine-color-dimmed)" }} />
            <Text size="xs" fw={600} tt="uppercase" c="dimmed">
              {t.categoriesHeading}
            </Text>
          </Group>
          <Stack gap={4}>
            {visibleCategories.map((cat) => (
              <Button
                key={cat.id}
                component={Link}
                to={`${APP_ROUTES.PUBLIC_CATALOG}?category=${encodeURIComponent(cat.slug)}`}
                onClick={onNavigate}
                fullWidth
                justify="flex-start"
                size="xs"
                variant="subtle"
                color="gray"
                styles={{ label: { overflow: "hidden", textOverflow: "ellipsis" } }}
              >
                {cat.name}
              </Button>
            ))}
          </Stack>
        </Paper>
      )}

      {branches.length > 0 && (
        <Paper withBorder radius="md" p="sm">
          <Group gap={6} px={8} mb={6}>
            <Building2
              className="h-3 w-3 shrink-0"
              style={{ color: "var(--mantine-color-dimmed)" }}
            />
            <Text size="xs" fw={600} tt="uppercase" c="dimmed">
              {t.storefrontSidebarBranchesHeading}
            </Text>
          </Group>
          <Stack component="ul" gap="xs" px={8} className="m-0 list-none p-0">
            {visibleBranches.map((branch) => (
              <li key={branch.id} className="min-w-0">
                <Text size="xs" fw={600} truncate>
                  {branch.name}
                </Text>
                <Text size="xs" c="dimmed" truncate>
                  {branch.city}
                </Text>
              </li>
            ))}
          </Stack>
          {hasExtraBranches && (
            <Button
              type="button"
              variant="subtle"
              size="compact-xs"
              mt="xs"
              fullWidth
              justify="flex-start"
              data-testid="toggle-branches-btn"
              onClick={() => setShowAllBranches((prev) => !prev)}
              rightSection={
                showAllBranches ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
            >
              {showAllBranches
                ? t.storefrontCollapseBranches
                : `${t.storefrontShowAllBranches} (${branches.length})`}
            </Button>
          )}
        </Paper>
      )}

      {showPortalsCard && (
        <Paper withBorder radius="md" p="sm" data-testid="storefront-sidebar-portals">
          <Text size="xs" fw={600} tt="uppercase" c="dimmed" px={8} mb={6}>
            {t.storefrontSidebarPortalsHeading}
          </Text>
          <Stack gap={4}>
            {!hasPortalInNav &&
              (() => {
                const portalActive = isActiveNavPath(APP_ROUTES.MY_PORTAL, activePath);
                return (
                  <Button
                    component={Link}
                    to={APP_ROUTES.MY_PORTAL}
                    onClick={onNavigate}
                    aria-current={portalActive ? "page" : undefined}
                    fullWidth
                    justify="flex-start"
                    size="xs"
                    variant={portalActive ? "filled" : "subtle"}
                    color={portalActive ? undefined : "gray"}
                    leftSection={<UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    style={portalActive ? { backgroundColor: accent, color: "#ffffff" } : undefined}
                    styles={{ label: { overflow: "hidden", textOverflow: "ellipsis" } }}
                  >
                    {t.myPortalLink}
                  </Button>
                );
              })()}
            {!hasAdminInNav && (
              <Button
                component={Link}
                to={APP_ROUTES.ADMIN}
                onClick={onNavigate}
                fullWidth
                justify="flex-start"
                size="xs"
                variant="subtle"
                color="gray"
                leftSection={<Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                styles={{ label: { overflow: "hidden", textOverflow: "ellipsis" } }}
              >
                {t.adminPanel}
              </Button>
            )}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
