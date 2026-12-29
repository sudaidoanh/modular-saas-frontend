import { useCallback, useEffect, useState } from "react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { ORDER_STATUSES } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Order } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

export function OrdersAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setOrders(await commerceApi.listOrders(token));
  }, [token]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function updateStatus(orderId: string, status: string) {
    if (!token) return;
    try {
      await commerceApi.updateOrderStatus(token, orderId, status);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-stone-900">{t.ordersTitle}</h1>
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Branch</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">1% Fee</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  {t.ordersEmpty}
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                    {o.order_number}
                  </td>
                  <td className="px-4 py-3 text-stone-700">{o.branch_name}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-stone-900">{o.customer_name}</div>
                    <div className="text-stone-500">{o.customer_email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                        o.payment_status === "paid"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-stone-100 text-stone-700"
                      }`}
                    >
                      {o.payment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {formatMoney(o.total_cents, o.currency)}
                  </td>
                  <td className="px-4 py-3 font-mono text-teal-800">
                    {formatMoney(o.commission_cents, o.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => updateStatus(o.id, e.target.value)}
                      className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
