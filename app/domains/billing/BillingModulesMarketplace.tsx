import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { AlertCircle, CheckCircle2, Database, Layers, RotateCcw, XCircle } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { ModuleCatalogEntry } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface BillingModulesMarketplaceProps {
  modules: ModuleCatalogEntry[];
  discountPct: number;
  enabledModules: Set<string>;
  busy: boolean;
  onSubscribe: (moduleCode: string) => void;
  onRequestCancel: (mod: ModuleCatalogEntry) => void;
  onRestore: (moduleCode: string) => void;
}

export function BillingModulesMarketplace({
  modules,
  discountPct,
  enabledModules,
  busy,
  onSubscribe,
  onRequestCancel,
  onRestore,
}: BillingModulesMarketplaceProps) {
  const { t } = useLocale();
  if (modules.length === 0) return null;

  const sorted = [...modules].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <Paper
      withBorder
      radius="md"
      p="lg"
      component="section"
      data-testid="billing-modules-marketplace"
    >
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Group gap="xs">
              <Layers className="h-4 w-4 text-teal-600" aria-hidden="true" />
              <Title order={2} size="h5">
                {t.billingMarketplaceTitle}
              </Title>
            </Group>
            <Text size="xs" c="dimmed">
              {t.billingMarketplaceSubtitle}
            </Text>
          </Stack>
          {discountPct > 0 && (
            <Badge color="teal" variant="light" size="md" ff="monospace">
              -{discountPct}% {t.billingModuleDiscountBadge}
            </Badge>
          )}
        </Group>

        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
          {sorted.map((mod) => {
            const missingDeps = mod.depends_on.filter((dep) => !enabledModules.has(dep));
            const hasMissingDep = missingDeps.length > 0;
            const isDiscounted =
              !mod.is_default_free &&
              discountPct > 0 &&
              mod.base_monthly_price_cents > mod.effective_price_cents;

            const statusBadge =
              mod.status === "active"
                ? { label: t.moduleStatusActive, color: "teal" }
                : mod.status === "pending_deletion"
                  ? {
                      label: `${t.moduleStatusPendingDeletion} · ${mod.days_remaining ?? 0}${t.daysLeftShort}`,
                      color: "red",
                    }
                  : mod.status === "purged"
                    ? { label: t.moduleStatusPurged, color: "gray" }
                    : { label: t.moduleStatusNotSubscribed, color: "yellow" };

            return (
              <Card
                key={mod.code}
                withBorder
                radius="md"
                padding="md"
                data-testid={`module-card-${mod.code}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  ...(mod.status === "pending_deletion"
                    ? { borderColor: "var(--mantine-color-red-5)" }
                    : mod.status === "active"
                      ? { borderColor: "var(--mantine-color-teal-6)" }
                      : undefined),
                }}
              >
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start" gap="xs" wrap="nowrap">
                    <div>
                      <Text size="sm" fw={600}>
                        {mod.name}
                      </Text>
                      <Text size="10px" ff="monospace" tt="uppercase" c="dimmed">
                        {mod.code}
                      </Text>
                    </div>
                    <Badge
                      data-testid={`module-status-${mod.code}`}
                      color={statusBadge.color}
                      variant="light"
                      size="xs"
                      ff="monospace"
                      style={{ flexShrink: 0 }}
                    >
                      {statusBadge.label}
                    </Badge>
                  </Group>

                  <Text size="xs" c="dimmed" lh={1.5}>
                    {mod.description}
                  </Text>

                  <Group gap="xs" align="baseline" wrap="wrap">
                    {mod.is_default_free ? (
                      <Badge color="teal" variant="light" size="sm" ff="monospace">
                        {t.moduleFreeBadge}
                      </Badge>
                    ) : (
                      <>
                        {isDiscounted && (
                          <Text
                            component="span"
                            data-testid={`module-base-price-${mod.code}`}
                            size="xs"
                            ff="monospace"
                            c="dimmed"
                            td="line-through"
                          >
                            {formatMoney(mod.base_monthly_price_cents)}
                          </Text>
                        )}
                        <Text
                          component="span"
                          data-testid={`module-effective-price-${mod.code}`}
                          size="md"
                          ff="monospace"
                          fw={700}
                        >
                          {formatMoney(mod.effective_price_cents)}
                          <Text component="span" size="xs" fw={400} c="dimmed">
                            {t.perMonthSuffix}
                          </Text>
                        </Text>
                        {isDiscounted && (
                          <Badge color="teal" variant="light" size="xs" ff="monospace">
                            -{discountPct}%
                          </Badge>
                        )}
                      </>
                    )}
                  </Group>

                  <Group gap={6} wrap="wrap">
                    {mod.depends_on.length > 0 && (
                      <Badge
                        data-testid={`module-depends-${mod.code}`}
                        color={hasMissingDep ? "yellow" : "gray"}
                        variant="light"
                        size="xs"
                        ff="monospace"
                        leftSection={<AlertCircle className="h-3 w-3" aria-hidden="true" />}
                      >
                        {t.moduleRequiresLabel}: {mod.depends_on.join(", ")}
                      </Badge>
                    )}
                    {mod.migrated_at && (
                      <Badge
                        color="teal"
                        variant="light"
                        size="xs"
                        ff="monospace"
                        leftSection={<Database className="h-3 w-3" aria-hidden="true" />}
                      >
                        {t.moduleDbOwnerMigrated}
                      </Badge>
                    )}
                  </Group>
                </Stack>

                <div>
                  <Divider my="sm" />
                  {mod.status === "not_subscribed" || mod.status === "purged" ? (
                    <Button
                      type="button"
                      fullWidth
                      size="xs"
                      data-testid={`subscribe-module-${mod.code}`}
                      disabled={busy || hasMissingDep}
                      title={
                        hasMissingDep
                          ? `${t.moduleRequiresLabel}: ${missingDeps.join(", ")}`
                          : undefined
                      }
                      onClick={() => onSubscribe(mod.code)}
                      leftSection={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {t.moduleSubscribeBtn}
                    </Button>
                  ) : mod.status === "pending_deletion" ? (
                    <Button
                      type="button"
                      fullWidth
                      size="xs"
                      color="teal"
                      data-testid={`restore-module-${mod.code}`}
                      disabled={busy || hasMissingDep}
                      title={
                        hasMissingDep
                          ? `${t.moduleRequiresLabel}: ${missingDeps.join(", ")}`
                          : undefined
                      }
                      onClick={() => onRestore(mod.code)}
                      leftSection={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {t.moduleRestoreBtn}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      fullWidth
                      size="xs"
                      variant="light"
                      color="red"
                      data-testid={`cancel-module-${mod.code}`}
                      disabled={busy}
                      onClick={() => onRequestCancel(mod)}
                      leftSection={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {t.moduleCancelBtn}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
