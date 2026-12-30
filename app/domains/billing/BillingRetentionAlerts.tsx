import { Alert, Badge, Button, Group, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import { AlertTriangle, MailCheck, RotateCcw } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { RetentionNotice } from "~/core/schemas";

interface BillingRetentionAlertsProps {
  notices: RetentionNotice[];
  busy: boolean;
  onRestorePlan: () => void;
  onRestoreModule: (moduleCode: string) => void;
}

export function BillingRetentionAlerts({
  notices,
  busy,
  onRestorePlan,
  onRestoreModule,
}: BillingRetentionAlertsProps) {
  const { t } = useLocale();
  if (notices.length === 0) return null;

  return (
    <Alert
      data-testid="billing-retention-alerts"
      color="red"
      variant="light"
      radius="md"
      icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
      title={t.retentionAlertsHeading}
    >
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm" mt="xs">
        {notices.map((notice) => (
          <Paper
            key={`${notice.scope}-${notice.target_code}`}
            withBorder
            radius="md"
            p="md"
            data-testid={`retention-card-${notice.scope}-${notice.target_code}`}
            style={{
              borderColor: "var(--mantine-color-red-4)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Stack gap={6}>
              <Group justify="space-between" gap="xs" wrap="wrap">
                <Group gap={6}>
                  <Badge color="red" variant="light" size="xs" ff="monospace">
                    {notice.scope === "plan" ? t.retentionScopePlan : t.retentionScopeModule}
                  </Badge>
                  <Text size="xs" fw={600}>
                    {notice.target_name}
                  </Text>
                </Group>
                <Badge color="red" variant="filled" size="xs" ff="monospace">
                  {notice.days_remaining}
                  {t.daysLeftShort}
                </Badge>
              </Group>

              <Text size="xs" c="dimmed">
                <Text component="strong" span fw={700} c="var(--mantine-color-text)">
                  {notice.days_remaining}
                </Text>{" "}
                {t.retentionDaysRemainingLabel}
              </Text>

              <Text size="xs" ff="monospace" c="dimmed">
                {t.retentionPurgeAfterLabel}: {notice.purge_after.slice(0, 10)}
              </Text>

              {notice.warning_email_sent && (
                <div>
                  <Badge
                    color="yellow"
                    variant="light"
                    size="xs"
                    ff="monospace"
                    leftSection={<MailCheck className="h-3 w-3" aria-hidden="true" />}
                  >
                    {t.retentionWarningEmailSent}
                  </Badge>
                </div>
              )}
            </Stack>

            <Button
              type="button"
              fullWidth
              mt="sm"
              size="xs"
              color="teal"
              disabled={busy}
              data-testid={`retention-restore-${notice.scope}-${notice.target_code}`}
              onClick={() =>
                notice.scope === "plan" ? onRestorePlan() : onRestoreModule(notice.target_code)
              }
              leftSection={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.retentionRestoreNowBtn}
            </Button>
          </Paper>
        ))}
      </SimpleGrid>
    </Alert>
  );
}
