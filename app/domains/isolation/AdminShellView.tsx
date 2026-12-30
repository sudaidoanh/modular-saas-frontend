import React, { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import {
  BookOpen,
  Building2,
  Cloud,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Layers,
  Package,
  Palette,
  Receipt,
  Scale,
  ScrollText,
  SearchCheck,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserCog,
  Users,
  Warehouse,
} from "lucide-react";
import { isolationApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, MODULE_KEYS, PERMISSIONS, SEO_DEFAULTS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DashboardResponse } from "~/core/schemas";
import { hubUrl, platformUrl } from "~/core/tenant/tenantHost";
import { LoginView } from "~/domains/identity/LoginView";

export interface AdminOutletContext {
  dashboard: DashboardResponse;
  reloadDashboard: () => Promise<void>;
}

const SIDEBAR_ICONS: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4" />,
  branches: <Building2 className="h-4 w-4" />,
  team: <UserCog className="h-4 w-4" />,
  billing: <Receipt className="h-4 w-4" />,
  catalog: <Package className="h-4 w-4" />,
  inventory: <Warehouse className="h-4 w-4" />,
  orders: <ShoppingCart className="h-4 w-4" />,
  accounting: <Scale className="h-4 w-4" />,
  hrm: <Users className="h-4 w-4" />,
  lookup: <SearchCheck className="h-4 w-4" />,
  blog: <BookOpen className="h-4 w-4" />,
  builder: <Palette className="h-4 w-4" />,
  jobs: <FileSpreadsheet className="h-4 w-4" />,
  isolation: <ShieldCheck className="h-4 w-4" />,
  audit: <ScrollText className="h-4 w-4" />,
};

const SIDEBAR_MODULE_GATE: Record<string, string> = {
  catalog: MODULE_KEYS.COMMERCE,
  inventory: MODULE_KEYS.COMMERCE,
  orders: MODULE_KEYS.COMMERCE,
  accounting: MODULE_KEYS.ACCOUNTING,
  hrm: MODULE_KEYS.HRM,
  lookup: MODULE_KEYS.LOOKUP,
  blog: MODULE_KEYS.BLOG,
  jobs: MODULE_KEYS.ASYNC_JOBS,
};

export function AdminShellView() {
  const { user, token, loading, logout } = useAuth();
  const { t } = useLocale();
  const location = useLocation();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState("");

  const reloadDashboard = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      setDashboard(await isolationApi.dashboard(token));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Access denied");
    }
  }, [token]);

  useEffect(() => {
    if (token && user) {
      reloadDashboard();
    }
  }, [token, user, reloadDashboard]);

  if (loading) return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  if (!token || !user) return <LoginView redirectTo={location.pathname} />;
  if (error) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-amber-950">{error}</p>
          <div className="flex gap-2">
            <button
              onClick={logout}
              className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white"
            >
              {t.signOut}
            </button>
            <a
              href={hubUrl(APP_ROUTES.HOME, token)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {t.platformHub}
            </a>
          </div>
        </div>
      </div>
    );
  }
  if (!dashboard) return <div className="p-8 text-sm text-stone-500">Loading...</div>;

  const ui = dashboard.ui_config;
  const accent = ui.accent_color || SEO_DEFAULTS.DEFAULT_ACCENT;
  const enabledModules = new Set(dashboard.company.enabled_modules);
  const rawSidebarItems = ui.sidebar_items.filter((i) => i.enabled);
  const sidebarItems = [...rawSidebarItems];
  const hasTeamItem = sidebarItems.some((i) => i.id === "team" || i.path === APP_ROUTES.ADMIN_TEAM);
  if (!hasTeamItem) {
    const teamItem = {
      id: "team",
      label: t.teamTitle,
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
  if (enabledModules.has(MODULE_KEYS.COMMERCE) && !hasInventoryItem) {
    const inventoryItem = {
      id: "inventory",
      label: t.inventoryTitle,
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
  if (dashboard.actor.permissions.includes(PERMISSIONS.ISOLATION_INSPECT) && !hasAuditItem) {
    const auditItem = {
      id: "audit",
      label: t.auditTitle,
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
  const scopedBranchName = dashboard.actor.branch_scope_id
    ? (dashboard.branches.find((b) => b.id === dashboard.actor.branch_scope_id)?.name ??
      dashboard.actor.branch_scope_id)
    : null;

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      <aside className="flex w-68 shrink-0 flex-col border-r border-stone-200 bg-white">
        <div className="border-b border-stone-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
              <span className="truncate text-sm font-bold text-stone-900">{ui.brand_name}</span>
            </div>
            <LanguageSwitcher />
          </div>
          <p className="mt-1 font-mono text-[11px] text-stone-500">
            {dashboard.company.slug}.localhost · plan={dashboard.company.plan_code}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-700">
              <Database className="h-3 w-3" /> {dashboard.company.schema_name}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 font-mono text-[10px] text-teal-800">
              <Cloud className="h-3 w-3" /> {dashboard.cloud.provider}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {sidebarItems.map((item) => {
            const reqMod = SIDEBAR_MODULE_GATE[item.id];
            const locked = reqMod ? !enabledModules.has(reqMod) : false;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === APP_ROUTES.ADMIN}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? "bg-stone-900 text-white"
                      : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  {SIDEBAR_ICONS[item.id] || <Layers className="h-4 w-4" />}
                  <span>{item.label}</span>
                </span>
                {locked && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-900">
                    {t.moduleLockedBadge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-stone-200 p-4 text-xs">
          <div className="rounded-lg bg-stone-50 p-2.5">
            <p className="font-semibold text-stone-900">{dashboard.actor.full_name}</p>
            <p className="font-mono text-[11px] uppercase text-teal-800">
              role: {dashboard.actor.role}
            </p>
            {scopedBranchName && (
              <span className="mt-1.5 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                {t.branchScopeBadge}: {scopedBranchName}
              </span>
            )}
          </div>
          <Link
            to={APP_ROUTES.HOME}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 py-1.5 font-medium text-stone-800 hover:bg-stone-50"
          >
            <Store className="h-3.5 w-3.5" /> {t.viewLivePortal}
          </Link>
          <div className="flex gap-1.5">
            {user.is_platform_admin && (
              <a
                href={platformUrl(APP_ROUTES.HOME, token)}
                className="flex-1 rounded-lg border border-stone-200 py-1.5 text-center text-[11px] text-stone-600 hover:bg-stone-50"
              >
                Platform
              </a>
            )}
            <button
              onClick={logout}
              className="flex-1 rounded-lg border border-stone-200 py-1.5 text-[11px] text-stone-600 hover:bg-stone-50"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">
          <Outlet context={{ dashboard, reloadDashboard } satisfies AdminOutletContext} />
        </div>
      </main>
    </div>
  );
}
