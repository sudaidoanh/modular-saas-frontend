import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { Alert, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { CalendarCheck2 } from "lucide-react";
import { billingApi, generateIdempotencyKey, paymentsApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CommissionInvoice, CompanyBilling, ModuleCatalogEntry } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StatusBadge, formatLocalizedDateTime } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { BillingInvoicesSection } from "./BillingInvoicesSection";
import { BillingModulesMarketplace } from "./BillingModulesMarketplace";
import { BillingPlansSection } from "./BillingPlansSection";
import { BillingRetentionAlerts } from "./BillingRetentionAlerts";

type BillingConfirmAction =
  | { kind: "close-month" }
  | { kind: "pay-invoice"; invoice: CommissionInvoice }
  | { kind: "cancel-module"; module: ModuleCatalogEntry }
  | { kind: "cancel-plan" }
  | null;

interface PendingPlanSwitch {
  referenceId: string;
  intentId: string;
  idempotencyKey: string;
}

export function BillingSubscriptionView() {
  const { token } = useAuth();
  const { locale, t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const [billing, setBilling] = useState<CompanyBilling | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState<BillingConfirmAction>(null);
  const closeMonthKeyRef = useRef<string | null>(null);
  const planSwitchKeysRef = useRef<Record<string, PendingPlanSwitch>>({});
  const moduleSubscribeKeysRef = useRef<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!token) return;
    setBilling(await billingApi.overview(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Access denied"));
  }, [load]);

  async function refreshAll() {
    await load();
    await reloadDashboard();
  }

  async function switchPlan(planCode: string) {
    setBusy(true);
    setError("");
    setMsg("");
    const pending =
      planSwitchKeysRef.current[planCode] ??
      (planSwitchKeysRef.current[planCode] = {
        referenceId: crypto.randomUUID(),
        intentId: `pi_sub_${crypto.randomUUID().slice(0, 12)}`,
        idempotencyKey: generateIdempotencyKey(`sub-${planCode}`),
      });
    try {
      await paymentsApi.simulateWebhook({
        flow_type: "subscription",
        reference_id: pending.referenceId,
        intent_id: pending.intentId,
        event_type: "payment.succeeded",
        idempotency_key: pending.idempotencyKey,
        plan_code: planCode,
      });
      delete planSwitchKeysRef.current[planCode];
      setMsg(`Switched subscription to ${planCode.toUpperCase()} via HMAC Sandbox Payment!`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Plan switch failed");
    } finally {
      setBusy(false);
    }
  }

  async function subscribeModule(moduleCode: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    const idemKey =
      moduleSubscribeKeysRef.current[moduleCode] ??
      (moduleSubscribeKeysRef.current[moduleCode] = generateIdempotencyKey(`mod-${moduleCode}`));
    try {
      await billingApi.subscribeModule(token, moduleCode, idemKey);
      delete moduleSubscribeKeysRef.current[moduleCode];
      setMsg(`Subscribed & migrated module '${moduleCode}' via db_owner (msb_owner).`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Module subscription failed");
    } finally {
      setBusy(false);
    }
  }

  async function restoreModule(moduleCode: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await billingApi.restoreModule(token, moduleCode);
      setMsg(`Restored module '${moduleCode}' to active status.`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Module restore failed");
    } finally {
      setBusy(false);
    }
  }

  async function restorePlan() {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await billingApi.restorePlan(token);
      setMsg("Restored subscription plan to active status.");
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Plan restore failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmModal() {
    if (!confirmAction || !token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      if (confirmAction.kind === "close-month") {
        const key = closeMonthKeyRef.current ?? generateIdempotencyKey("billing-close");
        closeMonthKeyRef.current = key;
        const inv = await billingApi.closeMonth(token, undefined, key);
        closeMonthKeyRef.current = null;
        setMsg(
          `Issued ${inv.invoice_number} (Due ${inv.due_date}): 1% fee = ${formatMoney(inv.commission_due_cents)}`
        );
      } else if (confirmAction.kind === "pay-invoice") {
        await billingApi.payInvoice(token, confirmAction.invoice.id);
        setMsg(
          "1% Monthly Commission Invoice paid! Clearing Double-Entry journal posted (DR 2150 / CR 1120)."
        );
      } else if (confirmAction.kind === "cancel-module") {
        await billingApi.cancelModule(token, confirmAction.module.code);
        setMsg(
          `Module '${confirmAction.module.name}' scheduled for permanent deletion (30-day retention started).`
        );
      } else if (confirmAction.kind === "cancel-plan") {
        await billingApi.cancelPlan(token);
        setMsg("Subscription plan scheduled for permanent deletion (30-day retention started).");
      }
      setConfirmAction(null);
      await refreshAll();
    } catch (err: unknown) {
      setConfirmAction(null);
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function printInvoice(invoiceId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const html = await billingApi.fetchPrintableInvoiceHtml(
        token,
        dashboard.company.slug,
        invoiceId
      );
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load printable invoice");
    } finally {
      setBusy(false);
    }
  }

  const enabledModulesSet = new Set(billing?.enabled_modules ?? []);
  const modalMeta =
    confirmAction?.kind === "pay-invoice"
      ? {
          variant: "warning" as const,
          title: t.dangerPayInvoiceTitle,
          description: `${confirmAction.invoice.invoice_number} (${formatMoney(confirmAction.invoice.total_due_cents || confirmAction.invoice.commission_due_cents)}) — ${t.dangerPayInvoiceDesc}`,
          confirmLabel: t.billingPayInvoiceBtn,
        }
      : confirmAction?.kind === "cancel-module"
        ? {
            variant: "danger" as const,
            title: t.dangerCancelModuleTitle,
            description: `${confirmAction.module.name} (${confirmAction.module.code}) — ${t.dangerCancelModuleDesc}`,
            confirmLabel: t.moduleCancelBtn,
          }
        : confirmAction?.kind === "cancel-plan"
          ? {
              variant: "danger" as const,
              title: t.dangerCancelPlanTitle,
              description: t.dangerCancelPlanDesc,
              confirmLabel: t.billingCancelPlanBtn,
            }
          : {
              variant: "warning" as const,
              title: t.dangerCloseMonthTitle,
              description: t.dangerBillingCloseMonthDesc,
              confirmLabel: t.billingCloseMonthBtn,
            };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <Stack gap={2}>
          <Title order={1} size="h2">
            {t.billingTitle}
          </Title>
          <Text size="xs" c="dimmed">
            {t.billingSubtitle}
          </Text>
        </Stack>
        <Button
          type="button"
          size="xs"
          disabled={busy}
          onClick={() => setConfirmAction({ kind: "close-month" })}
          leftSection={<CalendarCheck2 className="h-4 w-4" aria-hidden="true" />}
        >
          {t.billingCloseMonthBtn}
        </Button>
      </Group>

      {msg && (
        <Alert color="teal" variant="light" radius="md">
          {msg}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" radius="md">
          {error}
        </Alert>
      )}

      {billing && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            <Paper withBorder radius="md" p="md">
              <Stack gap={6}>
                <Text size="xs" c="dimmed">
                  {t.billingActivePlan}
                </Text>
                <div>
                  <StatusBadge value={billing.plan_code} kind="plan" size="md" />
                </div>
                <Text size="xs" ff="monospace" c="dimmed">
                  {t.maxBranchesLabel}: {billing.max_branches} · {billing.module_discount_pct}%{" "}
                  {t.billingModuleDiscountBadge}
                </Text>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  {t.billingRegisteredLabel}
                </Text>
                <Text ff="monospace" size="lg" fw={700}>
                  {formatLocalizedDateTime(billing.registered_at, locale, false)}
                </Text>
                <Text size="xs" ff="monospace" c="dimmed">
                  {t.billingAnchorDayLabel}: {billing.billing_anchor_day}
                </Text>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  {t.billingNextBillingLabel}
                </Text>
                <Text ff="monospace" size="lg" fw={700}>
                  {formatLocalizedDateTime(
                    billing.next_billing_at || billing.next_settlement_date,
                    locale,
                    false
                  )}
                </Text>
                <Text size="xs" c="dimmed">
                  {t.billingCurrentMonthNet}: {formatMoney(billing.current_month_net_sales_cents)}
                </Text>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  {t.billingEstimated1Pct}
                </Text>
                <Text size="xl" fw={700} c="teal">
                  {formatMoney(billing.current_month_estimated_fee_cents)}
                </Text>
                <Text size="xs" ff="monospace" c="dimmed">
                  {billing.current_billing_month} · {billing.next_settlement_date}
                </Text>
              </Stack>
            </Paper>
          </SimpleGrid>

          <BillingRetentionAlerts
            notices={billing.retention_notices ?? []}
            busy={busy}
            onRestorePlan={restorePlan}
            onRestoreModule={restoreModule}
          />

          <BillingPlansSection
            billing={billing}
            busy={busy}
            onSwitchPlan={switchPlan}
            onRequestCancelPlan={() => setConfirmAction({ kind: "cancel-plan" })}
            onRestorePlan={restorePlan}
          />

          <BillingModulesMarketplace
            modules={billing.module_catalog ?? []}
            discountPct={billing.module_discount_pct ?? 0}
            enabledModules={enabledModulesSet}
            busy={busy}
            onSubscribe={subscribeModule}
            onRequestCancel={(mod) => setConfirmAction({ kind: "cancel-module", module: mod })}
            onRestore={restoreModule}
          />

          <BillingInvoicesSection
            billing={billing}
            busy={busy}
            onPrintInvoice={printInvoice}
            onRequestPayInvoice={(invoice) => setConfirmAction({ kind: "pay-invoice", invoice })}
          />
        </>
      )}

      <ConfirmDangerModal
        open={confirmAction !== null}
        variant={modalMeta.variant}
        title={modalMeta.title}
        description={modalMeta.description}
        confirmLabel={modalMeta.confirmLabel}
        loading={busy}
        onConfirm={handleConfirmModal}
        onCancel={() => setConfirmAction(null)}
      />
    </Stack>
  );
}
