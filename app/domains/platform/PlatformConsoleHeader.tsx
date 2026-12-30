import { Box, Button, Container, Group, Tabs, Text, ThemeIcon, Title } from "@mantine/core";
import { Building2, Kanban, LogOut, MessageSquare, RefreshCw } from "lucide-react";
import { APP_ROUTES, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { NotificationEvent } from "~/core/schemas";
import { hubUrl } from "~/core/tenant/tenantHost";
import { NotificationBell } from "~/core/ui/NotificationBell";
import { ThemeToggle } from "~/core/ui/ThemeToggle";

export type PlatformConsoleTab = "overview" | "kanban" | "chat";

interface PlatformConsoleHeaderProps {
  activeTab: PlatformConsoleTab;
  connected: boolean;
  notifications: NotificationEvent[];
  unreadCount: number;
  onMarkAllRead: () => void | Promise<void>;
  onTabChange: (tab: PlatformConsoleTab) => void;
  onRefresh: () => void;
  onLogout: () => void;
}

const HEADER_STYLE = {
  backgroundColor: "var(--mantine-color-body)",
  borderBottom: "1px solid var(--mantine-color-default-border)",
} as const;

export function PlatformConsoleHeader({
  activeTab,
  connected,
  notifications,
  unreadCount,
  onMarkAllRead,
  onTabChange,
  onRefresh,
  onLogout,
}: PlatformConsoleHeaderProps) {
  const { t } = useLocale();

  return (
    <>
      <Box
        component="header"
        className="sticky top-0 z-30 max-w-full overflow-x-clip"
        style={HEADER_STYLE}
      >
        <Container size="xl" py="sm">
          <Group justify="space-between" align="center" gap="xs" wrap="wrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon color="teal" variant="filled" size="lg" radius="md" className="shrink-0">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </ThemeIcon>
              <Box miw={0}>
                <Title order={1} size="sm" lineClamp={1}>
                  {t.platformTitle}
                </Title>
                <Text size="xs" ff="monospace" c="dimmed" truncate>
                  {SUBDOMAINS.PLATFORM}
                  {SUBDOMAINS.LOCALHOST_SUFFIX}
                </Text>
              </Box>
            </Group>

            <Group gap={6} wrap="wrap" align="center">
              <NotificationBell
                connected={connected}
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkAllRead={onMarkAllRead}
              />
              <ThemeToggle />
              <LanguageSwitcher />
              <Button
                component="a"
                href={hubUrl(APP_ROUTES.HOME)}
                variant="default"
                size="xs"
                px="xs"
              >
                {t.platformHub}
              </Button>
              <Button
                type="button"
                variant="default"
                size="xs"
                px="xs"
                onClick={onRefresh}
                leftSection={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.refresh}
              </Button>
              <Button
                type="button"
                variant="light"
                color="red"
                size="xs"
                px="xs"
                onClick={onLogout}
                leftSection={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.signOut}
              </Button>
            </Group>
          </Group>
        </Container>
      </Box>

      <Container size="xl" pt="md">
        <Tabs
          value={activeTab}
          onChange={(val) => {
            if (val === "overview" || val === "kanban" || val === "chat") {
              onTabChange(val);
            }
          }}
          variant="pills"
        >
          <Tabs.List>
            <Tabs.Tab
              value="overview"
              data-testid="platform-tab-overview"
              leftSection={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.platformTabOverview}
            </Tabs.Tab>
            <Tabs.Tab
              value="kanban"
              data-testid="platform-tab-kanban"
              leftSection={<Kanban className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.platformTabKanban}
            </Tabs.Tab>
            <Tabs.Tab
              value="chat"
              data-testid="platform-tab-chat"
              leftSection={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t.platformTabChat}
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
      </Container>
    </>
  );
}
