import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Center,
  Drawer,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Menu, ShieldAlert } from "lucide-react";
import { isolationApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  APP_ROUTES,
  PERMISSIONS,
  PHASE4C_PERMISSIONS,
  PHASE4C_ROLES,
  PHASE4C_ROUTES,
  SEO_DEFAULTS,
} from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { useNotificationSocket } from "~/core/realtime/useNotificationSocket";
import type { DashboardResponse, NotificationEvent } from "~/core/schemas";
import { hubUrl, resolveAssetUrl } from "~/core/tenant/tenantHost";
import { LiveToastStack } from "~/core/ui/LiveToastStack";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { LoginView } from "~/domains/identity/LoginView";
import { AdminSidebarContent, type AdminSidebarItem } from "./AdminSidebarContent";
import { RetentionCountdownBanner } from "./RetentionCountdownBanner";

export interface AdminOutletContext {
  dashboard: DashboardResponse;
  reloadDashboard: () => Promise<void>;
  lastNotification?: NotificationEvent | null;
}

const SIDEBAR_PERMISSION_GATE: Record<string, readonly string[]> = {
  branches: [PERMISSIONS.BRANCHES_MANAGE],
  team: [PERMISSIONS.TEAM_MANAGE],
  billing: [PERMISSIONS.COMPANY_BILLING],
  catalog: [PERMISSIONS.CATALOG_READ],
  inventory: [PERMISSIONS.CATALOG_READ],
  orders: [PERMISSIONS.ORDERS_READ],
  accounting: [PERMISSIONS.ACCOUNTING_READ],
  hrm: [PERMISSIONS.HRM_READ],
  lookup: [PERMISSIONS.LOOKUP_MANAGE],
  blog: [PERMISSIONS.BLOG_WRITE],
  builder: [PERMISSIONS.LAYOUT_WRITE],
  jobs: [PERMISSIONS.JOBS_IMPORT, PERMISSIONS.JOBS_EXPORT],
  isolation: [PERMISSIONS.ISOLATION_INSPECT],
  audit: [PERMISSIONS.ISOLATION_INSPECT],
  kanban: [],
  messages: [],
  maintenance: [PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE, PHASE4C_PERMISSIONS.MAINTENANCE_TRACE],
};

const MAINTENANCE_TECH_ALLOWED_SIDEBAR_IDS = new Set([
  "dashboard",
  "kanban",
  "messages",
  "maintenance",
]);

function canViewSidebarItem(
  itemId: string,
  actorPermissions: Set<string>,
  isTempMaintenance: boolean
): boolean {
  if (isTempMaintenance) return MAINTENANCE_TECH_ALLOWED_SIDEBAR_IDS.has(itemId);
  if (itemId === "dashboard" || itemId === "kanban" || itemId === "messages" || itemId === "team") {
    return true;
  }
  const requiredAny = SIDEBAR_PERMISSION_GATE[itemId];
  if (!requiredAny || requiredAny.length === 0) return true;
  return requiredAny.some((perm) => actorPermissions.has(perm));
}

function buildSidebarItems(
  baseItems: AdminSidebarItem[],
  actorPermissions: Set<string>,
  labels: Record<"team" | "inventory" | "audit" | "kanban" | "messages" | "maintenance", string>
): AdminSidebarItem[] {
  const items = baseItems.filter((i) => i.enabled);
  const ensure = (
    id: string,
    label: string,
    path: string,
    anchor?: [string, string],
    prepend = false
  ) => {
    if (items.some((i) => i.id === id || i.path === path)) return;
    const item: AdminSidebarItem = { id, label, path, enabled: true };
    const idx = anchor ? items.findIndex((i) => i.id === anchor[0] || i.path === anchor[1]) : -1;
    if (idx >= 0) items.splice(idx + 1, 0, item);
    else if (prepend) items.unshift(item);
    else items.push(item);
  };

  ensure("team", labels.team, APP_ROUTES.ADMIN_TEAM, ["branches", APP_ROUTES.ADMIN_BRANCHES], true);
  ensure("inventory", labels.inventory, APP_ROUTES.ADMIN_INVENTORY, [
    "catalog",
    APP_ROUTES.ADMIN_CATALOG,
  ]);
  if (actorPermissions.has(PERMISSIONS.ISOLATION_INSPECT)) {
    ensure("audit", labels.audit, APP_ROUTES.ADMIN_AUDIT, [
      "isolation",
      APP_ROUTES.ADMIN_ISOLATION,
    ]);
  }
  ensure("kanban", labels.kanban, APP_ROUTES.ADMIN_KANBAN);
  ensure("messages", labels.messages, PHASE4C_ROUTES.ADMIN_MESSAGES);
  if (
    actorPermissions.has(PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE) ||
    actorPermissions.has(PHASE4C_PERMISSIONS.MAINTENANCE_TRACE)
  ) {
    ensure("maintenance", labels.maintenance, PHASE4C_ROUTES.ADMIN_MAINTENANCE);
  }
  return items;
}

