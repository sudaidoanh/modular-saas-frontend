import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { commerceApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ORDER_STATUSES, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OrderDetail } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { OrderItemsRefundsPanel } from "./OrderItemsRefundsPanel";

export function OrderDetailView() {
  const { id } = useParams();
  const { token } = useAuth();
  const { t } = useLocale();
  const { dashboard, reloadDashboard } = useOutletContext<AdminOutletContext>();
  const canManage = dashboard.actor.permissions.includes(PERMISSIONS.ORDERS_MANAGE);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundRestock, setRefundRestock] = useState(false);
  const [refundKey, setRefundKey] = useState(() => generateIdempotencyKey("order-refund"));
  const [pendingRefundCents, setPendingRefundCents] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [staleConflict, setStaleConflict] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrder = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    setStaleConflict(false);
    try {
      const detail = await commerceApi.getOrderById(token, id);
      setOrder(detail);
      setSelectedStatus(detail.status);
      const remaining = Math.max(0, detail.total_cents - (detail.refunded_cents || 0));
      setRefundAmount((remaining / 100).toFixed(2));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function handleSaveStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !order) return;
    setSavingStatus(true);
    setError("");
    setNotice("");
    setStaleConflict(false);
    try {
      await commerceApi.updateOrderStatus(token, order.id, selectedStatus, order.version_lock);
      setNotice(`${t.orderStatusSectionTitle}: ${selectedStatus}`);
      await loadOrder();
      await reloadDashboard();
    } catch (err: unknown) {
      if (isConflictError(err)) {
        setStaleConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to update order status");
      }
    } finally {
      setSavingStatus(false);
    }
  }

  function handleRefundRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const remainingCents = order.total_cents - (order.refunded_cents || 0);
    const amountCents = Math.round(Number(refundAmount) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0 || amountCents > remainingCents) {
      setError(
        `Refund amount must be between $0.01 and ${formatMoney(remainingCents, order.currency)}`
      );
      return;
    }
    setError("");
    setPendingRefundCents(amountCents);
  }

  async function confirmRefund() {
    if (!token || !order || pendingRefundCents === null) return;
    setSubmittingRefund(true);
    setError("");
    setNotice("");
    try {
      await commerceApi.refundOrder(
        token,
        order.id,
        {
          amount_cents: pendingRefundCents,
          reason: refundReason.trim(),
          restock_items: refundRestock,
        },
        refundKey
      );
      setNotice(
        `${t.refundTitle} — ${order.order_number} (${formatMoney(
          pendingRefundCents,
          order.currency
        )})`
      );
      setPendingRefundCents(null);
      setRefundReason("");
      setRefundRestock(false);
      setRefundKey(generateIdempotencyKey("order-refund"));
      await loadOrder();
      await reloadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Refund failed");
      setPendingRefundCents(null);
    } finally {
      setSubmittingRefund(false);
    }
  }

  const remainingCents = order ? Math.max(0, order.total_cents - (order.refunded_cents || 0)) : 0;
  const canRefund =
    Boolean(order) &&
    canManage &&
    (order?.payment_status === "paid" || order?.payment_status === "partially_refunded") &&
    remainingCents > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={APP_ROUTES.ADMIN_ORDERS}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.backToList}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {t.orderDetailTitle} {order ? `· ${order.order_number}` : ""}
          </h1>
        </div>
        {order && (
          <span
            data-testid="order-version-lock"
            className="rounded-lg bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800"
          >
            {t.versionLockLabel}: v{order.version_lock}
          </span>
        )}
      </div>

      {staleConflict && <StaleVersionBanner onReload={loadOrder} reloading={loading} />}

      {notice && (
        <div
          data-testid="order-detail-notice"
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

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.loadingRecord}
        </div>
      ) : !order ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          {t.recordNotFound}
        </div>
      ) : (
        <>
          <div className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium uppercase text-stone-500">Customer</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{order.customer_name}</p>
              <p className="text-xs text-stone-500">{order.customer_email}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase text-stone-500">{t.branchLabel}</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{order.branch_name}</p>
              <p className="font-mono text-[11px] text-stone-500">{order.created_at}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase text-stone-500">Status / Payment</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-800">
                  {order.status}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-800">
                  {order.payment_status}
                </span>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase text-stone-500">Financials</p>
              <p className="mt-1 text-sm font-bold text-stone-900">
                {formatMoney(order.total_cents, order.currency)}
              </p>
              <p className="font-mono text-[11px] text-teal-800">
                1% Fee: {formatMoney(order.commission_cents, order.currency)}
              </p>
              {(order.refunded_cents || 0) > 0 && (
                <p className="font-mono text-[11px] text-rose-700">
                  {t.refundedLabel}: {formatMoney(order.refunded_cents || 0, order.currency)}
                </p>
              )}
            </div>
          </div>

          <OrderItemsRefundsPanel order={order} />

          {canManage && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveStatus}
                className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 lg:col-span-5"
              >
                <h2 className="text-sm font-semibold text-stone-900">
                  {t.orderStatusSectionTitle}
                </h2>
                <div>
                  <label
                    htmlFor="order-detail-status"
                    className="mb-1 block text-xs font-medium text-stone-700"
                  >
                    Status
                  </label>
                  <select
                    id="order-detail-status"
                    data-testid="order-detail-status-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={savingStatus}
                  data-testid="save-order-status-btn"
                  className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {savingStatus ? t.saving : t.saveStatusBtn}
                </button>
              </form>

              {canRefund && (
                <form
                  onSubmit={handleRefundRequest}
                  className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/30 p-5 lg:col-span-7"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                      <RotateCcw className="h-4 w-4 text-amber-700" /> {t.refundTitle}
                    </h2>
                    <span className="font-mono text-[11px] text-stone-500">
                      Max: {formatMoney(remainingCents, order.currency)}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="detail-refund-amount"
                        className="mb-1 block text-xs font-medium text-stone-700"
                      >
                        {t.refundAmountLabel}
                      </label>
                      <input
                        id="detail-refund-amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={(remainingCents / 100).toFixed(2)}
                        value={refundAmount}
                        onChange={(e) => {
                          setRefundAmount(e.target.value);
                          setRefundKey(generateIdempotencyKey("order-refund"));
                        }}
                        required
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="detail-refund-reason"
                        className="mb-1 block text-xs font-medium text-stone-700"
                      >
                        {t.refundReasonLabel}
                      </label>
                      <input
                        id="detail-refund-reason"
                        type="text"
                        required
                        minLength={3}
                        value={refundReason}
                        onChange={(e) => {
                          setRefundReason(e.target.value);
                          setRefundKey(generateIdempotencyKey("order-refund"));
                        }}
                        placeholder="Customer requested refund"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                      <input
                        type="checkbox"
                        checked={refundRestock}
                        onChange={(e) => {
                          setRefundRestock(e.target.checked);
                          setRefundKey(generateIdempotencyKey("order-refund"));
                        }}
                        className="h-3.5 w-3.5 rounded border-stone-300"
                      />
                      <span>{t.refundRestockLabel}</span>
                    </label>
                    <button
                      type="submit"
                      data-testid="detail-refund-submit"
                      className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      {t.refundBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDangerModal
        open={pendingRefundCents !== null}
        variant="warning"
        title={t.dangerRefundTitle}
        description={
          order && pendingRefundCents !== null
            ? `${order.order_number} (${formatMoney(pendingRefundCents, order.currency)}) — ${t.dangerRefundDesc}`
            : ""
        }
        confirmLabel={t.refundSubmitBtn}
        loading={submittingRefund}
        onConfirm={confirmRefund}
        onCancel={() => setPendingRefundCents(null)}
      />
    </div>
  );
}
