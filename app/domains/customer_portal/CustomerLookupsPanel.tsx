import { Badge, Code, Divider, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { CheckCircle2 } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerUnlockedLookup } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";

interface CustomerLookupsPanelProps {
  lookups: CustomerUnlockedLookup[];
}

export function CustomerLookupsPanel({ lookups }: CustomerLookupsPanelProps) {
  const { locale, t } = useLocale();
  const emptyText =
    locale === "vi"
      ? "Chưa có hồ sơ tra cứu nào được mở khóa cho email này."
      : "No unlocked verification records for this email yet.";
  const detailsHeading = locale === "vi" ? "Chi tiết hồ sơ đã xác thực" : "Verified Record Details";

  return (
    <Stack gap="md">
      {lookups.length === 0 ? (
        <Paper withBorder radius="lg" p="xl" ta="center">
          <Text size="sm" c="dimmed">
            {emptyText}
          </Text>
        </Paper>
      ) : (
        lookups.map((record) => (
          <Paper
            key={record.id}
            component="article"
            withBorder
            radius="lg"
            p={{ base: "md", sm: "lg" }}
            data-testid={`customer-lookup-${record.id}`}
          >
            <Stack gap="md">
              <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
                <Stack gap={4} className="min-w-0">
                  <Group gap="xs" wrap="wrap">
                    <Text size="sm" fw={700} ff="monospace">
                      {record.record_code}
                    </Text>
                    <Badge variant="light" color="gray" size="sm" ff="monospace">
                      {record.category}
                    </Badge>
                    <StatusBadge value={record.status_badge} size="sm" />
                    <Badge
                      variant="light"
                      color="teal"
                      size="sm"
                      leftSection={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                    >
                      {t.lookupUnlockedBadge}
                    </Badge>
                  </Group>
                  <Title order={3} size="h4">
                    {record.subject_name}
                  </Title>
                  <Text size="xs" c="dimmed">
                    {record.summary}
                  </Text>
                </Stack>

                <div className="text-right">
                  <Text size="sm" fw={700} ff="monospace">
                    {formatMoney(record.fee_cents)}
                  </Text>
                  <Text size="xs" ff="monospace" c="dimmed">
                    {formatLocalizedDateTime(record.unlocked_at || record.created_at, locale)}
                  </Text>
                </div>
              </Group>

              <Divider />

              <Stack gap={6}>
                <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                  {detailsHeading}
                </Text>
                <Code block>{JSON.stringify(record.details, null, 2)}</Code>
              </Stack>
            </Stack>
          </Paper>
        ))
      )}
    </Stack>
  );
}
