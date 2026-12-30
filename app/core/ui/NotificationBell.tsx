import { useState } from "react";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Popover,
  ScrollArea,
  Stack,
  Text,
} from "@mantine/core";
import { Bell, CheckCheck } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent, NotificationSeverity } from "~/core/schemas";

export interface NotificationBellProps {
  connected: boolean;
  notifications: NotificationEvent[];
  unreadCount: number;
  onMarkAllRead: () => Promise<void> | void;
  canMarkAllRead?: boolean;
}

const SEVERITY_BAR: Record<NotificationSeverity, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  error: "bg-red-500",
  info: "bg-sky-500",
};

const BORDER_BOTTOM = { borderBottom: "1px solid var(--mantine-color-default-border)" };

export function NotificationBell({
  connected,
  notifications,
  unreadCount,
  onMarkAllRead,
  canMarkAllRead = true,
}: NotificationBellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);

  async function handleMarkAllRead() {
    setMarking(true);
    try {
      await onMarkAllRead();
    } finally {
      setMarking(false);
    }
  }

  const statusText = connected ? t.notificationsLive : t.notificationsOffline;
  const bellLabel = `${t.notificationsTitle} (${statusText}${unreadCount > 0 ? `, ${unreadCount}` : ""})`;

  return (
    <Popover
      opened={open}
      onChange={setOpen}
      position="bottom-end"
      withArrow
      shadow="md"
      width={360}
      middlewares={{ flip: true, shift: { padding: 8 } }}
      styles={{ dropdown: { maxWidth: "calc(100vw - 2rem)" } }}
    >
      <Popover.Target>
        <ActionIcon
          type="button"
          variant="default"
          size="md"
          radius="md"
          data-testid="notification-bell-btn"
          aria-label={bellLabel}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((prev) => !prev)}
          style={{ overflow: "visible", position: "relative" }}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span
            data-testid="ws-status-dot"
            title={statusText}
            className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--mantine-color-body)] ${
              connected ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
          {unreadCount > 0 && (
            <span
              data-testid="notification-unread-badge"
              className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 py-0.5 font-mono text-[10px] font-bold leading-none text-white"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </ActionIcon>
      </Popover.Target>

      <Popover.Dropdown
        p={0}
        data-testid="notification-popover"
        role="dialog"
        aria-label={t.notificationsTitle}
        className="overflow-hidden"
      >
        <Group justify="space-between" gap="xs" px="sm" py="xs" style={BORDER_BOTTOM}>
          <Group gap="xs">
            <Text size="xs" fw={600}>
              {t.notificationsTitle}
            </Text>
            <Badge size="xs" variant="light" color={connected ? "teal" : "yellow"} ff="monospace">
              {statusText}
            </Badge>
          </Group>
          {canMarkAllRead && (
            <Button
              type="button"
              variant="subtle"
              size="compact-xs"
              data-testid="notification-mark-read-btn"
              disabled={marking || unreadCount === 0}
              loading={marking}
              leftSection={<CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={handleMarkAllRead}
            >
              {t.notificationsMarkAllRead}
            </Button>
          )}
        </Group>

        <ScrollArea.Autosize mah={320}>
          {notifications.length === 0 ? (
            <Text size="xs" c="dimmed" ta="center" py="xl" px="md">
              {t.notificationsEmpty}
            </Text>
          ) : (
            <Stack gap={0}>
              {notifications.map((item) => (
                <Box
                  key={item.id}
                  data-testid={`notification-item-${item.id}`}
                  px="sm"
                  py="xs"
                  style={{
                    ...BORDER_BOTTOM,
                    backgroundColor: item.read ? undefined : "var(--mantine-color-teal-light)",
                  }}
                >
                  <Group align="stretch" gap="xs" wrap="nowrap">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-1 shrink-0 rounded-full ${SEVERITY_BAR[item.severity]}`}
                    />
                    <Stack gap={3} style={{ flex: 1, minWidth: 0 }}>
                      <Group justify="space-between" gap="xs" wrap="nowrap" align="flex-start">
                        <Text size="xs" fw={600}>
                          {item.title}
                        </Text>
                        <Text size="10px" c="dimmed" ff="monospace" className="shrink-0">
                          {item.created_at.replace("T", " ").slice(0, 19)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed" lh={1.45}>
                        {item.message}
                      </Text>
                      <Badge size="xs" variant="light" color="gray" ff="monospace" w="fit-content">
                        {item.event_type}
                      </Badge>
                    </Stack>
                  </Group>
                </Box>
              ))}
            </Stack>
          )}
        </ScrollArea.Autosize>
      </Popover.Dropdown>
    </Popover>
  );
}