function ShellLoader() {
  return (
    <Center p="xl">
      <Loader size="sm" />
      <Text size="sm" c="dimmed" ml="sm">
        Loading...
      </Text>
    </Center>
  );
}

export function AdminShellView() {
  const { user, token, loading, logout } = useAuth();
  const { locale, t } = useLocale();
  const location = useLocation();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [dashboardToken, setDashboardToken] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const reloadDashboard = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const data = await isolationApi.dashboard(token);
      setDashboard(data);
      setDashboardToken(token);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Access denied");
    }
  }, [token]);

  const isPlatformUser = Boolean(user && (user.is_platform_admin || user.realm === "platform"));

  const notifSocket = useNotificationSocket({
    realm: "tenant",
    companySlug: dashboard?.company.slug,
    token,
    enabled: Boolean(token && user && !isPlatformUser && dashboard?.company.slug),
  });

  useEffect(() => {
    if (!token || !user || isPlatformUser) {
      setDashboard(null);
      setDashboardToken(null);
      setError("");
      return;
    }
    setDashboard(null);
    setDashboardToken(null);
    reloadDashboard();
  }, [token, user, isPlatformUser, reloadDashboard]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  if (loading) return <ShellLoader />;
  if (!token || !user) return <LoginView redirectTo={location.pathname} />;
  if (isPlatformUser) {
    return (
      <Center mih="100vh" px="md" py="xl">
        <Paper
          withBorder
          shadow="sm"
          radius="lg"
          p="xl"
          maw={520}
          w="100%"
          data-testid="platform-tenant-isolation-block"
          style={{ borderColor: "var(--mantine-color-red-4)" }}
        >
          <Stack gap="md">
            <Group align="flex-start" wrap="nowrap">
              <ThemeIcon color="red" variant="light" size="xl" radius="md">
                <ShieldAlert className="h-5 w-5" />
              </ThemeIcon>
              <Stack gap={2}>
                <Title order={1} size="h5">
                  {t.realmIsolationTitle}
                </Title>
                <Text size="xs" c="red" ff="monospace">
                  {user.email} (realm=platform)
                </Text>
              </Stack>
            </Group>
            <Text size="xs" c="dimmed" lh={1.6}>
              {t.realmIsolationPlatformBlockedDesc}
            </Text>
            <Paper withBorder radius="md" p="xs">
              <Text size="xs" c="dimmed">
                {t.realmIsolationSignOutHint}
              </Text>
            </Paper>
            <Group justify="space-between" pt="xs">
              <Group gap="xs">
                <ThemeToggle />
                <LanguageSwitcher />
              </Group>
              <Button size="xs" color="red" onClick={logout}>
                {t.signOut}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Center>
    );
  }
  if (error) {
    return (
      <Center p="xl">
        <Alert color="yellow" variant="light" radius="md" maw={520} w="100%" title={error}>
          <Group gap="xs" mt="sm">
            <Button size="xs" onClick={logout}>
              {t.signOut}
            </Button>
            <Button component="a" href={hubUrl(APP_ROUTES.HOME)} variant="default" size="xs">
              {t.platformHub}
            </Button>
          </Group>
        </Alert>
      </Center>
    );
  }
  if (!dashboard || dashboardToken !== token) return <ShellLoader />;

  const ui = dashboard.ui_config;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const displayBrandName = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;
  const enabledModules = new Set(dashboard.company.enabled_modules);
  const actorPermissions = new Set(dashboard.actor.permissions);
  const sidebarItems = buildSidebarItems(ui.sidebar_items, actorPermissions, {
    team: t.sidebarTeam,
    inventory: t.sidebarInventory,
    audit: t.sidebarAudit,
    kanban: t.sidebarKanban,
    messages: t.sidebarMessages,
    maintenance: t.sidebarMaintenance,
  });

  const isTempMaintenance = Boolean(
    dashboard.actor.is_temp_maintenance || dashboard.actor.role === PHASE4C_ROLES.MAINTENANCE_TECH
  );
  const visibleSidebarItems = sidebarItems.filter((item) =>
    canViewSidebarItem(item.id, actorPermissions, isTempMaintenance)
  );
  const scopedBranchName = dashboard.actor.branch_scope_id
    ? (dashboard.branches.find((b) => b.id === dashboard.actor.branch_scope_id)?.name ??
      dashboard.actor.branch_scope_id)
    : null;

  return (
    <Box className="flex min-h-screen flex-col lg:flex-row">
      <Box
        component="header"
        className="sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-2.5 lg:hidden"
        style={{
          backgroundColor: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
          <ActionIcon
            type="button"
            variant="default"
            size="md"
            radius="md"
            onClick={() => setMobileNavOpen(true)}
            aria-label={t.mobileToggleNav}
            aria-expanded={mobileNavOpen}
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </ActionIcon>
          {safeLogoUrl ? (
            <img
              src={safeLogoUrl}
              alt={displayBrandName}
              data-testid="admin-mobile-header-logo"
              className="h-6 w-6 shrink-0 rounded-md object-contain"
            />
          ) : (
            <span
              data-testid="admin-mobile-header-dot"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
            />
          )}
          <Text size="sm" fw={700} truncate data-testid="admin-mobile-header-brand">
            {displayBrandName}
          </Text>
        </Group>
        <Group gap="xs" wrap="nowrap">
          <ThemeToggle />
          <LanguageSwitcher />
        </Group>
      </Box>

      <Drawer
        opened={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        size={288}
        padding={0}
        withCloseButton={false}
        aria-label={t.mobileToggleNav}
        styles={{ body: { height: "100%" } }}
      >
        <div data-testid="admin-mobile-drawer" className="flex h-full flex-col">
          <AdminSidebarContent
            dashboard={dashboard}
            accent={accent}
            sidebarItems={visibleSidebarItems}
            enabledModules={enabledModules}
            scopedBranchName={scopedBranchName}
            onLogout={logout}
            onNavigate={() => setMobileNavOpen(false)}
            onClose={() => setMobileNavOpen(false)}
          />
        </div>
      </Drawer>

      <aside
        className="hidden border-r lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col"
        style={{
          backgroundColor: "var(--mantine-color-body)",
          borderColor: "var(--mantine-color-default-border)",
        }}
      >
        <AdminSidebarContent
          dashboard={dashboard}
          accent={accent}
          sidebarItems={visibleSidebarItems}
          enabledModules={enabledModules}
          scopedBranchName={scopedBranchName}
          onLogout={logout}
        />
      </aside>

      <main className="min-w-0 flex-1 overflow-x-clip p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">
          <Group justify="flex-end" gap="xs" mb="sm">
            <div className="hidden items-center gap-2 lg:inline-flex">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
            <NotificationBell
              connected={notifSocket.connected}
              notifications={notifSocket.notifications}
              unreadCount={notifSocket.unreadCount}
              onMarkAllRead={notifSocket.markAllRead}
              canMarkAllRead={!isTempMaintenance}
            />
          </Group>
          {(dashboard.retention_notices?.length ?? 0) > 0 && (
            <RetentionCountdownBanner notices={dashboard.retention_notices ?? []} />
          )}
          <Outlet
            context={
              {
                dashboard,
                reloadDashboard,
                lastNotification: notifSocket.notifications[0] ?? null,
              } satisfies AdminOutletContext
            }
          />
        </div>
      </main>
      <LiveToastStack toasts={notifSocket.toasts} onDismiss={notifSocket.dismissToast} />
    </Box>
  );
}
