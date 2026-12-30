import { Alert, Button, Group, Text } from "@mantine/core";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useLocale } from "../i18n/LocaleContext";

export interface StaleVersionBannerProps {
  message?: string;
  onReload: () => void | Promise<void>;
  reloading?: boolean;
}

export function StaleVersionBanner({
  message,
  onReload,
  reloading = false,
}: StaleVersionBannerProps) {
  const { t } = useLocale();

  return (
    <Alert
      role="alert"
      data-testid="stale-version-banner"
      color="yellow"
      variant="light"
      radius="md"
      icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
      title={t.staleVersionTitle}
    >
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Text size="xs" lh={1.5} style={{ flex: 1, minWidth: 200 }}>
          {message || t.staleVersionMessage}
        </Text>
        <Button
          type="button"
          color="yellow"
          size="xs"
          loading={reloading}
          disabled={reloading}
          leftSection={
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${reloading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          }
          onClick={() => void onReload()}
        >
          {t.reloadLatest}
        </Button>
      </Group>
    </Alert>
  );
}
