import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { Activity, Database, Info, Layers, Play } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type {
  OutboxQueueMetrics,
  PlatformMigrationsStatus,
  PlatformOverview,
} from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface PlatformOpsPanelProps {
  overview: PlatformOverview;
  migrations: PlatformMigrationsStatus | null;
  outboxQueues?: OutboxQueueMetrics | null;
  busy: boolean;
  onRunPendingMigrations: () => Promise<void>;
}

export function PlatformOpsPanel({
  overview,
  migrations,
  outboxQueues = null,
  busy,
  onRunPendingMigrations,
}: PlatformOpsPanelProps) {
  const { locale, t } = useLocale();
  const [migrationsConfirmOpen, setMigrationsConfirmOpen] = useState(false);

  async function confirmRunMigrations() {
    await onRunPendingMigrations();
    setMigrationsConfirmOpen(false);
  }

  const outboxStats = outboxQueues
    ? [
        {
          label: t.outboxQueueActiveQueues,
          value: `${outboxQueues.active_queues} / ${outboxQueues.max_queues}`,
        },
        { label: t.outboxQueueDepth, value: String(outboxQueues.total_depth), color: "orange" },
        { label: t.outboxQueueRelayed, value: String(outboxQueues.total_relayed), color: "teal" },
        {
          label: t.outboxQueueScaling,
          value: `+${outboxQueues.scale_up_count} / -${outboxQueues.scale_down_count}`,
          color: "teal",
        },
        { label: t.outboxQueueAvgLatency, value: `${outboxQueues.avg_latency_ms.toFixed(1)} ms` },
      ]
    : [];

  return (
    <Stack gap="lg">
      <Paper withBorder radius="md" p="lg" component="section">
        <Title order={2} size="h5" mb="md">
          {t.platformInvoicesTitle}
        </Title>
        <Table.ScrollContainer minWidth={680}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t.invoiceColNumber}</Table.Th>
                <Table.Th>{t.invoiceColCompany}</Table.Th>
                <Table.Th>{t.invoiceColMonthDue}</Table.Th>
                <Table.Th>{t.invoiceColNetSales}</Table.Th>
                <Table.Th>{t.invoiceColCommissionDue}</Table.Th>
                <Table.Th>{t.invoiceColStatus}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {overview.revenue.invoices.map((inv) => (
                <Table.Tr key={inv.id}>
                  <Table.Td ff="monospace" fw={600} className="whitespace-nowrap">
                    {inv.invoice_number}
                  </Table.Td>
                  <Table.Td>{inv.company_name || inv.company_slug}</Table.Td>
                  <Table.Td ff="monospace" className="whitespace-nowrap">
                    {inv.billing_month} ({t.invoiceDueLabel} {inv.due_date})
                  </Table.Td>
                  <Table.Td className="whitespace-nowrap">
                    {formatMoney(inv.net_sales_cents)}
                  </Table.Td>
                  <Table.Td fw={600} c="teal" className="whitespace-nowrap">
                    {formatMoney(inv.commission_due_cents)}
                  </Table.Td>
                  <Table.Td>
                    <StatusBadge value={inv.status} size="xs" />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      {outboxQueues && (
        <Paper
          withBorder
          radius="md"
          p="lg"
          component="section"
          data-testid="platform-outbox-queues-card"
        >
          <Stack gap="md">
            <Group justify="space-between" align="center" gap="sm" wrap="wrap">
              <div>
                <Group gap="xs">
                  <Layers className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  <Title order={2} size="h5">
                    {t.platformOutboxQueuesTitle}
                  </Title>
                </Group>
                <Text size="xs" c="dimmed" mt={2}>
                  {t.platformOutboxQueuesSubtitle}
                </Text>
              </div>
              <Badge
                variant="light"
                color={
                  outboxQueues.running && outboxQueues.auto_dispatch_enabled ? "teal" : "yellow"
                }
                size="sm"
                ff="monospace"
                leftSection={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {outboxQueues.auto_dispatch_enabled
                  ? t.outboxQueueAutoDispatchOn
                  : t.outboxQueueAutoDispatchOff}
              </Badge>
            </Group>

            <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} spacing="sm">
              {outboxStats.map((stat) => (
                <Paper key={stat.label} withBorder radius="sm" px="sm" py="xs">
                  <Text size="11px" c="dimmed">
                    {stat.label}
                  </Text>
                  <Text ff="monospace" size="sm" fw={700} c={stat.color} mt={2}>
                    {stat.value}
                  </Text>
                </Paper>
              ))}
              {outboxQueues.connections && (
                <Paper withBorder radius="sm" px="sm" py="xs">
                  <Text size="11px" c="dimmed">
                    {t.outboxQueueWsConnections}
                  </Text>
                  <Text ff="monospace" size="xs" fw={600} mt={2}>
                    {t.outboxQueuePlatformWsLabel}: {outboxQueues.connections.platform_connections}{" "}
                    · {t.outboxQueueTenantWsLabel}: {outboxQueues.connections.tenant_connections}
                  </Text>
                </Paper>
              )}
            </SimpleGrid>
          </Stack>
        </Paper>
      )}

      {migrations && (
        <Paper
          withBorder
          radius="md"
          p="lg"
          component="section"
          data-testid="platform-migrations-card"
        >
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
              <Stack gap="xs" style={{ flex: 1, minWidth: 260 }}>
                <Group gap="xs">
                  <Database className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  <Title order={2} size="h5">
                    {t.platformMigrationsTitle}
                  </Title>
                </Group>
                <Group gap="xs" wrap="wrap">
                  <Badge variant="light" color="gray" size="sm" ff="monospace">
                    {t.migrationsControlLabel}: <strong>{migrations.latest_control_version}</strong>{" "}
                    ({migrations.total_control_migrations})
                  </Badge>
                  <Badge variant="light" color="teal" size="sm" ff="monospace">
                    {t.migrationsCompanySchemasLabel}:{" "}
                    <strong>{migrations.latest_company_version}</strong> (
                    {migrations.total_company_migrations})
                  </Badge>
                  <Badge variant="light" color="indigo" size="sm" ff="monospace">
                    db_owner:{" "}
                    <strong>{migrations.tenant_migrations_managed_by ?? "msb_owner"}</strong>
                  </Badge>
                </Group>
                <Alert
                  variant="light"
                  color="teal"
                  radius="md"
                  py="xs"
                  icon={<Info className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  <Text size="xs">{t.platformMigrationsOwnerNote}</Text>
                </Alert>
              </Stack>

              <Button
                type="button"
                data-testid="platform-run-migrations-btn"
                size="xs"
                disabled={busy}
                onClick={() => setMigrationsConfirmOpen(true)}
                leftSection={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.platformRunMigrationsBtn}
              </Button>
            </Group>

            <Table.ScrollContainer minWidth={680}>
              <Table highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t.migrationsColSchema}</Table.Th>
                    <Table.Th>{t.migrationsColApplied}</Table.Th>
                    <Table.Th>{t.migrationsColLatestVersion}</Table.Th>
                    <Table.Th>{t.migrationsColExecutedBy}</Table.Th>
                    <Table.Th>{t.migrationsColStatus}</Table.Th>
                    <Table.Th>{t.migrationsColLastApplied}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {migrations.schemas.map((s) => (
                    <Table.Tr key={s.target_schema}>
                      <Table.Td>
                        <Group gap="xs" wrap="nowrap">
                          <Text size="xs" ff="monospace" fw={600}>
                            {s.target_schema}
                          </Text>
                          {s.company_slug && (
                            <Badge variant="light" color="gray" size="xs" ff="monospace">
                              {s.company_slug}
                            </Badge>
                          )}
                        </Group>
                      </Table.Td>
                      <Table.Td ff="monospace" className="whitespace-nowrap">
                        {s.applied_count} / {s.expected_count}
                      </Table.Td>
                      <Table.Td ff="monospace">{s.latest_version ?? "—"}</Table.Td>
                      <Table.Td>
                        {s.executed_by_role ? (
                          <Badge
                            data-testid={`migration-role-${s.target_schema}`}
                            variant="light"
                            color={s.executed_by_role === "msb_owner" ? "teal" : "gray"}
                            size="xs"
                            ff="monospace"
                          >
                            {s.executed_by_role}
                          </Badge>
                        ) : (
                          <Text size="xs" ff="monospace" c="dimmed">
                            —
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <Badge
                          data-testid={`migration-status-${s.target_schema}`}
                          variant="light"
                          color={s.up_to_date ? "teal" : "yellow"}
                          size="xs"
                          radius="sm"
                        >
                          {s.up_to_date ? t.migrationsUpToDate : t.migrationsPending}
                        </Badge>
                      </Table.Td>
                      <Table.Td ff="monospace" className="whitespace-nowrap">
                        <Text size="xs" c="dimmed">
                          {formatLocalizedDateTime(s.last_applied_at, locale)}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Stack>
        </Paper>
      )}

      <ConfirmDangerModal
        open={migrationsConfirmOpen}
        variant="warning"
        title={t.dangerMigrationsTitle}
        description={t.dangerMigrationsDesc}
        confirmLabel={t.platformRunMigrationsBtn}
        loading={busy}
        onConfirm={confirmRunMigrations}
        onCancel={() => setMigrationsConfirmOpen(false)}
      />
    </Stack>
  );
}
