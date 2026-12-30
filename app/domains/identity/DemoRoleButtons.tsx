import { Group, Paper, SimpleGrid, Stack, Text, UnstyledButton } from "@mantine/core";
import { ShieldCheck } from "lucide-react";
import { DEMO_ACCOUNTS, PLATFORM_EXTRA_DEMO_ACCOUNTS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { HostMode } from "~/core/tenant/tenantHost";

const PLATFORM_EMAIL = "platform@nexus.dev";

function selectAccountsForHost(hostMode?: HostMode | null) {
  const platformAccounts = [
    ...DEMO_ACCOUNTS.filter((acc) => acc.email === PLATFORM_EMAIL),
    ...PLATFORM_EXTRA_DEMO_ACCOUNTS,
  ];
  if (hostMode?.kind === "platform") {
    return platformAccounts;
  }
  if (hostMode?.kind === "company") {
    const tenantOnly = DEMO_ACCOUNTS.filter((acc) => acc.email !== PLATFORM_EMAIL);
    const slugHint = hostMode.slug.split("-")[0]?.toLowerCase() ?? "";
    if (!slugHint) return tenantOnly;
    return [...tenantOnly].sort((a, b) => {
      const aMatches = a.email.toLowerCase().includes(slugHint) ? 0 : 1;
      const bMatches = b.email.toLowerCase().includes(slugHint) ? 0 : 1;
      return aMatches - bMatches;
    });
  }
  return [...platformAccounts, ...DEMO_ACCOUNTS.filter((acc) => acc.email !== PLATFORM_EMAIL)];
}

export function DemoRoleButtons({
  onSelect,
  hostMode,
}: {
  onSelect: (email: string) => void;
  hostMode?: HostMode | null;
}) {
  const { t } = useLocale();
  const accounts = selectAccountsForHost(hostMode);
  const heading =
    hostMode?.kind === "platform"
      ? t.demoAccountsPlatformOnly
      : hostMode?.kind === "company"
        ? t.demoAccountsTenantOnly
        : t.demoAccountsHeading;

  return (
    <Stack gap="xs">
      <Group gap={6}>
        <ShieldCheck className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
        <Text size="xs" fw={600} tt="uppercase" c="dimmed">
          {heading}
        </Text>
      </Group>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
        {accounts.map((acc) => (
          <UnstyledButton key={acc.email} type="button" onClick={() => onSelect(acc.email)}>
            <Paper
              withBorder
              radius="md"
              p="xs"
              className="h-full transition hover:border-teal-600"
            >
              <Stack gap={2}>
                <Text size="xs" fw={600}>
                  {t[acc.roleKey]}
                </Text>
                <Text size="11px" ff="monospace" c="teal">
                  {acc.email}
                </Text>
                <Text size="11px" c="dimmed" lh={1.35}>
                  {t[acc.scopeKey]}
                </Text>
              </Stack>
            </Paper>
          </UnstyledButton>
        ))}
      </SimpleGrid>
    </Stack>
  );
}
