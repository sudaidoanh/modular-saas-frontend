import React from "react";
import { Link, NavLink } from "react-router";
import {
  BookOpen,
  Building2,
  Cloud,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Layers,
  MessageSquare,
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
  Wrench,
  X,
} from "lucide-react";
import { APP_ROUTES, MODULE_KEYS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationDictionary } from "~/core/i18n/types";
import type { DashboardResponse, RetentionNotice } from "~/core/schemas";
import { resolveAssetUrl } from "~/core/tenant/tenantHost";

export interface AdminSidebarItem {
  id: string;
  label: string;
  path: string;
  enabled: boolean;
}

const SIDEBAR_ICONS: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4 shrink-0" />,
  branches: <Building2 className="h-4 w-4 shrink-0" />,
  team: <UserCog className="h-4 w-4 shrink-0" />,
  billing: <Receipt className="h-4 w-4 shrink-0" />,
  catalog: <Package className="h-4 w-4 shrink-0" />,
  inventory: <Warehouse className="h-4 w-4 shrink-0" />,
  orders: <ShoppingCart className="h-4 w-4 shrink-0" />,
  accounting: <Scale className="h-4 w-4 shrink-0" />,
  hrm: <Users className="h-4 w-4 shrink-0" />,
  lookup: <SearchCheck className="h-4 w-4 shrink-0" />,
  blog: <BookOpen className="h-4 w-4 shrink-0" />,
  builder: <Palette className="h-4 w-4 shrink-0" />,
  jobs: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
  isolation: <ShieldCheck className="h-4 w-4 shrink-0" />,
  audit: <ScrollText className="h-4 w-4 shrink-0" />,
  messages: <MessageSquare className="h-4 w-4 shrink-0" />,
  maintenance: <Wrench className="h-4 w-4 shrink-0" />,
};

const SIDEBAR_MODULE_GATE: Record<string, string> = {
  catalog: MODULE_KEYS.COMMERCE,
  inventory: MODULE_KEYS.INVENTORY,
  orders: MODULE_KEYS.COMMERCE,
  accounting: MODULE_KEYS.ACCOUNTING,
  hrm: MODULE_KEYS.HRM,
  lookup: MODULE_KEYS.LOOKUP,
  blog: MODULE_KEYS.BLOG,
  jobs: MODULE_KEYS.ASYNC_JOBS,
};

const SIDEBAR_LABEL_KEY_BY_ID: Record<string, keyof TranslationDictionary> = {
  dashboard: "sidebarDashboard",
  branches: "sidebarBranches",
  team: "sidebarTeam",
  billing: "sidebarBilling",
  catalog: "sidebarCatalog",
  inventory: "sidebarInventory",
  orders: "sidebarOrders",
  accounting: "sidebarAccounting",
  hrm: "sidebarHrm",
  lookup: "sidebarLookup",
  blog: "sidebarBlog",
  builder: "sidebarBuilder",
  jobs: "sidebarJobs",
  isolation: "sidebarIsolation",
  audit: "sidebarAudit",
  messages: "sidebarMessages",
  maintenance: "sidebarMaintenance",
};

const SIDEBAR_GROUPS: readonly {
  key: string;
  labelKey: keyof TranslationDictionary;
  itemIds: readonly string[];
}[] = [
  {
    key: "core",
    labelKey: "sidebarGroupCore",
    itemIds: ["dashboard", "branches", "team", "builder"],
  },
  {
    key: "collaboration",
    labelKey: "sidebarGroupCollaboration",
    itemIds: ["messages"],
  },
  { key: "billing", labelKey: "sidebarGroupBilling", itemIds: ["billing"] },
  {
    key: "commerce",
    labelKey: "sidebarGroupCommerce",
    itemIds: ["catalog", "inventory", "orders"],
  },
  { key: "accounting", labelKey: "sidebarGroupAccounting", itemIds: ["accounting"] },
  { key: "hrm", labelKey: "sidebarGroupHrm", itemIds: ["hrm"] },
  { key: "content", labelKey: "sidebarGroupContent", itemIds: ["blog", "lookup"] },
  {
    key: "ops",
    labelKey: "sidebarGroupOps",
    itemIds: ["jobs", "audit", "isolation", "maintenance"],
  },
];

