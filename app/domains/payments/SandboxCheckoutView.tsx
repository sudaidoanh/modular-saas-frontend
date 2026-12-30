import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Code,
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
import { Link, useLocation } from "react-router";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
} from "lucide-react";
import { paymentsApi } from "~/core/api/domainApis";
import { APP_ROUTES, SEO_DEFAULTS } from "~/core/constants";
import { LanguageSwitcher } from "~/core/i18n/LanguageSwitcher";
import { useLocale } from "~/core/i18n/LocaleContext";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ThemeToggle } from "~/core/ui/ThemeToggle";

interface CheckoutState {
  flowType?: "order" | "lookup";
  brand?: string;
  order?: {
    order_id: string;
    order_number: string;
    intent_id: string;
    total_cents: number;
    customer_email: string;
  };
}

export function SandboxCheckoutView() {
  const { locale, t } = useLocale();
  const location = useLocation();
  const state = (location.state || {}) as CheckoutState;
  const order = state.order;
  const flowType = state.flowType || "order";
  const [idemKey] = useState(() => `idem-${order?.intent_id || Date.now()}`);
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = state.brand ? `${t.checkoutTitle} — ${state.brand}` : t.checkoutTitle;
  }, [t.checkoutTitle, state.brand, locale]);

  if (!order) {
    return (
      <Box mih="100vh" className="max-w-full overflow-x-clip">
        <Container size="sm" py="xl">
          <Paper withBorder radius="lg" p="xl">
            <Stack gap="lg">
              <Group justify="space-between" align="center" wrap="wrap">
                <Group gap="xs">
                  <ThemeIcon size="md" radius="md" variant="light" color="teal">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  </ThemeIcon>
                  <Text size="sm" fw={700}>
                    {t.checkoutTitle}
                  </Text>
                </Group>
                <Group gap="xs">
                  <ThemeToggle />
                  <LanguageSwitcher />
                </Group>
              </Group>

              <Divider />

              <Stack align="center" gap="md" py="md" ta="center">
                <ThemeIcon size={52} radius="xl" variant="light" color="teal">
                  <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                </ThemeIcon>
                <Title order={2} size="h3">
                  {t.checkoutEmptyTitle}
                </Title>
                <Text size="sm" c="dimmed" maw={420}>
                  {t.checkoutEmptyDescription}
                </Text>
                <Group gap="sm" justify="center" wrap="wrap" mt="xs">
                  <Button component={Link} to={APP_ROUTES.PUBLIC_CATALOG}>
                    {t.checkoutBackToCatalog}
                  </Button>
                  <Button component={Link} to={APP_ROUTES.HOME} variant="default">
                    {t.backToPortal}
                  </Button>
                </Group>
              </Stack>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  async function simulate(
    eventType: "payment.succeeded" | "payment.failed" | "payment.refunded",
    customKey?: string
  ) {
    setBusy(true);
    try {
      const res = await paymentsApi.simulateWebhook({
        flow_type: flowType,
        reference_id: order!.order_id,
        intent_id: order!.intent_id,
        event_type: eventType,
        idempotency_key: customKey || idemKey,
      });
      setLogs((prev) => [{ eventType, ...res }, ...prev]);
    } catch (e: unknown) {
      setLogs((prev) => [{ eventType, error: e instanceof Error ? e.message : "Failed" }, ...prev]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box mih="100vh" className="max-w-full overflow-x-clip">
      <Container size="sm" py={{ base: "lg", sm: "xl" }}>
        <Paper withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
          <Stack gap="lg">
            <Group justify="space-between" align="center" gap="sm" wrap="wrap">
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                <ThemeIcon size="lg" radius="md" color="teal">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </ThemeIcon>
                <div className="min-w-0">
                  <Title order={1} size="h3">
                    {t.checkoutTitle}
                  </Title>
                  {state.brand && (
                    <Text size="xs" c="dimmed" truncate>
                      {state.brand}
                    </Text>
                  )}
                </div>
              </Group>

              <Group gap="xs" wrap="wrap">
                <ThemeToggle />
                <LanguageSwitcher />
                <Button component={Link} to={APP_ROUTES.HOME} variant="default" size="xs">
                  {t.backToPortal}
                </Button>
              </Group>
            </Group>

            <Paper withBorder radius="md" p="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <div className="min-w-0">
                  <Text size="xs" c="dimmed">
                    {t.checkoutOrderLabel}
                  </Text>
                  <Text size="sm" fw={700} ff="monospace" className="break-all" mt={2}>
                    {order.order_number}
                  </Text>
                </div>
                <div className="min-w-0">
                  <Text size="xs" c="dimmed">
                    {t.checkoutTotalLabel}
                  </Text>
                  <Text size="lg" fw={700} mt={2}>
                    {formatMoney(order.total_cents)}
                  </Text>
                </div>
              </SimpleGrid>
            </Paper>

            <Group gap="xs" wrap="wrap">
              <Button
                type="button"
                color="teal"
                size="xs"
                loading={busy}
                onClick={() => simulate("payment.succeeded")}
                leftSection={<CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
              >
                {t.approvePayment}
              </Button>
              <Button
                type="button"
                variant="default"
                size="xs"
                disabled={busy}
                onClick={() => simulate("payment.succeeded")}
                leftSection={<RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t.replayWebhook}
              </Button>
              <Button
                type="button"
                variant="light"
                color="orange"
                size="xs"
                disabled={busy}
                onClick={() => simulate("payment.refunded", `${idemKey}-refund`)}
                leftSection={<ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t.simulateRefund}
              </Button>
              <Button
                component="a"
                href={SEO_DEFAULTS.DEFAULT_MAILPIT_URL}
                target="_blank"
                rel="noreferrer"
                variant="default"
                size="xs"
                rightSection={<ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t.checkMailpit}
              </Button>
            </Group>

            {logs.length > 0 && (
              <Stack gap="xs">
                {logs.map((entry, idx) => (
                  <Code key={idx} block>
                    {JSON.stringify(entry, null, 2)}
                  </Code>
                ))}
              </Stack>
            )}

            <Divider />

            <Stack gap="xs">
              <Text size="xs" c="dimmed">
                {t.checkoutSubtitle}
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                <div className="min-w-0">
                  <Text size="xs" c="dimmed">
                    {t.checkoutIntentLabel}
                  </Text>
                  <Text size="xs" ff="monospace" c="dimmed" className="break-all">
                    {order.intent_id}
                  </Text>
                </div>
                <div className="min-w-0">
                  <Text size="xs" c="dimmed">
                    {t.checkoutIdempotencyLabel}
                  </Text>
                  <Text size="xs" ff="monospace" c="dimmed" className="break-all">
                    {idemKey}
                  </Text>
                </div>
              </SimpleGrid>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
