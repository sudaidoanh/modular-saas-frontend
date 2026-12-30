import { useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  ArrowUpRight,
  Building2,
  Cloud,
  Database,
  ExternalLink,
  Layers,
  Lock,
  Mail,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, DEMO_PASSWORD, SEO_DEFAULTS, SUBDOMAINS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { DirectoryResponse } from "~/core/schemas";
import { companyPortalUrl, formatMoney, platformUrl } from "~/core/tenant/tenantHost";
import { ThemeToggle } from "~/core/ui/ThemeToggle";
import { DemoRoleButtons } from "~/domains/identity/DemoRoleButtons";

export function PortalHubView({
  initialDirectory,
}: {
  initialDirectory: DirectoryResponse | null;
}) {
  const { user, token, login, logout } = useAuth();
  const { t } = useLocale();
  const [error, setError] = useState("");
  const [busyEmail, setBusyEmail] = useState("");

  async function quickLogin(email: string) {
    setBusyEmail(email);
    setError("");
    try {
      await login(email, DEMO_PASSWORD);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusyEmail("");
    }
  }

  return (
    <Box mih="100vh" className="max-w-full overflow-x-clip">
      <Box
        component="header"
        style={{
          backgroundColor: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Container size="lg" py="sm">
          <Group justify="space-between" gap="sm" wrap="wrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon size="lg" radius="md" color="teal" ff="monospace">
                <Text size="xs" fw={700} ff="monospace">
                  MS
                </Text>
              </ThemeIcon>
              <div style={{ minWidth: 0 }}>
                <Title order={1} size="h5" className="truncate">
                  {t.appName}
                </Title>
                <Text size="xs" c="dimmed" truncate>
                  {t.appSubtitle}
                </Text>
              </div>
            </Group>

            <Group gap="xs" wrap="wrap">
              <ThemeToggle />
              <LanguageSwitcher />
              {initialDirectory && (
                <Badge
                  variant="light"
                  color="gray"
                  size="md"
                  ff="monospace"
                  leftSection={<Cloud className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />}
                >
                  cloud={initialDirectory.cloud_provider}
                </Badge>
              )}
              {user ? (
                <Group gap="xs" wrap="nowrap">
                  <Badge variant="light" color="teal" size="md" maw={{ base: 160, sm: 240 }}>
                    {user.full_name}
                  </Badge>
                  <Button type="button" variant="default" size="xs" onClick={logout}>
                    {t.signOut}
                  </Button>
                </Group>
              ) : (
                <Text size="xs" c="dimmed">
                  {t.notSignedIn}
                </Text>
              )}
            </Group>
          </Group>
        </Container>
      </Box>

      <Container size="lg" py="xl">
        <Stack gap="xl">
          {error && (
            <Alert color="red" variant="light" radius="md">
              {error}
            </Alert>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <Stack gap="md" className="min-w-0 lg:col-span-7">
              <Badge
                variant="filled"
                color="teal"
                size="sm"
                ff="monospace"
                w="fit-content"
                maw="100%"
                h="auto"
                py={4}
                styles={{ label: { whiteSpace: "normal" } }}
              >
                {t.hubBadge}
              </Badge>
              <Title order={2} size="h1">
                {t.hubTitle}
              </Title>
              <Text size="sm" c="dimmed" lh={1.6} maw={640}>
                {t.hubDescription}
              </Text>
              <Group gap="sm" pt={4} wrap="wrap">
                <Button
                  component="a"
                  h="auto"
                  py={8}
                  styles={{ label: { whiteSpace: "normal", textAlign: "left" } }}
                  href={platformUrl(APP_ROUTES.HOME, user?.is_platform_admin ? token : null)}
                  leftSection={<Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  rightSection={<ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                >
                  {t.platformConsole}
                </Button>
                <Button
                  component="a"
                  variant="default"
                  href={initialDirectory?.mailpit_ui_url || SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                  target="_blank"
                  rel="noreferrer"
                  leftSection={<Mail className="h-4 w-4 text-teal-600" aria-hidden="true" />}
                  rightSection={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t.mailpitInbox}
                </Button>
              </Group>
            </Stack>

            <Paper withBorder shadow="xs" radius="md" p="lg" className="min-w-0 lg:col-span-5">
              <Title order={3} size="h5" mb={4}>
                {t.hubAuthTitle}
              </Title>
              <Text size="xs" c="dimmed" mb="md">
                {t.hubAuthSubtitle}
              </Text>
              <DemoRoleButtons onSelect={quickLogin} hostMode={{ kind: "hub" }} />
              {busyEmail && (
                <Text size="xs" c="teal" mt="xs">
                  {t.signingInPrefix} {busyEmail}...
                </Text>
              )}
            </Paper>
          </div>

          {(initialDirectory?.plans?.length || 0) > 0 && (
            <Stack gap="md">
              <Title order={3} size="h4">
                {t.hubPlansTitle}
              </Title>
              <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
                {initialDirectory!.plans.map((plan) => (
                  <Card key={plan.code} withBorder shadow="xs" radius="md" p="lg">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center">
                        <Text size="xs" fw={700} tt="uppercase" ff="monospace" c="teal">
                          {plan.name}
                        </Text>
                        <Text size="lg" fw={700}>
                          {formatMoney(plan.monthly_price_cents)}
                          {t.perMonthSuffix}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed">
                        {plan.description}
                      </Text>
                      <Text size="11px" c="dimmed" ff="monospace">
                        {t.maxBranchesLabel}: {plan.max_branches} · +
                        {plan.commission_rate_bps / 100}% GMV
                      </Text>
                      {plan.module_discount_pct > 0 && (
                        <Badge
                          variant="light"
                          color="teal"
                          size="xs"
                          ff="monospace"
                          w="fit-content"
                        >
                          {plan.module_discount_pct}% {t.billingModuleDiscountBadge}
                        </Badge>
                      )}
                      <Group gap={6} mt={4} wrap="wrap">
                        {(plan.default_modules.length > 0
                          ? plan.default_modules
                          : plan.included_modules
                        ).map((m) => (
                          <Badge key={m} variant="light" color="gray" size="xs" ff="monospace">
                            {m}
                          </Badge>
                        ))}
                      </Group>
                    </Stack>
                  </Card>
                ))}
              </SimpleGrid>
            </Stack>
          )}

          <Stack gap="md">
            <Title order={3} size="h4">
              {t.hubDirectoryTitle}
            </Title>

            <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
              {(initialDirectory?.companies || []).map((company) => {
                const handoffToken =
                  !user?.is_platform_admin && user?.memberships?.[company.slug] ? token : null;
                return (
                  <Card
                    key={company.id}
                    withBorder
                    shadow="xs"
                    radius="md"
                    p="lg"
                    className="flex flex-col justify-between"
                  >
                    <Stack gap="sm">
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <div>
                          <Group gap={6} mb={6} wrap="wrap">
                            <Badge variant="light" color="gray" size="xs" ff="monospace">
                              {company.industry}
                            </Badge>
                            <Badge variant="light" color="teal" size="xs" ff="monospace">
                              {company.plan_code}
                            </Badge>
                          </Group>
                          <Title order={4} size="h5">
                            {company.name}
                          </Title>
                        </div>
                        <PackageCheck
                          className="h-5 w-5 shrink-0 text-teal-600"
                          aria-hidden="true"
                        />
                      </Group>

                      <Stack gap={4}>
                        <Group gap={6} wrap="nowrap">
                          <Layers
                            className="h-3.5 w-3.5 shrink-0 text-teal-600"
                            aria-hidden="true"
                          />
                          <Text size="xs" c="dimmed" ff="monospace" truncate>
                            {company.slug}
                            {SUBDOMAINS.LOCALHOST_SUFFIX}
                            {SUBDOMAINS.DEFAULT_PORT}
                          </Text>
                        </Group>
                        <Group gap={6} wrap="nowrap">
                          <Database
                            className="h-3.5 w-3.5 shrink-0 opacity-60"
                            aria-hidden="true"
                          />
                          <Text size="xs" c="dimmed" ff="monospace" truncate>
                            schema: {company.schema_name}
                          </Text>
                        </Group>
                        <Group gap={6} wrap="nowrap">
                          <Lock className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                          <Text size="xs" c="dimmed" ff="monospace">
                            FORCE RLS · {t.maxBranchesLabel}: {company.max_branches}
                          </Text>
                        </Group>
                      </Stack>

                      <Group gap={4} wrap="wrap">
                        {company.enabled_modules.map((m) => (
                          <Badge key={m} variant="outline" color="gray" size="xs" ff="monospace">
                            {m}
                          </Badge>
                        ))}
                      </Group>
                    </Stack>

                    <div>
                      <Divider my="md" />
                      <Group gap="xs" grow>
                        <Button
                          component="a"
                          size="xs"
                          href={companyPortalUrl(company.slug, APP_ROUTES.HOME, handoffToken)}
                        >
                          {t.visitPortal}
                        </Button>
                        <Button
                          component="a"
                          variant="default"
                          size="xs"
                          href={companyPortalUrl(company.slug, APP_ROUTES.ADMIN, handoffToken)}
                        >
                          {t.adminPanel}
                        </Button>
                      </Group>
                    </div>
                  </Card>
                );
              })}
            </SimpleGrid>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
