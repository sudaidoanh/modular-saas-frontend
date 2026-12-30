import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import {
  Alert,
  Button,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Eye, RotateCcw, Search } from "lucide-react";
import { commerceApi, generateIdempotencyKey } from "~/core/api/domainApis";
import { useAuth } from "~/core/auth/AuthContext";
import {
  ORDER_STATUSES,
  PAGINATION,
  PAGINATION_LIMITS,
  PERMISSIONS,
  adminOrderDetailPath,
} from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Order } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";
import { ConfirmDangerModal } from "~/core/ui/ConfirmDangerModal";
import { PaginationBar } from "~/core/ui/PaginationBar";
import { StatusBadge, translateEnum } from "~/core/ui/StatusBadge";
import type { AdminOutletContext } from "~/domains/isolation/AdminShellView";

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
  const [pageSize, setPageSize] = useState<number>(PAGINATION.DEFAULT_PAGE_SIZE);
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
      pageSize,
    });
    setOrders(result.items);
    setTotal(result.total);
  }, [token, searchQuery, statusFilter, page, pageSize]);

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

  const refundTargetRemaining = refundTarget
    ? refundTarget.total_cents - (refundTarget.refunded_cents || 0)
    : 0;

  const statusOptions = [
    { value: "", label: t.allStatuses },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: translateEnum(s, t) })),
  ];

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Title order={1} size="h3">
          {t.ordersTitle}
        </Title>
        <Group gap="xs" wrap="wrap">
          <TextInput
            type="search"
            size="xs"
            data-testid="orders-search"
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.currentTarget.value);
              setPage(1);
            }}
            leftSection={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            w={{ base: "100%", sm: 210 }}
          />
          <NativeSelect
            size="xs"
            data-testid="orders-status-filter"
            aria-label={t.allStatuses}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.currentTarget.value);
              setPage(1);
            }}
            data={statusOptions}
          />
        </Group>
      </Group>

      {notice && (
        <Alert data-testid="orders-notice" color="teal" variant="light">
          {notice}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      )}

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={820}>
          <Table striped highlightOnHover verticalSpacing="xs" horizontalSpacing="xs" fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colOrder}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colBranch}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colCustomer}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colStatus}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colPayment}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colTotal}</Table.Th>
                <Table.Th style={{ whiteSpace: "nowrap" }}>{t.colFee1Pct}</Table.Th>
                <Table.Th ta="right" style={{ whiteSpace: "nowrap" }}>
                  {t.colActions}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {orders.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={8} ta="center" py="xl">
                    <Text size="xs" c="dimmed">
                      {t.ordersEmpty}
                    </Text>
                  </Table.Td>
                </Table.Tr>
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
                    <Table.Tr key={order.id} data-testid={`order-row-${order.id}`}>
                      <Table.Td ff="monospace" fw={600} style={{ whiteSpace: "nowrap" }}>
                        {order.order_number}
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs" truncate maw={115}>
                          {order.branch_name}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <div style={{ maxWidth: 155 }}>
                          <Text size="xs" fw={500} truncate>
                            {order.customer_name}
                          </Text>
                          <Text size="11px" c="dimmed" truncate>
                            {order.customer_email}
                          </Text>
                        </div>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <span data-testid={`order-status-${order.id}`}>
                          <StatusBadge value={order.status} size="xs" />
                        </span>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: "nowrap" }}>
                        <span data-testid={`payment-status-${order.id}`}>
                          <StatusBadge value={order.payment_status} size="xs" />
                        </span>
                      </Table.Td>
                      <Table.Td fw={600} style={{ whiteSpace: "nowrap" }}>
                        <div>{formatMoney(order.total_cents, order.currency)}</div>
                        {refundedCents > 0 && (
                          <Text
                            size="11px"
                            ff="monospace"
                            fw={400}
                            c="red"
                            mt={2}
                            data-testid={`order-refunded-${order.id}`}
                          >
                            {t.refundedLabel}: {formatMoney(refundedCents, order.currency)}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td ff="monospace" c="teal" style={{ whiteSpace: "nowrap" }}>
                        {formatMoney(order.commission_cents, order.currency)}
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                        <Group gap={4} justify="flex-end" wrap="nowrap">
                          <Button
                            component={Link}
                            to={adminOrderDetailPath(order.id)}
                            data-testid={`view-order-${order.id}`}
                            variant="default"
                            size="compact-xs"
                            leftSection={<Eye className="h-3 w-3 shrink-0" aria-hidden="true" />}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {t.viewDetail}
                          </Button>
                          {canRefund && (
                            <Button
                              type="button"
                              color="orange"
                              variant="light"
                              size="compact-xs"
                              data-testid={`open-refund-${order.id}`}
                              onClick={() => openRefundConfirm(order)}
                              leftSection={
                                <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                              }
                              style={{ whiteSpace: "nowrap" }}
                            >
                              {t.refundBtn}
                            </Button>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={total}
        maxPage={PAGINATION_LIMITS.MAX_PAGE}
        pageSizeOptions={PAGINATION_LIMITS.PAGE_SIZE_OPTIONS}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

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
    </Stack>
  );
}
