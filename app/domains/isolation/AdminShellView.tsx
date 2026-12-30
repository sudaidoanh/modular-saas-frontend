import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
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
  messages: [],
  maintenance: [PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE, PHASE4C_PERMISSIONS.MAINTENANCE_TRACE],
};

const MAINTENANCE_TECH_ALLOWED_SIDEBAR_IDS = new Set(["dashboard", "messages", "maintenance"]);

function canViewSidebarItem(
  itemId: string,
  actorPermissions: Set<string>,
  isTempMaintenance: boolean
): boolean {
  if (isTempMaintenance) {
    return MAINTENANCE_TECH_ALLOWED_SIDEBAR_IDS.has(itemId);
  }
  if (itemId === "dashboard" || itemId === "messages" || itemId === "team") return true;
  const requiredAny = SIDEBAR_PERMISSION_GATE[itemId];
  if (!requiredAny || requiredAny.length === 0) return true;
  return requiredAny.some((perm) => actorPermissions.has(perm));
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

  if (loading) return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  if (!token || !user) return <LoginView redirectTo={location.pathname} />;
  if (isPlatformUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-10">
        <div
          data-testid="platform-tenant-isolation-block"
          className="w-full max-w-lg space-y-4 rounded-2xl border border-red-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-bold text-stone-900">{t.realmIsolationTitle}</h1>
              <p className="font-mono text-xs text-red-700">{user.email} (realm=platform)</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            {t.realmIsolationPlatformBlockedDesc}
          </p>
          <p className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
            {t.realmIsolationSignOutHint}
          </p>
          <div className="flex items-center justify-between pt-1">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={logout}
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-amber-950">{error}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={logout}
              className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
            <a
              href={hubUrl(APP_ROUTES.HOME)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {t.platformHub}
            </a>
          </div>
        </div>
      </div>
    );
  }
  if (!dashboard || dashboardToken !== token) {
    return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  }

  const ui = dashboard.ui_config;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const displayBrandName = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;
  const enabledModules = new Set(dashboard.company.enabled_modules);
  const actorPermissions = new Set(dashboard.actor.permissions);
  const sidebarItems: AdminSidebarItem[] = ui.sidebar_items.filter((i) => i.enabled);

  const hasTeamItem = sidebarItems.some((i) => i.id === "team" || i.path === APP_ROUTES.ADMIN_TEAM);
  if (!hasTeamItem) {
    const teamItem: AdminSidebarItem = {
      id: "team",
      label: t.sidebarTeam,
      path: APP_ROUTES.ADMIN_TEAM,
      enabled: true,
    };
    const branchesIdx = sidebarItems.findIndex(
      (i) => i.id === "branches" || i.path === APP_ROUTES.ADMIN_BRANCHES
    );
    if (branchesIdx >= 0) {
      sidebarItems.splice(branchesIdx + 1, 0, teamItem);
    } else {
      sidebarItems.unshift(teamItem);
    }
  }

  const hasInventoryItem = sidebarItems.some(
    (i) => i.id === "inventory" || i.path === APP_ROUTES.ADMIN_INVENTORY
  );
  if (!hasInventoryItem) {
    const inventoryItem: AdminSidebarItem = {
      id: "inventory",
      label: t.sidebarInventory,
      path: APP_ROUTES.ADMIN_INVENTORY,
      enabled: true,
    };
    const catalogIdx = sidebarItems.findIndex(
      (i) => i.id === "catalog" || i.path === APP_ROUTES.ADMIN_CATALOG
    );
    if (catalogIdx >= 0) {
      sidebarItems.splice(catalogIdx + 1, 0, inventoryItem);
    } else {
      sidebarItems.push(inventoryItem);
    }
  }

  const hasAuditItem = sidebarItems.some(
    (i) => i.id === "audit" || i.path === APP_ROUTES.ADMIN_AUDIT
  );
  if (actorPermissions.has(PERMISSIONS.ISOLATION_INSPECT) && !hasAuditItem) {
    const auditItem: AdminSidebarItem = {
      id: "audit",
      label: t.sidebarAudit,
      path: APP_ROUTES.ADMIN_AUDIT,
      enabled: true,
    };
    const isolationIdx = sidebarItems.findIndex(
      (i) => i.id === "isolation" || i.path === APP_ROUTES.ADMIN_ISOLATION
    );
    if (isolationIdx >= 0) {
      sidebarItems.splice(isolationIdx + 1, 0, auditItem);
    } else {
      sidebarItems.push(auditItem);
    }
  }

  const hasMessagesItem = sidebarItems.some(
    (i) => i.id === "messages" || i.path === PHASE4C_ROUTES.ADMIN_MESSAGES
  );
  if (!hasMessagesItem) {
    sidebarItems.push({
      id: "messages",
      label: t.sidebarMessages,
      path: PHASE4C_ROUTES.ADMIN_MESSAGES,
      enabled: true,
    });
  }

  const hasMaintenanceItem = sidebarItems.some(
    (i) => i.id === "maintenance" || i.path === PHASE4C_ROUTES.ADMIN_MAINTENANCE
  );
  const canSeeMaintenance =
    actorPermissions.has(PHASE4C_PERMISSIONS.MAINTENANCE_MANAGE) ||
    actorPermissions.has(PHASE4C_PERMISSIONS.MAINTENANCE_TRACE);
  if (canSeeMaintenance && !hasMaintenanceItem) {
    sidebarItems.push({
      id: "maintenance",
      label: t.sidebarMaintenance,
      path: PHASE4C_ROUTES.ADMIN_MAINTENANCE,
      enabled: true,
    });
  }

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
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900 lg:flex-row">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label={t.mobileToggleNav}
            aria-expanded={mobileNavOpen}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100"
          >
            <Menu className="h-4 w-4" />
          </button>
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
          <span
            data-testid="admin-mobile-header-brand"
            className="truncate text-sm font-bold text-stone-900"
          >
            {displayBrandName}
          </span>
        </div>
        <LanguageSwitcher />
      </header>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          data-testid="admin-mobile-drawer"
        >
          <div
            className="fixed inset-0 bg-stone-950/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-stone-200 bg-white shadow-xl">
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
          </aside>
        </div>
      )}

      <aside className="hidden border-r border-stone-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col">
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
          <div className="mb-3 flex items-center justify-end gap-2">
            <NotificationBell
              connected={notifSocket.connected}
              notifications={notifSocket.notifications}
              unreadCount={notifSocket.unreadCount}
              onMarkAllRead={notifSocket.markAllRead}
              canMarkAllRead={!isTempMaintenance}
            />
          </div>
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
    </div>
  );
}
