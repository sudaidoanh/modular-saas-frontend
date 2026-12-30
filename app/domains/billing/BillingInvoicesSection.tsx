import { AlertTriangle, CheckCircle2, CreditCard, Printer } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CommissionInvoice, CompanyBilling } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface BillingInvoicesSectionProps {
  billing: CompanyBilling;
  busy: boolean;
  onPrintInvoice: (invoiceId: string) => void;
  onRequestPayInvoice: (invoice: CommissionInvoice) => void;
}

export function BillingInvoicesSection({
  billing,
  busy,
  onPrintInvoice,
  onRequestPayInvoice,
}: BillingInvoicesSectionProps) {
  const { t } = useLocale();

  return (
    <>
      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">{t.billingInvoicesHeading}</h2>
        <div className="space-y-3">
          {billing.invoices.length === 0 ? (
            <p className="text-xs text-stone-500">
              No 1% invoices issued yet. Click "{t.billingCloseMonthBtn}" to generate.
            </p>
          ) : (
            billing.invoices.map((inv) => {
              const totalDue = inv.total_due_cents || inv.commission_due_cents;
              return (
                <div
                  key={inv.id}
                  className={`rounded-xl border p-4 text-xs ${
                    inv.status === "overdue"
                      ? "border-red-300 bg-red-50/40"
                      : "border-stone-200 bg-stone-50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-sm font-bold text-stone-900">
                          {inv.invoice_number}
                        </p>
                        <span
                          data-testid={`invoice-role-${inv.id}`}
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                            inv.calculated_by_role === "msb_owner"
                              ? "bg-teal-50 text-teal-800"
                              : "bg-stone-200/70 text-stone-600"
                          }`}
                        >
                          {t.billingCalculatedByLabel}: {inv.calculated_by_role}
                        </span>
                      </div>
                      <p className="text-stone-500">
                        {inv.period_start && inv.period_end
                          ? `${inv.period_start.slice(0, 10)} → ${inv.period_end.slice(0, 10)}`
                          : `Month ${inv.billing_month}`}{" "}
                        · Due {inv.due_date}
                      </p>
                      <p className="font-mono text-[11px] text-stone-600">
                        {t.billingPlanFeeLabel} {formatMoney(inv.plan_fee_cents)} +{" "}
                        {t.billingModulesFeeLabel} {formatMoney(inv.modules_fee_cents)} +{" "}
                        {t.billingCommissionFeeLabel} {formatMoney(inv.commission_due_cents)} ={" "}
                        <strong className="text-stone-900">
                          {t.billingTotalDueLabel} {formatMoney(totalDue)}
                        </strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-bold text-teal-800">
                        {formatMoney(totalDue)}
                      </span>
                      <button
                        type="button"
                        data-testid={`print-invoice-${inv.id}`}
                        disabled={busy}
                        onClick={() => onPrintInvoice(inv.id)}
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
                            onClick={() => onRequestPayInvoice(inv)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            {t.billingPayInvoiceBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {inv.module_breakdown.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-200 pt-2.5">
                      {inv.module_breakdown.map((m) => (
                        <span
                          key={m.module_code}
                          data-testid={`invoice-module-${inv.id}-${m.module_code}`}
                          className="rounded bg-teal-50 px-2 py-1 font-mono text-[11px] text-teal-900"
                        >
                          {m.module_name || m.name || m.module_code}:{" "}
                          {formatMoney(m.effective_price_cents)}
                        </span>
                      ))}
                    </div>
                  )}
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
              );
            })
          )}
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-stone-900">{t.billingAccrualsHeading}</h2>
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
                        a.entry_type === "refund_reversal" ? "text-amber-700" : "text-emerald-700"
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
  );
}
