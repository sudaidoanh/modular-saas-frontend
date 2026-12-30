import { Link } from "react-router";
import { Alert, Badge, Button, Group, Stack, Text } from "@mantine/core";
import { AlertTriangle, MailCheck } from "lucide-react";
import { APP_ROUTES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { RetentionNotice } from "~/core/schemas";

export function RetentionCountdownBanner({ notices }: { notices: RetentionNotice[] }) {
  const { t } = useLocale();
  const activeNotices = notices.filter((notice) => notice.status === "pending_deletion");
  if (activeNotices.length === 0) return null;

  return (
    <Alert
      role="alert"
      color="red"
      variant="light"
      radius="md"
      mb="md"
      data-testid="retention-countdown-banner"
      icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
      title={t.retentionBannerTitle}
    >
      <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
        <Stack gap={6} component="ul" m={0} p={0} style={{ listStyle: "none", flex: 1 }}>
          {activeNotices.map((notice) => (
            <Group
              key={`${notice.scope}-${notice.target_code}`}
              component="li"
              gap="xs"
              wrap="wrap"
            >
              <Badge color="red" variant="light" size="xs" ff="monospace">
                {notice.scope === "plan" ? t.retentionScopePlan : t.retentionScopeModule}
              </Badge>
              <Text size="xs" fw={600}>
                {notice.target_name}
              </Text>
              <Text size="xs" c="red">
                — <strong>{notice.days_remaining}</strong> {t.retentionDaysRemainingLabel} (
                {t.retentionPurgeAfterLabel}:{" "}
                <Text component="span" size="xs" ff="monospace">
                  {notice.purge_after.slice(0, 10)}
                </Text>
                )
              </Text>
              {notice.warning_email_sent && (
                <Badge
                  color="yellow"
                  variant="light"
                  size="xs"
                  ff="monospace"
                  data-testid={`retention-email-sent-${notice.target_code}`}
                  leftSection={<MailCheck className="h-3 w-3 shrink-0" aria-hidden="true" />}
                >
                  {t.retentionWarningEmailSent}
                </Badge>
              )}
            </Group>
          ))}
        </Stack>
        <Button component={Link} to={APP_ROUTES.ADMIN_BILLING} color="red" size="xs">
          {t.retentionManageRestoreLink}
        </Button>
      </Group>
    </Alert>
  );
}
