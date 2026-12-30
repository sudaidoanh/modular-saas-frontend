import { Link, useOutletContext } from "react-router";
import { Badge, Button, Card, Code, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { Cloud, Receipt, ShieldCheck } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TranslationDictionary } from "~/core/i18n/types";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "./AdminShellView";

const PANEL_TITLE_KEYS: Record<string, keyof TranslationDictionary> = {
  revenue: "dashboardPanelRevenue",
  commission: "dashboardPanelCommission",
  billing: "dashboardPanelCommission",
  branches: "dashboardPanelBranches",
  accounting: "dashboardPanelAccounting",
};

export function DashboardView() {
  const { dashboard } = useOutletContext<AdminOutletContext>();
  const { locale, t } = useLocale();
  const { metrics, ui_config, actor, cloud, billing_summary, company } = dashboard;
  const enabledPanels = ui_config.dashboard_panels.filter((p) => p.enabled);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" gap="md" wrap="wrap">
        <div>
          <Title order={1} size="h2">
            {ui_config.brand_name} — {t.dashboardTitle}
          </Title>
          <Text size="xs" c="dimmed" mt={2}>
            {t.dashboardSubtitle}
          </Text>
        </div>
        <Button
          component={Link}
          to={APP_ROUTES.ADMIN_BILLING}
          variant="light"
          color="teal"
          size="xs"
          h="auto"
          py={6}
          styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
          leftSection={<Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />}
        >
          <span>
            {t.dashboardFeeLabel}:{" "}
            <strong>{formatMoney(billing_summary.estimated_1pct_fee_cents)}</strong> (
            {t.dashboardNextDueLabel}: {billing_summary.next_settlement_date})
          </span>
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
        {enabledPanels.map((panel) => {
          const titleKey = PANEL_TITLE_KEYS[panel.id];
          const panelTitle =
            locale === "vi" && titleKey
              ? t[titleKey]
              : panel.title || (titleKey ? t[titleKey] : panel.id);
          let value = "";
          let sub = "";
          if (panel.id === "revenue") {
            value = formatMoney(metrics.revenue_cents || 0);
            sub = `${metrics.paid_order_count || 0} ${t.dashboardSubPaidOrders} · ${metrics.journal_entries || 0} ${t.dashboardSubJournals}`;
          } else if (panel.id === "commission" || panel.id === "billing") {
            value = formatMoney(billing_summary.estimated_1pct_fee_cents);
            sub = `${billing_summary.unpaid_invoices} ${t.dashboardSubUnpaid} · ${t.dashboardNextDueLabel} ${billing_summary.next_settlement_date}`;
          } else if (panel.id === "branches") {
            value = `${metrics.branch_count || dashboard.branches.length} / ${company.max_branches}`;
            sub = `${metrics.employee_count || 0} ${t.dashboardSubStaff} · ${metrics.product_count || 0} ${t.dashboardSubSkus}`;
          } else if (panel.id === "accounting") {
            value = String(metrics.journal_entries || 0);
            sub = `${metrics.blog_posts || 0} ${t.dashboardSubPosts} · ${metrics.lookup_records || 0} ${t.dashboardSubLookups}`;
          } else {
            value = cloud.provider;
            sub = `${metrics.blog_posts || 0} ${t.dashboardSubPosts} · ${metrics.lookup_records || 0} ${t.dashboardSubLookups}`;
          }
          return (
            <Card
              key={panel.id}
              withBorder
              shadow="xs"
              radius="md"
              p="md"
              data-testid={`dashboard-panel-${panel.id}`}
            >
              <Text size="xs" fw={500} c="dimmed">
                {panelTitle}
              </Text>
              <Text size="xl" fw={700} mt="xs">
                {value}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                {sub}
              </Text>
            </Card>
          );
        })}
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
        <Card withBorder shadow="xs" radius="md" p="lg">
          <Group gap="xs" mb="sm">
            <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <Title order={2} size="h5">
              {t.rbacPermissionsTitle} ({actor.role})
            </Title>
          </Group>
          <Group gap={6} wrap="wrap">
            {actor.permissions.map((perm) => (
              <Badge key={perm} variant="light" color="gray" ff="monospace" size="sm" radius="sm">
                {perm}
              </Badge>
            ))}
          </Group>
        </Card>

        <Card withBorder shadow="xs" radius="md" p="lg">
          <Group gap="xs" mb="sm">
            <Cloud className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <Title order={2} size="h5">
              {t.cloudMetadataTitle}
            </Title>
          </Group>
          <Code block>{JSON.stringify(cloud, null, 2)}</Code>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
