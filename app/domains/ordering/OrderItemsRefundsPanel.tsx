import { useLocale } from "~/core/i18n/LocaleContext";
import type { OrderDetail } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

interface OrderItemsRefundsPanelProps {
  order: OrderDetail;
}

export function OrderItemsRefundsPanel({ order }: OrderItemsRefundsPanelProps) {
  const { t } = useLocale();

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.orderItemsHeading} ({order.items.length})
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-3 py-2 font-medium">{t.orderItemColSku}</th>
                <th className="px-3 py-2 font-medium">{t.orderItemColProduct}</th>
                <th className="px-3 py-2 font-medium">{t.orderItemColQty}</th>
                <th className="px-3 py-2 font-medium">{t.orderItemColUnitPrice}</th>
                <th className="px-3 py-2 text-right font-medium">{t.cartTotalLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-stone-500">
                    No line items recorded.
                  </td>
                </tr>
              ) : (
                order.items.map((item, idx) => (
                  <tr key={item.id || `${item.sku}-${idx}`}>
                    <td className="px-3 py-2.5 font-mono text-stone-600">{item.sku}</td>
                    <td className="px-3 py-2.5 font-medium text-stone-900">{item.product_name}</td>
                    <td className="px-3 py-2.5 font-mono text-stone-700">{item.quantity}</td>
                    <td className="px-3 py-2.5 font-mono text-stone-700">
                      {formatMoney(item.unit_price_cents, order.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-stone-900">
                      {formatMoney(item.unit_price_cents * item.quantity, order.currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900">
          {t.orderRefundHistoryHeading} ({order.refunds.length})
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-3 py-2 font-medium">Timestamp</th>
                <th className="px-3 py-2 font-medium">{t.refundAmountLabel}</th>
                <th className="px-3 py-2 font-medium">Fee Reversal</th>
                <th className="px-3 py-2 font-medium">{t.refundReasonLabel}</th>
                <th className="px-3 py-2 font-medium">Restocked</th>
                <th className="px-3 py-2 font-medium">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.refunds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-stone-500">
                    {t.orderNoRefunds}
                  </td>
                </tr>
              ) : (
                order.refunds.map((ref) => (
                  <tr key={ref.id} data-testid={`refund-history-${ref.id}`}>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-stone-500">
                      {ref.created_at}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-rose-700">
                      {formatMoney(ref.amount_cents, order.currency)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-teal-800">
                      -{formatMoney(ref.commission_reversal_cents, order.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-stone-700">{ref.reason}</td>
                    <td className="px-3 py-2.5 font-mono text-stone-600">
                      {ref.restock_items ? "yes" : "no"}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">{ref.refunded_by_email}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
