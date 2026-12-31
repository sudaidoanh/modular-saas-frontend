import { useEffect, useId, useState } from "react";
import { ActionIcon, Badge, Button, Group, Popover, ScrollArea, Stack, Text } from "@mantine/core";
import { Bell, CheckCheck } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent, NotificationSeverity } from "~/core/schemas";
import { localizeNotification } from "./NotificationLocalizer";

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
const POPOVER_PROPS = {
  position: "bottom-end" as const,
  withArrow: true,
  shadow: "md",
  width: 360,
  middlewares: { flip: true, shift: { padding: 8 } },
  styles: { dropdown: { maxWidth: "calc(100vw - 2rem)" } },
};

export function NotificationBell({
  connected,
  notifications,
  unreadCount,
  onMarkAllRead,
  canMarkAllRead = true,
}: NotificationBellProps) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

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
  const dotCls = connected ? "bg-emerald-500" : "bg-amber-400";

  return (
    <Popover opened={open} onChange={setOpen} {...POPOVER_PROPS}>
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
            className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--mantine-color-body)] ${dotCls}`}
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
        aria-labelledby={titleId}
        className="overflow-hidden"
      >
        <Group justify="space-between" gap="xs" px="sm" py="xs" style={BORDER_BOTTOM}>
          <Group gap="xs">
            <Text id={titleId} size="xs" fw={600}>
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
              {notifications.map((item) => {
                const localized = localizeNotification(item, locale, t);
                return (
                  <div
                    key={item.id}
                    data-testid={`notification-item-${item.id}`}
                    className="flex items-stretch gap-2.5 px-3 py-2.5"
                    style={{
                      ...BORDER_BOTTOM,
                      backgroundColor: item.read ? undefined : "var(--mantine-color-teal-light)",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-1 shrink-0 rounded-full ${SEVERITY_BAR[item.severity]}`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <Text size="xs" fw={600}>
                          {localized.title}
                        </Text>
                        <Text size="10px" c="dimmed" ff="monospace" className="shrink-0">
                          {localized.formattedTime}
                        </Text>
                      </div>
                      <Text size="xs" c="dimmed" lh={1.45}>
                        {localized.message}
                      </Text>
                      <Badge size="xs" variant="light" color="gray" ff="monospace" w="fit-content">
                        {localized.eventLabel}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </Stack>
          )}
        </ScrollArea.Autosize>
      </Popover.Dropdown>
    </Popover>
  );
}
