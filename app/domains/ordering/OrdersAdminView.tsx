import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { Eye, RotateCcw, Search } from "lucide-react";
import { commerceApi, generateIdempotencyKey } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { ORDER_STATUSES, PAGINATION, PERMISSIONS, adminOrderDetailPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Order } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

function paymentBadgeClass(status: string): string {
  if (status === "paid") return "bg-emerald-50 text-emerald-800";
  if (status === "partially_refunded") return "bg-amber-50 text-amber-800";
  if (status === "refunded") return "bg-rose-50 text-rose-800";
  return "bg-stone-100 text-stone-700";
}

function orderStatusBadgeClass(status: string): string {
  if (status === "delivered" || status === "paid") return "bg-emerald-50 text-emerald-800";
  if (status === "shipped" || status === "processing") return "bg-sky-50 text-sky-800";
  if (status === "cancelled" || status === "refunded") return "bg-rose-50 text-rose-800";
  return "bg-amber-50 text-amber-800";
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
  const [refundTarget, setRefundTarget] = useState<Order | null>(null);
  const [refunding, setRefunding] = useState(false);
  const pendingRefundKeysRef = useRef<Map<string, string>>(new Map());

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

  function openRefundConfirm(order: Order) {
    setError("");
    setNotice("");
    if (!pendingRefundKeysRef.current.has(order.id)) {
      pendingRefundKeysRef.current.set(
        order.id,
        generateIdempotencyKey(`order-refund-${order.id}`)
      );
    }
    setRefundTarget(order);
  }

  async function confirmQuickRefund() {
    if (!token || !refundTarget) return;
    const remainingCents = refundTarget.total_cents - (refundTarget.refunded_cents || 0);
    if (remainingCents <= 0) {
      setRefundTarget(null);
      return;
    }

    let idempotencyKey = pendingRefundKeysRef.current.get(refundTarget.id);
    if (!idempotencyKey) {
      idempotencyKey = generateIdempotencyKey(`order-refund-${refundTarget.id}`);
      pendingRefundKeysRef.current.set(refundTarget.id, idempotencyKey);
    }

    setRefunding(true);
    setError("");
    setNotice("");
    try {
      await commerceApi.refundOrder(
        token,
        refundTarget.id,
        {
          amount_cents: remainingCents,
          reason: "Admin full refund",
          restock_items: false,
        },
        idempotencyKey
      );
      pendingRefundKeysRef.current.delete(refundTarget.id);
      setNotice(
        `${t.refundTitle} — ${refundTarget.order_number} (${formatMoney(
          remainingCents,
          refundTarget.currency
        )})`
      );
      setRefundTarget(null);
      await load();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Refund failed");
      setRefundTarget(null);
    } finally {
      setRefunding(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGINATION.DEFAULT_PAGE_SIZE));
  const refundTargetRemaining = refundTarget
    ? refundTarget.total_cents - (refundTarget.refunded_cents || 0)
    : 0;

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
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Status</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Payment</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">Total</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-medium">1% Fee</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                  {t.ordersEmpty}
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const refundedCents = order.refunded_cents || 0;
                const remainingCents = order.total_cents - refundedCents;
                const canRefund =
                  canManage &&
                  (order.payment_status === "paid" ||
                    order.payment_status === "partially_refunded") &&
                  remainingCents > 0;

                return (
                  <tr key={order.id} data-testid={`order-row-${order.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-stone-900">
                      {order.order_number}
                    </td>
                    <td className="px-3 py-2.5 text-stone-700">{order.branch_name}</td>
                    <td className="max-w-[190px] px-3 py-2.5">
                      <div className="truncate font-medium text-stone-900">
                        {order.customer_name}
                      </div>
                      <div className="truncate text-stone-500">{order.customer_email}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        data-testid={`order-status-${order.id}`}
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[11px] ${orderStatusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        data-testid={`payment-status-${order.id}`}
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[11px] ${paymentBadgeClass(
                          order.payment_status
                        )}`}
                      >
                        {order.payment_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-semibold">
                      <div>{formatMoney(order.total_cents, order.currency)}</div>
                      {refundedCents > 0 && (
                        <div
                          data-testid={`order-refunded-${order.id}`}
                          className="mt-0.5 font-mono text-[11px] font-normal text-rose-700"
                        >
                          {t.refundedLabel}: {formatMoney(refundedCents, order.currency)}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-teal-800">
                      {formatMoney(order.commission_cents, order.currency)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={adminOrderDetailPath(order.id)}
                          data-testid={`view-order-${order.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Eye className="h-3 w-3 shrink-0" /> {t.viewDetail}
                        </Link>
                        {canRefund && (
                          <button
                            type="button"
                            data-testid={`open-refund-${order.id}`}
                            onClick={() => openRefundConfirm(order)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
                          >
                            <RotateCcw className="h-3 w-3 shrink-0" /> {t.refundBtn}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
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

      <ConfirmDangerModal
        open={refundTarget !== null}
        variant="warning"
        title={t.dangerRefundTitle}
        description={
          refundTarget
            ? `${refundTarget.order_number} (${formatMoney(
                refundTargetRemaining,
                refundTarget.currency
              )}) — ${t.dangerRefundDesc}`
            : ""
        }
        confirmLabel={t.refundSubmitBtn}
        loading={refunding}
        onConfirm={confirmQuickRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </div>
  );
}
