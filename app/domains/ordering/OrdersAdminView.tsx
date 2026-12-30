import React, { Fragment, useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { RotateCcw, Search } from "lucide-react";
import { commerceApi } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { ORDER_STATUSES, PAGINATION, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Order } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

function paymentBadgeClass(status: string): string {
  if (status === "paid") return "bg-emerald-50 text-emerald-800";
  if (status === "partially_refunded") return "bg-amber-50 text-amber-800";
  if (status === "refunded") return "bg-rose-50 text-rose-800";
  return "bg-stone-100 text-stone-700";
}

export function OrdersAdminView() {
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.ORDERS_MANAGE);

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refundingOrderId, setRefundingOrderId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundRestock, setRefundRestock] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const result = await commerceApi.listOrdersPaged(token, {
      q: searchQuery.trim() || undefined,
      status: statusFilter || undefined,
      page,
      pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
    });
    setOrders(result.items);
    setTotal(result.total);
  }, [token, searchQuery, statusFilter, page]);

  useEffect(() => {
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [load]);

  async function updateStatus(orderId: string, status: string) {
    if (!token) return;
    setError("");
    setNotice("");
    try {
      await commerceApi.updateOrderStatus(token, orderId, status);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  function openRefundPanel(order: Order) {
    const remainingCents = order.total_cents - (order.refunded_cents || 0);
    setError("");
    setNotice("");
    setRefundingOrderId(order.id);
    setRefundAmount((remainingCents / 100).toFixed(2));
    setRefundReason("");
    setRefundRestock(false);
  }

  async function submitRefund(e: React.FormEvent, order: Order) {
    e.preventDefault();
    if (!token) return;
    const remainingCents = order.total_cents - (order.refunded_cents || 0);
    const amountCents = Math.round(Number(refundAmount) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0 || amountCents > remainingCents) {
      setError(
        `Refund amount must be between $0.01 and ${formatMoney(remainingCents, order.currency)}`
      );
      return;
    }
    setBusyOrderId(order.id);
    setError("");
    setNotice("");
    try {
      await commerceApi.refundOrder(token, order.id, {
        amount_cents: amountCents,
        reason: refundReason,
        restock_items: refundRestock,
      });
      setNotice(
        `${t.refundTitle} — ${order.order_number} (${formatMoney(amountCents, order.currency)})`
      );
      setRefundingOrderId(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Refund failed");
    } finally {
      setBusyOrderId(null);
    }
  }

  const colCount = canManage ? 8 : 7;
  const totalPages = Math.max(1, Math.ceil(total / PAGINATION.DEFAULT_PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">{t.ordersTitle}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              data-testid="orders-search"
              aria-label={t.searchPlaceholder}
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-56 rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400"
            />
          </div>
          <select
            data-testid="orders-status-filter"
            aria-label={t.allStatuses}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
          >
            <option value="">{t.allStatuses}</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      {notice && (
        <div
          data-testid="orders-notice"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Order</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Branch</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Customer</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Payment</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Total</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">1% Fee</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Status</th>
              {canManage && (
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-8 text-center text-stone-500">
                  {t.ordersEmpty}
                </td>
              </tr>
            ) : (
              orders.map((o) => {
                const refundedCents = o.refunded_cents || 0;
                const remainingCents = o.total_cents - refundedCents;
                const canRefund =
                  canManage &&
                  (o.payment_status === "paid" || o.payment_status === "partially_refunded") &&
                  remainingCents > 0;
                const isRefunding = canRefund && refundingOrderId === o.id;
                const isBusy = busyOrderId === o.id;

                return (
                  <Fragment key={o.id}>
                    <tr>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-stone-900">
                        {o.order_number}
                      </td>
                      <td className="px-3 py-2.5 text-stone-700">{o.branch_name}</td>
                      <td className="max-w-[190px] px-3 py-2.5">
                        <div className="truncate font-medium text-stone-900">{o.customer_name}</div>
                        <div className="truncate text-stone-500">{o.customer_email}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span
                          data-testid={`payment-status-${o.id}`}
                          className={`inline-block rounded-full px-2 py-0.5 font-mono text-[11px] ${paymentBadgeClass(
                            o.payment_status
                          )}`}
                        >
                          {o.payment_status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold">
                        <div>{formatMoney(o.total_cents, o.currency)}</div>
                        {refundedCents > 0 && (
                          <div
                            data-testid={`order-refunded-${o.id}`}
                            className="mt-0.5 font-mono text-[11px] font-normal text-rose-700"
                          >
                            {t.refundedLabel}: {formatMoney(refundedCents, o.currency)}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-teal-800">
                        {formatMoney(o.commission_cents, o.currency)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <select
                          disabled={!canManage}
                          value={o.status}
                          onChange={(e) => updateStatus(o.id, e.target.value)}
                          className="rounded border border-stone-300 bg-white px-2 py-1 text-xs disabled:opacity-60"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      {canManage && (
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          {canRefund && (
                            <button
                              type="button"
                              data-testid={`open-refund-${o.id}`}
                              disabled={isBusy}
                              onClick={() => openRefundPanel(o)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3 w-3 shrink-0" /> {t.refundBtn}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                    {isRefunding && (
                      <tr className="bg-amber-50/40">
                        <td colSpan={colCount} className="px-4 py-3.5">
                          <form onSubmit={(e) => submitRefund(e, o)} className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-stone-900">
                                {t.refundTitle} —{" "}
                                <span className="font-mono text-teal-800">{o.order_number}</span>
                              </p>
                              <span className="font-mono text-[11px] text-stone-500">
                                Max: {formatMoney(remainingCents, o.currency)}
                              </span>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-3">
                              <div>
                                <label
                                  htmlFor={`refund-amount-${o.id}`}
                                  className="mb-1 block text-[11px] font-medium text-stone-600"
                                >
                                  {t.refundAmountLabel}
                                </label>
                                <input
                                  id={`refund-amount-${o.id}`}
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  max={(remainingCents / 100).toFixed(2)}
                                  value={refundAmount}
                                  onChange={(e) => setRefundAmount(e.target.value)}
                                  required
                                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label
                                  htmlFor={`refund-reason-${o.id}`}
                                  className="mb-1 block text-[11px] font-medium text-stone-600"
                                >
                                  {t.refundReasonLabel}
                                </label>
                                <input
                                  id={`refund-reason-${o.id}`}
                                  type="text"
                                  required
                                  minLength={3}
                                  value={refundReason}
                                  onChange={(e) => setRefundReason(e.target.value)}
                                  placeholder="Customer requested refund"
                                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                <input
                                  type="checkbox"
                                  checked={refundRestock}
                                  onChange={(e) => setRefundRestock(e.target.checked)}
                                  className="h-3.5 w-3.5 rounded border-stone-300"
                                />
                                <span>{t.refundRestockLabel}</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <button
                                  type="submit"
                                  disabled={isBusy}
                                  className="rounded-lg bg-stone-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                                >
                                  {t.refundSubmitBtn}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setRefundingOrderId(null)}
                                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                                >
                                  {t.actionCancel}
                                </button>
                              </div>
                            </div>
                          </form>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
          <span data-testid="orders-pagination-summary" className="font-mono text-[11px]">
            {t.paginationTotal}: {total} · {page} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="orders-pagination-prev"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationPrev}
            </button>
            <button
              type="button"
              data-testid="orders-pagination-next"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              {t.paginationNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
