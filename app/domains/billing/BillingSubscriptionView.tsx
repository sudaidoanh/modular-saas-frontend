import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { CalendarCheck2 } from "lucide-react";
import { billingApi, generateIdempotencyKey, paymentsApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CommissionInvoice, CompanyBilling, ModuleCatalogEntry } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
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
  const { t } = useLocale();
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.billingTitle}</h1>
          <p className="text-xs text-stone-500">{t.billingSubtitle}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirmAction({ kind: "close-month" })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
        >
          <CalendarCheck2 className="h-4 w-4" />
          {t.billingCloseMonthBtn}
        </button>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {billing && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingActivePlan}</p>
              <p className="mt-1 font-mono text-2xl font-bold uppercase text-teal-800">
                {billing.plan_code}
              </p>
              <p className="mt-1 font-mono text-[11px] text-stone-500">
                {t.maxBranchesLabel}: {billing.max_branches} · {billing.module_discount_pct}%{" "}
                {t.billingModuleDiscountBadge}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingRegisteredLabel}</p>
              <p className="mt-1 font-mono text-lg font-bold text-stone-900">
                {billing.registered_at ? billing.registered_at.slice(0, 10) : "—"}
              </p>
              <p className="mt-1 font-mono text-[11px] text-stone-500">
                {t.billingAnchorDayLabel}: {billing.billing_anchor_day}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingNextBillingLabel}</p>
              <p className="mt-1 font-mono text-lg font-bold text-stone-900">
                {billing.next_billing_at
                  ? billing.next_billing_at.slice(0, 10)
                  : billing.next_settlement_date}
              </p>
              <p className="mt-1 text-[11px] text-stone-500">
                {t.billingCurrentMonthNet}: {formatMoney(billing.current_month_net_sales_cents)}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingEstimated1Pct}</p>
              <p className="mt-1 text-2xl font-bold text-teal-800">
                {formatMoney(billing.current_month_estimated_fee_cents)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-stone-500">
                {billing.current_billing_month} · {billing.next_settlement_date}
              </p>
            </div>
          </div>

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
    </div>
  );
}
