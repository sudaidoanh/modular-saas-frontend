import { Link, useLocation } from "react-router";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  NavLink as MantineNavLink,
  Paper,
  ScrollArea,
  Stack,
  Text,
} from "@mantine/core";
import {
  BookOpen,
  Building2,
  Cloud,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Layers,
  type LucideIcon,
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

type ItemMeta = [LucideIcon, keyof TranslationDictionary, string?];

const SIDEBAR_META: Record<string, ItemMeta> = {
  dashboard: [LayoutDashboard, "sidebarDashboard"],
  branches: [Building2, "sidebarBranches"],
  team: [UserCog, "sidebarTeam"],
  billing: [Receipt, "sidebarBilling"],
  catalog: [Package, "sidebarCatalog", MODULE_KEYS.COMMERCE],
  inventory: [Warehouse, "sidebarInventory", MODULE_KEYS.INVENTORY],
  orders: [ShoppingCart, "sidebarOrders", MODULE_KEYS.COMMERCE],
  accounting: [Scale, "sidebarAccounting", MODULE_KEYS.ACCOUNTING],
  hrm: [Users, "sidebarHrm", MODULE_KEYS.HRM],
  lookup: [SearchCheck, "sidebarLookup", MODULE_KEYS.LOOKUP],
  blog: [BookOpen, "sidebarBlog", MODULE_KEYS.BLOG],
  builder: [Palette, "sidebarBuilder"],
  jobs: [FileSpreadsheet, "sidebarJobs", MODULE_KEYS.ASYNC_JOBS],
  isolation: [ShieldCheck, "sidebarIsolation"],
  audit: [ScrollText, "sidebarAudit"],
  messages: [MessageSquare, "sidebarMessages"],
  maintenance: [Wrench, "sidebarMaintenance"],
};

const SIDEBAR_GROUPS: readonly [string, keyof TranslationDictionary, readonly string[]][] = [
  ["core", "sidebarGroupCore", ["dashboard", "branches", "team", "builder"]],
  ["collaboration", "sidebarGroupCollaboration", ["messages"]],
  ["billing", "sidebarGroupBilling", ["billing"]],
  ["commerce", "sidebarGroupCommerce", ["catalog", "inventory", "orders"]],
  ["accounting", "sidebarGroupAccounting", ["accounting"]],
  ["hrm", "sidebarGroupHrm", ["hrm"]],
  ["content", "sidebarGroupContent", ["blog", "lookup"]],
  ["ops", "sidebarGroupOps", ["jobs", "audit", "isolation", "maintenance"]],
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
  const location = useLocation();
  const ui = dashboard.ui_config;
  const safeLogoUrl = resolveAssetUrl(ui.logo_url);
  const displayBrandName = ui.translations?.[locale]?.brand_name?.trim() || ui.brand_name;

  const itemsById = new Map(sidebarItems.map((item) => [item.id, item]));
  const retentionByModule = new Map<string, RetentionNotice>();
  let planRetention: RetentionNotice | undefined;
  for (const notice of dashboard.retention_notices ?? []) {
    if (notice.status !== "pending_deletion") continue;
    if (notice.scope === "module") retentionByModule.set(notice.target_code, notice);
    else if (notice.scope === "plan") planRetention = notice;
  }

  const assignedIds = new Set(SIDEBAR_GROUPS.flatMap(([, , ids]) => ids));
  const extraItems = sidebarItems.filter((item) => !assignedIds.has(item.id));
  const borderStyle = { borderColor: "var(--mantine-color-default-border)" };

  return (
    <>
      <Box p="md" className="shrink-0 border-b" style={borderStyle}>
        <Group justify="space-between" gap="xs" wrap="nowrap">
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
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
            <Text size="sm" fw={700} truncate>
              {displayBrandName}
            </Text>
          </Group>
          <Group gap={6} className="shrink-0">
            {!onClose && <LanguageSwitcher />}
            {onClose && (
              <ActionIcon
                type="button"
                variant="default"
                size="md"
                radius="md"
                onClick={onClose}
                aria-label={t.mobileCloseNav}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </ActionIcon>
            )}
          </Group>
        </Group>
        <Text size="11px" c="dimmed" ff="monospace" truncate mt={6}>
          {dashboard.company.slug}.localhost · plan={dashboard.company.plan_code}
        </Text>
        <Group gap={6} mt="xs" wrap="wrap">
          <Badge
            size="xs"
            variant="light"
            color="gray"
            ff="monospace"
            leftSection={<Database className="h-3 w-3" />}
          >
            {dashboard.company.schema_name}
          </Badge>
          <Badge
            size="xs"
            variant="light"
            color="teal"
            ff="monospace"
            leftSection={<Cloud className="h-3 w-3" />}
          >
            {dashboard.cloud.provider}
          </Badge>
        </Group>
      </Box>

      <ScrollArea className="flex-1" p="xs">
        <Stack component="nav" gap="md">
          {SIDEBAR_GROUPS.map(([groupKey, labelKey, itemIds]) => {
            const groupItems = itemIds
              .map((id) => itemsById.get(id))
              .filter((item): item is AdminSidebarItem => Boolean(item));
            if (groupKey === "core" && extraItems.length > 0) groupItems.push(...extraItems);
            if (groupItems.length === 0) return null;

            return (
              <Stack key={groupKey} gap={2} data-testid={`admin-sidebar-group-${groupKey}`}>
                <Text size="xs" fw={700} tt="uppercase" c="dimmed" px="sm" pb={2}>
                  {t[labelKey]}
                </Text>
                {groupItems.map((item) => {
                  const [IconComp, itemLabelKey, reqMod] = SIDEBAR_META[item.id] ?? [Layers];
                  const retentionNotice = reqMod
                    ? retentionByModule.get(reqMod)
                    : item.id === "billing"
                      ? planRetention
                      : undefined;
                  const locked = reqMod ? !enabledModules.has(reqMod) : false;
                  const localizedLabel = itemLabelKey ? t[itemLabelKey] : item.label;
                  const isActive =
                    item.path === APP_ROUTES.ADMIN
                      ? location.pathname === item.path
                      : location.pathname === item.path ||
                        location.pathname.startsWith(`${item.path}/`);
                  const badge = retentionNotice ? (
                    <Badge
                      size="xs"
                      color="red"
                      variant="light"
                      ff="monospace"
                      data-testid={`sidebar-retention-badge-${item.id}`}
                    >
                      {retentionNotice.days_remaining}d
                    </Badge>
                  ) : locked ? (
                    <Badge size="xs" color="yellow" variant="light" ff="monospace">
                      {t.moduleLockedBadge}
                    </Badge>
                  ) : undefined;

                  return (
                    <MantineNavLink
                      key={item.id}
                      component={Link}
                      to={item.path}
                      active={isActive}
                      onClick={onNavigate}
                      label={localizedLabel}
                      leftSection={<IconComp className="h-4 w-4 shrink-0" />}
                      rightSection={badge}
                      variant="light"
                      style={{ borderRadius: "var(--mantine-radius-md)" }}
                    />
                  );
                })}
              </Stack>
            );
          })}
        </Stack>
      </ScrollArea>

      <Box p="md" className="shrink-0 border-t" style={borderStyle}>
        <Stack gap="xs">
          <Paper withBorder radius="md" p="xs">
            <Text size="xs" fw={600} truncate>
              {dashboard.actor.full_name}
            </Text>
            <Text size="11px" c="teal" ff="monospace" tt="uppercase">
              role: {dashboard.actor.role}
            </Text>
            {scopedBranchName && (
              <Badge size="xs" color="yellow" variant="light" ff="monospace" mt={6}>
                {t.branchScopeBadge}: {scopedBranchName}
              </Badge>
            )}
          </Paper>
          <Button
            component={Link}
            to={APP_ROUTES.HOME}
            onClick={onNavigate}
            variant="default"
            size="xs"
            fullWidth
            leftSection={<Store className="h-3.5 w-3.5" />}
          >
            {t.viewLivePortal}
          </Button>
          <Button
            type="button"
            variant="subtle"
            color="gray"
            size="xs"
            fullWidth
            onClick={onLogout}
          >
            {t.signOut}
          </Button>
        </Stack>
      </Box>
    </>
  );
}