interface AdminSidebarContentProps {
  dashboard: DashboardResponse;
  accent: string;
  sidebarItems: AdminSidebarItem[];
  enabledModules: Set<string>;
  scopedBranchName: string | null;
  onLogout: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
}

export function AdminSidebarContent({
  dashboard,
  accent,
  sidebarItems,
  enabledModules,
  scopedBranchName,
  onLogout,
  onNavigate,
  onClose,
}: AdminSidebarContentProps) {
  const { locale, t } = useLocale();
  const ui = dashboard.ui_config;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const displayBrandName = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;

  const itemsById = new Map(sidebarItems.map((item) => [item.id, item]));
  const retentionByModule = new Map<string, RetentionNotice>();
  let planRetention: RetentionNotice | undefined;
  for (const notice of dashboard.retention_notices ?? []) {
    if (notice.status !== "pending_deletion") continue;
    if (notice.scope === "module") {
      retentionByModule.set(notice.target_code, notice);
    } else if (notice.scope === "plan") {
      planRetention = notice;
    }
  }

  const assignedIds = new Set(SIDEBAR_GROUPS.flatMap((g) => g.itemIds));
  const extraItems = sidebarItems.filter((item) => !assignedIds.has(item.id));

  return (
    <>
      <div className="shrink-0 border-b border-stone-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {safeLogoUrl ? (
              <img
                src={safeLogoUrl}
                alt={displayBrandName}
                data-testid="admin-sidebar-logo"
                className="h-7 w-7 shrink-0 rounded-lg object-contain"
              />
            ) : (
              <span
                data-testid="admin-sidebar-dot"
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
            )}
            <span className="truncate text-sm font-bold text-stone-900">{displayBrandName}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {!onClose && <LanguageSwitcher />}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={t.mobileCloseNav}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 truncate font-mono text-[11px] text-stone-500">
          {dashboard.company.slug}.localhost · plan={dashboard.company.plan_code}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-700">
            <Database className="h-3 w-3 shrink-0" /> {dashboard.company.schema_name}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 font-mono text-[10px] text-teal-800">
            <Cloud className="h-3 w-3 shrink-0" /> {dashboard.cloud.provider}
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {SIDEBAR_GROUPS.map((group) => {
          const groupItems = group.itemIds
            .map((id) => itemsById.get(id))
            .filter((item): item is AdminSidebarItem => Boolean(item));
          if (group.key === "core" && extraItems.length > 0) {
            groupItems.push(...extraItems);
          }
          if (groupItems.length === 0) return null;

          return (
            <div
              key={group.key}
              data-testid={`admin-sidebar-group-${group.key}`}
              className="space-y-1"
            >
              <p className="px-3 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {t[group.labelKey]}
              </p>
              {groupItems.map((item) => {
                const reqMod = SIDEBAR_MODULE_GATE[item.id];
                const retentionNotice = reqMod
                  ? retentionByModule.get(reqMod)
                  : item.id === "billing"
                    ? planRetention
                    : undefined;
                const locked = reqMod ? !enabledModules.has(reqMod) : false;
                const labelKey = SIDEBAR_LABEL_KEY_BY_ID[item.id];
                const localizedLabel = labelKey ? t[labelKey] : item.label;

                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === APP_ROUTES.ADMIN}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                        isActive
                          ? "bg-stone-900 text-white"
                          : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                      }`
                    }
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {SIDEBAR_ICONS[item.id] || <Layers className="h-4 w-4 shrink-0" />}
                      <span className="truncate">{localizedLabel}</span>
                    </span>
                    {retentionNotice ? (
                      <span
                        data-testid={`sidebar-retention-badge-${item.id}`}
                        className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-red-800"
                      >
                        {retentionNotice.days_remaining}d
                      </span>
                    ) : locked ? (
                      <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-900">
                        {t.moduleLockedBadge}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-stone-200 p-4 text-xs">
        <div className="rounded-lg bg-stone-50 p-2.5">
          <p className="truncate font-semibold text-stone-900">{dashboard.actor.full_name}</p>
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
          onClick={onNavigate}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 py-1.5 font-medium text-stone-800 hover:bg-stone-50"
        >
          <Store className="h-3.5 w-3.5 shrink-0" /> {t.viewLivePortal}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="w-full rounded-lg border border-stone-200 py-1.5 text-center text-[11px] text-stone-600 hover:bg-stone-50"
        >
          {t.signOut}
        </button>
      </div>
    </>
  );
}
