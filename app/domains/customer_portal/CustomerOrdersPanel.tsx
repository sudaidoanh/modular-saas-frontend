import { RotateCcw } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { CustomerOrder } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { formatCustomerDateTime, getCustomerBadgeStyle } from "./validators";

interface CustomerOrdersPanelProps {
  orders: CustomerOrder[];
}

export function CustomerOrdersPanel({ orders }: CustomerOrdersPanelProps) {
  const { t } = useLocale();

  return (
    <section role="tabpanel" className="space-y-4">
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          {t.ordersEmpty}
        </div>
      ) : (
        orders.map((order) => {
          const showDistinctPaymentStatus =
            order.payment_status.toLowerCase() !== order.status.toLowerCase();

          return (
            <article
              key={order.id}
              data-testid={`customer-order-${order.id}`}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all font-mono text-sm font-bold text-stone-900">
                      {order.order_number}
                    </span>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${getCustomerBadgeStyle(order.status)}`}
                    >
                      {order.status}
                    </span>
                    {showDistinctPaymentStatus && (
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase ${getCustomerBadgeStyle(order.payment_status)}`}
                      >
                        {order.payment_status}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500">
                    {t.branchLabel}:{" "}
                    <span className="font-medium text-stone-700">{order.branch_name}</span> ·{" "}
                    {formatCustomerDateTime(order.created_at)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-stone-900">
                    {formatMoney(order.total_cents, order.currency)}
                  </p>
                  {order.refunded_cents > 0 && (
                    <p className="font-mono text-xs font-medium text-amber-800">
                      {t.refundedLabel}: {formatMoney(order.refunded_cents, order.currency)}
                    </p>
                  )}
                </div>
              </div>

              {order.items.length > 0 && (
                <div className="mt-4 w-full overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-100 text-[11px] uppercase text-stone-500">
                        <th className="py-2 pr-3 font-medium">{t.orderItemColSku}</th>
                        <th className="py-2 pr-3 font-medium">{t.orderItemColProduct}</th>
                        <th className="py-2 pr-3 text-right font-medium">{t.orderItemColQty}</th>
                        <th className="py-2 text-right font-medium">{t.orderItemColUnitPrice}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {order.items.map((item, idx) => (
                        <tr key={`${order.id}-${item.sku}-${idx}`}>
                          <td className="py-2 pr-3 font-mono text-stone-600">{item.sku}</td>
                          <td className="py-2 pr-3 font-medium text-stone-900">
                            {item.product_name}
                          </td>
                          <td className="py-2 pr-3 text-right font-mono text-stone-700">
                            {item.quantity}
                          </td>
                          <td className="py-2 text-right font-mono text-stone-900">
                            {formatMoney(item.unit_price_cents, order.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {order.refunds.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.refundedLabel} ({order.refunds.length})
                  </p>
                  <ul className="space-y-1.5 text-xs text-amber-950">
                    {order.refunds.map((refund, idx) => (
                      <li
                        key={`${order.id}-refund-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>
                          <strong className="font-mono">
                            {formatMoney(refund.amount_cents, order.currency)}
                          </strong>{" "}
                          — {refund.reason}
                        </span>
                        <span className="font-mono text-[11px] text-amber-800">
                          {formatCustomerDateTime(refund.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}
