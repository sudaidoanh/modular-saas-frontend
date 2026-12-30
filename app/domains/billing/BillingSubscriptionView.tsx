import { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  CreditCard,
  Printer,
  Sparkles,
} from "lucide-react";
import { billingApi, generateIdempotencyKey, paymentsApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CommissionInvoice, CompanyBilling } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

type BillingConfirmAction =
  { kind: "close-month" } | { kind: "pay-invoice"; invoice: CommissionInvoice } | null;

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

  const load = useCallback(async () => {
    if (!token) return;
    setBilling(await billingApi.overview(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Access denied"));
  }, [load]);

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
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Plan switch failed");
    } finally {
      setBusy(false);
    }
  }

  async function executeCloseMonth() {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    const idempotencyKey = closeMonthKeyRef.current ?? generateIdempotencyKey("billing-close");
    closeMonthKeyRef.current = idempotencyKey;
    try {
      const inv = await billingApi.closeMonth(token, undefined, idempotencyKey);
      closeMonthKeyRef.current = null;
      setConfirmAction(null);
      setMsg(
        `Issued ${inv.invoice_number} (Due ${inv.due_date}): 1% fee = ${formatMoney(inv.commission_due_cents)}`
      );
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setConfirmAction(null);
      setError(err instanceof Error ? err.message : "Failed to close month");
    } finally {
      setBusy(false);
    }
  }

  async function executePayInvoice(invoiceId: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await billingApi.payInvoice(token, invoiceId);
      setConfirmAction(null);
      setMsg(
        "1% Monthly Commission Invoice paid! Clearing Double-Entry journal posted (DR 2150 / CR 1120)."
      );
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setConfirmAction(null);
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmModal() {
    if (!confirmAction) return;
    if (confirmAction.kind === "close-month") {
      await executeCloseMonth();
    } else {
      await executePayInvoice(confirmAction.invoice.id);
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
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingActivePlan}</p>
              <p className="mt-1 font-mono text-2xl font-bold uppercase text-teal-800">
                {billing.plan_code}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                max_branches={billing.max_branches} · {billing.enabled_modules.length} modules
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">
                {t.billingCurrentMonthNet} ({billing.current_billing_month})
              </p>
              <p className="mt-1 text-2xl font-bold">
                {formatMoney(billing.current_month_net_sales_cents)}
              </p>
              <p className="mt-1 text-xs text-stone-500">Net of refunds</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{t.billingEstimated1Pct}</p>
              <p className="mt-1 text-2xl font-bold text-teal-800">
                {formatMoney(billing.current_month_estimated_fee_cents)}
              </p>
              <p className="mt-1 font-mono text-xs text-stone-500">
                settlement: {billing.next_settlement_date}
              </p>
            </div>
          </div>

          <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
              <Sparkles className="h-4 w-4 text-teal-700" />
              {t.hubPlansTitle}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {billing.available_plans.map((p) => {
                const isCurrent = p.code === billing.plan_code;
                return (
                  <div
                    key={p.code}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isCurrent ? "border-teal-600 bg-teal-50/40" : "border-stone-200 bg-stone-50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase">{p.name}</span>
                        <span className="text-base font-bold">
                          {formatMoney(p.monthly_price_cents)}/mo
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600">{p.description}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {p.included_modules.map((m) => (
                          <span
                            key={m}
                            className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      disabled={busy || isCurrent}
                      onClick={() => switchPlan(p.code)}
                      className="mt-4 w-full rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
                    >
                      {isCurrent ? "Active Plan" : t.billingUpgradeBtn}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-stone-900">{t.billingInvoicesHeading}</h2>
            <div className="space-y-3">
              {billing.invoices.length === 0 ? (
                <p className="text-xs text-stone-500">
                  No 1% invoices issued yet. Click "{t.billingCloseMonthBtn}" to generate.
                </p>
              ) : (
                billing.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className={`rounded-xl border p-4 text-xs ${
                      inv.status === "overdue"
                        ? "border-red-300 bg-red-50/40"
                        : "border-stone-200 bg-stone-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-bold text-stone-900">
                          {inv.invoice_number}
                        </p>
                        <p className="text-stone-500">
                          Month {inv.billing_month} · Due {inv.due_date} · Gross{" "}
                          {formatMoney(inv.gross_sales_cents)} − Refunds{" "}
                          {formatMoney(inv.refunds_cents)} = Net {formatMoney(inv.net_sales_cents)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-bold text-teal-800">
                          {formatMoney(inv.commission_due_cents)}
                        </span>
                        <button
                          type="button"
                          data-testid={`print-invoice-${inv.id}`}
                          disabled={busy}
                          onClick={() => printInvoice(inv.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          {t.billingPrintInvoiceBtn}
                        </button>
                        {inv.status === "paid" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-900">
                            <CheckCircle2 className="h-3.5 w-3.5" /> PAID
                          </span>
                        ) : (
                          <>
                            {inv.status === "overdue" && (
                              <span
                                data-testid={`overdue-badge-${inv.id}`}
                                className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-red-800"
                              >
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {t.billingOverdueBadge}
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setConfirmAction({ kind: "pay-invoice", invoice: inv })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              {t.billingPayInvoiceBtn}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {inv.branch_breakdown.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-200 pt-2.5">
                        {inv.branch_breakdown.map((b) => (
                          <span
                            key={b.branch_id}
                            className="rounded bg-white px-2 py-1 font-mono text-[11px] text-stone-700"
                          >
                            {b.branch_name}: net {formatMoney(b.net_sales_cents)} → 1%{" "}
                            {formatMoney(b.commission_cents)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-stone-900">
              {t.billingAccrualsHeading}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 text-stone-500">
                  <tr>
                    <th className="py-2 pr-4">Order</th>
                    <th className="py-2 pr-4">Branch</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Gross Amount</th>
                    <th className="py-2">1% Accrual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {billing.recent_accruals.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-4 font-mono">{a.order_number}</td>
                      <td className="py-2 pr-4">{a.branch_name}</td>
                      <td className="py-2 pr-4 font-mono">
                        <span
                          className={
                            a.entry_type === "refund_reversal"
                              ? "text-amber-700"
                              : "text-emerald-700"
                          }
                        >
                          {a.entry_type}
                        </span>
                      </td>
                      <td className="py-2 pr-4">{formatMoney(a.gross_amount_cents)}</td>
                      <td className="py-2 font-mono font-semibold">
                        {formatMoney(a.commission_cents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <ConfirmDangerModal
        open={confirmAction !== null}
        variant="warning"
        title={
          confirmAction?.kind === "pay-invoice" ? t.dangerPayInvoiceTitle : t.dangerCloseMonthTitle
        }
        description={
          confirmAction?.kind === "pay-invoice"
            ? `${confirmAction.invoice.invoice_number} (${formatMoney(confirmAction.invoice.commission_due_cents)}) — ${t.dangerPayInvoiceDesc}`
            : t.dangerBillingCloseMonthDesc
        }
        confirmLabel={
          confirmAction?.kind === "pay-invoice" ? t.billingPayInvoiceBtn : t.billingCloseMonthBtn
        }
        loading={busy}
        onConfirm={handleConfirmModal}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
