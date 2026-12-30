import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Grid,
  Group,
  NativeSelect,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { commerceApi, generateIdempotencyKey, isConflictError } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import { APP_ROUTES, ORDER_STATUSES, PERMISSIONS } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { OrderDetail } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { StaleVersionBanner } from "~/core/ui/StaleVersionBanner";
import { StatusBadge, formatLocalizedDateTime, translateEnum } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";
import { OrderItemsRefundsPanel } from "./OrderItemsRefundsPanel";

export function OrderDetailView() {
  const { id } = useParams();
  const { token } = useAuth();
  const { locale, t } = useLocale();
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
      setNotice(`${t.orderStatusSectionTitle}: ${translateEnum(selectedStatus, t)}`);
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

  const statusOptions = ORDER_STATUSES.map((s) => ({ value: s, label: translateEnum(s, t) }));

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
        <Stack gap={6}>
          <Button
            component={Link}
            to={APP_ROUTES.ADMIN_ORDERS}
            variant="subtle"
            color="gray"
            size="compact-xs"
            px={0}
            w="fit-content"
            leftSection={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t.backToList}
          </Button>
          <Title order={1} size="h3">
            {t.orderDetailTitle} {order ? `· ${order.order_number}` : ""}
          </Title>
        </Stack>
        {order && (
          <Badge
            data-testid="order-version-lock"
            variant="light"
            color="teal"
            ff="monospace"
            size="md"
          >
            {t.versionLockLabel}: v{order.version_lock}
          </Badge>
        )}
      </Group>

      {staleConflict && <StaleVersionBanner onReload={loadOrder} reloading={loading} />}

      {notice && (
        <Alert data-testid="order-detail-notice" color="teal" variant="light">
          {notice}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper withBorder p="xl" radius="md" ta="center">
          <Text size="xs" c="dimmed">
            {t.loadingRecord}
          </Text>
        </Paper>
      ) : !order ? (
        <Paper withBorder p="xl" radius="md" ta="center">
          <Text size="xs" c="dimmed">
            {t.recordNotFound}
          </Text>
        </Paper>
      ) : (
        <>
          <Paper withBorder p="md" radius="md">
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
              <div>
                <Text size="11px" fw={600} tt="uppercase" c="dimmed">
                  {t.colCustomer}
                </Text>
                <Text size="sm" fw={600} mt={4}>
                  {order.customer_name}
                </Text>
                <Text size="xs" c="dimmed">
                  {order.customer_email}
                </Text>
              </div>
              <div>
                <Text size="11px" fw={600} tt="uppercase" c="dimmed">
                  {t.branchLabel}
                </Text>
                <Text size="sm" fw={600} mt={4}>
                  {order.branch_name}
                </Text>
                <Text size="11px" ff="monospace" c="dimmed">
                  {formatLocalizedDateTime(order.created_at, locale)}
                </Text>
              </div>
              <div>
                <Text size="11px" fw={600} tt="uppercase" c="dimmed">
                  {t.colStatus} / {t.colPayment}
                </Text>
                <Group gap={6} wrap="wrap" mt={6}>
                  <StatusBadge value={order.status} size="xs" />
                  <StatusBadge value={order.payment_status} size="xs" />
                </Group>
              </div>
              <div>
                <Text size="11px" fw={600} tt="uppercase" c="dimmed">
                  {t.orderFinancialsHeading}
                </Text>
                <Text size="sm" fw={700} mt={4}>
                  {formatMoney(order.total_cents, order.currency)}
                </Text>
                <Text size="11px" ff="monospace" c="teal">
                  {t.colFee1Pct}: {formatMoney(order.commission_cents, order.currency)}
                </Text>
                {(order.refunded_cents || 0) > 0 && (
                  <Text size="11px" ff="monospace" c="red">
                    {t.refundedLabel}: {formatMoney(order.refunded_cents || 0, order.currency)}
                  </Text>
                )}
              </div>
            </SimpleGrid>
          </Paper>

          <OrderItemsRefundsPanel order={order} />

          {canManage && (
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, lg: 5 }}>
                <Paper component="form" onSubmit={handleSaveStatus} withBorder p="md" radius="md">
                  <Stack gap="sm">
                    <Title order={2} size="sm">
                      {t.orderStatusSectionTitle}
                    </Title>
                    <NativeSelect
                      id="order-detail-status"
                      data-testid="order-detail-status-select"
                      label={t.colStatus}
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.currentTarget.value)}
                      data={statusOptions}
                      size="xs"
                    />
                    <Group justify="flex-start">
                      <Button
                        type="submit"
                        size="xs"
                        loading={savingStatus}
                        disabled={savingStatus}
                        data-testid="save-order-status-btn"
                      >
                        {savingStatus ? t.saving : t.saveStatusBtn}
                      </Button>
                    </Group>
                  </Stack>
                </Paper>
              </Grid.Col>

              {canRefund && (
                <Grid.Col span={{ base: 12, lg: 7 }}>
                  <Paper
                    component="form"
                    onSubmit={handleRefundRequest}
                    withBorder
                    p="md"
                    radius="md"
                    style={{ borderColor: "var(--mantine-color-orange-5)" }}
                  >
                    <Stack gap="sm">
                      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap={6} wrap="nowrap">
                          <RotateCcw
                            className="h-4 w-4 shrink-0"
                            style={{ color: "var(--mantine-color-orange-6)" }}
                            aria-hidden="true"
                          />
                          <Title order={2} size="sm">
                            {t.refundTitle}
                          </Title>
                        </Group>
                        <Text size="11px" ff="monospace" c="dimmed">
                          Max: {formatMoney(remainingCents, order.currency)}
                        </Text>
                      </Group>

                      <Grid gutter="sm">
                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <TextInput
                            id="detail-refund-amount"
                            type="number"
                            step="0.01"
                            min="0.01"
                            max={(remainingCents / 100).toFixed(2)}
                            label={t.refundAmountLabel}
                            value={refundAmount}
                            onChange={(e) => {
                              setRefundAmount(e.currentTarget.value);
                              setRefundKey(generateIdempotencyKey("order-refund"));
                            }}
                            required
                            withAsterisk={false}
                            size="xs"
                            styles={{
                              input: { fontFamily: "var(--mantine-font-family-monospace)" },
                            }}
                          />
                        </Grid.Col>
                        <Grid.Col span={{ base: 12, sm: 8 }}>
                          <TextInput
                            id="detail-refund-reason"
                            label={t.refundReasonLabel}
                            required
                            withAsterisk={false}
                            minLength={3}
                            value={refundReason}
                            onChange={(e) => {
                              setRefundReason(e.currentTarget.value);
                              setRefundKey(generateIdempotencyKey("order-refund"));
                            }}
                            size="xs"
                          />
                        </Grid.Col>
                      </Grid>

                      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                        <Checkbox
                          label={t.refundRestockLabel}
                          size="xs"
                          checked={refundRestock}
                          onChange={(e) => {
                            setRefundRestock(e.currentTarget.checked);
                            setRefundKey(generateIdempotencyKey("order-refund"));
                          }}
                        />
                        <Button
                          type="submit"
                          color="orange"
                          size="xs"
                          data-testid="detail-refund-submit"
                        >
                          {t.refundBtn}
                        </Button>
                      </Group>
                    </Stack>
                  </Paper>
                </Grid.Col>
              )}
            </Grid>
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
    </Stack>
  );
}
