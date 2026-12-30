import { Badge, Button, Card, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { AlertTriangle, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CompanyBilling } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { StatusBadge } from "~/core/ui/StatusBadge";

interface BillingPlansSectionProps {
  billing: CompanyBilling;
  busy: boolean;
  onSwitchPlan: (planCode: string) => void;
  onRequestCancelPlan: () => void;
  onRestorePlan: () => void;
}

export function BillingPlansSection({
  billing,
  busy,
  onSwitchPlan,
  onRequestCancelPlan,
  onRestorePlan,
}: BillingPlansSectionProps) {
  const { t } = useLocale();
  const isPlanPendingDeletion = billing.plan_status === "pending_deletion";

  return (
    <Paper withBorder radius="md" p="lg" component="section" data-testid="billing-plans-section">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Group gap="xs">
              <Sparkles className="h-4 w-4 text-teal-600" aria-hidden="true" />
              <Title order={2} size="h5">
                {t.hubPlansTitle}
              </Title>
            </Group>
            <Text size="xs" c="dimmed">
              {t.billingPlansNote}
            </Text>
          </Stack>

          <Group gap="xs" wrap="wrap">
            {isPlanPendingDeletion ? (
              <>
                <Badge
                  data-testid="plan-pending-deletion-badge"
                  color="red"
                  variant="light"
                  size="sm"
                  ff="monospace"
                  leftSection={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t.billingPlanPendingDeletionBadge} · {billing.plan_days_remaining ?? 0}
                  {t.daysLeftShort}
                </Badge>
                <Button
                  type="button"
                  data-testid="restore-plan-btn"
                  color="teal"
                  size="xs"
                  disabled={busy}
                  onClick={onRestorePlan}
                  leftSection={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t.billingRestorePlanBtn}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                data-testid="cancel-plan-btn"
                variant="light"
                color="red"
                size="xs"
                disabled={busy}
                onClick={onRequestCancelPlan}
                leftSection={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t.billingCancelPlanBtn}
              </Button>
            )}
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
          {billing.available_plans.map((p) => {
            const isCurrent = p.code === billing.plan_code;
            const freeModules =
              p.default_modules.length > 0 ? p.default_modules : p.included_modules;
            return (
              <Card
                key={p.code}
                withBorder
                radius="md"
                padding="md"
                data-testid={`plan-card-${p.code}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  ...(isCurrent ? { borderColor: "var(--mantine-color-teal-6)" } : undefined),
                }}
              >
                <Stack gap="xs">
                  <Group justify="space-between" gap="xs" wrap="wrap">
                    <StatusBadge value={p.code} kind="plan" size="sm" />
                    <Text fw={700} size="md">
                      {formatMoney(p.monthly_price_cents)}
                      {t.perMonthSuffix}
                    </Text>
                  </Group>

                  <Text size="xs" c="dimmed">
                    {p.description}
                  </Text>

                  <Group gap={6} wrap="wrap" mt={4}>
                    <Badge variant="light" color="gray" size="xs" ff="monospace">
                      {t.maxBranchesLabel}: {p.max_branches}
                    </Badge>
                    <Badge
                      data-testid={`plan-discount-${p.code}`}
                      variant="light"
                      color={p.module_discount_pct > 0 ? "teal" : "gray"}
                      size="xs"
                      ff="monospace"
                    >
                      {p.module_discount_pct}% {t.billingModuleDiscountBadge}
                    </Badge>
                  </Group>

                  {freeModules.length > 0 && (
                    <Group gap={4} wrap="wrap" align="center">
                      <Text size="10px" fw={600} tt="uppercase" c="dimmed">
                        {t.billingDefaultIncludedLabel}:
                      </Text>
                      {freeModules.map((m) => (
                        <Badge key={m} variant="outline" color="gray" size="xs" ff="monospace">
                          {m}
                        </Badge>
                      ))}
                    </Group>
                  )}
                </Stack>

                <Button
                  type="button"
                  fullWidth
                  mt="md"
                  size="xs"
                  variant={isCurrent ? "light" : "filled"}
                  disabled={busy || isCurrent}
                  onClick={() => onSwitchPlan(p.code)}
                >
                  {isCurrent ? t.billingCurrentPlanBtn : t.billingUpgradeBtn}
                </Button>
              </Card>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
