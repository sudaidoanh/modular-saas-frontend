import { Button, Card, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { AlertTriangle, CalendarCheck2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { PlatformOverview } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface PlatformOverviewKpisProps {
  overview: PlatformOverview | null;
  busy: boolean;
  onMarkOverdue: () => void;
  onCloseMonthAll: () => void;
}

export function PlatformOverviewKpis({
  overview,
  busy,
  onMarkOverdue,
  onCloseMonthAll,
}: PlatformOverviewKpisProps) {
  const { t } = useLocale();

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" gap="md" wrap="wrap">
        <Text size="xs" c="dimmed" maw={640}>
          {t.platformSubtitle}
        </Text>
        <Group gap="xs" wrap="wrap">
          <Button
            type="button"
            color="red"
            variant="light"
            size="xs"
            disabled={busy}
            onClick={onMarkOverdue}
            leftSection={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.platformMarkOverdueBtn}
          </Button>
          <Button
            type="button"
            data-testid="platform-close-month-btn"
            color="teal"
            size="xs"
            disabled={busy}
            onClick={onCloseMonthAll}
            leftSection={<CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.platformCloseAllBtn}
          </Button>
        </Group>
      </Group>

      {overview && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
          <Card withBorder radius="md" p="md">
            <Text size="xs" c="dimmed">
              {t.platformActiveCompanies}
            </Text>
            <Text size="xl" fw={700} mt={4}>
              {overview.companies.length}
            </Text>
          </Card>

          <Card withBorder radius="md" p="md">
            <Text size="xs" c="dimmed">
              {t.platformMrr}
            </Text>
            <Text size="xl" fw={700} mt={4}>
              {formatMoney(overview.revenue.subscription_mrr_cents)}
            </Text>
          </Card>

          <Card withBorder radius="md" p="md">
            <Text size="xs" c="dimmed">
              {t.platformCommissionCollected}
            </Text>
            <Text size="xl" fw={700} c="teal" mt={4}>
              {formatMoney(overview.revenue.commission_collected_cents)}
            </Text>
          </Card>

          <Card withBorder radius="md" p="md">
            <Text size="xs" c="dimmed">
              {t.platformCommissionOutstanding}
            </Text>
            <Text size="xl" fw={700} c="orange" mt={4}>
              {formatMoney(overview.revenue.commission_outstanding_cents)}
            </Text>
          </Card>
        </SimpleGrid>
      )}
    </Stack>
  );
}
