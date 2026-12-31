import { Badge, Notification, Stack, Text } from "@mantine/core";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent, NotificationSeverity } from "~/core/schemas";
import { localizeNotification } from "./NotificationLocalizer";

export interface LiveToastStackProps {
  toasts: NotificationEvent[];
  onDismiss: (id: string) => void;
}

function severityColor(severity: NotificationSeverity): string {
  if (severity === "success") return "teal";
  if (severity === "warning") return "yellow";
  if (severity === "error") return "red";
  return "blue";
}

export function LiveToastStack({ toasts, onDismiss }: LiveToastStackProps) {
  const { locale, t } = useLocale();
  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="live-toast-stack"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => {
        const localized = localizeNotification(toast, locale, t);
        return (
          <Notification
            key={toast.id}
            data-testid={`live-toast-${toast.id}`}
            role="status"
            withBorder
            radius="md"
            color={severityColor(toast.severity)}
            title={localized.title}
            onClose={() => onDismiss(toast.id)}
            closeButtonProps={{ "aria-label": t.notificationsDismiss }}
          >
            <Stack gap={4}>
              <Text size="xs" c="dimmed" lh={1.4}>
                {localized.message}
              </Text>
              <Badge size="xs" variant="light" color="gray" ff="monospace" w="fit-content">
                {localized.eventLabel}
              </Badge>
            </Stack>
          </Notification>
        );
      })}
    </div>
  );
}
